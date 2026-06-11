'use strict';
/* ============================================================
   TIMBER! — a cozy forest factory builder
   logs → planks/beams → furniture/barrels/paper → luxury goods
   ============================================================ */

// ---------- constants ----------
const TILE = 32;
const MAP_W = 80, MAP_H = 60;
const SAVE_KEY = 'timber-save-v1';
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // E S W N
const DIR_ARROWS = ['→', '↓', '←', '↑'];

const ITEMS = {
  log:       { name: 'Log',              price: 3,  rp: 1,  emoji: '🪵' },
  plank:     { name: 'Plank',            price: 6,  rp: 2,  emoji: '🟫' },
  beam:      { name: 'Beam',             price: 10, rp: 3,  emoji: '🪜' },
  furniture: { name: 'Furniture',        price: 24, rp: 6,  emoji: '🪑' },
  barrel:    { name: 'Barrel',           price: 22, rp: 6,  emoji: '🛢️' },
  paper:     { name: 'Paper',            price: 9,  rp: 3,  emoji: '📄' },
  luxury:    { name: 'Luxury Furniture', price: 60, rp: 14, emoji: '🛋️' },
};

const BUILDINGS = {
  belt:      { name: 'Belt',           emoji: '➡️', cost: 5,   desc: 'Moves items. Drag to paint, R to rotate.' },
  splitter:  { name: 'Splitter',       emoji: '🔀', cost: 25,  desc: 'Sends incoming items alternately out its left and right sides.' },
  merger:    { name: 'Merger',         emoji: '🔃', cost: 25,  desc: 'Combines items arriving from any side onto one output belt (its arrow side).' },
  storage:   { name: 'Storage Crate',  emoji: '🧺', cost: 60,  desc: 'Buffers up to 8 items, then passes them onward from its arrow side.' },
  hut:       { name: 'Lumberjack Hut', emoji: '🪓', cost: 60,  desc: 'A worker chops mature trees nearby and brings back logs. Ejects logs from its arrow side.' },
  sawmill:   { name: 'Sawmill',        emoji: '🪚', cost: 90,  desc: '1 log → 2 planks.', recipe: { in: { log: 1 }, out: { plank: 2 }, time: 3 } },
  depot:     { name: 'Export Depot',   emoji: '📦', cost: 40,  desc: 'Sells anything delivered to it for money + research points.' },
  beamsaw:   { name: 'Beam Saw',       emoji: '🪵', cost: 120, desc: '2 logs → 1 beam.', tech: 'beamsaw', recipe: { in: { log: 2 }, out: { beam: 1 }, time: 4 } },
  workshop:  { name: 'Workshop',       emoji: '🔨', cost: 150, desc: '3 planks → 1 furniture.', tech: 'workshop', recipe: { in: { plank: 3 }, out: { furniture: 1 }, time: 5 } },
  papermill: { name: 'Paper Mill',     emoji: '📄', cost: 140, desc: '1 log → 2 paper.', tech: 'paper', recipe: { in: { log: 1 }, out: { paper: 2 }, time: 4 } },
  cooperage: { name: 'Cooperage',      emoji: '🛢️', cost: 180, desc: '2 planks + 1 beam → 1 barrel.', tech: 'cooperage', recipe: { in: { plank: 2, beam: 1 }, out: { barrel: 1 }, time: 5 } },
  finishing: { name: 'Finishing Shop', emoji: '🛋️', cost: 260, desc: '1 furniture + 1 paper → 1 luxury furniture.', tech: 'finishing', recipe: { in: { furniture: 1, paper: 1 }, out: { luxury: 1 }, time: 6 } },
  forester:  { name: 'Forester Hut',   emoji: '🌱', cost: 120, desc: 'Plants saplings on empty ground nearby. Keeps the forest alive!', tech: 'forester' },
};

const TECHS = {
  beamsaw:   { name: 'Beam Saw',       emoji: '🪵', cost: 15, desc: 'Unlock the Beam Saw: 2 logs → 1 sturdy beam.', requires: [] },
  workshop:  { name: 'Workshop',       emoji: '🔨', cost: 25, desc: 'Unlock the Workshop: 3 planks → 1 furniture.', requires: [] },
  paper:     { name: 'Paper Mill',     emoji: '📄', cost: 30, desc: 'Unlock the Paper Mill: 1 log → 2 paper.', requires: [] },
  forester:  { name: 'Forester Hut',   emoji: '🌱', cost: 40, desc: 'Unlock the Forester: automatically replants saplings.', requires: [] },
  cooperage: { name: 'Cooperage',      emoji: '🛢️', cost: 50, desc: 'Unlock the Cooperage: planks + beam → barrel.', requires: ['beamsaw'] },
  finishing: { name: 'Finishing Shop', emoji: '🛋️', cost: 90, desc: 'Unlock the Finishing Shop: furniture + paper → luxury furniture.', requires: ['workshop', 'paper'] },
  axes:      { name: 'Sharp Axes',     emoji: '🪓', cost: 50, desc: 'Lumberjacks chop and walk 40% faster.', requires: [] },
  belt2:     { name: 'Fast Belts',     emoji: '⚡', cost: 60, desc: 'All belts move 70% faster.', requires: [] },
  growth:    { name: 'Fertilizer',     emoji: '🧪', cost: 55, desc: 'Trees grow through their stages 50% faster.', requires: [] },
  market:    { name: 'Market Contracts', emoji: '📈', cost: 70, desc: 'Negotiate better deals: everything sells for 25% more.', requires: [] },
  capacity:  { name: 'Bigger Buffers', emoji: '📦', cost: 45, desc: 'Storage holds 16, huts hold 10 logs, splitters & mergers queue 6.', requires: [] },
};

const TOOL_ORDER = ['belt', 'splitter', 'merger', 'hut', 'sawmill', 'depot', 'storage', 'beamsaw', 'workshop', 'papermill', 'cooperage', 'finishing', 'forester'];
const HUT_RADIUS = 9, FORESTER_RADIUS = 5;

const MILESTONES = [
  { item: 'log',       count: 10, money: 100,  rp: 0 },
  { item: 'plank',     count: 20, money: 150,  rp: 10 },
  { item: 'beam',      count: 10, money: 200,  rp: 15 },
  { item: 'paper',     count: 15, money: 250,  rp: 20 },
  { item: 'furniture', count: 10, money: 350,  rp: 25 },
  { item: 'barrel',    count: 10, money: 450,  rp: 35 },
  { item: 'luxury',    count: 5,  money: 1000, rp: 0 },
];

// ---------- state ----------
const state = {
  money: 250, rp: 0,
  researched: {},
  trees: new Map(),      // idx -> {stage:0..3, t, claimed}
  stumps: new Map(),     // idx -> seconds remaining (visual only)
  buildings: new Map(),  // idx -> building
  workers: [],
  particles: [], floats: [],
  cam: { x: 0, y: 0, z: 1 },
  tool: null, toolDir: 0,
  time: 0, sold: 0, muted: false, paused: false,
  hintDone: {},
  soldBy: {}, msClaimed: 0, won: false,
};

// ---------- utils ----------
const idx = (x, y) => y * MAP_W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
function hashNoise(x, y) { // deterministic per-tile noise for terrain detail
  let h = (x * 374761393 + y * 668265263) ^ 1274126177;
  h = (h ^ (h >> 13)) * 1103515245;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function smoothNoise(x, y, scale) { // bilinear-interpolated hash noise for soft patches
  const gx = x / scale, gy = y / scale;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0;
  const a = hashNoise(x0, y0), b = hashNoise(x0 + 1, y0);
  const c = hashNoise(x0, y0 + 1), d = hashNoise(x0 + 1, y0 + 1);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- audio ----------
let actx = null;
function sound(kind) {
  if (state.muted) return;
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  const t = actx.currentTime;
  const note = (freq, start, dur, type, vol) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t + start);
    g.gain.exponentialRampToValueAtTime(0.001, t + start + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t + start); o.stop(t + start + dur + 0.02);
  };
  switch (kind) {
    case 'place': note(520, 0, 0.09, 'triangle', 0.18); note(720, 0.05, 0.08, 'triangle', 0.12); break;
    case 'chop': note(110, 0, 0.07, 'square', 0.14); note(70, 0.01, 0.09, 'sawtooth', 0.10); break;
    case 'fall': note(220, 0, 0.25, 'sawtooth', 0.10); note(110, 0.08, 0.3, 'sawtooth', 0.10); break;
    case 'sell': note(660, 0, 0.08, 'triangle', 0.14); note(880, 0.07, 0.1, 'triangle', 0.14); break;
    case 'research': note(523, 0, 0.12, 'triangle', 0.16); note(659, 0.1, 0.12, 'triangle', 0.16); note(784, 0.2, 0.2, 'triangle', 0.16); break;
    case 'error': note(140, 0, 0.18, 'sawtooth', 0.12); break;
    case 'demolish': note(180, 0, 0.12, 'square', 0.12); break;
  }
}

// ---------- world gen ----------
function genWorld() {
  state.trees.clear(); state.buildings.clear(); state.workers = []; state.stumps.clear();
  const clusters = [];
  for (let i = 0; i < 16; i++) {
    clusters.push({ x: irand(6, MAP_W - 6), y: irand(6, MAP_H - 6), r: rand(4, 9) });
  }
  const cx = MAP_W / 2, cy = MAP_H / 2;
  for (const c of clusters) {
    if (dist(c.x, c.y, cx, cy) < 9) continue; // keep a spawn clearing
    const n = Math.floor(c.r * c.r * 1.6);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), d = Math.abs(rand(-1, 1)) * c.r;
      const tx = Math.round(c.x + Math.cos(a) * d), ty = Math.round(c.y + Math.sin(a) * d);
      if (!inMap(tx, ty) || dist(tx, ty, cx, cy) < 7) continue;
      const k = idx(tx, ty);
      if (state.trees.has(k)) continue;
      const stage = Math.random() < 0.6 ? 3 : irand(1, 2);
      state.trees.set(k, { stage, t: rand(15, 45), claimed: false });
    }
  }
  state.cam.x = cx * TILE - innerWidth / 2;
  state.cam.y = cy * TILE - innerHeight / 2;
  state.cam.z = 1;
}

// ---------- building helpers ----------
function makeBuilding(type, x, y, dir) {
  const b = { type, x, y, dir, };
  const def = BUILDINGS[type];
  if (type === 'belt') b.item = null; // {type, prog, from}
  if (def.recipe) { b.inputs = {}; b.outQ = []; b.timer = -1; b.ejectT = 0; }
  if (type === 'hut') { b.buffer = 0; b.ejectT = 0; }
  if (type === 'forester') { b.plantT = rand(2, 5); }
  if (type === 'splitter') { b.q = []; b.flip = 0; b.ejectT = 0; }
  if (type === 'merger') { b.q = []; b.ejectT = 0; }
  if (type === 'storage') { b.q = []; b.ejectT = 0; }
  return b;
}

function placeBuilding(type, x, y, dir) {
  const def = BUILDINGS[type];
  const k = idx(x, y);
  if (!inMap(x, y) || state.buildings.has(k) || state.trees.has(k)) return false;
  if (state.money < def.cost) { sound('error'); flashStat('stat-money'); return false; }
  state.money -= def.cost;
  const b = makeBuilding(type, x, y, dir);
  state.buildings.set(k, b);
  state.stumps.delete(k);
  if (type === 'hut') {
    state.workers.push({ hut: b, x: x + 0.5, y: y + 0.5, st: 'idle', tx: 0, ty: 0, tree: -1, chopT: 0, searchT: 0, swing: 0 });
  }
  sound('place');
  puff(x + 0.5, y + 0.5, '#d9c79a', 8);
  return true;
}

function demolish(x, y) {
  const k = idx(x, y);
  const b = state.buildings.get(k);
  if (!b) return;
  state.money += Math.floor(BUILDINGS[b.type].cost / 2);
  state.buildings.delete(k);
  if (b.type === 'hut') {
    state.workers = state.workers.filter(w => {
      if (w.hut !== b) return true;
      if (w.tree >= 0 && state.trees.has(w.tree)) state.trees.get(w.tree).claimed = false;
      return false;
    });
  }
  sound('demolish');
  puff(x + 0.5, y + 0.5, '#a08a6a', 10);
  addFloat(x + 0.5, y + 0.5, '+$' + Math.floor(BUILDINGS[b.type].cost / 2), '#ffd76e');
}

// accept an item pushed into tile (x,y); returns true if consumed
// fromDir = direction the item was travelling when it entered (for corner rendering)
function acceptItem(x, y, itemType, fromDir) {
  const b = state.buildings.get(idx(x, y));
  if (!b) return false;
  if (b.type === 'belt') {
    if (b.item) return false;
    b.item = { type: itemType, prog: 0, from: fromDir != null ? fromDir : b.dir };
    return true;
  }
  if (b.type === 'splitter' || b.type === 'merger') {
    if (b.q.length >= qCap()) return false;
    b.q.push(itemType);
    return true;
  }
  if (b.type === 'storage') {
    if (b.q.length >= storageCap()) return false;
    b.q.push(itemType);
    return true;
  }
  if (b.type === 'depot') { sellItem(itemType, x, y); return true; }
  const def = BUILDINGS[b.type];
  if (def.recipe && def.recipe.in[itemType] != null) {
    const cap = def.recipe.in[itemType] * 3;
    const have = b.inputs[itemType] || 0;
    if (have >= cap) return false;
    b.inputs[itemType] = have + 1;
    return true;
  }
  return false;
}

// capacity-tech helpers
const qCap = () => state.researched.capacity ? 6 : 3;
const storageCap = () => state.researched.capacity ? 16 : 8;
const hutCap = () => state.researched.capacity ? 10 : 5;

function sellItem(type, x, y) {
  const it = ITEMS[type];
  const price = Math.round(it.price * (state.researched.market ? 1.25 : 1));
  state.money += price;
  state.rp += it.rp;
  state.sold++;
  state.soldBy[type] = (state.soldBy[type] || 0) + 1;
  addFloat(x + 0.5, y + 0.2, `+$${price}`, '#ffd76e');
  addFloat(x + 0.5, y - 0.35, `+${it.rp}🔬`, '#9fe0ff');
  sound('sell');
  checkMilestones();
}

function checkMilestones() {
  while (state.msClaimed < MILESTONES.length) {
    const m = MILESTONES[state.msClaimed];
    if ((state.soldBy[m.item] || 0) < m.count) break;
    state.msClaimed++;
    state.money += m.money;
    state.rp += m.rp;
    sound('research');
    toast(`🎯 Milestone! Sold ${m.count} × ${ITEMS[m.item].name} — reward $${m.money}${m.rp ? ` + ${m.rp} RP` : ''}`);
    if (state.msClaimed === MILESTONES.length && !state.won) {
      state.won = true;
      showVictory();
    }
  }
  updateMilestonePanel();
}

// try to eject itemType to the tile in dir d (default: building's facing)
function tryEject(b, itemType, d) {
  if (d == null) d = b.dir;
  const [dx, dy] = DIRS[d];
  const tx = b.x + dx, ty = b.y + dy;
  if (!inMap(tx, ty)) return false;
  return acceptItem(tx, ty, itemType, d);
}

// ---------- simulation ----------
function update(dt) {
  state.time += dt;
  const beltSpeed = state.researched.belt2 ? 2.4 : 1.4;
  const chopSpeed = state.researched.axes ? 1.4 : 1.0;
  const growMult = state.researched.growth ? 1.5 : 1.0;

  // trees grow
  for (const [k, tr] of state.trees) {
    if (tr.stage < 3) {
      tr.t -= dt * growMult;
      if (tr.t <= 0) { tr.stage++; tr.t = rand(22, 42); }
    }
  }
  // stumps fade
  for (const [k, s] of state.stumps) {
    const left = s - dt;
    if (left <= 0) state.stumps.delete(k); else state.stumps.set(k, left);
  }
  // natural reseeding
  if (Math.random() < dt * 0.8 && state.trees.size > 0 && state.trees.size < 3500) {
    const keys = [...state.trees.keys()];
    const k = keys[irand(0, keys.length - 1)];
    const tr = state.trees.get(k);
    if (tr && tr.stage === 3) {
      const tx = (k % MAP_W) + irand(-2, 2), ty = Math.floor(k / MAP_W) + irand(-2, 2);
      const nk = idx(tx, ty);
      if (inMap(tx, ty) && !state.trees.has(nk) && !state.buildings.has(nk)) {
        state.trees.set(nk, { stage: 0, t: rand(22, 42), claimed: false });
      }
    }
  }

  // workers
  for (const w of state.workers) {
    const speed = (state.researched.axes ? 3.1 : 2.2);
    if (w.st === 'idle') {
      w.searchT -= dt;
      if (w.searchT <= 0) {
        w.searchT = 0.6;
        if (w.hut.buffer < hutCap()) {
          const t = findTree(w.hut.x, w.hut.y);
          if (t >= 0) {
            state.trees.get(t).claimed = true;
            w.tree = t; w.st = 'toTree';
            w.tx = (t % MAP_W) + 0.5; w.ty = Math.floor(t / MAP_W) + 0.5;
          }
        }
      }
    } else if (w.st === 'toTree') {
      if (!state.trees.has(w.tree)) { w.st = 'idle'; w.tree = -1; continue; }
      if (walkTo(w, w.tx, w.ty, speed, dt)) { w.st = 'chop'; w.chopT = 2.6 / chopSpeed; w.swing = 0; }
    } else if (w.st === 'chop') {
      const tr = state.trees.get(w.tree);
      if (!tr) { w.st = 'idle'; w.tree = -1; continue; }
      w.chopT -= dt; w.swing += dt;
      if (w.swing >= 0.55) {
        w.swing = 0; sound('chop');
        puff(w.tx, w.ty, '#caa66a', 4);
      }
      if (w.chopT <= 0) {
        state.trees.delete(w.tree);
        state.stumps.set(w.tree, 25);
        puff(w.tx, w.ty - 0.3, '#7fb069', 14);
        sound('fall');
        w.tree = -1; w.st = 'return';
        w.tx = w.hut.x + 0.5; w.ty = w.hut.y + 0.5;
      }
    } else if (w.st === 'return') {
      if (walkTo(w, w.tx, w.ty, speed * 0.85, dt)) {
        w.hut.buffer = Math.min(hutCap(), w.hut.buffer + 1);
        w.st = 'idle'; w.searchT = 0.2;
      }
    }
  }

  // huts eject logs
  for (const b of state.buildings.values()) {
    if (b.type === 'hut' && b.buffer > 0) {
      b.ejectT -= dt;
      if (b.ejectT <= 0) {
        if (tryEject(b, 'log')) b.buffer--;
        b.ejectT = 0.45;
      }
    }
  }

  // foresters plant
  for (const b of state.buildings.values()) {
    if (b.type !== 'forester') continue;
    b.plantT -= dt;
    if (b.plantT <= 0) {
      b.plantT = 6;
      for (let tries = 0; tries < 12; tries++) {
        const tx = b.x + irand(-FORESTER_RADIUS, FORESTER_RADIUS);
        const ty = b.y + irand(-FORESTER_RADIUS, FORESTER_RADIUS);
        if (!inMap(tx, ty) || dist(tx, ty, b.x, b.y) > FORESTER_RADIUS) continue;
        const k = idx(tx, ty);
        if (state.trees.has(k) || state.buildings.has(k)) continue;
        state.trees.set(k, { stage: 0, t: rand(22, 42), claimed: false });
        state.stumps.delete(k);
        puff(tx + 0.5, ty + 0.5, '#8fd17a', 5);
        break;
      }
    }
  }

  // machines craft + eject
  for (const b of state.buildings.values()) {
    const def = BUILDINGS[b.type];
    if (!def.recipe) continue;
    const r = def.recipe;
    if (b.timer < 0) {
      let ok = b.outQ.length < 4;
      for (const k in r.in) if ((b.inputs[k] || 0) < r.in[k]) ok = false;
      if (ok) {
        for (const k in r.in) b.inputs[k] -= r.in[k];
        b.timer = r.time;
      }
    } else {
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = -1;
        for (const k in r.out) for (let i = 0; i < r.out[k]; i++) b.outQ.push(k);
      }
    }
    if (b.outQ.length > 0) {
      b.ejectT -= dt;
      if (b.ejectT <= 0) {
        if (tryEject(b, b.outQ[0])) b.outQ.shift();
        b.ejectT = 0.35;
      }
    }
  }

  // splitters alternate outputs left/right; storage passes items forward
  for (const b of state.buildings.values()) {
    if (b.type === 'splitter' && b.q.length > 0) {
      b.ejectT -= dt;
      if (b.ejectT <= 0) {
        const left = (b.dir + 3) % 4, right = (b.dir + 1) % 4;
        const first = b.flip ? right : left, second = b.flip ? left : right;
        if (tryEject(b, b.q[0], first)) { b.q.shift(); b.flip ^= 1; }
        else if (tryEject(b, b.q[0], second)) { b.q.shift(); }
        b.ejectT = 0.3;
      }
    } else if (b.type === 'merger' && b.q.length > 0) {
      b.ejectT -= dt;
      if (b.ejectT <= 0) {
        if (tryEject(b, b.q[0])) b.q.shift();
        b.ejectT = 0.25;
      }
    } else if (b.type === 'storage' && b.q.length > 0) {
      b.ejectT -= dt;
      if (b.ejectT <= 0) {
        if (tryEject(b, b.q[0])) b.q.shift();
        b.ejectT = 0.3;
      }
    }
  }

  // belts — iterate in stable order; move items, transfer at end of tile
  for (const b of state.buildings.values()) {
    if (b.type !== 'belt' || !b.item) continue;
    b.item.prog += dt * beltSpeed;
    if (b.item.prog >= 1) {
      const [dx, dy] = DIRS[b.dir];
      if (acceptItem(b.x + dx, b.y + dy, b.item.type, b.dir)) b.item = null;
      else b.item.prog = 1;
    }
  }

  // cloud shadows drift east
  for (const cl of clouds) {
    cl.x += cl.vx * dt;
    if (cl.x > MAP_W * TILE + 250) cl.x = -250;
  }

  // particles & floats
  state.particles = state.particles.filter(p => {
    p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 3.5 * dt;
    return p.t > 0;
  });
  state.floats = state.floats.filter(f => { f.t -= dt; f.y -= dt * 0.8; return f.t > 0; });
}

function walkTo(w, tx, ty, speed, dt) {
  const dx = tx - w.x, dy = ty - w.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.07) return true;
  const step = Math.min(d, speed * dt);
  w.x += dx / d * step; w.y += dy / d * step;
  return false;
}

function findTree(hx, hy) {
  let best = -1, bd = Infinity;
  for (const [k, tr] of state.trees) {
    if (tr.stage < 3 || tr.claimed) continue;
    const tx = k % MAP_W, ty = Math.floor(k / MAP_W);
    const d = dist(tx, ty, hx, hy);
    if (d <= HUT_RADIUS && d < bd) { bd = d; best = k; }
  }
  return best;
}

// ---------- ambience ----------
const clouds = [];
for (let i = 0; i < 7; i++) {
  clouds.push({
    x: rand(-200, MAP_W * TILE + 200), y: rand(0, MAP_H * TILE),
    s: rand(70, 150), vx: rand(7, 16),
  });
}
// 0 at noon-bright, 1 at deepest night; full cycle every 4 minutes
const nightAmount = () => (1 - Math.cos((state.time % 240) / 240 * Math.PI * 2)) / 2;

// ---------- effects ----------
function puff(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: rand(-1.6, 1.6), vy: rand(-2.6, -0.4),
      t: rand(0.3, 0.7), color, size: rand(2, 4.5),
    });
  }
}
function addFloat(x, y, txt, color) {
  state.floats.push({ x, y, txt, color, t: 1.4 });
}
function flashStat(id) {
  const el = document.getElementById(id);
  el.style.transition = 'none'; el.style.background = 'rgba(160,40,30,0.92)';
  setTimeout(() => { el.style.transition = 'background .5s'; el.style.background = ''; }, 60);
}

// ---------- canvas & camera ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

let terrainCanvas = null;
function buildTerrain() {
  terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = MAP_W * TILE; terrainCanvas.height = MAP_H * TILE;
  const t = terrainCanvas.getContext('2d');
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const n = hashNoise(x, y);
      // soft sunlit-meadow patches blended over the base green
      const meadow = clamp((smoothNoise(x + 31, y + 57, 9) - 0.55) * 2.2, 0, 1);
      const r = Math.round(52 + n * 14 + meadow * 26);
      const g = Math.round(96 + n * 26 + meadow * 18);
      const bl = Math.round(46 + n * 12 - meadow * 8);
      t.fillStyle = `rgb(${r},${g},${bl})`;
      t.fillRect(x * TILE, y * TILE, TILE, TILE);
      // speckles
      const n2 = hashNoise(x * 7 + 3, y * 5 + 1);
      const n3 = hashNoise(x * 13 + 5, y * 11 + 7);
      if (n2 > 0.82) {
        t.fillStyle = 'rgba(255,255,255,0.10)';
        t.beginPath(); t.arc(x * TILE + n2 * 28, y * TILE + n * 28, 1.6, 0, 7); t.fill();
      }
      if (n2 < 0.06) { // tiny flowers
        const fx = x * TILE + 6 + n * 20, fy = y * TILE + 6 + n2 * 300 % 20;
        t.fillStyle = ['#e8c95a', '#e87a9a', '#9ad1e8'][Math.floor(n * 3)];
        t.beginPath(); t.arc(fx, fy, 2.2, 0, 7); t.fill();
        t.fillStyle = '#f7efc9'; t.beginPath(); t.arc(fx, fy, 0.9, 0, 7); t.fill();
      }
      if (n3 > 0.9) { // grass tufts
        const gx = x * TILE + 4 + n * 22, gy = y * TILE + 8 + n2 * 18;
        t.strokeStyle = 'rgba(36,78,40,0.55)'; t.lineWidth = 1.3; t.lineCap = 'round';
        t.beginPath();
        t.moveTo(gx, gy + 4); t.lineTo(gx - 2, gy - 2);
        t.moveTo(gx + 1, gy + 4); t.lineTo(gx + 1.5, gy - 3);
        t.moveTo(gx + 2, gy + 4); t.lineTo(gx + 4, gy - 1);
        t.stroke();
      }
      if (n3 < 0.03) { // pebbles
        const rx = x * TILE + 8 + n * 16, ry = y * TILE + 10 + n2 * 14;
        t.fillStyle = '#8b9088';
        t.beginPath(); t.ellipse(rx, ry, 3.2, 2.4, n * 3, 0, 7); t.fill();
        t.fillStyle = 'rgba(255,255,255,0.25)';
        t.beginPath(); t.ellipse(rx - 0.8, ry - 0.8, 1.4, 1, n * 3, 0, 7); t.fill();
      }
    }
  }
  // map border
  t.strokeStyle = 'rgba(30,40,25,0.8)'; t.lineWidth = 4;
  t.strokeRect(2, 2, MAP_W * TILE - 4, MAP_H * TILE - 4);
}

function clampCam() {
  const c = state.cam;
  const vw = canvas.width / c.z, vh = canvas.height / c.z;
  c.x = clamp(c.x, -TILE * 4, MAP_W * TILE - vw + TILE * 4);
  c.y = clamp(c.y, -TILE * 4, MAP_H * TILE - vh + TILE * 4);
}
const screenToWorld = (sx, sy) => ({ x: sx / state.cam.z + state.cam.x, y: sy / state.cam.z + state.cam.y });
const screenToTile = (sx, sy) => {
  const w = screenToWorld(sx, sy);
  return { x: Math.floor(w.x / TILE), y: Math.floor(w.y / TILE) };
};

// ---------- drawing ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawTree(c, px, py, stage, k) {
  const wob = Math.sin(state.time * 1.3 + (k % 17)) * 0.8;
  const cx = px + TILE / 2;
  if (stage === 0) { // sapling
    c.strokeStyle = '#6b4a26'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx, py + 26); c.lineTo(cx + wob * 0.5, py + 18); c.stroke();
    c.fillStyle = '#7fc46a';
    c.beginPath(); c.arc(cx + wob * 0.5, py + 16, 4.5, 0, 7); c.fill();
    return;
  }
  const s = [0, 0.55, 0.8, 1][stage];
  const trunkH = 12 * s + 4, canopyR = 11 * s + 3;
  // soft ground shadow
  c.fillStyle = 'rgba(0,0,0,0.16)';
  c.beginPath(); c.ellipse(cx + 2, py + 28, canopyR * 0.9, canopyR * 0.34, 0, 0, 7); c.fill();
  c.fillStyle = '#6b4a26';
  c.fillRect(cx - 2.5 * s - 1, py + 28 - trunkH, 5 * s + 2, trunkH);
  const greens = stage === 3 ? ['#2e6b3e', '#3d8a4e', '#54a85e'] : ['#3d7a4a', '#54995e', '#6fb573'];
  const baseY = py + 28 - trunkH;
  c.fillStyle = greens[0];
  c.beginPath(); c.arc(cx + wob, baseY - canopyR * 0.4, canopyR, 0, 7); c.fill();
  c.fillStyle = greens[1];
  c.beginPath(); c.arc(cx - canopyR * 0.45 + wob, baseY - canopyR * 0.75, canopyR * 0.72, 0, 7); c.fill();
  c.fillStyle = greens[2];
  c.beginPath(); c.arc(cx + canopyR * 0.35 + wob, baseY - canopyR * 0.95, canopyR * 0.6, 0, 7); c.fill();
}

function drawStump(c, px, py) {
  c.fillStyle = '#7a5a32';
  c.beginPath(); c.ellipse(px + 16, py + 22, 6, 4, 0, 0, 7); c.fill();
  c.fillStyle = '#caa66a';
  c.beginPath(); c.ellipse(px + 16, py + 20.5, 5, 3.2, 0, 0, 7); c.fill();
}

function drawItemIcon(c, type, x, y, sz) {
  c.save(); c.translate(x, y);
  switch (type) {
    case 'log':
      c.fillStyle = '#8b5a2b'; rr(c, -sz * 0.7, -sz * 0.32, sz * 1.4, sz * 0.64, sz * 0.3); c.fill();
      c.fillStyle = '#d9b07a'; c.beginPath(); c.ellipse(sz * 0.62, 0, sz * 0.18, sz * 0.3, 0, 0, 7); c.fill();
      break;
    case 'plank':
      c.fillStyle = '#d9a05b'; rr(c, -sz * 0.7, -sz * 0.22, sz * 1.4, sz * 0.44, 2); c.fill();
      c.strokeStyle = '#b07c3e'; c.lineWidth = 1; c.beginPath(); c.moveTo(-sz * 0.5, 0); c.lineTo(sz * 0.5, 0); c.stroke();
      break;
    case 'beam':
      c.fillStyle = '#a06a33'; rr(c, -sz * 0.75, -sz * 0.3, sz * 1.5, sz * 0.28, 2); c.fill();
      rr(c, -sz * 0.75, sz * 0.05, sz * 1.5, sz * 0.28, 2); c.fill();
      break;
    case 'furniture':
      c.fillStyle = '#c27c4e';
      c.fillRect(-sz * 0.4, -sz * 0.55, sz * 0.16, sz * 1.05);
      c.fillRect(-sz * 0.4, -0.05 * sz, sz * 0.8, sz * 0.16);
      c.fillRect(-sz * 0.4, 0.3 * sz, sz * 0.12, sz * 0.3);
      c.fillRect(0.28 * sz, 0.3 * sz, sz * 0.12, sz * 0.3);
      break;
    case 'barrel':
      c.fillStyle = '#9c6b3c'; c.beginPath(); c.ellipse(0, 0, sz * 0.45, sz * 0.58, 0, 0, 7); c.fill();
      c.strokeStyle = '#5a431f'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(-sz * 0.44, -sz * 0.2); c.lineTo(sz * 0.44, -sz * 0.2); c.moveTo(-sz * 0.44, sz * 0.2); c.lineTo(sz * 0.44, sz * 0.2); c.stroke();
      break;
    case 'paper':
      c.fillStyle = '#f1ead8'; rr(c, -sz * 0.38, -sz * 0.5, sz * 0.76, sz, 2); c.fill();
      c.strokeStyle = '#b8ad8e'; c.lineWidth = 1;
      c.beginPath();
      for (let i = -1; i <= 1; i++) { c.moveTo(-sz * 0.24, i * sz * 0.2); c.lineTo(sz * 0.24, i * sz * 0.2); }
      c.stroke();
      break;
    case 'luxury':
      c.fillStyle = '#e0b04e'; rr(c, -sz * 0.6, -sz * 0.25, sz * 1.2, sz * 0.62, sz * 0.2); c.fill();
      c.fillStyle = '#b5413a'; rr(c, -sz * 0.52, -sz * 0.4, sz * 1.04, sz * 0.42, sz * 0.18); c.fill();
      break;
  }
  c.restore();
}

function drawDirArrow(c, b, px, py) {
  const [dx, dy] = DIRS[b.dir];
  c.save();
  c.translate(px + TILE / 2 + dx * 12, py + TILE / 2 + dy * 12);
  c.rotate(Math.atan2(dy, dx));
  c.fillStyle = 'rgba(255,235,160,0.95)';
  c.beginPath(); c.moveTo(4, 0); c.lineTo(-3, -4); c.lineTo(-3, 4); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,40,10,0.7)'; c.lineWidth = 1; c.stroke();
  c.restore();
}

// direction an item flows in from, if a neighbor feeds this tile from a bend
function beltIncomingDir(b) {
  for (let d = 0; d < 4; d++) {
    if (d === b.dir) continue;
    const nb = state.buildings.get(idx(b.x - DIRS[d][0], b.y - DIRS[d][1]));
    if (!nb) continue;
    if (nb.type === 'splitter') {
      if (d === (nb.dir + 1) % 4 || d === (nb.dir + 3) % 4) return d;
    } else if (nb.type !== 'depot' && nb.type !== 'forester' && nb.dir === d) {
      return d;
    }
  }
  return b.dir;
}

function drawBuilding(c, b, px, py, ghost) {
  const t = b.type;
  if (t === 'belt') {
    c.fillStyle = '#5a5a64'; rr(c, px + 2, py + 2, TILE - 4, TILE - 4, 5); c.fill();
    c.fillStyle = '#3e3e46'; rr(c, px + 5, py + 5, TILE - 10, TILE - 10, 4); c.fill();
    const inDir = ghost ? b.dir : beltIncomingDir(b);
    const speed = state.researched.belt2 ? 50 : 30;
    c.strokeStyle = ghost ? 'rgba(255,230,120,.8)' : '#d8c264'; c.lineCap = 'round';
    if (inDir !== b.dir) {
      // corner: animated dashed curve from entry edge through center to exit edge
      const cx = px + TILE / 2, cy = py + TILE / 2;
      c.lineWidth = 3;
      c.setLineDash([4, 6]);
      c.lineDashOffset = -((state.time * speed) % 10);
      c.beginPath();
      c.moveTo(cx - DIRS[inDir][0] * 13, cy - DIRS[inDir][1] * 13);
      c.quadraticCurveTo(cx, cy, cx + DIRS[b.dir][0] * 13, cy + DIRS[b.dir][1] * 13);
      c.stroke();
      c.setLineDash([]);
      drawDirArrow(c, b, px, py);
      return;
    }
    // straight: side rails + animated chevrons
    const [dx, dy] = DIRS[b.dir];
    const off = (state.time * speed) % 12;
    c.save();
    c.translate(px + TILE / 2, py + TILE / 2);
    c.rotate(Math.atan2(dy, dx));
    c.strokeStyle = '#2c2c32'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-13, -9.5); c.lineTo(13, -9.5);
    c.moveTo(-13, 9.5); c.lineTo(13, 9.5);
    c.stroke();
    c.strokeStyle = ghost ? 'rgba(255,230,120,.8)' : '#d8c264';
    c.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      const ax = i * 12 + off - 6;
      if (ax < -13 || ax > 13) continue;
      c.beginPath(); c.moveTo(ax - 3, -5); c.lineTo(ax + 2, 0); c.lineTo(ax - 3, 5); c.stroke();
    }
    c.restore();
    return;
  }
  if (t === 'splitter') {
    c.fillStyle = '#5a5a64'; rr(c, px + 2, py + 2, TILE - 4, TILE - 4, 5); c.fill();
    c.fillStyle = '#46464e'; rr(c, px + 5, py + 5, TILE - 10, TILE - 10, 4); c.fill();
    // center hub
    c.fillStyle = '#d8c264';
    c.beginPath(); c.arc(px + 16, py + 16, 4.5, 0, 7); c.fill();
    // arrows out both sides
    const saved = b.dir;
    for (const d of [(b.dir + 1) % 4, (b.dir + 3) % 4]) {
      b.dir = d; drawDirArrow(c, b, px, py);
    }
    b.dir = saved;
    // queued item shown on the hub
    if (b.q && b.q.length > 0) drawItemIcon(c, b.q[0], px + 16, py + 14, 6);
    return;
  }
  if (t === 'merger') {
    c.fillStyle = '#5a5a64'; rr(c, px + 2, py + 2, TILE - 4, TILE - 4, 5); c.fill();
    c.fillStyle = '#46464e'; rr(c, px + 5, py + 5, TILE - 10, TILE - 10, 4); c.fill();
    // center hub
    c.fillStyle = '#7ac4d8';
    c.beginPath(); c.arc(px + 16, py + 16, 4.5, 0, 7); c.fill();
    // small inward arrows on the three non-output sides
    for (let d = 0; d < 4; d++) {
      if (d === b.dir) continue;
      const [ex, ey] = DIRS[d];
      c.save();
      c.translate(px + 16 + ex * 11, py + 16 + ey * 11);
      c.rotate(Math.atan2(-ey, -ex));
      c.fillStyle = 'rgba(160,220,235,0.9)';
      c.beginPath(); c.moveTo(4, 0); c.lineTo(-3, -4); c.lineTo(-3, 4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,40,50,0.7)'; c.lineWidth = 1; c.stroke();
      c.restore();
    }
    drawDirArrow(c, b, px, py);
    // queued item shown on the hub
    if (b.q && b.q.length > 0) drawItemIcon(c, b.q[0], px + 16, py + 14, 6);
    return;
  }
  const colors = {
    hut: ['#9c6b3c', '#7a5028', '#b5413a'],
    sawmill: ['#b08252', '#8a5f33', '#6e6e78'],
    depot: ['#7a6a4a', '#5c4e33', '#d8c264'],
    beamsaw: ['#a3744a', '#7d5630', '#8a8a96'],
    workshop: ['#8f6a48', '#6d4e30', '#4a7ab5'],
    papermill: ['#b0a584', '#8a8062', '#f1ead8'],
    cooperage: ['#96623a', '#714822', '#caa66a'],
    finishing: ['#a3744a', '#7d5630', '#e0b04e'],
    forester: ['#7a915a', '#5c7040', '#8fd17a'],
    storage: ['#a8895a', '#7d6038', '#d8c264'],
  }[t] || ['#888', '#666', '#aaa'];

  if (t === 'storage') {
    // open crate instead of a house
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.beginPath(); c.ellipse(px + 16, py + 27, 13, 5, 0, 0, 7); c.fill();
    c.fillStyle = colors[1]; rr(c, px + 5, py + 9, 22, 19, 3); c.fill();
    c.fillStyle = colors[0]; rr(c, px + 7, py + 11, 18, 15, 2); c.fill();
    c.strokeStyle = colors[1]; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px + 7, py + 18.5); c.lineTo(px + 25, py + 18.5);
    c.moveTo(px + 16, py + 11); c.lineTo(px + 16, py + 26); c.stroke();
    if (b.q && b.q.length > 0) drawItemIcon(c, b.q[b.q.length - 1], px + 16, py + 13, 6);
    // fill bar
    c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, px + 5, py + 29, 22, 3, 1.5); c.fill();
    c.fillStyle = '#d8c264'; rr(c, px + 5, py + 29, 22 * (b.q ? Math.min(1, b.q.length / storageCap()) : 0), 3, 1.5); c.fill();
    drawDirArrow(c, b, px, py);
    return;
  }

  // base + walls + roof
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath(); c.ellipse(px + 16, py + 27, 13, 5, 0, 0, 7); c.fill();
  c.fillStyle = colors[0]; rr(c, px + 4, py + 10, 24, 18, 3); c.fill();
  c.fillStyle = colors[1];
  c.beginPath(); c.moveTo(px + 2, py + 12); c.lineTo(px + 16, py + 2); c.lineTo(px + 30, py + 12); c.closePath(); c.fill();
  // door
  c.fillStyle = '#4a3315'; rr(c, px + 13, py + 19, 6, 9, 2); c.fill();
  // accent per type
  c.fillStyle = colors[2];
  if (t === 'sawmill' || t === 'beamsaw') {
    c.beginPath(); c.arc(px + 24, py + 14, 5, 0, 7); c.fill();
    c.save(); c.translate(px + 24, py + 14); c.rotate(state.time * (busy(b) ? 6 : 0.4));
    c.strokeStyle = '#dcdce4'; c.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(5.5, 0); c.stroke(); }
    c.restore();
  } else if (t === 'depot') {
    rr(c, px + 20, py + 13, 8, 6, 1); c.fill();
    c.fillStyle = '#b5934a'; rr(c, px + 21.5, py + 14.5, 5, 3, 1); c.fill();
  } else if (t === 'hut') {
    // crossed axes sign
    c.save(); c.translate(px + 9, py + 14);
    c.strokeStyle = '#e8e0d0'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-3, -3); c.lineTo(3, 3); c.moveTo(3, -3); c.lineTo(-3, 3); c.stroke();
    c.restore();
  } else if (t === 'forester') {
    c.fillStyle = '#8fd17a'; c.beginPath(); c.arc(px + 24, py + 14, 4, 0, 7); c.fill();
    c.strokeStyle = '#5c7040'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(px + 24, py + 18); c.lineTo(px + 24, py + 13); c.stroke();
  } else if (t === 'workshop') {
    c.save(); c.translate(px + 24, py + 14); c.rotate(busy(b) ? Math.sin(state.time * 9) * 0.5 : 0.3);
    c.fillStyle = '#8a6a3a'; c.fillRect(-1, -1, 2, 7);
    c.fillStyle = '#9a9aa6'; rr(c, -4, -5, 8, 4, 1); c.fill();
    c.restore();
  } else if (t === 'papermill') {
    rr(c, px + 20, py + 11, 7, 8, 1); c.fill();
  } else if (t === 'cooperage') {
    c.beginPath(); c.ellipse(px + 24, py + 15, 3.6, 4.6, 0, 0, 7); c.fill();
  } else if (t === 'finishing') {
    c.fillStyle = '#e0b04e';
    c.beginPath(); c.moveTo(px + 24, py + 9); c.lineTo(px + 26, py + 13); c.lineTo(px + 30, py + 13.5); c.lineTo(px + 27, py + 16.5); c.lineTo(px + 28, py + 20); c.lineTo(px + 24, py + 18); c.lineTo(px + 20, py + 20); c.lineTo(px + 21, py + 16.5); c.lineTo(px + 18, py + 13.5); c.lineTo(px + 22, py + 13); c.closePath(); c.fill();
  }
  // working smoke
  if (busy(b) && Math.random() < 0.12) {
    state.particles.push({ x: b.x + 0.55, y: b.y + 0.1, vx: rand(-0.2, 0.3), vy: rand(-1.2, -0.6), t: rand(0.5, 1.1), color: 'rgba(230,230,230,0.7)', size: rand(2.5, 4) });
  }
  if (t !== 'depot' && t !== 'forester') drawDirArrow(c, b, px, py);
  // progress bar for machines
  const def = BUILDINGS[t];
  if (def.recipe && b.timer >= 0) {
    const p = 1 - b.timer / def.recipe.time;
    c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, px + 5, py + 29, 22, 3, 1.5); c.fill();
    c.fillStyle = '#8fd17a'; rr(c, px + 5, py + 29, 22 * p, 3, 1.5); c.fill();
  }
  // hut buffer pips (wraps to a second row with Bigger Buffers)
  if (t === 'hut' && b.buffer > 0) {
    for (let i = 0; i < b.buffer; i++) {
      drawItemIcon(c, 'log', px + 6 + (i % 5) * 5, py + 31 + Math.floor(i / 5) * 4, 4);
    }
  }
}
const busy = (b) => (b.timer !== undefined && b.timer >= 0);

function drawWorker(c, w) {
  const px = w.x * TILE, py = w.y * TILE;
  const walking = (w.st === 'toTree' || w.st === 'return');
  const bob = walking ? Math.abs(Math.sin(state.time * 9)) * 2 : 0;
  c.save();
  c.translate(px, py - bob);
  // shadow
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.ellipse(0, 3 + bob, 5, 2.2, 0, 0, 7); c.fill();
  // body
  c.fillStyle = '#b5413a'; rr(c, -4, -8, 8, 9, 3); c.fill();
  c.fillStyle = '#3a5a8a'; c.fillRect(-4, -1, 8, 4);
  // head
  c.fillStyle = '#e8b88a'; c.beginPath(); c.arc(0, -11, 4, 0, 7); c.fill();
  c.fillStyle = '#d8a23a'; c.beginPath(); c.arc(0, -12.5, 4, Math.PI, 0); c.fill();
  c.fillRect(-5, -12.5, 10, 1.6);
  // axe (swings while chopping)
  if (w.st === 'chop') {
    const a = Math.sin((0.55 - w.swing) / 0.55 * Math.PI) * 1.6 - 0.6;
    c.save(); c.translate(4, -6); c.rotate(a);
    c.strokeStyle = '#7a5a32'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(8, -4); c.stroke();
    c.fillStyle = '#b8b8c2'; c.beginPath(); c.moveTo(8, -7); c.lineTo(12, -4); c.lineTo(8, -1); c.closePath(); c.fill();
    c.restore();
  } else {
    c.strokeStyle = '#7a5a32'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(4, -6); c.lineTo(8, -10); c.stroke();
    c.fillStyle = '#b8b8c2'; c.beginPath(); c.moveTo(7, -13); c.lineTo(11, -10); c.lineTo(7, -8); c.closePath(); c.fill();
  }
  // carried log
  if (w.st === 'return') drawItemIcon(c, 'log', -1, -16, 6);
  c.restore();
}

function draw() {
  const c = ctx, cam = state.cam;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#24432b';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.setTransform(cam.z, 0, 0, cam.z, -cam.x * cam.z, -cam.y * cam.z);
  c.imageSmoothingEnabled = true;

  // visible tile range
  const x0 = clamp(Math.floor(cam.x / TILE) - 1, 0, MAP_W), x1 = clamp(Math.ceil((cam.x + canvas.width / cam.z) / TILE) + 1, 0, MAP_W);
  const y0 = clamp(Math.floor(cam.y / TILE) - 1, 0, MAP_H), y1 = clamp(Math.ceil((cam.y + canvas.height / cam.z) / TILE) + 2, 0, MAP_H);

  c.drawImage(terrainCanvas, 0, 0);

  // stumps (ground layer)
  for (const k of state.stumps.keys()) {
    const tx = k % MAP_W, ty = Math.floor(k / MAP_W);
    if (tx < x0 || tx > x1 || ty < y0 || ty > y1) continue;
    drawStump(c, tx * TILE, ty * TILE);
  }

  // belts, splitters & mergers first (flat)
  for (const b of state.buildings.values()) {
    if (b.type !== 'belt' && b.type !== 'splitter' && b.type !== 'merger') continue;
    if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue;
    drawBuilding(c, b, b.x * TILE, b.y * TILE, false);
    if (b.type === 'belt' && b.item) {
      // two-segment path: enter along `from`, exit along belt dir
      const seg = b.item.prog < 0.5 ? DIRS[b.item.from != null ? b.item.from : b.dir] : DIRS[b.dir];
      const ox = (b.item.prog - 0.5) * TILE;
      drawItemIcon(c, b.item.type, b.x * TILE + TILE / 2 + seg[0] * ox, b.y * TILE + TILE / 2 + seg[1] * ox - 3, 7);
    }
  }

  // y-sorted: trees, tall buildings, workers
  const drawables = [];
  for (const [k, tr] of state.trees) {
    const tx = k % MAP_W, ty = Math.floor(k / MAP_W);
    if (tx < x0 || tx > x1 || ty < y0 || ty > y1) continue;
    drawables.push({ y: ty * TILE + 28, f: () => drawTree(c, tx * TILE, ty * TILE, tr.stage, k) });
  }
  for (const b of state.buildings.values()) {
    if (b.type === 'belt' || b.type === 'splitter' || b.type === 'merger') continue;
    if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue;
    drawables.push({ y: b.y * TILE + 28, f: () => drawBuilding(c, b, b.x * TILE, b.y * TILE, false) });
  }
  for (const w of state.workers) {
    drawables.push({ y: w.y * TILE + 4, f: () => drawWorker(c, w) });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.f();

  // drifting cloud shadows
  for (const cl of clouds) {
    c.fillStyle = 'rgba(14,24,16,0.09)';
    c.beginPath();
    c.ellipse(cl.x, cl.y, cl.s, cl.s * 0.42, 0, 0, 7);
    c.ellipse(cl.x - cl.s * 0.55, cl.y + cl.s * 0.12, cl.s * 0.55, cl.s * 0.26, 0, 0, 7);
    c.ellipse(cl.x + cl.s * 0.5, cl.y + cl.s * 0.1, cl.s * 0.6, cl.s * 0.28, 0, 0, 7);
    c.fill();
  }

  // hover highlight (when not building)
  if (!state.tool && mouse.onMap && !mouse.panning) {
    const { x, y } = screenToTile(mouse.sx, mouse.sy);
    if (inMap(x, y) && (state.buildings.has(idx(x, y)) || state.trees.has(idx(x, y)))) {
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5;
      rr(c, x * TILE + 1.5, y * TILE + 1.5, TILE - 3, TILE - 3, 4); c.stroke();
    }
  }

  // particles
  for (const p of state.particles) {
    c.globalAlpha = clamp(p.t * 2, 0, 1);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x * TILE, p.y * TILE, p.size, 0, 7); c.fill();
  }
  c.globalAlpha = 1;

  // ghost preview
  if (state.tool && state.tool !== 'demolish' && mouse.onMap) {
    const { x, y } = screenToTile(mouse.sx, mouse.sy);
    if (inMap(x, y)) {
      const k = idx(x, y);
      const valid = !state.buildings.has(k) && !state.trees.has(k) && state.money >= BUILDINGS[state.tool].cost;
      c.globalAlpha = 0.55;
      const gb = makeBuilding(state.tool, x, y, state.toolDir);
      drawBuilding(c, gb, x * TILE, y * TILE, true);
      c.globalAlpha = 1;
      c.strokeStyle = valid ? 'rgba(140,230,120,0.9)' : 'rgba(230,90,70,0.9)';
      c.lineWidth = 2;
      rr(c, x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2, 4); c.stroke();
      // radius rings
      const ringR = state.tool === 'hut' ? HUT_RADIUS : state.tool === 'forester' ? FORESTER_RADIUS : 0;
      if (ringR) {
        c.strokeStyle = 'rgba(255,240,170,0.5)'; c.lineWidth = 1.5;
        c.setLineDash([6, 5]);
        c.beginPath(); c.arc(x * TILE + 16, y * TILE + 16, ringR * TILE, 0, 7); c.stroke();
        c.setLineDash([]);
      }
    }
  }
  if (state.tool === 'demolish' && mouse.onMap) {
    const { x, y } = screenToTile(mouse.sx, mouse.sy);
    if (inMap(x, y)) {
      c.strokeStyle = 'rgba(230,90,70,0.95)'; c.lineWidth = 2.5;
      rr(c, x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2, 4); c.stroke();
    }
  }

  // floating texts
  c.font = 'bold 13px "Segoe UI", sans-serif';
  c.textAlign = 'center';
  for (const f of state.floats) {
    c.globalAlpha = clamp(f.t, 0, 1);
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillText(f.txt, f.x * TILE + 1, f.y * TILE + 1);
    c.fillStyle = f.color;
    c.fillText(f.txt, f.x * TILE, f.y * TILE);
  }
  c.globalAlpha = 1;

  // day/night tint over everything (subtle — never truly dark)
  c.setTransform(1, 0, 0, 1, 0, 0);
  const dark = nightAmount();
  const dusk = dark * (1 - dark) * 4; // peaks at dawn/dusk
  if (dusk > 0.04) {
    c.fillStyle = `rgba(255,150,70,${(dusk * 0.07).toFixed(3)})`;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (dark > 0.03) {
    c.fillStyle = `rgba(16,24,58,${(dark * 0.26).toFixed(3)})`;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
}

// ---------- input ----------
const mouse = { sx: 0, sy: 0, down: false, panning: false, lx: 0, ly: 0, onMap: true, lastPaint: -1 };
const keys = {};

canvas.addEventListener('mousedown', e => {
  mouse.sx = e.clientX; mouse.sy = e.clientY;
  if (e.button === 2 || e.button === 1 || (e.button === 0 && keys[' '])) {
    mouse.panning = true; mouse.lx = e.clientX; mouse.ly = e.clientY;
    return;
  }
  if (e.button === 0) {
    mouse.down = true;
    mouse.lastPaint = -1;
    handlePlaceAt(e.clientX, e.clientY);
  }
});
addEventListener('mouseup', e => {
  mouse.down = false; mouse.panning = false; mouse.lastPaint = -1;
});
canvas.addEventListener('mousemove', e => {
  const px = mouse.sx, pyy = mouse.sy;
  mouse.sx = e.clientX; mouse.sy = e.clientY;
  if (mouse.panning) {
    state.cam.x -= (e.clientX - mouse.lx) / state.cam.z;
    state.cam.y -= (e.clientY - mouse.ly) / state.cam.z;
    mouse.lx = e.clientX; mouse.ly = e.clientY;
    clampCam();
    return;
  }
  if (mouse.down && (state.tool === 'belt' || state.tool === 'demolish')) {
    handlePlaceAt(e.clientX, e.clientY, { from: { x: px, y: pyy } });
  }
  updateTooltip();
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const before = screenToWorld(e.clientX, e.clientY);
  state.cam.z = clamp(state.cam.z * (e.deltaY < 0 ? 1.12 : 0.89), 0.45, 2.4);
  const after = screenToWorld(e.clientX, e.clientY);
  state.cam.x += before.x - after.x;
  state.cam.y += before.y - after.y;
  clampCam();
}, { passive: false });

function handlePlaceAt(sx, sy, opts) {
  const { x, y } = screenToTile(sx, sy);
  if (!inMap(x, y)) return;
  const k = idx(x, y);
  if (state.tool === 'demolish') { demolish(x, y); return; }
  if (!state.tool) return;
  if (state.tool === 'belt') {
    if (k === mouse.lastPaint) return;
    // direction from drag motion: point previous belt toward this tile
    if (mouse.lastPaint >= 0) {
      const lx = mouse.lastPaint % MAP_W, ly = Math.floor(mouse.lastPaint / MAP_W);
      const ddx = x - lx, ddy = y - ly;
      if (Math.abs(ddx) + Math.abs(ddy) === 1) {
        const nd = DIRS.findIndex(d => d[0] === ddx && d[1] === ddy);
        state.toolDir = nd;
        const prev = state.buildings.get(mouse.lastPaint);
        if (prev && prev.type === 'belt') prev.dir = nd;
      }
    }
    if (placeBuilding('belt', x, y, state.toolDir)) mouse.lastPaint = k;
    else if (state.buildings.get(k)?.type === 'belt') mouse.lastPaint = k; // allow re-routing over existing
    return;
  }
  placeBuilding(state.tool, x, y, state.toolDir);
}

addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === 'r' || e.key === 'R') state.toolDir = (state.toolDir + 1) % 4;
  if (e.key === 'Escape') { setTool(null); toggleResearch(false); toggleHelp(false); }
  if (e.key === 'e' || e.key === 'E') toggleResearch();
  if (e.key === 'x' || e.key === 'X') setTool('demolish');
  if (e.key === 'h' || e.key === 'H' || e.key === '?') toggleHelp();
  if (e.key === 'p' || e.key === 'P') {
    state.paused = !state.paused;
    $('paused').classList.toggle('hidden', !state.paused);
  }
  const n = parseInt(e.key);
  if (n >= 1 && n <= 9) {
    const avail = TOOL_ORDER.filter(t => !BUILDINGS[t].tech || state.researched[BUILDINGS[t].tech]);
    if (avail[n - 1]) setTool(avail[n - 1]);
  }
});
addEventListener('keyup', e => { keys[e.key] = false; });

function camKeys(dt) {
  const sp = 520 / state.cam.z * dt;
  if (keys['w'] || keys['ArrowUp']) state.cam.y -= sp;
  if (keys['s'] || keys['ArrowDown']) state.cam.y += sp;
  if (keys['a'] || keys['ArrowLeft']) state.cam.x -= sp;
  if (keys['d'] || keys['ArrowRight']) state.cam.x += sp;
  clampCam();
}

// ---------- UI ----------
const $ = (id) => document.getElementById(id);

function setTool(t) {
  state.tool = t;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('selected', b.dataset.tool === t));
}

function buildToolbar() {
  const tb = $('toolbar');
  tb.innerHTML = '';
  for (const t of TOOL_ORDER) {
    const def = BUILDINGS[t];
    if (def.tech && !state.researched[def.tech]) continue;
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = t;
    const slot = tb.children.length + 1;
    const keyChip = slot <= 9 ? `<span class="key">${slot}</span>` : '';
    btn.innerHTML = `${keyChip}<span class="ico">${def.emoji}</span><span class="lbl">${def.name}</span><span class="cost">$${def.cost}</span>`;
    btn.title = def.desc;
    btn.onclick = () => setTool(state.tool === t ? null : t);
    tb.appendChild(btn);
  }
  const dem = document.createElement('button');
  dem.className = 'tool-btn';
  dem.dataset.tool = 'demolish';
  dem.innerHTML = `<span class="key">X</span><span class="ico">🧨</span><span class="lbl">Demolish</span><span class="cost">50% back</span>`;
  dem.title = 'Remove buildings (X). Refunds half the cost.';
  dem.onclick = () => setTool(state.tool === 'demolish' ? null : 'demolish');
  tb.appendChild(dem);
  setTool(state.tool);
}

function buildTechGrid() {
  const g = $('tech-grid');
  g.innerHTML = '';
  for (const [key, t] of Object.entries(TECHS)) {
    const owned = !!state.researched[key];
    const locked = t.requires.some(r => !state.researched[r]);
    const card = document.createElement('div');
    card.className = 'tech-card' + (owned ? ' owned' : locked ? ' locked' : '');
    const reqTxt = locked ? `<br><i>Requires: ${t.requires.filter(r => !state.researched[r]).map(r => TECHS[r].name).join(', ')}</i>` : '';
    card.innerHTML = `<h3>${t.emoji} ${t.name}</h3><p>${t.desc}${reqTxt}</p>
      <div class="tech-cost">${owned ? '✓ Researched' : t.cost + ' RP'}</div>`;
    if (!owned) {
      const btn = document.createElement('button');
      btn.textContent = locked ? 'Locked' : 'Research';
      btn.disabled = locked || state.rp < t.cost;
      btn.onclick = () => {
        if (state.rp < t.cost) return;
        state.rp -= t.cost;
        state.researched[key] = true;
        sound('research');
        buildToolbar(); buildTechGrid(); save();
      };
      card.appendChild(btn);
    }
    g.appendChild(card);
  }
  $('research-rp').textContent = `${state.rp} RP`;
}

function toggleResearch(force) {
  const m = $('research-modal');
  const show = force !== undefined ? force : m.classList.contains('hidden');
  m.classList.toggle('hidden', !show);
  if (show) buildTechGrid();
}

function toggleHelp(force) {
  const m = $('help-modal');
  const show = force !== undefined ? force : m.classList.contains('hidden');
  m.classList.toggle('hidden', !show);
}

$('btn-research').onclick = () => toggleResearch();
$('btn-close-research').onclick = () => toggleResearch(false);
$('research-modal').addEventListener('mousedown', e => { if (e.target === $('research-modal')) toggleResearch(false); });
$('btn-help').onclick = () => toggleHelp();
$('btn-close-help').onclick = () => toggleHelp(false);
$('help-modal').addEventListener('mousedown', e => { if (e.target === $('help-modal')) toggleHelp(false); });
$('btn-mute').onclick = () => {
  state.muted = !state.muted;
  $('btn-mute').textContent = state.muted ? '🔇' : '🔊';
};
$('btn-newgame').onclick = () => {
  if (confirm('Start a new game? Your current save will be erased.')) {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  }
};

function updateTooltip() {
  const tt = $('tooltip');
  if (state.tool) { tt.style.display = 'none'; return; }
  const { x, y } = screenToTile(mouse.sx, mouse.sy);
  const b = state.buildings.get(idx(x, y));
  const tr = state.trees.get(idx(x, y));
  let html = '';
  if (b) {
    const def = BUILDINGS[b.type];
    html = `<b>${def.emoji} ${def.name}</b><br>${def.desc}`;
    if (b.type === 'hut') html += `<br>Logs stored: ${b.buffer}/${hutCap()}`;
    if (def.recipe) {
      const ins = Object.entries(def.recipe.in).map(([k, n]) => `${ITEMS[k].name}: ${b.inputs[k] || 0}/${n}`).join(', ');
      html += `<br>Inputs — ${ins}<br>Output queue: ${b.outQ.length}`;
    }
    if (b.type === 'belt' && b.item) html += `<br>Carrying: ${ITEMS[b.item.type].name}`;
    if (b.type === 'splitter' || b.type === 'merger') html += `<br>Queue: ${b.q.length}/${qCap()}`;
    if (b.type === 'storage') {
      const tally = {};
      for (const q of b.q) tally[q] = (tally[q] || 0) + 1;
      const list = Object.entries(tally).map(([k, n]) => `${ITEMS[k].name} ×${n}`).join(', ');
      html += `<br>Stored: ${b.q.length}/${storageCap()}${list ? ' — ' + list : ''}`;
    }
  } else if (tr) {
    const names = ['Sapling 🌱', 'Young tree', 'Growing tree', 'Mature tree 🌲 (choppable)'];
    html = `<b>${names[tr.stage]}</b>`;
  }
  if (!html) { tt.style.display = 'none'; return; }
  tt.innerHTML = html;
  tt.style.display = 'block';
  tt.style.left = Math.min(mouse.sx + 16, innerWidth - 280) + 'px';
  tt.style.top = (mouse.sy + 16) + 'px';
}

function updateHUD() {
  $('stat-money').querySelector('span').textContent = '$' + Math.floor(state.money);
  $('stat-rp').querySelector('span').textContent = state.rp + ' RP';
  $('stat-trees').querySelector('span').textContent = state.trees.size;
  $('stat-sold').querySelector('span').textContent = state.sold;
  document.querySelectorAll('.tool-btn').forEach(b => {
    const t = b.dataset.tool;
    if (t && t !== 'demolish') b.classList.toggle('cantafford', state.money < BUILDINGS[t].cost);
  });
}

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 4500);
}

function updateMilestonePanel() {
  const el = $('milestone');
  if (state.msClaimed >= MILESTONES.length) {
    el.innerHTML = '🏆 All milestones complete! Build the forest empire of your dreams.';
    return;
  }
  const m = MILESTONES[state.msClaimed];
  const it = ITEMS[m.item];
  const have = Math.min(state.soldBy[m.item] || 0, m.count);
  el.innerHTML = `🎯 Sell ${m.count} × ${it.emoji} ${it.name} — <b>${have}/${m.count}</b>` +
    `<span class="ms-reward">Reward: $${m.money}${m.rp ? ` + ${m.rp} RP` : ''}</span>`;
}

function showVictory() {
  $('victory').classList.remove('hidden');
  // confetti burst around the visible map
  const cx = state.cam.x / TILE + canvas.width / state.cam.z / TILE / 2;
  const cy = state.cam.y / TILE + canvas.height / state.cam.z / TILE / 2;
  const colors = ['#e0b04e', '#8fd17a', '#e87a9a', '#9ad1e8', '#f1ead8'];
  for (let i = 0; i < 80; i++) {
    state.particles.push({
      x: cx + rand(-8, 8), y: cy + rand(-6, 6),
      vx: rand(-2.5, 2.5), vy: rand(-4.5, -1),
      t: rand(1, 2.2), color: colors[irand(0, 4)], size: rand(2.5, 5),
    });
  }
}
$('btn-keep-playing').onclick = () => $('victory').classList.add('hidden');

// ---------- minimap ----------
const minimap = $('minimap');
let minimapT = 0;
function drawMinimap() {
  const m = minimap.getContext('2d');
  m.fillStyle = '#3c6b44'; m.fillRect(0, 0, 160, 120);
  m.fillStyle = '#2a5232';
  for (const k of state.trees.keys()) m.fillRect((k % MAP_W) * 2, ((k / MAP_W) | 0) * 2, 2, 2);
  for (const b of state.buildings.values()) {
    m.fillStyle = b.type === 'depot' ? '#ffd76e' : (b.type === 'belt' || b.type === 'splitter' || b.type === 'merger') ? '#9a9aa6' : '#d97b4a';
    m.fillRect(b.x * 2, b.y * 2, 2, 2);
  }
  const c = state.cam;
  m.strokeStyle = 'rgba(255,255,255,0.9)'; m.lineWidth = 1;
  m.strokeRect(c.x / TILE * 2, c.y / TILE * 2, canvas.width / c.z / TILE * 2, canvas.height / c.z / TILE * 2);
}
minimap.addEventListener('mousedown', e => {
  const r = minimap.getBoundingClientRect();
  const tx = (e.clientX - r.left) / r.width * MAP_W;
  const ty = (e.clientY - r.top) / r.height * MAP_H;
  state.cam.x = tx * TILE - canvas.width / (2 * state.cam.z);
  state.cam.y = ty * TILE - canvas.height / (2 * state.cam.z);
  clampCam();
});

function updateHint() {
  const counts = {};
  for (const b of state.buildings.values()) counts[b.type] = (counts[b.type] || 0) + 1;
  let h = '';
  if (!counts.hut) h = '🪓 Build a <b>Lumberjack Hut</b> near some trees — pick it from the toolbar, click to place. Right-drag to pan, scroll to zoom.';
  else if (!counts.depot) h = '📦 Build an <b>Export Depot</b> — everything delivered there is sold for money + research points.';
  else if (!counts.belt) h = '➡️ Connect the hut\'s <b>arrow side</b> to the Depot with belts. Drag to paint them, R rotates.';
  else if (state.sold === 0) h = '⏳ Logs will flow once your worker has chopped a tree. Belts carry them to the Depot.';
  else if (Object.keys(state.researched).length === 0) h = '🔬 You\'re earning research points! Press <b>E</b> to open Research and unlock new machines.';
  else if (!counts.sawmill) h = '🪚 Route logs through a <b>Sawmill</b> first — planks sell for double.';
  else if (!state.researched.forester && state.trees.size < 250) h = '🌱 The forest is shrinking! Research the <b>Forester Hut</b> to replant trees.';
  const el = $('hint');
  if (h) { el.innerHTML = h; el.classList.remove('hidden'); }
  else el.classList.add('hidden');
}

// ---------- save / load ----------
function save() {
  try {
    const data = {
      money: state.money, rp: state.rp, researched: state.researched,
      sold: state.sold, muted: state.muted,
      soldBy: state.soldBy, msClaimed: state.msClaimed, won: state.won,
      cam: state.cam,
      trees: [...state.trees].map(([k, t]) => [k, t.stage, Math.round(t.t)]),
      buildings: [...state.buildings.values()].map(b => ({
        type: b.type, x: b.x, y: b.y, dir: b.dir,
        buffer: b.buffer, inputs: b.inputs, outQ: b.outQ, timer: b.timer,
        item: b.item, q: b.q, flip: b.flip,
      })),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) { /* storage full or unavailable */ }
}

function load() {
  let raw;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  if (!raw) return false;
  try {
    const d = JSON.parse(raw);
    state.money = d.money; state.rp = d.rp; state.researched = d.researched || {};
    state.sold = d.sold || 0; state.muted = !!d.muted;
    state.soldBy = d.soldBy || {}; state.msClaimed = d.msClaimed || 0; state.won = !!d.won;
    if (d.cam) state.cam = d.cam;
    state.trees = new Map(d.trees.map(([k, stage, t]) => [k, { stage, t: t || 30, claimed: false }]));
    state.buildings = new Map(); state.workers = [];
    for (const sb of d.buildings) {
      const b = makeBuilding(sb.type, sb.x, sb.y, sb.dir);
      if (sb.buffer != null) b.buffer = sb.buffer;
      if (sb.inputs) b.inputs = sb.inputs;
      if (sb.outQ) b.outQ = sb.outQ;
      if (sb.timer != null) b.timer = sb.timer;
      if (sb.item) b.item = sb.item;
      if (sb.q) b.q = sb.q;
      if (sb.flip != null) b.flip = sb.flip;
      state.buildings.set(idx(b.x, b.y), b);
      if (b.type === 'hut') {
        state.workers.push({ hut: b, x: b.x + 0.5, y: b.y + 0.5, st: 'idle', tx: 0, ty: 0, tree: -1, chopT: 0, searchT: rand(0, 0.5), swing: 0 });
      }
    }
    $('btn-mute').textContent = state.muted ? '🔇' : '🔊';
    return true;
  } catch (e) {
    console.warn('Save corrupted, starting fresh', e);
    return false;
  }
}

setInterval(save, 15000);
addEventListener('beforeunload', save);

// ---------- main loop ----------
let lastT = performance.now();
function frame(now) {
  let dt = (now - lastT) / 1000;
  lastT = now;
  dt = Math.min(dt, 0.1); // avoid huge steps when tab was hidden
  camKeys(dt);
  if (!state.paused) update(dt);
  draw();
  updateHUD();
  if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
    updateHint();
    updateMilestonePanel();
    drawMinimap();
  }
  requestAnimationFrame(frame);
}

// ---------- boot ----------
if (!load()) genWorld();
buildTerrain();
buildToolbar();
updateHint();
updateMilestonePanel();
drawMinimap();
requestAnimationFrame(frame);
