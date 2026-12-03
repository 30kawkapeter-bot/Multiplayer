// Case Battles server: owns balances, rolls, entry costs and payouts.
const express = require("express"), http = require("http"), path = require("path"), fs = require("fs"), crypto = require("crypto");
const { Server } = require("socket.io");
const { CASES, pick } = require("./game");

const app = express(), srv = http.createServer(app);
const io = new Server(srv, { cors: { origin: "*" } });
app.get("/", (q, r) => r.sendFile(path.join(__dirname, "index.html")));
app.get("/health", (q, r) => r.send("ok"));

/* ---------- accounts: Postgres when DATABASE_URL is set, otherwise a local JSON file ---------- */
const FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");
const START = 1000000;
let pool = null;
if (process.env.DATABASE_URL) {
  const { Pool } = require("pg");
  pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
  pool.on("error", e => console.error("pg error", e.message));
}
let accts = {};           // token -> {id,name,m,inv}
const lastSaved = new Map();
const byId = new Map();
async function loadAccounts() {
  if (pool) {
    await pool.query("CREATE TABLE IF NOT EXISTS accounts (token TEXT PRIMARY KEY, data JSONB NOT NULL)");
    const r = await pool.query("SELECT token, data FROM accounts");
    r.rows.forEach(x => { accts[x.token] = x.data; lastSaved.set(x.token, JSON.stringify(x.data)); });
    console.log("Loaded " + r.rows.length + " accounts from Postgres");
  } else {
    try { accts = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) {}
  }
  Object.values(accts).forEach(a => byId.set(a.id, a));
}
async function flush() {
  if (!pool) { try { fs.writeFileSync(FILE, JSON.stringify(accts)); } catch (e) {} return; }
  for (const [t, a] of Object.entries(accts)) {
    const j = JSON.stringify(a);
    if (lastSaved.get(t) === j) continue;
    try {
      await pool.query("INSERT INTO accounts (token, data) VALUES ($1, $2) ON CONFLICT (token) DO UPDATE SET data = EXCLUDED.data", [t, j]);
      lastSaved.set(t, j);
    } catch (e) { console.error("save failed", e.message); }
  }
}
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 500); };
process.on("SIGTERM", async () => { await flush(); process.exit(0); });
const cents = n => Math.round(n * 100) / 100;
const snap = a => ({ id: a.id, name: a.name, m: a.m, inv: a.inv });
const pushMe = a => io.to("acct:" + a.id).emit("me", snap(a));
const cleanName = s => String(s || "").replace(/[^\w \-.]/g, "").trim().slice(0, 16);

/* ---------- rooms ---------- */
const rooms = new Map();  // code -> room
const inRoom = new Map(); // acct id -> code
const MODES = ["normal", "crazy", "team"];
const DELAY = 1200, ROUND_MS = 7500;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const roomCost = r => cents(r.cases.reduce((s, k) => s + CASES[k].p, 0));
const newCode = () => { let c; do { c = crypto.randomBytes(3).toString("hex").slice(0, 5).toUpperCase(); } while (rooms.has(c)); return c; };

function pub(r) {
  return {
    code: r.code, mode: r.mode, n: r.n, status: r.status, cost: r.cost, host: r.host,
    cases: r.cases.map(k => ({ k, n: CASES[k].n, p: CASES[k].p })),
    slots: r.slots.map(s => s ? { id: s.id, name: s.name, bot: !!s.bot } : null)
  };
}
const list = () => [...rooms.values()].filter(r => r.status === "waiting").map(pub);
const bcast = r => { io.to("room:" + r.code).emit("battle:state", pub(r)); io.to("lobby").emit("battle:list", list()); };

function place(r, a, sock, slot) {
  if (slot == null || slot < 0 || slot >= r.n || r.slots[slot]) slot = r.slots.findIndex(s => !s);
  if (slot < 0) return false;
  r.slots[slot] = { id: a.id, name: a.name, sid: sock.id };
  inRoom.set(a.id, r.code);
  sock.join("room:" + r.code);
  return true;
}

function leave(r, a) {
  if (r.status !== "waiting") return false;
  const i = r.slots.findIndex(s => s && !s.bot && s.id === a.id);
  if (i < 0) return false;
  if (r.host === a.id) { // host leaves: close the room, refund everyone
    for (const s of r.slots) if (s && !s.bot) {
      const x = byId.get(s.id); x.m = cents(x.m + r.cost); inRoom.delete(s.id); pushMe(x);
    }
    io.to("room:" + r.code).emit("battle:closed", { code: r.code });
    io.in("room:" + r.code).socketsLeave("room:" + r.code);
    rooms.delete(r.code);
    io.to("lobby").emit("battle:list", list());
  } else {
    a.m = cents(a.m + r.cost); r.slots[i] = null; inRoom.delete(a.id);
    io.in("acct:" + a.id).socketsLeave("room:" + r.code);
    pushMe(a); bcast(r);
  }
  save();
  return true;
}

function maybeStart(r) {
  if (r.status !== "waiting" || r.slots.some(s => !s)) return;
  r.status = "countdown"; bcast(r);
  setTimeout(() => run(r).catch(e => console.error("battle error", e)), 3000);
}

async function run(r) {
  r.status = "rolling"; bcast(r);
  const rounds = r.cases.map(k => r.slots.map(() => { const it = pick(CASES[k]); it.id = crypto.randomUUID(); return it; }));
  const totals = r.slots.map(() => 0);
  for (let i = 0; i < rounds.length; i++) {
    io.to("room:" + r.code).emit("battle:round", { code: r.code, r: i, key: r.cases[i], items: rounds[i], delay: DELAY });
    rounds[i].forEach((it, s) => { totals[s] = cents(totals[s] + it.pr); });
    await sleep(ROUND_MS);
  }
  // decide winners
  let winners;
  if (r.mode === "team") {
    const A = totals[0] + totals[1], B = totals[2] + totals[3];
    winners = A === B ? [0, 1, 2, 3] : A > B ? [0, 1] : [2, 3];
  } else {
    const best = r.mode === "crazy" ? Math.min(...totals) : Math.max(...totals);
    winners = totals.map((t, i) => t === best ? i : -1).filter(i => i >= 0);
  }
  // everyone's pulls go to the human winners, highest value first, dealt round-robin
  const all = rounds.flat().sort((a, b) => b.pr - a.pr);
  const humans = winners.filter(i => !r.slots[i].bot);
  const payouts = {};
  humans.forEach(i => { payouts[i] = { n: 0, val: 0 }; });
  if (humans.length) all.forEach((it, k) => {
    const i = humans[k % humans.length], a = byId.get(r.slots[i].id);
    a.inv.push(it); payouts[i].n++; payouts[i].val = cents(payouts[i].val + it.pr);
  });
  r.status = "finished";
  io.to("room:" + r.code).emit("battle:end", { code: r.code, totals, winners, payouts, houseWon: humans.length === 0 });
  io.to("lobby").emit("battle:list", list());
  for (const s of r.slots) if (s && !s.bot) { inRoom.delete(s.id); pushMe(byId.get(s.id)); }
  save();
  setTimeout(() => { io.in("room:" + r.code).socketsLeave("room:" + r.code); rooms.delete(r.code); }, 60000);
}

/* ---------- sockets ---------- */
io.on("connection", sock => {
  let a = null;
  const need = cb => { if (!a) { cb({ ok: false, err: "Not signed in" }); return false; } return true; };
  const fn = cb => typeof cb === "function" ? cb : () => {};

  sock.on("hello", (d, cb) => {
    cb = fn(cb);
    const t = d && typeof d.token === "string" ? d.token : "";
    if (!/^[a-f0-9]{32}$/.test(t)) return cb({ ok: false, err: "Bad token" });
    if (!accts[t]) {
      accts[t] = { id: crypto.randomBytes(5).toString("hex"), name: "Player" + (Math.random() * 900 + 100 | 0), m: START, inv: [] };
      byId.set(accts[t].id, accts[t]);
    }
    a = accts[t];
    const nm = cleanName(d.name); if (nm) a.name = nm;
    sock.join("acct:" + a.id); sock.join("lobby");
    const code = inRoom.get(a.id), r = code && rooms.get(code);
    if (r) { sock.join("room:" + code); const s = r.slots.find(x => x && x.id === a.id); if (s) s.sid = sock.id; }
    save();
    cb({ ok: true, me: snap(a), room: r ? pub(r) : null, list: list() });
  });

  sock.on("name", (n, cb) => { if (!need(fn(cb))) return; const nm = cleanName(n); if (nm) { a.name = nm; save(); pushMe(a); } fn(cb)({ ok: true }); });

  sock.on("battle:list", (d, cb) => fn(cb)({ ok: true, list: list() }));

  sock.on("battle:create", (d, cb) => {
    cb = fn(cb); if (!need(cb)) return;
    d = d || {};
    const cs = Array.isArray(d.cases) ? d.cases.slice(0, 10) : [];
    const n = d.mode === "team" ? 4 : parseInt(d.players);
    if (!cs.length || cs.some(k => !CASES[k])) return cb({ ok: false, err: "Pick 1-10 cases" });
    if (!(n >= 2 && n <= 4)) return cb({ ok: false, err: "2-4 players" });
    if (!MODES.includes(d.mode)) return cb({ ok: false, err: "Bad mode" });
    if (inRoom.has(a.id)) return cb({ ok: false, err: "You are already in a battle" });
    const r = { code: newCode(), host: a.id, cases: cs, n, mode: d.mode, status: "waiting", slots: Array(n).fill(null) };
    r.cost = roomCost(r);
    if (a.m < r.cost) return cb({ ok: false, err: "Not enough battle money" });
    a.m = cents(a.m - r.cost);
    rooms.set(r.code, r);
    place(r, a, sock, 0);
    save(); pushMe(a); bcast(r);
    cb({ ok: true, room: pub(r) });
  });

  sock.on("battle:join", (d, cb) => {
    cb = fn(cb); if (!need(cb)) return;
    const r = rooms.get(String(d && d.code || "").toUpperCase());
    if (!r) return cb({ ok: false, err: "Battle not found" });
    if (r.status !== "waiting") return cb({ ok: false, err: "Already started" });
    if (inRoom.has(a.id)) return cb({ ok: false, err: "You are already in a battle" });
    if (a.m < r.cost) return cb({ ok: false, err: "Not enough battle money" });
    a.m = cents(a.m - r.cost);
    if (!place(r, a, sock, d.slot)) { a.m = cents(a.m + r.cost); return cb({ ok: false, err: "Battle is full" }); }
    save(); pushMe(a); bcast(r);
    cb({ ok: true, room: pub(r) });
    maybeStart(r);
  });

  sock.on("battle:leave", (d, cb) => {
    cb = fn(cb); if (!need(cb)) return;
    const r = rooms.get(inRoom.get(a.id));
    cb({ ok: !!(r && leave(r, a)) });
  });

  sock.on("battle:bots", (d, cb) => {
    cb = fn(cb); if (!need(cb)) return;
    const r = rooms.get(inRoom.get(a.id));
    if (!r || r.host !== a.id || r.status !== "waiting") return cb({ ok: false, err: "Only the host can add bots" });
    r.slots = r.slots.map((s, i) => s || { id: "bot" + i, name: "Bot " + (i + 1), bot: true });
    bcast(r); cb({ ok: true });
    maybeStart(r);
  });

  sock.on("inv:sell", (ids, cb) => {
    cb = fn(cb); if (!need(cb)) return;
    const set = new Set(Array.isArray(ids) ? ids : []);
    const sold = a.inv.filter(i => set.has(i.id));
    a.inv = a.inv.filter(i => !set.has(i.id));
    a.m = cents(a.m + sold.reduce((s, i) => s + i.pr, 0));
    save(); pushMe(a); cb({ ok: true, me: snap(a) });
  });

  sock.on("inv:claim", (ids, cb) => { // moves items out of the battle inventory so the page can add them to the local game
    cb = fn(cb); if (!need(cb)) return;
    const set = new Set(Array.isArray(ids) ? ids : []);
    const out = a.inv.filter(i => set.has(i.id));
    a.inv = a.inv.filter(i => !set.has(i.id));
    save(); pushMe(a); cb({ ok: true, items: out, me: snap(a) });
  });

  sock.on("wallet:refill", (d, cb) => {
    cb = fn(cb); if (!need(cb)) return;
    if (a.m >= 100) return cb({ ok: false, err: "Only when you have under $100" });
    a.m = 10000; save(); pushMe(a); cb({ ok: true, me: snap(a) });
  });

  sock.on("disconnect", () => {
    if (!a) return;
    const r = rooms.get(inRoom.get(a.id));
    const s = r && r.slots.find(x => x && x.id === a.id);
    if (r && r.status === "waiting" && s && s.sid === sock.id) leave(r, a);
  });
});

const PORT = process.env.PORT || 3000;
loadAccounts()
  .then(() => srv.listen(PORT, () => console.log("Case Battles listening on " + PORT)))
  .catch(e => { console.error("startup failed", e); process.exit(1); });
