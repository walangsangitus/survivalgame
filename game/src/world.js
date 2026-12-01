// Wilderness Survival - world state, inventory, buildings, power, progression (authored by the agent).
// P0 implementation: gather → craft → build → survive → repair radio → evacuate.

const TILE = 40;
const WORLD_W = 30;
const WORLD_H = 20;
const DAY_LENGTH = 900; // frames
const NIGHT_LENGTH = 450; // frames

export const World = {
  width: WORLD_W * TILE,
  height: WORLD_H * TILE,
  tile: TILE,
  frame: 0,
  day: 1,
  isNight() {
    const cycle = DAY_LENGTH + NIGHT_LENGTH;
    const t = this.frame % cycle;
    return t >= DAY_LENGTH;
  },
  lightLevel() {
    const cycle = DAY_LENGTH + NIGHT_LENGTH;
    const t = this.frame % cycle;
    if (t < DAY_LENGTH) return 1.0;
    const nt = (t - DAY_LENGTH) / NIGHT_LENGTH;
    return Math.max(0.15, 1.0 - nt * 0.85);
  },
};

// ---- Inventory ----
export const Inventory = {
  capacity: 12,
  items: new Map(), // itemId -> count
  maxStack: 99,
  add(id, count = 1) {
    const cur = this.items.get(id) ?? 0;
    if (cur === 0 && this.items.size >= this.capacity) return 0; // new item, full inventory
    const space = this.maxStack - cur;
    const take = Math.min(count, space);
    this.items.set(id, cur + take);
    return take;
  },
  has(id, count = 1) {
    return (this.items.get(id) ?? 0) >= count;
  },
  remove(id, count = 1) {
    if (!this.has(id, count)) return false;
    const cur = this.items.get(id);
    const next = cur - count;
    if (next <= 0) this.items.delete(id);
    else this.items.set(id, next);
    return true;
  },
  usedSlots() {
    return this.items.size;
  },
  isFull() {
    return this.items.size >= this.capacity;
  },
  count(id) {
    return this.items.get(id) ?? 0;
  },
};

// ---- Hotbar ----
export const Hotbar = {
  slots: 4,
  selected: 0,
  items: [null, null, null, null], // itemId or 'build:campfire' etc.
  set(slot, id) {
    if (slot >= 0 && slot < this.slots) this.items[slot] = id;
  },
  get(slot) {
    return slot >= 0 && slot < this.slots ? this.items[slot] : null;
  },
};

// ---- Player ----
export const Player = {
  x: WORLD_W * TILE / 2,
  y: WORLD_H * TILE / 2,
  vx: 0,
  vy: 0,
  speed: 2.6,
  sprintSpeed: 4.2,
  radius: 10,
  health: 100,
  maxHealth: 100,
  hunger: 100,
  thirst: 100,
  stamina: 100,
  maxStamina: 100,
  hungerDecay: 0.05,
  thirstDecay: 0.07,
  invincible: 0,
  sprinting: false,
  selectedTool: null, // 'torch' | 'spear' | null
  anim: 0,          // animation frame (walk/idle)
  walkFrame: 0,     // current walk phase
  lastVx: 0,        // last movement x for facing
  lastVy: 0,        // last movement y for facing
  damageFlash: 0,   // frames remaining of damage flash
};

export const Entities = [];
export const Trees = []; // { x, y, hp }
export const Stones = []; // { x, y }
export const FiberPlants = []; // { x, y, hp }
export const FoodPlants = []; // { x, y, ripe, rawFood }
export const WaterPools = []; // { x, y, w, h }
export const Animals = []; // { kind: 'wolf'|'deer', x, y, vx, vy, hp, aggro }
export const Buildings = []; // { id, type, x, y, w, h, hp, on, fuel, progress, ... }
export const Components = []; // { x, y } pickup komponen radio

// ---- Power network ----
export const Power = {
  supply: 120, // generator output
  consumption: 0,
  deviceCost: { lamp: 20, workbench: 40 },
  devicesOn: new Set(), // building ids currently on
  update() {
    this.consumption = 0;
    for (const id of this.devicesOn) {
      const b = Buildings.find((x) => x.id === id);
      if (b && b.on) this.consumption += this.deviceCost[b.type] ?? 0;
    }
  },
  overloaded() {
    return this.consumption > this.supply;
  },
  canTurnOn(type) {
    return this.consumption + (this.deviceCost[type] ?? 0) <= this.supply;
  },
};

// ---- Crafting recipes ----
export const Crafting = {
  recipes: [
    { id: 'torch', name: 'Torch', type: 'item', cost: { wood: 2 }, gives: { torch: 1 }, desc: 'Pembawa cahaya.' },
    { id: 'spear', name: 'Spear', type: 'item', cost: { wood: 2, stone: 1 }, gives: { spear: 1 }, desc: 'Senjata buruan/pertahanan.' },
    { id: 'campfire', name: 'Campfire', type: 'build', cost: { wood: 3, stone: 2 }, gives: { 'build:campfire': 1 }, desc: 'Cahaya, pemanasan, dan tempat memasak.' },
    { id: 'storage', name: 'Storage', type: 'build', cost: { wood: 4, stone: 2 }, gives: { 'build:storage': 1 }, desc: 'Tambah kapasitas inventory.' },
    { id: 'workbench', name: 'Workbench', type: 'build', cost: { wood: 5, stone: 3, component: 1 }, gives: { 'build:workbench': 1 }, desc: 'Prakarya lanjut, butuh daya.' },
    { id: 'lamp', name: 'Lamp', type: 'build', cost: { wood: 2, component: 1 }, gives: { 'build:lamp': 1 }, desc: 'Lampu pertahanan, butuh daya.' },
  ],
  canCraft(id) {
    const r = this.recipes.find((x) => x.id === id);
    if (!r) return false;
    for (const [k, v] of Object.entries(r.cost)) {
      const have = (Inventory.count(k) ?? 0);
      if (have < v) return false;
    }
    return true;
  },
  craft(id) {
    const r = this.recipes.find((x) => x.id === id);
    if (!r || !this.canCraft(id)) return false;
    for (const [k, v] of Object.entries(r.cost)) {
      Inventory.remove(k, v);
    }
    const [giveId, giveCount] = Object.entries(r.gives)[0];
    if (giveId.startsWith('build:')) {
      const empty = Hotbar.items.findIndex((x) => x === null);
      if (empty === -1) { addMessage('Inventory penuh, kosongkan slot hotbar.'); return false; }
      Hotbar.set(empty, giveId);
    } else {
      Inventory.add(giveId, giveCount);
    }
    addMessage(`Dibuat: ${r.name}.`);
    return true;
  },
};

// ---- Cooking ----
export const Cooking = {
  recipes: [
    { id: 'cook_food', name: 'Masak Makanan', cost: { rawFood: 1, fuel: 1 }, gives: { food: 1 }, time: 60, desc: 'Makanan mentah → makanan segar.' },
  ],
  canCook(id, campfireId) {
    const cf = Buildings.find((b) => b.id === campfireId && b.type === 'campfire' && b.on);
    if (!cf) return false;
    const r = this.recipes.find((x) => x.id === id);
    if (!r) return false;
    for (const [k, v] of Object.entries(r.cost)) {
      if ((Inventory.count(k) ?? 0) < v) return false;
    }
    return true;
  },
  cook(id, campfireId) {
    const cf = Buildings.find((b) => b.id === campfireId && b.type === 'campfire' && b.on);
    if (!cf) return false;
    const r = this.recipes.find((x) => x.id === id);
    if (!r || !this.canCook(id, campfireId)) return false;
    for (const [k, v] of Object.entries(r.cost)) Inventory.remove(k, v);
    Inventory.add(r.gives.food, 1);
    addMessage(`Dimasak: ${r.name}.`);
    return true;
  },
};

// ---- Progression ----
export const Progression = {
  stage: 'tutorial', // tutorial, gather, craft, build, power, repair, evacuate, done
  radioHp: 0, // 0 broken, 100 repaired
  radioMax: 100,
  evacuateTimer: 0,
  evacuateDuration: 600, // frames to evacuate once called
  evacuating: false,
  escaped: false,
  repairing: null, // building id being repaired
};

export const Messages = [];
export function addMessage(text, ttl = 120) {
  Messages.push({ text, ttl });
}

// ---- Tutorial ----
export const Tutorial = {
  step: 0, // 0=start, 1=gather wood, 2=craft torch, 3=build campfire, 4=cook, 5=build storage, 6=power, 7=repair radio, 8=evacuate
  completed: new Set(),
  closed: false, // player can close/reopen tutorial panel
  messages: [
    'Gerakkan dengan WASD. Kumpulkan pohon untuk kayu (tekan E di dekat objek).',
    'Buat Torch: tekan C untuk craft. Butuh 2 kayu.',
    'Pasang Campfire: pilih slot hotbar, tekan E untuk meletakkan. Butuh 3 kayu + 2 batu.',
    'Masukkan makanan mentah dan bahan bakar ke Campfire untuk memasak.',
    'Bangun Storage untuk tambah kapasitas inventory.',
    'Bangun Workbench dan Lampu. Aktifkan hanya yang dibutuhkan — daya terbatas.',
    'Perbaiki Radio Navigasi (di tengah dunia) dengan komponen. Panggil evakuasi.',
    'Survive hingga evakuasi tiba. Menang saat terevakuasi.',
  ],
  currentText() {
    return this.messages[this.step] ?? '';
  },
  advance() {
    this.step++;
    this.completed.add(this.step - 1);
  },
  isDone() {
    return this.step >= this.messages.length;
  },
  toggle() {
    this.closed = !this.closed;
  },
};

// World init ----
let seed = 0x9e3779b9;
const rnd = () => {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return (seed >>> 0) / 0xffffffff;
};

/** Euclidean distance between two points. Replaces repeated Math.hypot calls. */
export const distance = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);

// ---- Layout dunia: markas, hutan, air, jalur eksplorasi (deterministik) ----
const mkPath = (from, to, bend, n = 7) => Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1);
  return {
    x: from.x + (to.x - from.x) * t + Math.sin(t * Math.PI) * bend,
    y: from.y + (to.y - from.y) * t + Math.cos(t * Math.PI) * bend * 0.6,
  };
});

export const Layout = (() => {
  const spawn = { x: WORLD_W * TILE / 2, y: WORLD_H * TILE / 2 };
  const forest = { x: (WORLD_W - 7) * TILE, y: WORLD_H * TILE / 2 };
  const water = { x: 6 * TILE, y: 14 * TILE }; // pusat kolam deterministik
  const waterEdge = { x: water.x + 62, y: water.y }; // jalur berhenti di tepi kolam
  return {
    spawn, forest, water,
    pathForest: mkPath(spawn, forest, 24),
    pathWater: mkPath(spawn, waterEdge, 24),
  };
})();

export function initWorld() {
  seed = 0x9e3779b9; // reset generator agar setiap restart menghasilkan layout deterministik sama
  Inventory.items.clear();
  Inventory.capacity = 12;
  Player.x = WORLD_W * TILE / 2; Player.y = WORLD_H * TILE / 2;
  Player.health = 100; Player.hunger = 100; Player.thirst = 100; Player.stamina = 100;
  Entities.length = 0; Trees.length = 0; Stones.length = 0; FiberPlants.length = 0;
  FoodPlants.length = 0; WaterPools.length = 0; Animals.length = 0; Buildings.length = 0;
  Components.length = 0;
  Hotbar.items = [null, null, null, null]; Hotbar.selected = 0;
  Power.devicesOn = new Set();
  Progression.stage = 'tutorial'; Progression.radioHp = 0; Progression.evacuating = false; Progression.escaped = false;
  Progression.repairing = null;
  Tutorial.step = 0; Tutorial.completed = new Set();
  Messages.length = 0;

  // Pohon di kluster hutan (satu sisi peta, tujuan eksplorasi dari markas)
  for (let i = 0; i < 12; i++) {
    const fx = Layout.forest.x + (rnd() - 0.5) * 5 * TILE;
    const fy = Layout.forest.y + (rnd() - 0.5) * 5 * TILE;
    Trees.push({ x: fx, y: fy, hp: 3, type: i % 2 === 0 ? 'pine' : 'oak' });
  }

  // Pohon acak di seluruh peta (sumber luas)
  for (let i = 0; i < 14; i++) {
    Trees.push({ x: (rnd() * (WORLD_W - 2) + 1) * TILE, y: (rnd() * (WORLD_H - 2) + 1) * TILE, hp: 3, type: i % 2 === 0 ? 'pine' : 'oak' });
  }
  for (let i = 0; i < 14; i++) Stones.push({ x: (rnd() * (WORLD_W - 2) + 1) * TILE, y: (rnd() * (WORLD_H - 2) + 1) * TILE });
  for (let i = 0; i < 10; i++) FiberPlants.push({ x: (rnd() * (WORLD_W - 2) + 1) * TILE, y: (rnd() * (WORLD_H - 2) + 1) * TILE, hp: 2 });
  for (let i = 0; i < 10; i++) FoodPlants.push({ x: (rnd() * (WORLD_W - 2) + 1) * TILE, y: (rnd() * (WORLD_H - 2) + 1) * TILE, ripe: rnd() > 0.4, rawFood: 1 });
  for (let i = 0; i < 5; i++) WaterPools.push({ x: (rnd() * (WORLD_W - 4) + 2) * TILE, y: (rnd() * (WORLD_H - 4) + 2) * TILE, w: TILE * 2 + rnd() * TILE, h: TILE + rnd() * TILE / 2 });
  // Kolam air deterministik (tujuan jalur kedua)
  WaterPools.push({ x: Layout.water.x - 55, y: Layout.water.y - 35, w: 110, h: 70 });
  for (let i = 0; i < 4; i++) Animals.push(spawnAnimal('deer'));
  for (let i = 0; i < 2; i++) Animals.push(spawnAnimal('wolf'));
  // ---- Spawn area: clear a radius around player start so spawn is readable ----
  const spawnX = WORLD_W * TILE / 2;
  const spawnY = WORLD_H * TILE / 2;
  const spawnClearRadius = 3 * TILE;
  for (let i = Trees.length - 1; i >= 0; i--) {
    if (distance(Trees[i].x, Trees[i].y, spawnX, spawnY) < spawnClearRadius) Trees.splice(i, 1);
  }
  for (let i = Stones.length - 1; i >= 0; i--) {
    if (distance(Stones[i].x, Stones[i].y, spawnX, spawnY) < spawnClearRadius) Stones.splice(i, 1);
  }
  for (let i = WaterPools.length - 1; i >= 0; i--) {
    const cx = WaterPools[i].x + WaterPools[i].w / 2;
    const cy = WaterPools[i].y + WaterPools[i].h / 2;
    if (distance(cx, cy, spawnX, spawnY) < spawnClearRadius + 20) WaterPools.splice(i, 1);
  }
  // Bersihkan tengah jalur dari pohon acak (jalur harus terbaca sebagai jalur)
  const distToPolyline = (pt, poly) => {
    let m = Infinity;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1];
      const abx = b.x - a.x, aby = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((pt.x - a.x) * abx + (pt.y - a.y) * aby) / (abx * abx + aby * aby || 1)));
      m = Math.min(m, distance(pt.x, pt.y, a.x + abx * t, a.y + aby * t));
    }
    return m;
  };
  for (let i = Trees.length - 1; i >= 0; i--) {
    if (distToPolyline(Trees[i], Layout.pathForest) < 20 ||
        distToPolyline(Trees[i], Layout.pathWater) < 20) Trees.splice(i, 1);
  }

  // Pohon pembingkai jalur markas→hutan (di sisi jalur, bukan di tengah)
  const hash2 = (x, y) => {
    const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  const blockedForTree = (x, y) => {
    if (distance(x, y, spawnX, spawnY) < 132) return true; // clearing markas tetap lapang
    for (const w of WaterPools) {
      const cx = w.x + w.w / 2, cy = w.y + w.h / 2;
      if (distance(x, y, cx, cy) < Math.max(w.w, w.h) / 2 + 30) return true;
    }
    for (const t of Trees) if (distance(x, y, t.x, t.y) < 30) return true;
    for (const s of Stones) if (distance(x, y, s.x, s.y) < 26) return true;
    return false;
  };
  for (let i = 1; i < Layout.pathForest.length - 1; i++) {
    const p = Layout.pathForest[i];
    const prev = Layout.pathForest[i - 1];
    const next = Layout.pathForest[i + 1];
    const ddx = next.x - prev.x, ddy = next.y - prev.y;
    const dl = Math.hypot(ddx, ddy) || 1;
    const px = -ddy / dl, py = ddx / dl;
    const side = i % 2 === 0 ? -1 : 1;
    const off = 36 + hash2(p.x, p.y) * 10;
    const tx = p.x + px * off * side;
    const ty = p.y + py * off * side;
    if (!blockedForTree(tx, ty)) {
      Trees.push({ x: tx, y: ty, hp: 3, type: i % 2 === 0 ? 'oak' : 'pine' });
    }
  }

  // Pickup komponen radio (sumber resource wajib, tersebar di jalur & area)
  const blockedForPickup = (x, y) => {
    if (distance(x, y, spawnX, spawnY) < 44) return true; // jangan menempel radio/spawn
    for (const w of WaterPools) {
      const cx = w.x + w.w / 2, cy = w.y + w.h / 2;
      if (distance(x, y, cx, cy) < Math.max(w.w, w.h) / 2 + 12) return true;
    }
    for (const t of Trees) if (distance(x, y, t.x, t.y) < 34) return true;
    for (const s of Stones) if (distance(x, y, s.x, s.y) < 34) return true;
    for (const f of FiberPlants) if (distance(x, y, f.x, f.y) < 30) return true;
    for (const f of FoodPlants) if (distance(x, y, f.x, f.y) < 30) return true;
    for (const w of WaterPools) {
      const cx = w.x + w.w / 2, cy = w.y + w.h / 2;
      if (distance(x, y, cx, cy) < Math.max(w.w, w.h) / 2 + 34) return true;
    }
    for (const c of Components) if (distance(x, y, c.x, c.y) < 40) return true;
    return false;
  };
  const pfp = Layout.pathForest;
  const pwp = Layout.pathWater;
  const candidates = [
    { x: spawnX - 150, y: spawnY - 60 },
    { x: spawnX + 140, y: spawnY + 70 },
    { x: pfp[2].x + 42, y: pfp[2].y - 42 },
    { x: pfp[4].x - 42, y: pfp[4].y + 42 },
    { x: pwp[3].x + 40, y: pwp[3].y + 40 },
    { x: Layout.forest.x - 70, y: Layout.forest.y + 55 },
    { x: Layout.water.x + 88, y: Layout.water.y - 55 },
    { x: spawnX - 40, y: spawnY + 165 },
  ];
  for (const c of candidates) {
    if (!blockedForPickup(c.x, c.y)) Components.push({ x: c.x, y: c.y });
  }
  // Jaminan keterjangkauan: minimal 6 pickup; cincin di sekitar clearing
  for (let a = 0; a < 6 && Components.length < 6; a++) {
    const ang = (a / 6) * Math.PI * 2 + 0.5;
    const x = spawnX + Math.cos(ang) * 150;
    const y = spawnY + Math.sin(ang) * 150;
    if (!blockedForPickup(x, y)) Components.push({ x, y });
  }

  // Rumpun serat di sisi jalur (≥2 rumpun terjangkau di jalur eksplorasi).
  // Setiap situs punya kandidat fallback terbatas: jika lokasi utama terhalang
  // oleh objek acak pada restart, coba alternatif berikutnya. Tidak ada loop tanpa batas.
  const fiberSiteCandidates = [
    [{ x: 723, y: 367 }, { x: 722, y: 359 }, { x: 721, y: 351 }],
    [{ x: 875, y: 340 }, { x: 874, y: 339 }, { x: 874, y: 331 }],
  ];
  for (const candidates of fiberSiteCandidates) {
    let placed = false;
    for (const s of candidates) {
      let blocked = false;
      for (const w of WaterPools) {
        const cx = w.x + w.w / 2, cy = w.y + w.h / 2;
        if (distance(s.x, s.y, cx, cy) < Math.max(w.w, w.h) / 2 + 10) { blocked = true; break; }
      }
      if (!blocked) {
        for (const t of Trees) if (distance(s.x, s.y, t.x, t.y) < 30) { blocked = true; break; }
      }
      if (!blocked) {
        for (const c of Components) if (distance(s.x, s.y, c.x, c.y) < 34) { blocked = true; break; }
      }
      if (!blocked) {
        FiberPlants.push({ x: s.x, y: s.y, hp: 2 });
        placed = true;
        break;
      }
    }
  }

  // Place 2 trees at gathering distance (arah bawah & kiri, menjauh dari jalur hutan)
  const treeDirs = [[0, 1], [-1, 0]];
  for (let i = 0; i < 2; i++) {
    const d = treeDirs[i];
    Trees.push({
      x: spawnX + d[0] * 3 * TILE,
      y: spawnY + d[1] * 3 * TILE,
      hp: 3,
      type: i === 0 ? 'pine' : 'oak',
    });
  }
  // radio at center
  Buildings.push({ id: 'radio', type: 'radio', x: (WORLD_W / 2) * TILE, y: (WORLD_H / 2) * TILE, w: 24, h: 24, hp: 0 });
}

function spawnAnimal(kind) {
  return {
    kind,
    x: rnd() * World.width,
    y: rnd() * World.height,
    vx: (rnd() - 0.5) * 1.2,
    vy: (rnd() - 0.5) * 1.2,
    hp: kind === 'wolf' ? 40 : 20,
    aggro: 0,
    dirChange: 0,
    anim: 0,
    walkFrame: 0,
    lastVx: 0,
    lastVy: 0,
  };
}

export function updateWorld(input) {
  World.frame++;
  if (World.frame % DAY_LENGTH === 0) World.day++;
  Power.update();

  // movement
  const sprint = input.keys.has('Shift') || input.keys.has('SHIFT');
  const spd = sprint ? Player.sprintSpeed : Player.speed;
  Player.sprinting = sprint;
  let dx = input.dx();
  let dy = input.dy();
  const len = Math.hypot(dx, dy);
  if (len > 0) { dx /= len; dy /= len; }
  Player.x += dx * spd;
  Player.y += dy * spd;
  Player.x = Math.max(Player.radius, Math.min(World.width - Player.radius, Player.x));
  Player.y = Math.max(Player.radius, Math.min(World.height - Player.radius, Player.y));

  // stamina
  if (sprint && len > 0) Player.stamina = Math.max(0, Player.stamina - 0.6);
  else if (Player.stamina < Player.maxStamina) Player.stamina = Math.min(Player.maxStamina, Player.stamina + 0.3);

  // player animation + facing
  if (len > 0) {
    Player.anim += 0.25;
    Player.walkFrame = Math.floor(Player.anim) % 8;
    Player.lastVx = dx;
    Player.lastVy = dy;
  } else {
    Player.anim = 0;
    Player.walkFrame = 0;
  }
  if (Player.damageFlash > 0) Player.damageFlash--;

  // needs
  const mult = World.isNight() ? 0.6 : 1.0;
  Player.hunger = Math.max(0, Player.hunger - Player.hungerDecay * mult);
  Player.thirst = Math.max(0, Player.thirst - Player.thirstDecay * mult);
  if (Player.hunger <= 0 || Player.thirst <= 0) {
    Player.health = Math.max(0, Player.health - 0.15);
  } else if (Player.hunger > 70 && Player.thirst > 70 && Player.health < Player.maxHealth) {
    Player.health = Math.min(Player.maxHealth, Player.health + 0.08);
  }
  if (Player.invincible > 0) Player.invincible--;

  // interact: gather, place, use
  const pr = Player.radius + TILE / 2;
  if (input.interact) {
    handleInteract();
    input.interact = false;
  }

  // buildings: campfire fuel, lamp power, radio repair
  for (const b of Buildings) {
    if (b.type === 'campfire' && b.on) {
      b.fuel = Math.max(0, (b.fuel || 0) - 0.002);
      if (b.fuel <= 0) { b.on = false; Power.devicesOn.delete(b.id); }
    }
    if (b.type === 'radio' && Progression.repairing === b.id) {
      b.hp = Math.min(Progression.radioMax, b.hp + 0.2);
      Progression.radioHp = b.hp;
    }
  }

  // animals
  for (const a of Animals) {
    if (a.kind === 'wolf') updateWolf(a);
    else updateDeer(a);
    a.x += a.vx; a.y += a.vy;
    a.x = Math.max(16, Math.min(World.width - 16, a.x));
    a.y = Math.max(16, Math.min(World.height - 16, a.y));
    const alen = Math.hypot(a.vx, a.vy);
    if (alen > 0.05) {
      a.anim += 0.2;
      a.walkFrame = Math.floor(a.anim) % 8;
      a.lastVx = a.vx / alen;
      a.lastVy = a.vy / alen;
    } else {
      a.anim = 0;
      a.walkFrame = 0;
    }
    if (a.dirChange-- <= 0) { a.vx = (rnd() - 0.5) * (a.kind === 'wolf' ? 1.6 : 1.0); a.vy = (rnd() - 0.5) * (a.kind === 'wolf' ? 1.6 : 1.0); a.dirChange = 60 + rnd() * 120; }
    const d = distance(Player.x, Player.y, a.x, a.y);
    if (d < Player.radius + 12) {
      if (a.kind === 'wolf' && Player.invincible <= 0) {
        Player.health = Math.max(0, Player.health - 0.35);
        Player.invincible = 40;
        Player.damageFlash = 10;
        addMessage('Serangan serigola!', 60);
      }
      if (a.kind === 'deer' && Player.selectedTool === 'spear' && input.interact) {
        a.hp -= 15;
        Inventory.add('rawFood', 2);
        Player.hunger = Math.min(100, Player.hunger + 20);
        addMessage('Rusa diburu. Makanan mentah +2');
        input.interact = false;
      }
    }
    if (a.hp <= 0) {
      const idx = Animals.indexOf(a);
      if (idx >= 0) Animals.splice(idx, 1);
    }
  }
  if (World.isNight() && World.frame % 300 === 0 && Animals.filter((a) => a.kind === 'wolf').length < 3) {
    Animals.push(spawnAnimal('wolf'));
    addMessage('Serigola mendekat di malam hari.');
  }

  // evacuation
  if (Progression.evacuating) {
    Progression.evacuateTimer--;
    if (Progression.evacuateTimer <= 0) Progression.escaped = true;
  }

  // tutorial advancement
  advanceTutorial();

  // loss
  if (Player.health <= 0) Player.health = 0;
}

function updateWolf(a) {
  const d = distance(Player.x, Player.y, a.x, a.y);
  const hasTorch = Player.selectedTool === 'torch' && Inventory.has('torch', 1);
  if (d < 260 && hasTorch) {
    a.vx -= (a.x - Player.x) * 0.0015;
    a.vy -= (a.y - Player.y) * 0.0015;
  } else if (d < 200) {
    a.vx += (Player.x - a.x) * 0.0012;
    a.vy += (Player.y - a.y) * 0.0012;
  }
  const spd = Math.hypot(a.vx, a.vy);
  if (spd > 0) { a.vx = (a.vx / spd) * 1.1; a.vy = (a.vy / spd) * 1.1; }
}

function updateDeer(a) {
  const d = distance(Player.x, Player.y, a.x, a.y);
  if (d < 150) { a.vx += (a.x - Player.x) * 0.001; a.vy += (a.y - Player.y) * 0.001; }
  const spd = Math.hypot(a.vx, a.vy);
  if (spd > 0) { a.vx = (a.vx / spd) * 0.8; a.vy = (a.vy / spd) * 0.8; }
}

function handleInteract() {
  const pr = Player.radius + TILE / 2;
  // gather trees
  for (let i = Trees.length - 1; i >= 0; i--) {
    const t = Trees[i];
    if (distance(Player.x, Player.y, t.x, t.y) < pr) {
      t.hp--;
      const got = Inventory.add('wood', 1);
      addMessage('Kayu +1');
      if (t.hp <= 0) Trees.splice(i, 1);
      return;
    }
  }
  // gather stones
  for (let i = Stones.length - 1; i >= 0; i--) {
    const s = Stones[i];
    if (distance(Player.x, Player.y, s.x, s.y) < pr) {
      Stones.splice(i, 1);
      Inventory.add('stone', 1);
      addMessage('Batu +1');
      return;
    }
  }
  // gather fiber
  for (let i = FiberPlants.length - 1; i >= 0; i--) {
    const f = FiberPlants[i];
    if (distance(Player.x, Player.y, f.x, f.y) < pr) {
      f.hp--;
      Inventory.add('fiber', 1);
      addMessage('Serat +1');
      if (f.hp <= 0) FiberPlants.splice(i, 1);
      return;
    }
  }
  // gather food plants
  for (let i = FoodPlants.length - 1; i >= 0; i--) {
    const f = FoodPlants[i];
    if (distance(Player.x, Player.y, f.x, f.y) < pr) {
      FoodPlants.splice(i, 1);
      Inventory.add('rawFood', 1);
      Player.hunger = Math.min(100, Player.hunger + 10);
      addMessage('Makanan mentah +1');
      return;
    }
  }
  // gather component pickups
  for (let i = Components.length - 1; i >= 0; i--) {
    const c = Components[i];
    if (distance(Player.x, Player.y, c.x, c.y) < pr) {
      Components.splice(i, 1);
      Inventory.add('component', 1);
      addMessage('Komponen +1');
      return;
    }
  }
  // gather water / fuel from pools
  for (const w of WaterPools) {
    if (distance(Player.x, Player.y, w.x + w.w / 2, w.y + w.h / 2) < pr) {
      Inventory.add('fuel', 1);
      Player.thirst = Math.min(100, Player.thirst + 25);
      addMessage('Air +1');
      return;
    }
  }
  // place building from hotbar
  const held = Hotbar.get(Hotbar.selected);
  if (held && held.startsWith('build:')) {
    const type = held.slice(6);
    const bx = Math.round(Player.x / TILE) * TILE;
    const by = Math.round(Player.y / TILE) * TILE;
    if (canPlace(type, bx, by)) {
      const recipe = Crafting.recipes.find((r) => r.gives[held]);
      if (recipe) {
        // Resources were already paid when the build item was crafted (Crafting.craft).
        // Just consume the hotbar slot and place the building; do not re-check Crafting.canCraft.
        Hotbar.set(Hotbar.selected, null);
        const id = 'b_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
        Buildings.push({ id, type, x: bx, y: by, w: TILE, h: TILE, hp: 100, on: false, fuel: type === 'campfire' ? 100 : 0, progress: 0 });
        addMessage(`Ditempatkan: ${recipe.name}.`);
      }
    } else {
      addMessage('Tempat tidak valid untuk ditempati.');
    }
    return;
  }
  // use campfire (cooking) or toggle building
  for (let i = Buildings.length - 1; i >= 0; i--) {
    const b = Buildings[i];
    if (distance(Player.x, Player.y, b.x + b.w / 2, b.y + b.h / 2) < pr + 16) {
      if (b.type === 'campfire') {
        b.on = !b.on;
        if (b.on) Power.devicesOn.add(b.id); else Power.devicesOn.delete(b.id);
        addMessage(b.on ? 'Campfire menyala.' : 'Campfire padam.');
      } else if (b.type === 'lamp') {
        b.on = !b.on;
        if (b.on) { if (Power.canTurnOn('lamp')) { Power.devicesOn.add(b.id); addMessage('Lampu menyala.'); } else addMessage('Daya tidak cukup.'); }
        else { Power.devicesOn.delete(b.id); addMessage('Lampu padam.'); }
      } else if (b.type === 'workbench') {
        b.on = !b.on;
        if (b.on) { if (Power.canTurnOn('workbench')) { Power.devicesOn.add(b.id); addMessage('Workbench aktif.'); } else addMessage('Daya tidak cukup.'); }
        else { Power.devicesOn.delete(b.id); addMessage('Workbench mati.'); }
      } else if (b.type === 'radio') {
        if (Inventory.has('component', 5)) {
          Inventory.remove('component', 5);
          Progression.repairing = b.id;
          addMessage('Memulai perbaiki radio...');
        } else {
          addMessage('Butuh 5 komponen untuk memperbaiki radio.');
        }
      }
      return;
    }
  }
  // interact with torch/spear from hotbar
  const item = Hotbar.get(Hotbar.selected);
  if (item === 'torch' || item === 'spear') {
    Player.selectedTool = item;
    addMessage(`Dipesan: ${item === 'torch' ? 'Torch' : 'Spear'}.`);
  }
}

function canPlace(type, bx, by) {
  if (bx < 0 || by < 0 || bx + TILE > World.width || by + TILE > World.height) return false;
  for (const w of WaterPools) {
    if (bx < w.x + w.w && bx + TILE > w.x && by < w.y + w.h && by + TILE > w.y) return false;
  }
  for (const b of Buildings) {
    if (bx < b.x + b.w && bx + TILE > b.x && by < b.y + b.h && by + TILE > b.y) return false;
  }
  return true;
}

// Returns a short hint string if the player is near an interactable object, else null.
export function getInteractableHint() {
  const pr = Player.radius + TILE / 2 + 16;
  // gatherable
  for (const t of Trees) {
    if (distance(Player.x, Player.y, t.x, t.y) < pr) return 'E: Kumpulkan kayu';
  }
  for (const s of Stones) {
    if (distance(Player.x, Player.y, s.x, s.y) < pr) return 'E: Kumpulkan batu';
  }
  for (const f of FiberPlants) {
    if (distance(Player.x, Player.y, f.x, f.y) < pr) return 'E: Kumpulkan serat';
  }
  for (const f of FoodPlants) {
    if (distance(Player.x, Player.y, f.x, f.y) < pr) return 'E: Kumpulkan makanan';
  }
  for (const c of Components) {
    if (distance(Player.x, Player.y, c.x, c.y) < pr) return 'E: Ambil komponen';
  }
  for (const w of WaterPools) {
    if (distance(Player.x, Player.y, w.x + w.w / 2, w.y + w.h / 2) < pr) return 'E: Ambil air';
  }
  // buildings (toggle/use)
  for (const b of Buildings) {
    if (distance(Player.x, Player.y, b.x + b.w / 2, b.y + b.h / 2) < pr + 16) {
      if (b.type === 'campfire') return b.on ? 'E: Matikan api unggun' : 'E: Nyalakan api unggun';
      if (b.type === 'lamp') return b.on ? 'E: Matikan lampu' : 'E: Nyalakan lampu';
      if (b.type === 'workbench') return b.on ? 'E: Matikan workbench' : 'E: Nyalakan workbench';
      if (b.type === 'radio') {
        if (Inventory.has('component', 5)) return 'E: Perbaiki radio';
        return 'E: Butuh 5 komponen untuk radio';
      }
    }
  }
  return null;
}

function advanceTutorial() {
  const t = Tutorial;
  if (t.isDone()) return;
  if (t.step === 0 && Inventory.count('wood') >= 1) t.advance();
  else if (t.step === 1 && Inventory.count('torch') >= 1) t.advance();
  else if (t.step === 2 && Buildings.some((b) => b.type === 'campfire')) t.advance();
  else if (t.step === 3 && Inventory.count('food') >= 1) t.advance();
  else if (t.step === 4 && Buildings.some((b) => b.type === 'storage')) t.advance();
  else if (t.step === 5 && Buildings.some((b) => b.type === 'workbench')) t.advance();
  else if (t.step === 6 && Progression.radioHp >= 100) t.advance();
  else if (t.step === 7 && Progression.escaped) t.advance();
}
