// Wilderness Survival - main loop (authored by the agent).
// Reads input, updates world, renders frame. Pure ES module, no network.

import { Input } from './input.js';
import { World, Player, Inventory, Hotbar, Buildings, Crafting, Cooking, Power, Progression, Tutorial, Entities, Trees, Stones, FiberPlants, FoodPlants, WaterPools, Animals, Messages, addMessage, initWorld, updateWorld } from './world.js';
import { initRender, render, imagesLoaded, imageLoadErrorMsg } from './render.js';
import { initEntities, handleCraft } from './entities.js';

// --- DIAGNOSTIK: error listener secepat mungkin, sebelum apa pun ---
window.addEventListener('error', (e) => {
  console.error('[DIAG] Uncaught error:', e.message, 'at', e.filename + ':' + e.lineno);
  const p = document.getElementById('diag-panel');
  if (p) p.textContent += '\nERROR: ' + e.message + ' at ' + e.filename + ':' + e.lineno;
});
window.addEventListener('unhandledrejection', (e) => {
  console.error('[DIAG] Unhandled rejection:', String(e.reason));
  const p = document.getElementById('diag-panel');
  if (p) p.textContent += '\nREJECTION: ' + String(e.reason);
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

// --- DIAGNOSTIK: debug panel DOM (tetap terlihat jika canvas gagal render) ---
const diagPanel = document.createElement('div');
diagPanel.id = 'diag-panel';
diagPanel.style.cssText = 'position:absolute;right:10px;bottom:10px;width:300px;max-height:220px;background:rgba(0,0,0,0.85);color:#0f0;font-family:monospace;font-size:11px;padding:8px;border:2px solid #0f0;z-index:10000;overflow:auto;pointer-events:none;';
diagPanel.innerHTML =
  '<div>DIAGNOSTIK (temporary)</div>' +
  '<div>frameCount: 0</div>' +
  '<div>lastKeyDown: -</div>' +
  '<div>lastKeyUp: -</div>' +
  '<div>interact: false</div>' +
  '<div>dx/dy: 0/0</div>' +
  '<div>playerBefore: x=0 y=0</div>' +
  '<div>playerAfter: x=0 y=0</div>' +
  '<div>health: 100</div>' +
  '<div>escaped: false</div>';
document.body.appendChild(diagPanel);

let diagFrame = 0;
let diagLastUpdate = 0;
let diagHidden = false;
window.addEventListener('keydown', (e) => {
  if (e.key === '`') {
    diagHidden = !diagHidden;
    const p = document.getElementById('diag-panel');
    if (p) p.style.display = diagHidden ? 'none' : '';
  }
});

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

  diagFrame++;

  // --- LOADING STATE: tunggu aset selesai dimuat sebelum bermain ---
  if (!imagesLoaded()) {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Memuat aset...', canvas.width / 2, canvas.height / 2);
    ctx.textAlign = 'start';
    const err = imageLoadErrorMsg();
    if (err) {
      ctx.fillStyle = '#ff4444';
      ctx.font = '14px sans-serif';
      ctx.fillText(err, canvas.width / 2, canvas.height / 2 + 24);
    }
    requestAnimationFrame(frame);
    return;
  }

  // Tangkap input SEBELUM Input.tick (tick membersihkan justPressed)
  const keysBeforeTick = new Set(Input.keys);

  Input.tick();

  // Nilai gerak yang akan dibaca updateWorld (setelah tick)
  const moveDx = Input.dx();
  const moveDy = Input.dy();
  const moveLen = Math.hypot(moveDx, moveDy);

  // movement vector (untuk Player.vx/vy di main, tidak dipakai updateWorld)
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
      addMessage(`Dipesan: ${item === 'torch' ? 'Torch' : 'Spear'}.`);
    } else if (item && item.startsWith('build:')) {
      addMessage(`Slot bangunan: ${item.slice(6)}.`);
    } else {
      Player.selectedTool = null;
      addMessage('Slot kosong.');
    }
  }

  // craft (C key)
  if (Input.craft) {
    handleCraft(Input);
  }

  // toggle tutorial (T key)
  if (Input.tutorialToggle && !Tutorial.isDone()) {
    Tutorial.toggle();
  }

  // --- DIAGNOSTIK: posisi pemain sebelum updateWorld ---
  const pxBefore = Player.x;
  const pyBefore = Player.y;

  updateWorld(Input);

  // --- DIAGNOSTIK: posisi pemain setelah updateWorld ---
  const pxAfter = Player.x;
  const pyAfter = Player.y;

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

  // --- DIAGNOSTIK: update panel maks 4x/detik ---
  const diagNow = performance.now();
  if (diagNow - diagLastUpdate >= 250) {
    diagLastUpdate = diagNow;
    const p = document.getElementById('diag-panel');
    if (p && !diagHidden) {
      p.innerHTML =
        '<div>DIAGNOSTIK (temporary)</div>' +
        '<div>frameCount: ' + diagFrame + '</div>' +
        '<div>lastKeyDown: ' + (Input.lastKeyDown ?? '-') + '</div>' +
        '<div>lastKeyUp: ' + (Input.lastKeyUp ?? '-') + '</div>' +
        '<div>interact: ' + Input.interact + '</div>' +
        '<div>dx/dy: ' + moveDx + '/' + moveDy + '</div>' +
        '<div>playerBefore: x=' + Math.round(pxBefore) + ' y=' + Math.round(pyBefore) + '</div>' +
        '<div>playerAfter: x=' + Math.round(pxAfter) + ' y=' + Math.round(pyAfter) + '</div>' +
        '<div>health: ' + Math.round(Player.health) + '</div>' +
        '<div>escaped: ' + Progression.escaped + '</div>';
    }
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
