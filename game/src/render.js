// Wilderness Survival - rendering (authored by the agent).
// Canvas 2D: world, player, animals, resources, buildings, UI, day/night overlay.

import { World, Player, Inventory, Hotbar, Buildings, Power, Progression, Tutorial, Trees, Stones, FiberPlants, FoodPlants, WaterPools, Animals, Messages, addMessage, getInteractableHint } from './world.js';
import { Input } from './input.js';

export function initRender(ctx) {
  // nothing to preload: pure shapes and colors
}

/** Draw a humanoid silhouette: head, body, arms, legs, facing direction. */
function drawHumanoid(ctx, x, y, facingX, facingY, walkFrame, flash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facingX >= 0 ? 1 : -1, 1);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs (simple walking animation)
  const legOffset = walkFrame > 0 ? Math.sin((walkFrame / 8) * Math.PI * 2) * 4 : 0;
  ctx.fillStyle = flash > 0 ? '#ff9999' : '#5a4a3a';
  ctx.fillRect(-6, 8 + legOffset, 4, 10);
  ctx.fillRect(2, 8 - legOffset, 4, 10);

  // body
  ctx.fillStyle = flash > 0 ? '#ff9999' : '#c0a080';
  ctx.fillRect(-8, -4, 16, 10);

  // arms
  const armOffset = walkFrame > 0 ? Math.cos((walkFrame / 8) * Math.PI * 2) * 3 : 0;
  ctx.fillStyle = flash > 0 ? '#ff9999' : '#c0a080';
  ctx.fillRect(-12, -2 + armOffset, 6, 5);
  ctx.fillRect(6, -2 - armOffset, 6, 5);

  // head
  ctx.fillStyle = flash > 0 ? '#ff9999' : '#e0b090';
  ctx.beginPath();
  ctx.arc(0, -10, 7, 0, Math.PI * 2);
  ctx.fill();

  // eyes (facing direction)
  ctx.fillStyle = '#000';
  const eyeX = facingX >= 0 ? 3 : -3;
  ctx.fillRect(eyeX - 1, -11, 2, 2);
  ctx.fillRect(eyeX - 1, -9, 2, 2);

  ctx.restore();
}

/** Draw a four-legged animal silhouette. */
function drawAnimal(ctx, a, walkFrame, flash) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(a.lastVx >= 0 ? 1 : -1, 1);

  const bodyColor = a.kind === 'wolf' ? (flash > 0 ? '#ff9999' : '#7a4a4a') : (flash > 0 ? '#ffcccc' : '#d0d0d0');
  const legOffset = walkFrame > 0 ? Math.sin((walkFrame / 8) * Math.PI * 2) * 3 : 0;

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-5, 6 + legOffset, 3, 8);
  ctx.fillRect(2, 6 - legOffset, 3, 8);

  // body
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-8, 0, 16, 8);

  // neck + head
  ctx.fillStyle = bodyColor;
  ctx.fillRect(8, -4, 6, 6);
  ctx.beginPath();
  ctx.arc(14, -6, 5, 0, Math.PI * 2);
  ctx.fill();

  // tail
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.quadraticCurveTo(-12, 0, -10, 6);
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
}

export function render(ctx, w, h) {
  const light = World.lightLevel();
  const night = World.isNight();

  // ---- PALETTE (nature harmony, value contrast for readability) ----
  const SKY = night ? '#1e2a3a' : '#6a9edb';
  const GROUND = night ? '#3a4a4a' : '#7fb06f';
  const GROUND_DARK = night ? '#223030' : '#6a9a5f';
  const WATER_DAY = '#4a90d9';
  const WATER_NIGHT = '#1e3a5a';
  const TREE_TRUNK = '#7d5a3f';
  const TREE_TRUNK_NIGHT = '#4a5a4a';
  const TREE_LEAF = '#6fa86f';
  const TREE_LEAF_NIGHT = '#354a3a';
  const STONE = '#a0a8b0';
  const STONE_NIGHT = '#6a727a';

  // ---- SKY & GROUND ----
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, w, h);

  // sun / moon sebagai indikator waktu di sudut kanan atas (HUD layer, bukan world)
  // Render di akhir, setelah HUD, sebagai indikator kecil

  // ambient night tint (subtle, keeps world readable)
  if (night) {
    ctx.fillStyle = 'rgba(10, 16, 30, 0.30)';
    ctx.fillRect(0, 0, w, h);
    // stars
    ctx.fillStyle = '#ffffff';
    for (let si = 0; si < 30; si++) {
      const sx = ((si * 97) % w);
      const sy = ((si * 53) % (h * 0.52));
      const a = 0.3 + (si % 7) * 0.1;
      ctx.globalAlpha = a;
      ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // ---- WATER POOLS ----
  for (const p of WaterPools) {
    const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
    grad.addColorStop(0, night ? WATER_NIGHT : WATER_DAY);
    grad.addColorStop(1, night ? '#2d4a6e' : '#5aa0e9');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = night ? '#4a6a8a' : '#6ea8d9';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ---- GROUND VARIATION (subtle terrain patches, consistent scale) ----
  ctx.fillStyle = night ? 'rgba(60, 70, 60, 0.5)' : 'rgba(120, 160, 100, 0.15)';
  for (let i = 0; i < 18; i++) {
    const gx = ((i * 137) % World.width);
    const gy = ((i * 97) % World.height);
    const r = 25 + (i * 5) % 25;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- STONES ----
  for (const s of Stones) {
    // organic stone shape from position seed
    const ss = Math.abs((s.x * 11 + s.y * 17) % 100) / 100;
    const r = 6 + (ss * 5) | 0;
    const bx = s.x + (ss * 0.3 - 0.15) * 8;
    const by = s.y + ((1 - ss) * 0.3 - 0.15) * 8;
    ctx.fillStyle = night ? STONE_NIGHT : STONE;
    ctx.beginPath();
    ctx.moveTo(bx + r * 0.4, by - r * 0.8);
    ctx.lineTo(bx + r * 0.9, by - r * 0.2);
    ctx.lineTo(bx + r * 0.7, by + r * 0.4);
    ctx.lineTo(bx + r * 0.2, by + r * 0.9);
    ctx.lineTo(bx - r * 0.4, by + r * 0.5);
    ctx.lineTo(bx - r * 0.8, by - r * 0.1);
    ctx.lineTo(bx - r * 0.3, by - r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = night ? '#3a424a' : '#7a828a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = night ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(bx - r * 0.3, by - r * 0.4, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- TREES ----
  for (const t of Trees) {
    // deterministic shape variation from position (no per-frame randomness)
    const s = Math.abs((t.x * 7 + t.y * 13) % 100) / 100;
    const trunkW = 8 + (s * 6) | 0;
    const trunkH = 22 + (s * 10) | 0;
    const leafR = 18 + (s * 10) | 0;

    // trunk (consistent with TILE scale)
    ctx.fillStyle = night ? TREE_TRUNK_NIGHT : TREE_TRUNK;
    ctx.fillRect(t.x - trunkW / 2, t.y - trunkH, trunkW, trunkH);
    // foliage
    ctx.fillStyle = night ? TREE_LEAF_NIGHT : TREE_LEAF;
    ctx.beginPath();
    ctx.arc(t.x, t.y - trunkH - 6, leafR, 0, Math.PI * 2);
    ctx.fill();
    // foliage highlight (top-left light source)
    ctx.fillStyle = night ? 'rgba(100,140,100,0.3)' : 'rgba(140,180,120,0.4)';
    ctx.beginPath();
    ctx.arc(t.x - leafR / 3, t.y - trunkH - 6 - leafR / 3, leafR * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // damage bar if being chopped
    if (t.hp < 3) {
      ctx.fillStyle = '#000';
      ctx.fillRect(t.x - 14, t.y - trunkH - 10, 28, 5);
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(t.x - 13, t.y - trunkH - 9, (t.hp / 3) * 26, 3);
    }
  }

  // ---- FOOD PLANTS ----
  for (const f of FoodPlants) {
    ctx.fillStyle = f.ripe ? '#e85d75' : '#7cb342';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e5a2e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3e7c3f';
    ctx.fillRect(f.x - 2, f.y - 10, 4, 10);
  }
  // ---- ANIMALS ----
  for (const a of Animals) {
    const wolfAggro = a.kind === 'wolf' && distance(Player.x, Player.y, a.x, a.y) < 260;
    drawAnimal(ctx, a, a.walkFrame, wolfAggro ? 10 : 0);
    if (wolfAggro) {
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.arc(a.x, a.y - 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- BUILDINGS & ENTITIES (sorted by Y for correct overlap) ----
  const renderables = [];
  for (const b of Buildings) renderables.push({ kind: 'building', obj: b, y: b.y + b.h / 2 });
  renderables.push({ kind: 'player', obj: Player, y: Player.y + Player.radius / 2 });
  renderables.sort((a, b) => a.y - b.y);

  for (const r of renderables) {
    if (r.kind === 'building') {
      const b = r.obj;
      let fill = '#8d6e4f';
      let glow = false;
      if (b.type === 'campfire') { fill = b.on ? '#ffb74d' : '#a0522d'; glow = b.on; }
      else if (b.type === 'storage') fill = '#78909c';
      else if (b.type === 'workbench') fill = b.on ? '#4caf50' : '#5d6d7e';
      else if (b.type === 'lamp') { fill = b.on ? '#fff176' : '#9e9e9e'; glow = b.on; }
      else if (b.type === 'radio') fill = Progression.radioHp >= 100 ? '#4caf50' : '#b04040';

      ctx.fillStyle = fill;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.stroke();
      // roof line
      ctx.fillStyle = night ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.15)';
      ctx.fillRect(b.x, b.y, b.w, 6);
      // campfire fuel bar
      if (b.type === 'campfire' && b.on) {
        ctx.fillStyle = '#000';
        ctx.fillRect(b.x, b.y - 7, b.w, 5);
        ctx.fillStyle = '#ffb74d';
        ctx.fillRect(b.x + 1, b.y - 6, (b.w - 2) * (b.fuel / 100), 3);
      }
      // radio progress
      if (b.type === 'radio') {
        ctx.fillStyle = '#fff';
        ctx.font = '10px sans-serif';
        ctx.fillText(`Radio ${Math.round(Progression.radioHp)}%`, b.x + 3, b.y + b.h / 2 + 4);
        ctx.fillStyle = '#333';
        ctx.fillRect(b.x + 3, b.y + b.h + 4, b.w - 6, 5);
        ctx.fillStyle = '#4caf50';
        ctx.fillRect(b.x + 3, b.y + b.h + 4, (b.w - 6) * (Progression.radioHp / 100), 5);
      }
      // lamp glow
      if (glow) {
        const grad = ctx.createRadialGradient(b.x + b.w / 2, b.y + b.h / 2, 0, b.x + b.w / 2, b.y + b.h / 2, 90);
        grad.addColorStop(0, 'rgba(255,240,150,0.35)');
        grad.addColorStop(1, 'rgba(255,240,150,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(b.x - 40, b.y - 40, b.w + 80, b.h + 80);
      }
    } else if (r.kind === 'player') {
      const p = r.obj;
      const facingX = p.lastVx !== 0 ? p.lastVx : 1;
      const facingY = p.lastVy !== 0 ? p.lastVy : 0;
      drawHumanoid(ctx, p.x, p.y, facingX, facingY, p.walkFrame, p.damageFlash);

      // held item highlight
      if (p.selectedTool === 'torch') {
        ctx.fillStyle = night ? '#fff176' : '#ffeb3b';
        ctx.beginPath();
        ctx.arc(p.x, p.y - p.radius - 10, 7, 0, Math.PI * 2);
        ctx.fill();
        const tgrad = ctx.createRadialGradient(p.x, p.y - 10, 0, p.x, p.y - 10, 70);
        tgrad.addColorStop(0, 'rgba(255,240,150,0.4)');
        tgrad.addColorStop(1, 'rgba(255,240,150,0)');
        ctx.fillStyle = tgrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 10, 70, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.selectedTool === 'spear') {
        ctx.fillStyle = '#9e9e9e';
        const sx = facingX > 0 ? 14 : -14;
        const sy = facingY > 0 ? 8 : -8;
        ctx.fillRect(p.x + sx - 2, p.y + sy - 2, 12, 4);
      }
    }
  }

  // ---- NIGHT VIGNETTE (readable, not near-black) ----
  if (night) {
    const reach = Player.selectedTool === 'torch' ? 220 : 150;
    const grad = ctx.createRadialGradient(Player.x, Player.y, 0, Player.x, Player.y, reach);
    grad.addColorStop(0, 'rgba(10, 16, 30, 0.15)');
    grad.addColorStop(0.35, 'rgba(10, 16, 30, 0.40)');
    grad.addColorStop(1, 'rgba(10, 16, 30, 0.60)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // ---- POWER OVERLOAD FLASH (subtle) ----
  if (Power.overloaded() && (World.frame % 30 < 15)) {
    ctx.fillStyle = 'rgba(255, 60, 60, 0.10)';
    ctx.fillRect(0, 0, w, h);
  }

  // ================= HUD (always on top, never darkened) =================
  const panelX = 12, panelY = 12, panelW = 300, panelH = 180;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  const lx = panelX + 16;
  let ly = panelY + 20;

  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  const nightLabel = night ? 'MALAM' : 'siang';
  ctx.fillText(`Hari ${World.day}  ${nightLabel}`, lx, ly); ly += 18;

  // Health bar
  ctx.fillStyle = '#444';
  ctx.fillRect(lx, ly, 120, 10);
  ctx.fillStyle = Player.health < 30 ? '#ff4444' : '#4caf50';
  ctx.fillRect(lx, ly, (Player.health / 100) * 120, 10);
  ctx.fillStyle = '#fff';
  ctx.fillText(`HP ${Math.round(Player.health)}/${Player.maxHealth}`, lx + 130, ly + 8); ly += 20;

  // Hunger bar
  ctx.fillStyle = '#444';
  ctx.fillRect(lx, ly, 120, 8);
  ctx.fillStyle = '#ff9800';
  ctx.fillRect(lx, ly, (Player.hunger / 100) * 120, 8);
  ctx.fillStyle = '#fff';
  ctx.fillText(`Lapar ${Math.round(Player.hunger)}`, lx + 130, ly + 6); ly += 20;

  // Stamina bar
  ctx.fillStyle = '#444';
  ctx.fillRect(lx, ly, 120, 8);
  ctx.fillStyle = '#2196f3';
  ctx.fillRect(lx, ly, (Player.stamina / 100) * 120, 8);
  ctx.fillStyle = '#fff';
  ctx.fillText(`Stamina ${Math.round(Player.stamina)}`, lx + 130, ly + 6); ly += 22;

  // Resources row 1
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Kayu ${Inventory.count('wood')}  Batu ${Inventory.count('stone')}  Serat ${Inventory.count('fiber')}`, lx, ly); ly += 16;
  ctx.fillText(`Makanan mentah ${Inventory.count('rawFood')}  Makanan ${Inventory.count('food')}  Air ${Inventory.count('fuel')}`, lx, ly); ly += 16;
  ctx.fillText(`Komponen ${Inventory.count('component')}  Pelipur ${Inventory.count('torch')}  Tombak ${Inventory.count('spear')}`, lx, ly); ly += 16;
  ctx.fillText(`Inv ${Inventory.usedSlots()}/${Inventory.capacity}  Daya ${Power.consumption}/${Power.supply}${Power.overloaded() ? ' !OVERLOAD' : ''}`, lx, ly); ly += 20;

  // Objective
  ctx.fillStyle = '#ffe082';
  ctx.font = '12px bold sans-serif';
  let objective = '';
  if (Progression.escaped) objective = 'TARGET TERCAPAI: Evakuasi berhasil!';
  else if (Progression.radioHp < 100) objective = 'Tujuan: Kumpulkan 5 komponen, perbaiki radio.';
  else objective = 'Tujuan: Nyalakan radio dan tunggu evakuasi.';
  ctx.fillText(objective, lx, ly); ly += 18;

  // Controls hint
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD gerak | Shift sprint | E aksi | C craft | 1-4 slot | T tutorial', lx, ly);

  // ================= HOTBAR (bottom left) =================
  const slotW = 52, slotH = 52, gap = 8;
  const hx2 = 12, hy = h - slotH - 12;
  for (let i = 0; i < 4; i++) {
    const sx = hx2 + i * (slotW + gap);
    const active = (i === Hotbar.selected);
    ctx.fillStyle = active ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.55)';
    ctx.fillRect(sx, hy, slotW, slotH);
    ctx.strokeStyle = active ? '#ffd54f' : '#ffffff';
    ctx.lineWidth = active ? 3 : 2;
    ctx.strokeRect(sx, hy, slotW, slotH);
    const item = Hotbar.get(i);
    if (item) {
      const isBuild = item.startsWith('build:');
      ctx.fillStyle = item === 'torch' ? '#ffeb3b' : item === 'spear' ? '#9e9e9e' : item === 'campfire' ? '#ffb74d' : item === 'storage' ? '#78909c' : item === 'workbench' ? '#4caf50' : item === 'lamp' ? '#fff176' : '#4caf50';
      // Draw item shape instead of letter
      const cx = sx + slotW / 2;
      const cy = hy + slotH / 2 - 8;
      if (isBuild) {
        // building icon: simple square with detail
        ctx.fillRect(cx - 10, cy - 10, 20, 20);
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 6, cy - 6, 4, 4);
        ctx.fillRect(cx + 2, cy - 6, 4, 4);
        ctx.fillRect(cx - 6, cy + 2, 4, 4);
        ctx.fillRect(cx + 2, cy + 2, 4, 4);
      } else if (item === 'torch') {
        // torch: stick + flame
        ctx.fillStyle = '#5d4037';
        ctx.fillRect(cx - 2, cy - 4, 4, 14);
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath();
        ctx.arc(cx, cy - 10, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (item === 'spear') {
        // spear: long stick + point
        ctx.fillStyle = '#9e9e9e';
        ctx.fillRect(cx - 2, cy - 14, 4, 14);
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 14);
        ctx.lineTo(cx, cy - 18);
        ctx.lineTo(cx + 4, cy - 14);
        ctx.fill();
      } else if (item === 'wood') {
        // wood: log
        ctx.fillStyle = '#5d4037';
        ctx.fillRect(cx - 8, cy - 6, 16, 12);
        ctx.fillStyle = '#3e2723';
        ctx.fillRect(cx - 2, cy - 8, 4, 16);
      } else if (item === 'stone') {
        // stone: rock shape
        ctx.fillStyle = '#727B7E';
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy + 2);
        ctx.lineTo(cx + 4, cy - 2);
        ctx.lineTo(cx + 6, cy + 6);
        ctx.lineTo(cx - 2, cy + 8);
        ctx.lineTo(cx - 8, cy + 4);
        ctx.closePath();
        ctx.fill();
      } else if (item === 'fiber') {
        // fiber: small bundle
        ctx.fillStyle = '#728354';
        for (let k = -3; k <= 3; k += 3) {
          ctx.fillRect(cx + k, cy - 5, 2, 10);
        }
      } else if (item === 'rawFood') {
        // raw food: meat chunk
        ctx.fillStyle = '#e85d75';
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d32f2f';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      } else if (item === 'food') {
        // cooked food: plate
        ctx.fillStyle = '#4caf50';
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2e7d32';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      } else if (item === 'fuel') {
        // fuel: drop
        ctx.fillStyle = '#487C8A';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 6);
        ctx.lineTo(cx + 5, cy);
        ctx.arcTo(cx + 7, cy + 2, cx, cy + 8, 4);
        ctx.lineTo(cx - 7, cy + 2);
        ctx.arcTo(cx - 7, cy, cx, cy - 6, 4);
        ctx.fill();
      } else if (item === 'component') {
        // component: gear
        ctx.fillStyle = '#727B7E';
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 2, cy - 7, 4, 2);
        ctx.fillRect(cx - 2, cy + 5, 4, 2);
        ctx.fillRect(cx - 7, cx - 2, 2, 4);
        ctx.fillRect(cx + 5, cy - 2, 2, 4);
      } else {
        // fallback: circle with first letter
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item[0].toUpperCase(), cx, cy + 3);
        ctx.textAlign = 'start';
      }
      if (!isBuild && Inventory.count(item) > 1) {
        ctx.fillStyle = '#fff';
        ctx.font = '10px sans-serif';
        ctx.fillText(`x${Inventory.count(item)}`, sx + slotW - 14, hy + slotH - 6);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.fillText(String(i + 1), sx + 6, hy + 24);
  }

  // ================= MESSAGES (center-bottom, fade out) =================
  for (let i = 0; i < Messages.length; i++) {
    const m = Messages[i];
    const alpha = Math.min(1, m.ttl / 40);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffe5e5';
    ctx.font = '14px sans-serif';
    const tw = ctx.measureText(m.text).width;
    ctx.fillText(m.text, w / 2 - tw / 2, h - 50 - i * 22);
    ctx.globalAlpha = 1;
    m.ttl--;
    if (m.ttl <= 0) Messages.splice(i--, 1);
  }

  // ================= INTERACT HINT (only when near object) =================
  const hint = getInteractableHint();
  if (hint) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(w / 2 - ctx.measureText(hint).width / 2 - 10, h - 110, ctx.measureText(hint).width + 20, 26);
    ctx.fillStyle = '#fff';
    ctx.font = '14px bold sans-serif';
    ctx.fillText(hint, w / 2 - ctx.measureText(hint).width / 2, h - 92);
  }

  // ================= TUTORIAL (small corner panel, closable) =================
  if (!Tutorial.isDone() && !Tutorial.closed) {
    const tx = 12, ty = h - 200, tw = 300, th = 90;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx, ty, tw, th);
    ctx.fillStyle = '#fff';
    ctx.font = '13px bold sans-serif';
    ctx.fillText('TUTORIAL', tx + 12, ty + 20);
    ctx.font = '12px sans-serif';
    ctx.fillText(Tutorial.currentText(), tx + 12, ty + 42);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Tekan T untuk tutup/buka tutorial', tx + 12, ty + 62);
    ctx.fillText('Langkah ' + (Tutorial.step + 1) + ' dari 8', tx + 12, ty + 78);
  }

  // sun / moon indicator (top right corner, HUD layer)
  ctx.fillStyle = night ? '#dcebf7' : '#ffd166';
  ctx.beginPath();
  ctx.arc(w - 60, 40, night ? 22 : 28, 0, Math.PI * 2);
  ctx.fill();

  // ================= WIN / LOSS OVERLAY =================
  if (Progression.escaped) {
    ctx.fillStyle = 'rgba(0, 80, 0, 0.75)';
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
    ctx.fillStyle = 'rgba(80, 0, 0, 0.75)';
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
