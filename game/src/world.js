// Wilderness Survival - world state and rules (authored by the agent).
// Day/night cycle, hunger/thirst, resources, animals, crafting recipes.

const TILE = 40;
const WORLD_W = 26;
const WORLD_H = 18;
const DAY_LENGTH = 1200; // frames
const NIGHT_LENGTH = 600; // frames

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

export const Resources = {
  wood: 0,
  stone: 0,
  food: 0,
  water: 0,
  torch: 0,
  spear: 0,
};

export const Player = {
  x: WORLD_W * TILE / 2,
  y: WORLD_H * TILE / 2,
  vx: 0,
  vy: 0,
  speed: 2.6,
  radius: 10,
  health: 100,
  maxHealth: 100,
  hunger: 100,
  thirst: 100,
  hungerDecay: 0.06,
  thirstDecay: 0.09,
  invincible: 0,
  selected: 'none', // 'none' | 'torch' | 'spear'
};

export const Entities = []; // { kind, x, y, w, h, ... }

export const Trees = []; // { x, y, hp }
export const Stones = []; // { x, y }
export const FoodPlants = []; // { x, y, ripe }
export const WaterPools = []; // { x, y, w, h }
export const Animals = []; // { kind: 'wolf'|'deer', x, y, vx, vy, hp, aggro }

export const Messages = [];
export function addMessage(text, ttl = 120) {
  Messages.push({ text, ttl });
}

export const Crafting = {
  recipes: [
    { id: 'torch', name: 'Torch', cost: { wood: 2 }, gives: { torch: 1 }, desc: 'Light for night.' },
    { id: 'spear', name: 'Spear', cost: { wood: 2, stone: 1 }, gives: { spear: 1 }, desc: 'Defend against wolves.' },
  ],
  canCraft(id) {
    const r = this.recipes.find((x) => x.id === id);
    if (!r) return false;
    for (const [k, v] of Object.entries(r.cost)) {
      if ((Resources[k] ?? 0) < v) return false;
    }
    return true;
  },
  craft(id) {
    const r = this.recipes.find((x) => x.id === id);
    if (!r || !this.canCraft(id)) return false;
    for (const [k, v] of Object.entries(r.cost)) Resources[k] -= v;
    for (const [k, v] of Object.entries(r.gives)) Resources[k] = (Resources[k] ?? 0) + v;
    addMessage(`Crafted ${r.name}.`);
    return true;
  },
};

export function initWorld() {
  // deterministic-ish placement without RNG library: use a simple xorshift
  let seed = 0x9e3779b9;
  const rnd = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 0xffffffff;
  };

  // trees
  for (let i = 0; i < 22; i++) {
    Trees.push({
      x: (rnd() * (WORLD_W - 2) + 1) * TILE,
      y: (rnd() * (WORLD_H - 2) + 1) * TILE,
      hp: 3,
    });
  }
  // stones
  for (let i = 0; i < 12; i++) {
    Stones.push({ x: (rnd() * (WORLD_W - 2) + 1) * TILE, y: (rnd() * (WORLD_H - 2) + 1) * TILE });
  }
  // food plants
  for (let i = 0; i < 10; i++) {
    FoodPlants.push({ x: (rnd() * (WORLD_W - 2) + 1) * TILE, y: (rnd() * (WORLD_H - 2) + 1) * TILE, ripe: rnd() > 0.4 });
  }
  // water pools
  for (let i = 0; i < 4; i++) {
    WaterPools.push({ x: (rnd() * (WORLD_W - 4) + 2) * TILE, y: (rnd() * (WORLD_H - 4) + 2) * TILE, w: TILE * 2 + rnd() * TILE, h: TILE + rnd() * TILE / 2 });
  }
  // animals
  for (let i = 0; i < 4; i++) Animals.push(spawnAnimal('deer'));
  for (let i = 0; i < 2; i++) Animals.push(spawnAnimal('wolf'));
}

function spawnAnimal(kind) {
  return {
    kind,
    x: Math.random() * World.width,
    y: Math.random() * World.height,
    vx: (Math.random() - 0.5) * 1.2,
    vy: (Math.random() - 0.5) * 1.2,
    hp: kind === 'wolf' ? 40 : 20,
    aggro: 0,
    dirChange: 0,
  };
}

export function updateWorld() {
  World.frame++;
  if (World.frame % DAY_LENGTH === 0) World.day++;

  // player movement
  Player.x += Player.vx;
  Player.y += Player.vy;
  Player.x = Math.max(Player.radius, Math.min(World.width - Player.radius, Player.x));
  Player.y = Math.max(Player.radius, Math.min(World.height - Player.radius, Player.y));

  // needs decay (slower at night)
  const mult = World.isNight() ? 0.6 : 1.0;
  Player.hunger = Math.max(0, Player.hunger - Player.hungerDecay * mult);
  Player.thirst = Math.max(0, Player.thirst - Player.thirstDecay * mult);
  if (Player.hunger <= 0 || Player.thirst <= 0) {
    Player.health = Math.max(0, Player.health - 0.15);
    if (Player.health <= 0) Player.health = 0;
  } else if (Player.hunger > 70 && Player.thirst > 70 && Player.health < Player.maxHealth) {
    Player.health = Math.min(Player.maxHealth, Player.health + 0.08);
  }
  if (Player.invincible > 0) Player.invincible--;

  // gather resources by proximity
  const pr = Player.radius + TILE / 2;
  for (let i = Trees.length - 1; i >= 0; i--) {
    const t = Trees[i];
    if (Math.hypot(Player.x - t.x, Player.y - t.y) < pr && Input.interact) {
      t.hp--;
      Resources.wood++;
      addMessage('Wood +1');
      if (t.hp <= 0) Trees.splice(i, 1);
      Input.interact = false;
      break;
    }
  }
  for (let i = Stones.length - 1; i >= 0; i--) {
    const s = Stones[i];
    if (Math.hypot(Player.x - s.x, Player.y - s.y) < pr && Input.interact) {
      Stones.splice(i, 1);
      Resources.stone++;
      addMessage('Stone +1');
      Input.interact = false;
      break;
    }
  }
  for (let i = FoodPlants.length - 1; i >= 0; i--) {
    const f = FoodPlants[i];
    if (Math.hypot(Player.x - f.x, Player.y - f.y) < pr && Input.interact) {
      FoodPlants.splice(i, 1);
      Resources.food++;
      Player.hunger = Math.min(100, Player.hunger + 25);
      addMessage('Food +1');
      Input.interact = false;
      break;
    }
  }
  for (const w of WaterPools) {
    if (Math.hypot(Player.x - (w.x + w.w/2), Player.y - (w.y + w.h/2)) < pr && Input.interact) {
      Resources.water++;
      Player.thirst = Math.min(100, Player.thirst + 30);
      addMessage('Water +1');
      Input.interact = false;
      break;
    }
  }

  // animals
  for (const a of Animals) {
    if (a.kind === 'wolf') updateWolf(a);
    else updateDeer(a);
    a.x += a.vx; a.y += a.vy;
    a.x = Math.max(16, Math.min(World.width - 16, a.x));
    a.y = Math.max(16, Math.min(World.height - 16, a.y));
    if (a.dirChange-- <= 0) { a.vx = (Math.random() - 0.5) * (a.kind === 'wolf' ? 1.6 : 1.0); a.vy = (Math.random() - 0.5) * (a.kind === 'wolf' ? 1.6 : 1.0); a.dirChange = 60 + Math.random() * 120; }

    const d = Math.hypot(Player.x - a.x, Player.y - a.y);
    if (d < Player.radius + 12) {
      if (a.kind === 'wolf' && Player.invincible <= 0) {
        Player.health = Math.max(0, Player.health - 0.35);
        Player.invincible = 30;
        addMessage('Wolf bite!', 60);
      }
      if (a.kind === 'deer' && Player.selected === 'spear' && Input.interact) {
        a.hp -= 15;
        Resources.food += 2;
        Player.hunger = Math.min(100, Player.hunger + 20);
        addMessage('Deer hunted. Food +2');
        Input.interact = false;
      }
    }
    if (a.kind === 'wolf' && a.hp <= 0) {
      Resources.stone += 1;
      addMessage('Wolf driven off.');
    }
  }
  // remove dead animals
  for (let i = Animals.length - 1; i >= 0; i--) {
    if (Animals[i].kind === 'wolf' && Animals[i].hp <= 0) Animals.splice(i, 1);
    if (Animals[i].kind === 'deer' && Animals[i].hp <= 0) Animals.splice(i, 1);
  }
  // respawn wolves at night sometimes
  if (World.isNight() && World.frame % 300 === 0 && Animals.filter((a) => a.kind === 'wolf').length < 3) {
    Animals.push(spawnAnimal('wolf'));
    addMessage('A wolf prowls nearby.');
  }
}

function updateWolf(a) {
  const d = Math.hypot(Player.x - a.x, Player.y - a.y);
  if (d < 260 && Player.selected === 'torch') {
    // torch repels wolves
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
  const d = Math.hypot(Player.x - a.x, Player.y - a.y);
  if (d < 150) {
    a.vx += (a.x - Player.x) * 0.001;
    a.vy += (a.y - Player.y) * 0.001;
  }
  const spd = Math.hypot(a.vx, a.vy);
  if (spd > 0) { a.vx = (a.vx / spd) * 0.8; a.vy = (a.vy / spd) * 0.8; }
}
