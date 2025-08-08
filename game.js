// Monster Quest v1.0 — expanded prototype
const VERSION = 10; // for save migrations
const TILE = 16;
const MAP_W = 30, MAP_H = 20; // bigger map
const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
canvas.width = TILE*MAP_W;
canvas.height = TILE*MAP_H;

const dialog = document.getElementById('dialog');
const coinsEl = document.getElementById('coins');
const badgesEl = document.getElementById('badges');
const saveIcon = document.getElementById('save');

const btn = id=>document.getElementById(id);
const U=btn('up'),D=btn('down'),L=btn('left'),R=btn('right'),A=btn('act');

const battle = document.getElementById('battle');
const foeN = document.getElementById('foeN');
const allyN = document.getElementById('allyN');
const foeHP = document.getElementById('foeHP');
const allyHP = document.getElementById('allyHP');
const foeS = document.getElementById('foeS');
const allyS = document.getElementById('allyS');
const blog = document.getElementById('blog');
const mvBtns = [0,1,2,3].map(i=>document.getElementById('m'+i));
const capB = document.getElementById('cap');
const healB = document.getElementById('heal');
const runB = document.getElementById('run');

const TYPES = ['NATURA','ASCUA','AQUA','VOLTA'];
const TYPE_CHART = {
  NATURA:{ASCUA:0.5,AQUA:1.5,VOLTA:1.0,NATURA:1.0},
  ASCUA:{NATURA:1.5,AQUA:0.5,VOLTA:1.0,ASCUA:1.0},
  AQUA:{ASCUA:1.5,NATURA:0.5,VOLTA:0.8,AQUA:1.0},
  VOLTA:{AQUA:1.8,NATURA:1.0,ASCUA:1.0,VOLTA:1.0}
};

const MOVE_DB = {
  tackle:{id:'tackle',name:'Placaje',type:'NATURA',power:10,acc:.95},
  leafgust:{id:'leafgust',name:'Soplo Hoja',type:'NATURA',power:14,acc:.92},
  ember:{id:'ember',name:'Ascua',type:'ASCUA',power:15,acc:.9},
  splash:{id:'splash',name:'Salpicón',type:'AQUA',power:13,acc:.94},
  zap:{id:'zap',name:'Chispa',type:'VOLTA',power:16,acc:.9},
  slam:{id:'slam',name:'Golpazo',type:'NATURA',power:18,acc:.88},
  flame:{id:'flame',name:'Llama',type:'ASCUA',power:22,acc:.85},
  wave:{id:'wave',name:'Ola',type:'AQUA',power:21,acc:.86},
  bolt:{id:'bolt',name:'Rayo',type:'VOLTA',power:24,acc:.82}
};

// Game State (with versioning)
const state = {
  version: VERSION,
  x: 4, y: 4, zone: 'city',
  party: [],
  bag: { capsule: 6, potion: 3 },
  coins: 0,
  badges: [],
  discovered: {},
};

// Save/Load
function migrate(s){
  if (!s) return null;
  if (!('version' in s)) s.version = 1;
  // future migrations can rewrite structure; keep simple for now
  s.version = VERSION;
  return s;
}
function load(){
  try{
    const s = JSON.parse(localStorage.getItem('mq_save_v1')||'null');
    if (s) Object.assign(state, migrate(s));
  }catch(e){}
}
function save(){
  localStorage.setItem('mq_save_v1', JSON.stringify(state));
  saveIcon.style.opacity = 1; setTimeout(()=>saveIcon.style.opacity=.4,400);
}

// Simple RNG helpers
const rand = n => Math.floor(Math.random()*n);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));

// World data
let DB = {monsters:[], story:null, gyms:[], npcs:[]};

async function loadDB(){
  const [m,st,g,n] = await Promise.all([
    fetch('data/monsters.json').then(r=>r.json()),
    fetch('data/story.json').then(r=>r.json()),
    fetch('data/gyms.json').then(r=>r.json()),
    fetch('data/npcs.json').then(r=>r.json())
  ]);
  DB.monsters = m; DB.story = st; DB.gyms = g; DB.npcs = n;
}

// Zones map: a grid with zone codes and encounter tiles
const Z = { CITY:0, FOREST:1, SHORE:2, CAVE:3, VOLCANO:4, WALL:9 };
const map = []; // {tile, zone}
for (let y=0;y<MAP_H;y++){
  const row = [];
  for (let x=0;x<MAP_W;x++){
    let zone = Z.FOREST; let tile = 0;
    if (x<6 && y<8) zone = Z.CITY;
    else if (x<12) zone = Z.FOREST;
    else if (x<18) zone = Z.SHORE;
    else if (x<24) zone = Z.CAVE;
    else zone = Z.VOLCANO;
    // edges as walls
    if (x===0||y===0||x===MAP_W-1||y===MAP_H-1){ tile = 9; }
    // encounter tiles per zone
    if (zone===Z.FOREST && (x+y)%3===0) tile = 1;
    if (zone===Z.SHORE && (x*y)%7===0) tile = 1;
    if (zone===Z.CAVE && (x+y)%4===0) tile = 1;
    if (zone===Z.VOLCANO && (x*y)%5===0) tile = 1;
    row.push({tile, zone});
  }
  map.push(row);
}

// Draw
function drawTile(x,y){ 
  const {tile,zone} = map[y][x];
  let base = '#134b3a'; // forest
  if (zone===Z.CITY) base = '#2b3e52';
  if (zone===Z.SHORE) base = '#145a7a';
  if (zone===Z.CAVE) base = '#3a3552';
  if (zone===Z.VOLCANO) base = '#5a2b2b';
  if (tile===9) base = '#111826';
  ctx.fillStyle=base; ctx.fillRect(x*TILE,y*TILE,TILE,TILE);
  if (tile===1){
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x*TILE+2,y*TILE+2,12,12);
  }
}
function drawPlayer(){
  const px=state.x*TILE, py=state.y*TILE;
  ctx.fillStyle='#e7f2ff'; ctx.fillRect(px+5,py+3,8,10);
  ctx.fillStyle='#5cc0ff'; ctx.fillRect(px+5,py+6,8,6);
  ctx.fillStyle='#ffd59e'; ctx.fillRect(px+6,py+1,6,4);
}

function zoneName(z){
  return {0:'Ciudad',1:'Bosque',2:'Costa',3:'Cueva',4:'Volcán'}[z];
}

function render(){
  for (let y=0;y<MAP_H;y++){ for (let x=0;x<MAP_W;x++) drawTile(x,y); }
  drawPlayer();
}

function canWalk(nx,ny){
  if (nx<1||ny<1||nx>MAP_W-2||ny>MAP_H-2) return false;
  return map[ny][nx].tile!==9;
}

function showDialog(t){ dialog.textContent=t; dialog.classList.remove('hidden'); }
function hideDialog(){ dialog.classList.add('hidden'); }

function updateHUD(){
  coinsEl.textContent = '💰 '+state.coins;
  badgesEl.textContent = `Emblemas: ${state.badges.length}/4`;
}

function zoneOf(x,y){ return map[y][x].zone; }
function zoneKey(z){ return ['city','forest','shore','cave','volcano'][z]; }

function step(dx,dy){
  const nx = state.x + dx, ny = state.y + dy;
  if (!canWalk(nx,ny)) return;
  state.x=nx; state.y=ny; save(); render();
  const z = zoneOf(nx,ny);
  // Encounters
  if (map[ny][nx].tile===1 && Math.random()<0.18 && z!==Z.CITY){ startEncounter(z); }
  // Interaction hint
  if (!state.discovered['hint']){ showDialog('Tip: entra en baldosas claras para encuentros. ◎ para hablar/curar/comprar.'); state.discovered['hint']=true; }
  else hideDialog();
}

U.onclick=()=>step(0,-1); D.onclick=()=>step(0,1); L.onclick=()=>step(-1,0); R.onclick=()=>step(1,0);
A.onclick=()=>interact();

// NPC interactions (healer/shop in city)
function interact(){
  const z = zoneOf(state.x,state.y);
  const pos = {x:state.x,y:state.y,zone:zoneKey(z)};
  const near = DB.npcs.find(n=>n.zone===pos.zone && Math.abs(n.x-pos.x)<=1 && Math.abs(n.y-pos.y)<=1);
  if (!near){ showDialog('No hay nadie cerca.'); return; }
  if (near.role==='healer'){
    state.party.forEach(p=>p.hp=p.maxHP);
    showDialog('Tu equipo fue curado. 💚');
    save(); return;
  }
  if (near.role==='shop'){
    if (state.coins>=10){ state.coins-=10; state.bag.capsule+=2; state.bag.potion+=1; showDialog('Compraste 2 cápsulas y 1 poción (-10💰).'); save(); updateHUD(); }
    else showDialog('Te faltan monedas. Gana combates para conseguir más.');
    return;
  }
  showDialog(near.text);
}

// Encounter picking by zone
function pickWild(z){
  const zone = zoneKey(z);
  const biome = {forest:'forest', shore:'shore', cave:'cave', volcano:'volcano'}[zone];
  const pool = DB.monsters.filter(m=>m.biome.includes(biome));
  // rare chance
  const rare = pool.filter(m=>m.rare);
  if (Math.random()<0.07 && rare.length) return JSON.parse(JSON.stringify(rare[rand(rare.length)]));
  return JSON.parse(JSON.stringify(pool[rand(pool.length)]));
}

// Player/Enemy state during battle
let player, foe;

function startEncounter(z){
  foe = pickWild(z);
  foe.level = 4 + rand(5);
  foe.maxHP = 24 + foe.level*6; foe.hp = foe.maxHP;
  player = state.party[0];
  if (!player){
    // Starter by current zone
    const start = DB.monsters.find(m=>m.id==='sproutle');
    player = JSON.parse(JSON.stringify(start));
    player.level=5; player.maxHP=28+player.level*6; player.hp=player.maxHP;
    if (!player.moves.includes('leafgust')) player.moves.push('leafgust');
    player.exp=0;
    state.party.push(player);
  }
  openBattle();
}

function openBattle(){
  document.getElementById('battle').classList.remove('hidden');
  document.getElementById('gamewrap').classList.add('blur');
  allyN.textContent = `${player.name} Lv.${player.level}`;
  foeN.textContent = `${foe.name} Lv.${foe.level}`;
  drawSprite(allyS, player.color);
  drawSprite(foeS, foe.color);
  setHPBars(); updateMoves();
  blog.textContent = `¡Un ${foe.name} salvaje apareció!`;
  music('battle');
}

function setHPBars(){
  allyHP.style.width = `${(player.hp/player.maxHP)*100}%`;
  foeHP.style.width = `${(foe.hp/foe.maxHP)*100}%`;
}

function drawSprite(el, color){
  el.innerHTML='';
  const c=document.createElement('canvas'); c.width=140; c.height=140; const x=c.getContext('2d');
  x.fillStyle=color; x.beginPath(); x.arc(70,80,40,0,Math.PI*2); x.fill();
  x.fillStyle='rgba(255,255,255,0.85)'; x.fillRect(52,60,10,10); x.fillRect(78,60,10,10);
  x.fillStyle='rgba(10,10,20,0.9)'; x.fillRect(55,63,5,5); x.fillRect(81,63,5,5);
  x.fillStyle='rgba(0,0,0,0.2)'; x.beginPath(); x.arc(70,100,22,0,Math.PI); x.fill();
  el.appendChild(c);
}

function updateMoves(){
  const mvList = player.moves.map(id=>MOVE_DB[id]||MOVE_DB['tackle']);
  mvBtns.forEach((b,i)=>{
    const m = mvList[i];
    if (m){ b.textContent = `${m.name} (${m.type})`; b.disabled=false; b.onclick=()=>useMove(m); }
    else { b.textContent='—'; b.disabled=true; b.onclick=null; }
  });
}

function typeMult(att,def){ return (TYPE_CHART[att] && TYPE_CHART[att][def]) || 1.0; }
function dmg(mult,power,atkLvl){
  const base = power + Math.floor(atkLvl/2);
  const variance = 0.85 + Math.random()*0.3;
  return Math.max(1, Math.floor(base*mult*variance));
}

function useMove(m){
  if (Math.random()>m.acc){ blog.textContent = `${player.name} falló ${m.name}.`; return enemyTurn(); }
  const mult = typeMult(m.type, foe.type);
  const d = dmg(mult, m.power, player.level);
  foe.hp = clamp(foe.hp - d, 0, foe.maxHP); setHPBars();
  blog.textContent = (mult>1? '¡Súper efectivo! ' : '') + `${player.name} usó ${m.name} e hizo ${d} daño.`;
  if (foe.hp<=0) return victory();
  setTimeout(enemyTurn, 450);
}

function enemyMove(){
  const ids = foe.moves; const id = ids[rand(ids.length)];
  return MOVE_DB[id]||MOVE_DB['tackle'];
}
function enemyTurn(){
  const m = enemyMove();
  if (Math.random()>m.acc){ blog.textContent = `${foe.name} falló ${m.name}.`; return; }
  const mult = typeMult(m.type, player.type);
  const d = dmg(mult, m.power, foe.level);
  player.hp = clamp(player.hp - d, 0, player.maxHP); setHPBars();
  blog.textContent = (mult>1? '¡Súper efectivo! ' : '') + `${foe.name} usó ${m.name} e hizo ${d} daño.`;
  if (player.hp<=0) return faint();
}

function faint(){
  blog.textContent = `${player.name} se debilitó. Regresas a la ciudad.`;
  setTimeout(()=>{
    player.hp = Math.max(1, Math.floor(player.maxHP*0.5));
    closeBattle(); state.x=4; state.y=4; state.zone='city'; render();
  }, 800);
}

function victory(){
  blog.textContent = `¡${foe.name} fue derrotado! +12 EXP, +3💰`;
  player.exp = (player.exp||0) + 12;
  state.coins += 3;
  levelCheck(player);
  setTimeout(()=>{ closeBattle(); updateHUD(); }, 700);
}

function levelCheck(p){
  const needs = p.level*15;
  if ((p.exp||0) >= needs){
    p.exp -= needs; p.level++; p.maxHP += 5; p.hp = p.maxHP;
    blog.textContent = `${p.name} subió a Lv.${p.level}!`;
    // learn stronger move
    if (p.level===8){
      const add = {NATURA:'slam',ASCUA:'flame',AQUA:'wave',VOLTA:'bolt'}[p.type];
      if (!p.moves.includes(add)) p.moves.push(add);
    }
    // evolve if listed
    const evo = EVOS[p.id];
    if (evo && p.level>=10){
      const tgt = DB.monsters.find(m=>m.id===evo);
      if (tgt){ p.id=tgt.id; p.name=tgt.name; p.type=tgt.type; p.color=tgt.color; blog.textContent += ` ¡Evolucionó a ${p.name}!`; }
    }
  }
}

capB.onclick = ()=>{
  if (state.bag.capsule<=0){ blog.textContent='Sin cápsulas.'; return; }
  state.bag.capsule--;
  const hpRatio = foe.hp/foe.maxHP;
  const chance = 0.3 + (1-hpRatio)*0.6; // up to 90%
  if (Math.random()<chance){
    blog.textContent = `¡Capturaste a ${foe.name}!`;
    foe.level = Math.max(1, foe.level-1);
    state.party.push(foe);
    save();
    setTimeout(closeBattle, 600);
  } else {
    blog.textContent='¡Casi! Se escapó.'; setTimeout(enemyTurn, 450);
  }
};
healB.onclick = ()=>{
  if (state.bag.potion<=0){ blog.textContent='Sin pociones.'; return; }
  const heal = Math.min(16, player.maxHP - player.hp);
  if (heal<=0){ blog.textContent='HP lleno.'; return; }
  state.bag.potion--; player.hp += heal; setHPBars(); blog.textContent=`Usaste Poción (+${heal}).`; setTimeout(enemyTurn, 450);
};
runB.onclick = ()=>{
  if (Math.random()<0.85){ blog.textContent='Escapaste.'; setTimeout(closeBattle, 350); }
  else { blog.textContent='¡No pudiste escapar!'; setTimeout(enemyTurn, 450); }
};

function closeBattle(){
  battle.classList.add('hidden');
  document.getElementById('gamewrap').classList.remove('blur');
  music('world');
  save(); render();
}

// Gyms: simple triggers at specific tiles in each zone
const gymTiles = {
  forest:{x:8,y:6, leader:"Liana", badge:"Emblema Hoja", type:"NATURA", team:["sproutle","bramblet","groveon"]},
  shore:{x:15,y:5, leader:"Brine", badge:"Emblema Marea", type:"AQUA", team:["seapup","reeflet","torrentail"]},
  cave:{x:22,y:10, leader:"Volt", badge:"Emblema Rayo", type:"VOLTA", team:["voltini","sparkip","thunderpaw"]},
  volcano:{x:27,y:7, leader:"Pyra", badge:"Emblema Brasa", type:"ASCUA", team:["blazkit","cinderpaw","embergon"]}
};

function checkGym(){
  const z = zoneKey(zoneOf(state.x,state.y));
  const g = gymTiles[z]; if (!g) return false;
  if (Math.abs(state.x-g.x)<=1 && Math.abs(state.y-g.y)<=1){
    if (state.badges.includes(g.badge)){ showDialog(`Ya venciste a ${g.leader}.`); return true; }
    startGymBattle(g); return true;
  }
  return false;
}

function startGymBattle(g){
  // Simulate 3 sequential foes (simple looped battles). For v1.0, compress to one strong foe.
  foe = JSON.parse(JSON.stringify(DB.monsters.find(m=>m.id===g.team[2])));
  foe.level = Math.max(10, (player.level||5)+3);
  foe.maxHP = 30 + foe.level*7; foe.hp = foe.maxHP;
  openBattle();
  blog.textContent = `${g.leader} te reta. ¡Demuestra tu fuerza!`;
  // On closeBattle, award badge if foe fainted
  const origClose = closeBattle;
  closeBattle = function(){
    const defeated = foe.hp<=0;
    // restore original
    closeBattle = origClose;
    origClose();
    if (defeated){
      state.badges.push(g.badge); state.coins += 15; updateHUD(); showDialog(`¡Ganaste ${g.badge}! (+15💰)`);
    }
  }
}

// WebAudio: tiny procedural music (world/battle)
let audioCtx, worldOsc, battleOsc;
function music(mode){
  if (!window.AudioContext) return;
  if (!audioCtx){ audioCtx = new AudioContext(); }
  if (mode==='world'){
    stopMusic();
    worldOsc = audioCtx.createOscillator();
    const g = audioCtx.createGain(); g.gain.value=0.03;
    worldOsc.type='triangle'; worldOsc.frequency.setValueAtTime(220, audioCtx.currentTime);
    worldOsc.connect(g).connect(audioCtx.destination); worldOsc.start();
  } else if (mode==='battle'){
    stopMusic();
    battleOsc = audioCtx.createOscillator();
    const g = audioCtx.createGain(); g.gain.value=0.04;
    battleOsc.type='square'; battleOsc.frequency.setValueAtTime(330, audioCtx.currentTime);
    battleOsc.connect(g).connect(audioCtx.destination); battleOsc.start();
  }
}
function stopMusic(){
  try{ worldOsc && worldOsc.stop(); }catch(e){} worldOsc=null;
  try{ battleOsc && battleOsc.stop(); }catch(e){} battleOsc=null;
}

const EVOS = {
  "sproutle":"groveon","blazkit":"embergon","aquib":"torrentail","voltini":"sparkip",
  "seapup":"reeflet","breezle":"zephrox","pebblue":"quartzle","dusklit":"glimshade",
  "frostuff":"glaciern","tidelit":"thalorin"
};

async function init(){
  await loadDB();
  load();
  updateHUD();
  render();
  music('world');
  if (!state.party.length){
    showDialog(DB.story.intro + " Dirígete al Bosque Selvaluz para tu primer emblema.");
  } else {
    showDialog('Continúa tu aventura. Ve a un gimnasio y prueba tu equipo.');
  }
  // Tap to start audio (iOS policy)
  document.body.addEventListener('touchstart', ()=>music('world'), {once:true});
  // Check gyms on interact
  const oldInteract = interact;
  window.interact = function(){
    if (!checkGym()) oldInteract();
  };
}
init();
