// Wilderness Survival - rendering (authored by the agent).
// Canvas 2D: world, player, animals, resources, UI, day/night overlay.

import { World, Player, Inventory, Hotbar, Buildings, Power, Progression, Tutorial, Entities, Trees, Stones, FiberPlants, FoodPlants, WaterPools, Animals, Messages, addMessage } from './world.js';
import { Input } from './input.js';

export function initRender(ctx) {
  // nothing to preload: pure shapes and colors
}

export function render(ctx, w, h) {
  const light = World.lightLevel();
  const night = World.isNight();

  // sky
  const sky = night ? '#101826' : '#5a8fd4';
  const ground = night ? '#24303a' : '#5fa05e';
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ground;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  // sun / moon
  ctx.beginPath();
  ctx.arc(w * 0.85, h * 0.18, night ? 40 : 60, 0, Math.PI * 2);
  ctx.fillStyle = night ? '#e8eef6' : '#ffd166';
  ctx.fill();

  // water pools
  for (const p of WaterPools) {
    ctx.fillStyle = night ? '#2d4a6e' : '#4a90d9';
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // stones
  for (const s of Stones) {
    ctx.fillStyle = night ? '#7a828a' : '#a0a8b0';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // trees
  for (const t of Trees) {
    ctx.fillStyle = night ? '#3d4a3f' : '#6fa86f';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 22, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#5c6b5d' : '#8d6e4f';
    ctx.fillRect(t.x - 4, t.y - 22, 8, 24);
    if (t.hp < 3) {
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(t.x - 2, t.y - 26, t.hp * 4, 4);
    }
  }

  // food plants
  for (const f of FoodPlants) {
    ctx.fillStyle = f.ripe ? '#e85d75' : '#7cb342';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e7c3f';
    ctx.fillRect(f.x - 2, f.y - 10, 4, 10);
  }

  // animals
  for (const a of Animals) {
    ctx.fillStyle = a.kind === 'wolf' ? '#b04040' : '#c9c9c9';
    ctx.beginPath();
    ctx.arc(a.x, a.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (a.kind === 'wolf' && d(Player.x, Player.y, a.x, a.y) < 260) {
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.arc(a.x, a.y - 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // player
  ctx.save();
  ctx.translate(Player.x, Player.y);
  ctx.fillStyle = '#ef9a9a';
  ctx.beginPath();
  ctx.arc(0, 0, Player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 2;
  ctx.stroke();
  // facing direction
  const fdx = Input.dx() || (Player.vx > 0 ? 1 : Player.vx < 0 ? -1 : 0);
  const fdy = Input.dy() || (Player.vy > 0 ? 1 : Player.vy < 0 ? -1 : 0);
  const len = Math.hypot(fdx, fdy) || 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo((fdx / len) * 14, (fdy / len) * 14);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // held item highlight
  if (Player.selected === 'torch') {
    ctx.fillStyle = night ? '#fff176' : '#ffeb3b';
    ctx.beginPath();
    ctx.arc(Player.x, Player.y - Player.radius - 8, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (Player.selected === 'spear') {
    ctx.fillStyle = '#9e9e9e';
    ctx.fillRect(Player.x - 2, Player.y - Player.radius - 16, 4, 14);
  }

  // night vignette + torch light (revised: softer center, longer reach with torch)
  if (night) {
    const grad = ctx.createRadialGradient(Player.x, Player.y, 0, Player.x, Player.y, Player.selected === 'torch' ? 260 : 110);
    grad.addColorStop(0, 'rgba(0,0,0,0.30)');
    grad.addColorStop(0.35, 'rgba(0,0,0,0.62)');
    grad.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // buildings
for (const b of Buildings) {
  let fill = '#8d6e4f';
  if (b.type === 'campfire') fill = b.on ? '#ffb74d' : '#a0522d';
  if (b.type === 'storage') fill = '#78909c';
  if (b.type === 'workbench') fill = b.on ? '#4caf50' : '#5d6d7e';
  if (b.type === 'lamp') fill = b.on ? '#fff176' : '#9e9e9e';
  if (b.type === 'radio') fill = Progression.radioHp >= 100 ? '#4caf50' : '#b04040';
  ctx.fillStyle = fill;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();
  // campfire fuel bar
  if (b.type === 'campfire' && b.on) {
    ctx.fillStyle = '#000';
    ctx.fillRect(b.x, b.y - 6, b.w, 4);
    ctx.fillStyle = '#ffb74d';
    ctx.fillRect(b.x, b.y - 6, b.w * (b.fuel / 100), 4);
  }
  // radio progress
  if (b.type === 'radio') {
    ctx.fillStyle = '#fff';
    ctx.font = '10px sans-serif';
    ctx.fillText(`Radio ${Math.round(Progression.radioHp)}%`, b.x + 2, b.y + b.h / 2);
  }
}

// held item highlight (tool from hotbar)
if (Player.selectedTool === 'torch') {
  ctx.fillStyle = night ? '#fff176' : '#ffeb3b';
  ctx.beginPath();
  ctx.arc(Player.x, Player.y - Player.radius - 8, 6, 0, Math.PI * 2);
  ctx.fill();
}
if (Player.selectedTool === 'spear') {
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(Player.x - 2, Player.y - Player.radius - 16, 4, 14);
}

// night vignette + torch light
if (night) {
  const reach = Player.selectedTool === 'torch' ? 260 : 110;
  const grad = ctx.createRadialGradient(Player.x, Player.y, 0, Player.x, Player.y, reach);
  grad.addColorStop(0, 'rgba(0,0,0,0.30)');
  grad.addColorStop(0.35, 'rgba(0,0,0,0.62)');
  grad.addColorStop(1, 'rgba(0,0,0,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

// power overload flash
if (Power.overloaded() && (World.frame % 20 < 10)) {
  ctx.fillStyle = 'rgba(255,0,0,0.25)';
  ctx.fillRect(0, 0, w, h);
}

// UI panel left
ctx.fillStyle = 'rgba(0,0,0,0.5)';
ctx.fillRect(12, 12, 260, 170);
ctx.fillStyle = '#ffffff';
ctx.font = '14px sans-serif';
const lines = [
  `Day ${World.day}  ${night ? 'MALAM' : 'siang'}`,
  `HP ${Math.round(Player.health)}/${Player.maxHealth}`,
  `Hunger ${Math.round(Player.hunger)}  Thirst ${Math.round(Player.thirst)}`,
  `Stamina ${Math.round(Player.stamina)}`,
  `Inv ${Inventory.usedSlots()}/${Inventory.capacity}`,
  `Kayu ${Inventory.count('wood')}  Batu ${Inventory.count('stone')}`,
  `Serat ${Inventory.count('fiber')}  Makanan mentah ${Inventory.count('rawFood')}`,
  `Makanan ${Inventory.count('food')}  Air ${Inventory.count('fuel')}`,
  `Torch ${Inventory.count('torch')}  Spear ${Inventory.count('spear')}`,
  `Komponen ${Inventory.count('component')}`,
  `Daya ${Power.consumption}/${Power.supply}${Power.overloaded() ? ' OVERLOAD' : ''}`,
  `Slot: ${Hotbar.get(0) || '-'}|${Hotbar.get(1) || '-'}|${Hotbar.get(2) || '-'}|${Hotbar.get(3) || '-'}`,
  'WASD gerak | Shift sprint | E aksi | C craft | 1-4 pilih slot',
];
let yy = 30;
for (const l of lines) { ctx.fillText(l, 26, yy); yy += 15; }

// hotbar visual (slots 1-4)
const slotW = 52, slotH = 52, gap = 8;
const hx = 12, hy = h - slotH - 12;
for (let i = 0; i < 4; i++) {
  const sx = hx + i * (slotW + gap);
  const active = (i === Hotbar.selected);
  ctx.fillStyle = active ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.5)';
  ctx.fillRect(sx, hy, slotW, slotH);
  ctx.strokeStyle = active ? '#ffd54f' : '#ffffff';
  ctx.lineWidth = active ? 3 : 2;
  ctx.strokeRect(sx, hy, slotW, slotH);
  const item = Hotbar.get(i);
  if (item) {
    ctx.fillStyle = item === 'torch' ? '#ffeb3b' : item === 'spear' ? '#9e9e9e' : '#4caf50';
    ctx.beginPath();
    ctx.arc(sx + slotW/2, hy + slotH/2 - 8, 14, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.startsWith('build:') ? item.slice(6)[0].toUpperCase() : item[0].toUpperCase(), sx + slotW/2, hy + slotH/2 + 4);
    ctx.textAlign = 'start';
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.fillText(String(i+1), sx + 6, hy + 24);
}

// messages
for (let i = 0; i < Messages.length; i++) {
  const m = Messages[i];
  const alpha = Math.min(1, m.ttl / 40);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffe5e5';
  ctx.fillText(m.text, w / 2 - ctx.measureText(m.text).width / 2, h - 60 - i * 20);
  ctx.globalAlpha = 1;
  m.ttl--;
  if (m.ttl <= 0) Messages.splice(i--, 1);
}

// tutorial overlay
if (!Tutorial.isDone()) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  const t = Tutorial.currentText();
  ctx.fillText(t, w / 2 - ctx.measureText(t).width / 2, h / 2 - 20);
  ctx.font = '16px sans-serif';
  ctx.fillText('Tekan E untuk aksi di dekat objek', w / 2 - ctx.measureText('Tekan E untuk aksi di dekat objek').width / 2, h / 2 + 20);
}

// win / loss overlay
if (Progression.escaped) {
  ctx.fillStyle = 'rgba(0,80,0,0.7)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#a5d6a7';
  ctx.font = '36px sans-serif';
  const wt = 'EVAKUASI BERHASIL';
  ctx.fillText(wt, w / 2 - ctx.measureText(wt).width / 2, h / 2 - 30);
  ctx.font = '18px sans-serif';
  const ws = `Hari bertahan: ${World.day}. Tekan R untuk main ulang.`;
  ctx.fillText(ws, w / 2 - ctx.measureText(ws).width / 2, h / 2 + 10);
}
if (Player.health <= 0 && !Progression.escaped) {
  ctx.fillStyle = 'rgba(80,0,0,0.7)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ef9a9a';
  ctx.font = '36px sans-serif';
  const lt = 'KAMU MATI';
  ctx.fillText(lt, w / 2 - ctx.measureText(lt).width / 2, h / 2 - 30);
  ctx.font = '18px sans-serif';
  const ls = `Hari bertahan: ${World.day}. Tekan R untuk main ulang.`;
  ctx.fillText(ls, w / 2 - ctx.measureText(ls).width / 2, h / 2 + 10);
}
}

function d(x1, y1, x2, y2) { return Math.hypot(x1 - x2, y1 - y2); }
