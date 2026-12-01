// Wilderness Survival - main loop (authored by the agent).
// Reads input, updates world, renders frame. Pure ES module, no network.

import { Input } from './input.js';
import { World, Player, Entities, Trees, Stones, FoodPlants, WaterPools, Animals, Messages, Crafting, initWorld, updateWorld } from './world.js';
import { initRender, render } from './render.js';
import { initEntities, handleCraft, handleInteract } from './entities.js';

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
  handleCraft();
  handleInteract();

  // movement vector
  const dx = Input.dx();
  const dy = Input.dy();
  const len = Math.hypot(dx, dy);
  Player.vx = len === 0 ? 0 : (dx / len) * Player.speed;
  Player.vy = len === 0 ? 0 : (dy / len) * Player.speed;

  updateWorld();
  render(ctx, canvas.width, canvas.height);

  status.textContent = `Wilderness Survival — Day ${World.day} — HP ${Math.round(Player.health)} — Hunger ${Math.round(Player.hunger)} — Thirst ${Math.round(Player.thirst)} — Wood ${Resources.wood} Stone ${Resources.stone} Food ${Resources.food} Water ${Resources.water}`;

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
