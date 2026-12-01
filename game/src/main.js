// Wilderness Survival - main loop (authored by the agent).
// Reads input, updates world, renders frame. Pure ES module, no network.

import { Input } from './input.js';
import { World, Player, Inventory, Hotbar, Buildings, Crafting, Cooking, Power, Progression, Tutorial, Entities, Trees, Stones, FiberPlants, FoodPlants, WaterPools, Animals, Messages, initWorld, updateWorld } from './world.js';
import { initRender, render } from './render.js';
import { initEntities, handleCraft } from './entities.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

Input.start(canvas);
initWorld();
initRender(ctx);
initEntities(ctx);

let last = performance.now();
function frame(now) {
  const dt = Math.min(now - last, 40);
  last = now;

  Input.tick();

  // movement vector
  const dx = Input.dx();
  const dy = Input.dy();
  const len = Math.hypot(dx, dy);
  Player.vx = len === 0 ? 0 : (dx / len) * Player.speed;
  Player.vy = len === 0 ? 0 : (dy / len) * Player.speed;

  // hotbar slot selection (1-4)
  if (Input.slot !== null) {
    Hotbar.selected = Input.slot - 1;
    const item = Hotbar.get(Hotbar.selected);
    if (item === 'torch' || item === 'spear') {
      Player.selectedTool = item;
      addMessageUi(`Dipesan: ${item === 'torch' ? 'Torch' : 'Spear'}.`);
    } else if (item && item.startsWith('build:')) {
      addMessageUi(`Slot bangunan: ${item.slice(6)}.`);
    } else {
      Player.selectedTool = null;
      addMessageUi('Slot kosong.');
    }
  }

  // craft (C key)
  if (Input.craft) {
    handleCraft(Input);
  }

  // interact / place / use (E key)
  if (Input.interact) {
    handleInteract(Input);
  }

  updateWorld(Input);
  render(ctx, canvas.width, canvas.height);

  const night = World.isNight();
  const overloaded = Power.overloaded();
  status.textContent = `Wilderness Survival — Day ${World.day} ${night ? 'MALAM' : 'siang'} — HP ${Math.round(Player.health)}/${Player.maxHealth} — Hunger ${Math.round(Player.hunger)} — Thirst ${Math.round(Player.thirst)} — Stamina ${Math.round(Player.stamina)} — Inv ${Inventory.usedSlots()}/${Inventory.capacity} — Daya ${Power.consumption}/${Power.supply}${overloaded ? ' !OVERLOAD' : ''}`;

  if (Progression.escaped) {
    status.textContent = 'TERCAPAI: Evakuasi berhasil! Tekan R untuk main ulang.';
  }
  if (Player.health <= 0) {
    status.textContent = 'KAMU MATI. Tekan R untuk main ulang.';
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Restart on R key
window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    if (Progression.escaped || Player.health <= 0) {
      initWorld();
    }
  }
});

function addMessageUi(text) {
  // reuse world addMessage via module scope is not exported here; keep minimal UI hint in status only
  status.textContent += ` | ${text}`;
}
