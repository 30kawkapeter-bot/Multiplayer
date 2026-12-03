// Generated from the game page: same case data, odds and pricing, but rolled on the server.
const crypto=require('crypto');
const Math=Object.assign(Object.create(globalThis.Math),{random:()=>crypto.randomInt(0,2**40)/2**40});
const TN=["Mil-Spec","Restricted","Classified","Covert","Rare Special Item"],TC=["#4b69ff","#8847ff","#d32ce6","#eb4b4b","#e4ae39"],
W=[7992,1598,320,64,26],
WEAR=[["Factory New",.07,1.8],["Minimal Wear",.15,1.3],["Field-Tested",.38,1],["Well-Worn",.45,.8],["Battle-Scarred",1,.6]];
const GC="#e4ae39";
const PAT={
"Doppler":[["Phase 1",.95,235],["Phase 2",1.1,235],["Phase 3",.9,235],["Phase 4",1.15,235],["Ruby",5.5,20],["Sapphire",8,20],["Black Pearl",3.5,20]],
"Gamma Doppler":[["Phase 1",.95,245],["Phase 2",1.05,245],["Phase 3",.95,245],["Phase 4",1.1,245],["Emerald",12,20]],
"Fade":[["80% Fade",.85,40],["85% Fade",.95,30],["90% Fade",1.05,17],["95% Fade",1.2,9],["Full Fade (100%)",1.6,4]],
"Marble Fade":[["Fire & Ice",3.6,4],["Fake Fire & Ice",1.5,8],["Tricolor",1.3,6],["Max Red Tip",1.25,10],["Max Blue Tip",1.2,10],["Max Yellow Tip",1.1,10],["Standard",1,52]],
"Crimson Web":[["Webless",.7,15],["Light Web",.9,40],["Moderate Web",1.25,30],["Heavy Web",1.8,15]],
"Case Hardened":[["Mostly Gold",.75,36],["Balanced",1,30],["Mostly Blue",1.4,20],["Heavy Blue",2.4,10],["Blue Gem (Tier 3)",5,3],["Blue Gem (Tier 2)",10,.8],["Blue Gem (Tier 1)",20,.2]]
};
// normalise each table so its average multiplier is 1 (patterns reshuffle prices, they don't inflate the economy)
Object.values(PAT).forEach(T=>{const a=T.reduce((s,x)=>s+x[1]*x[2],0)/T.reduce((s,x)=>s+x[2],0);T.forEach(x=>{x.n=x[1]/a})});
const SEED={"Blue Gem (Tier 1)":[661,670,321,955,151,387,179,168]};
const patSeed=n=>{const a=SEED[n];return a?a[Math.random()*a.length|0]:Math.random()*1000|0};
function patPick(skin){const T=PAT[skin];if(!T)return null;let r=Math.random()*T.reduce((s,x)=>s+x[2],0);for(const x of T){r-=x[2];if(r<0)return x}return T[T.length-1]}
const patInfo=i=>i.pt&&PAT[i.s]?PAT[i.s].find(x=>x[0]===i.pt):null;
const isK=i=>i.w.charAt(0)==="\u2605",tc=i=>i.cs==="gold"?GC:TC[i.t];
const OLD={
chroma:{n:"Chroma Case",p:3.05,t:[
 [["Glock-18","Catacombs",.35],["MP9","Deadly Poison",.2],["SCAR-20","Grotto",.2],["XM1014","Quicksilver",.25],["Dual Berettas","Urban Shock",.3],["Desert Eagle","Naga",.9],["MAC-10","Malachite",.25]],
 [["Galil AR","Chatterbox",1.2],["P250","Muertos",1],["M4A4","Dragon King",3.5],["Sawed-Off","Serenity",1.1]],
 [["AWP","Man-o'-war",9],["AK-47","Cartel",5],["Desert Eagle","Naga Rare",8]].slice(0,2),
 [["M4A1-S","Hyper Beast",30]],
 [["★ Karambit","Doppler",650],["★ Bayonet","Fade",420],["★ Butterfly Knife","Marble Fade",900],["★ Flip Knife","Doppler",260]]]},
gamma:{n:"Gamma Case",p:5.39,t:[
 [["P250","Iron Clad",.3],["Nova","Exo",.25],["R8 Revolver","Reboot",.3],["Tec-9","Ice Cap",.35],["Sawed-Off","Limelight",.25],["SG 553","Aerial",.7]],
 [["PP-Bizon","Harvester",.9],["Five-SeveN","Violent Daimyo",1],["MAG-7","Heat",1.3],["Galil AR","Black Sand",1.1]],
 [["M4A4","Desolate Space",4],["P90","Chopper",2.5]],
 [["M4A1-S","Mecha Industries",22]],
 [["★ Karambit","Gamma Doppler",700],["★ Bayonet","Lore",360],["★ M9 Bayonet","Autotronic",480],["★ Flip Knife","Gamma Doppler",260]]]},
free:{n:"Free Case (20 opens / hour)",p:0,free:1,t:[
 [["P250","Sand Dune",.03],["MP7","Army Recon",.04],["Nova","Predator",.05],["SSG 08","Blue Spruce",.05]],
 [["Glock-18","Groundwater",.2],["UMP-45","Carbon Fiber",.25],["MAC-10","Silver",.3]],
 [["AK-47","Safari Mesh",.9],["M4A1-S","Boreal Forest",1.2]],
 [["AWP","Pit Viper",4]],
 [["★ Falchion Knife","Safari Mesh",45],["★ Bayonet","Boreal Forest",60]]]}};
const P=[.3,1.2,5,22,350];
function mk(n,p,a,b,...L){return{n,p,c:[a,b],t:L.map((s,ti)=>s.split(";").map(x=>{const[w,k]=x.split("|");return[w,k,+(P[ti]*(.55+((w+k).length%7)*.12)).toFixed(2)]}))}}
const CASES={free:OLD.free,
kilowatt:mk("Kilowatt Case",2.58,"#ffd23f","#ff6b00","Nova|Dark Sigil;Dual Berettas|Hideout;SSG 08|Dezastre;Sawed-Off|Analog Input","Tec-9|Slag;M4A4|Etch Lord","Zeus x27|Olympus;USP-S|Jawbreaker","AK-47|Inheritance;AWP|Chrome Cannon","★ Kukri Knife|Fade;★ Kukri Knife|Slaughter"),
revolution:mk("Revolution Case",2.61,"#3ee0ff","#7a3cff","MAC-10|Sakkaku;SG 553|Cyberforce;P2000|Wicked Sick;UMP-45|Wild Child","Tec-9|Rebel;MAG-7|Insomnia;R8 Revolver|Banana Cannon","Glock-18|Vogue;MP9|Featherweight","M4A4|Temukau;AK-47|Head Shot","★ Butterfly Knife|Doppler;★ Karambit|Fade"),
dreams:mk("Dreams & Nightmares Case",3.25,"#b86bff","#ff5ca8","MAC-10|Ensnared;PP-Bizon|Space Cat;FAMAS|Rapid Eye Movement;MP5-SD|Necro Jr.","Dual Berettas|Melondrama;G3SG1|Dream Glade;XM1014|Zombie Offensive","Five-SeveN|Scrawl;MP7|Abyssal Apparition","AK-47|Nightwish;MP9|Starlight Protector","★ Flip Knife|Doppler;★ Gut Knife|Fade"),
recoil:mk("Recoil Case",2.68,"#ff7a3c","#c9302c","Negev|Drop Me;Galil AR|Destroyer;MP9|Capillary;Sawed-Off|Kiss Love","Dual Berettas|Flora Carnivora;USP-S|Printstream;P90|Vent Rush","Desert Eagle|Printstream;M4A4|Poly Mag","AK-47|Ice Coaled;AWP|Chromatic Aberration","★ Driver Gloves|King Snake;★ Sport Gloves|Vice"),
fracture:mk("Fracture Case",2.77,"#2dd4bf","#0e7490","P2000|Gnarled;SG 553|Ol' Rusty;Negev|Ultralight;SSG 08|Mainframe 001","MAG-7|Monster Call;PP-Bizon|Runic;P250|Cassette","Galil AR|Connexion;Desert Eagle|Printstream","AK-47|Legion of Anubis;M4A4|Tooth Fairy","★ Karambit|Slaughter;★ Skeleton Knife|Fade"),
prisma2:mk("Prisma 2 Case",3.47,"#7df9ff","#ff4fd8","AUG|Tom Cat;AWP|Capillary;CZ75-Auto|Distressed;R8 Revolver|Bone Forged","MP5-SD|Acid Wash;FAMAS|Crypsis;XM1014|Ziggy","Glock-18|Off World;SSG 08|Fever Dream","M4A1-S|Player Two;AK-47|Phantom Disruptor","★ Butterfly Knife|Fade;★ Flip Knife|Tiger Tooth"),
cs20:mk("CS20 Case",3.14,"#ff9f1c","#1c64f2","MAC-10|Classic Crate;Tec-9|Flash Out;P90|Attack Vector;FAMAS|Decommissioned","SG 553|Lush Ruins;AUG|Death by Puppy;MP5-SD|Agent","FAMAS|Commemoration;Glock-18|Sacrifice","AWP|Wildfire;MP9|Hydra","★ Classic Knife|Fade;★ Classic Knife|Slaughter"),
clutch:mk("Clutch Case",2.83,"#34d399","#2563eb","MP9|Black Sand;MAG-7|SWAG-7;Negev|Lionfish;UMP-45|Moonrise","Glock-18|Moonrise;AWP|Mortis;XM1014|Oxide Blaze","R8 Revolver|Grip;PP-Bizon|Judgement of Anubis","M4A4|Neo-Noir;MP7|Neon Ply","★ Specialist Gloves|Crimson Kimono;★ Moto Gloves|Spearmint"),
brokenfang:mk("Operation Broken Fang Case",7.81,"#f97316","#ef4444","CZ75-Auto|Vendetta;Dual Berettas|Dezastre;Glock-18|Oxide Blaze;P2000|Gnarled","Galil AR|Connexion;MAG-7|Justice;Five-SeveN|Fowl Play","UMP-45|Gold Bismuth;Desert Eagle|Fennec Fox","M4A1-S|Printstream;M4A4|Cyber Security","★ Specialist Gloves|Marble Fade;★ Hand Wraps|Cobalt Skulls"),
riptide:mk("Operation Riptide Case",9.2,"#06b6d4","#0f4c81","SSG 08|Turbo Peek;MAC-10|Toybox;Negev|Dazzle;Tec-9|Rebel","MP7|Guerrilla;P2000|Space Race;Sawed-Off|Spirit Board","MAG-7|Cinquedea;USP-S|Black Lotus","M4A4|Spider Lily;AK-47|Leet Museo","★ Navaja Knife|Fade;★ Stiletto Knife|Fade"),
danger:mk("Danger Zone Case",3.46,"#facc15","#1f2937","Nova|Wood Fired;MP7|Powercore;Tec-9|Fubar;SG 553|Danger Close","Sawed-Off|Wasteland Princess;Galil AR|Signal;USP-S|Flashback","Desert Eagle|Mecha Industries;G3SG1|Scavenger","AK-47|Asiimov;M4A1-S|Control Panel","★ Shadow Daggers|Fade;★ Falchion Knife|Doppler"),
gamma:OLD.gamma,
gamma2:mk("Gamma 2 Case",5.14,"#4ade80","#15803d","CZ75-Auto|Imprint;Five-SeveN|Scumbria;SG 553|Triarch;P90|Grim","AUG|Aristocrat;SCAR-20|Bloodsport;P90|Death by Kitty","Glock-18|Wasteland Rebel;Desert Eagle|Oxide Blaze","AK-47|Neon Revolution;AWP|Phobos","★ Karambit|Gamma Doppler;★ Huntsman Knife|Gamma Doppler"),
chroma3:mk("Chroma 3 Case",5.9,"#ef4444","#7c3aed","Dual Berettas|Ventilators;Galil AR|Firefight;P250|Whiteout;SSG 08|Ghost Crusader","AUG|Fleet Flock;CZ75-Auto|Hexane;PP-Bizon|Judgement of Anubis","M4A1-S|Chantico's Fire;Glock-18|Wasteland Rebel","AK-47|Cartel;AWP|Man-o'-war","★ Bayonet|Doppler;★ Karambit|Doppler"),
spectrum:mk("Spectrum Case",6.2,"#38bdf8","#f43f5e","UMP-45|Scaffold;XM1014|Seasons;MAC-10|Oceanic;SCAR-20|Blueprint","CZ75-Auto|Xiangliu;PP-Bizon|Jungle Slipstream;Five-SeveN|Capillary","M4A1-S|Decimator;P250|Ripple","AK-47|Bloodsport;AWP|Fever Dream","★ Karambit|Ultraviolet;★ Bayonet|Lore"),
spectrum2:mk("Spectrum 2 Case",5.21,"#f59e0b","#0ea5e9","G3SG1|Ventilator;MP9|Goo;SCAR-20|Blueprint;PP-Bizon|Jungle Slipstream","Galil AR|Crimson Tsunami;MAC-10|Oceanic;Sawed-Off|Zander","M4A4|Buzz Kill;USP-S|Neo-Noir","AK-47|The Empress;M4A1-S|Decimator","★ Butterfly Knife|Fade;★ Falchion Knife|Doppler"),
hydra:mk("Operation Hydra Case",30.95,"#84cc16","#064e3b","MP9|Hot Rod;Tec-9|Cut Out;SG 553|Wave Spray;P90|Trigon","SSG 08|Slashed;PP-Bizon|Bamboo Print;MAG-7|Hard Water","M4A1-S|Cyrex;Desert Eagle|Hypnotic","AWP|Oni Taiji;AK-47|Orbit Mk01","★ Hydra Gloves|Case Hardened;★ Bloodhound Gloves|Snakebite"),
wildfire:mk("Operation Wildfire Case",5.2,"#ea580c","#7f1d1d","Nova|Graphite;MP7|Fade;MAC-10|Tatter;SG 553|Phantom","Galil AR|Chatterbox;P250|Muertos;SSG 08|Death's Head","Five-SeveN|Fowl Play;Glock-18|Water Elemental","AK-47|Fuel Injector;M4A4|Neo-Noir","★ Bayonet|Fade;★ Flip Knife|Marble Fade"),
csgo:mk("CS:GO Weapon Case",96.62,"#9ca3af","#374151","P250|Hive;Dual Berettas|Hemoglobin;MAC-10|Silver;SG 553|Pulse","Glock-18|Dragon Tattoo;P90|Death by Kitty","AWP|Lightning Strike;AK-47|Case Hardened","AWP|Lightning Strike;Desert Eagle|Hypnotic","★ Bayonet|Fade;★ Karambit|Crimson Web")};
CASES.gold={n:"GOLD GOLD GOLD",p:10000,flat:1,c:["#ffd23f","#b8860b"],w:[5000,2800,1500,650,50],t:[
[["★ Karambit","Fade",2800],["★ M9 Bayonet","Marble Fade",2200],["★ Butterfly Knife","Slaughter",2000],["★ Talon Knife","Fade",2200],["★ Skeleton Knife","Fade",2500]],
[["★ Butterfly Knife","Fade",4500],["★ Karambit","Marble Fade",4200],["★ M9 Bayonet","Doppler",3500],["★ Talon Knife","Doppler",3200]],
[["★ Karambit","Doppler",11000],["★ Butterfly Knife","Doppler",10500],["★ Karambit","Gamma Doppler",9500],["★ Karambit","Crimson Web",12000]],
[["★ Butterfly Knife","Case Hardened",17000],["★ M9 Bayonet","Case Hardened",17000]],
[["★ Karambit","Case Hardened (Blue Gem #387)",250000]]]};
Object.keys(CASES).forEach(k=>{CASES[k].k=k});
function pick(c){let r=Math.random()*10000,t=0,a=0;for(;t<4;t++){a+=(c.w||W)[t];if(r<a)break}
 const L=c.t[t],it=L[Math.random()*L.length|0],fl=Math.random(),w=WEAR.findIndex(x=>fl<x[1]),st=Math.random()<.1&&t<4||(t==4&&Math.random()<.1),px=patPick(it[1]);
 const lo=w?WEAR[w-1][1]:0,pos=(fl-lo)/(WEAR[w][1]-lo);let fm=1.1-.2*pos;if(fl<.01)fm*=1.3;else if(fl<.02)fm*=1.12;let pr=it[2]*WEAR[w][2]*fm*(st?(t>=3?1.4:2.2):1)*(px?px.n:1);pr=Math.max(.03,+pr.toFixed(2));
 return{id:Date.now()+Math.random(),w:it[0],s:it[1],t,wr:w,st,pr,fl:+fl.toFixed(4),cs:c.k,...(px?{pt:px[0],sd:patSeed(px[0])}:{})}}
module.exports={CASES,pick,TN};
