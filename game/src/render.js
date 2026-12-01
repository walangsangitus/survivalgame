// Wilderness Survival - rendering (authored by the agent).
// Canvas 2D: world, player, animals, resources, buildings, UI, day/night overlay.
// Sprite assets (PIL-generated PNG, transparent) loaded from game/assets/.

import { World, Player, Inventory, Hotbar, Buildings, Power, Progression, Tutorial, Trees, Stones, FiberPlants, FoodPlants, WaterPools, Animals, Messages, addMessage, getInteractableHint, distance, Layout, Components } from './world.js';
import { Input } from './input.js';

// ---- Sprite assets (loaded lazily, transparent PNG) ----
const IMG = {};
let imagesReady = false;
const SPRITE_NAMES = ['spr_tree_oak', 'spr_tree_pine', 'spr_stone_field', 'spr_player_idle_0', 'spr_player_walk_1', 'spr_effect_campfire', 'spr_building_radio'];
let imageLoadError = null;

export function imagesLoaded() {
  return imagesReady;
}

export function imageLoadErrorMsg() {
  return imageLoadError;
}

export function initRender(ctx) {
  let loaded = 0;
  for (const n of SPRITE_NAMES) {
    IMG[n] = new Image();
    IMG[n].src = `./assets/${n}.png`;
    IMG[n].onload = () => {
      loaded++;
      if (loaded === SPRITE_NAMES.length) imagesReady = true;
    };
    IMG[n].onerror = () => {
      imageLoadError = 'Gagal memuat aset: ./assets/' + n + '.png';
      console.warn('[render] ' + imageLoadError);
      loaded++;
      if (loaded === SPRITE_NAMES.length) imagesReady = true;
    };
  }
}

/** Draw an illustrated humanoid: head with hair, jacketed body, arms, legs, facing direction, walk cycle. */
function drawHumanoid(ctx, x, y, facingX, facingY, walkFrame, flash) {
  const f = flash > 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facingX >= 0 ? 1 : -1, 1);

  // body bob during walk
  const bob = walkFrame > 0 ? Math.abs(Math.sin((walkFrame / 8) * Math.PI * 2)) * 2 : 0;
  ctx.translate(0, -bob);

  // ---- contact shadow under feet ----
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---- legs (pants) ----
  const legSwing = walkFrame > 0 ? Math.sin((walkFrame / 8) * Math.PI * 2) * 5 : 0;
  ctx.fillStyle = f ? '#ff9999' : '#4a3a32';
  ctx.fillRect(-6, 11 - bob + legSwing, 5, 11);
  ctx.fillRect(1, 11 - bob - legSwing, 5, 11);
  // boots
  ctx.fillStyle = f ? '#ff9999' : '#2a2222';
  ctx.fillRect(-6, 21 - bob + legSwing, 5, 4);
  ctx.fillRect(1, 21 - bob - legSwing, 5, 4);

  // ---- body (jacket) ----
  ctx.fillStyle = f ? '#ff9999' : '#b08d6e';
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-10, 7);
  ctx.lineTo(-4, 9);
  ctx.lineTo(4, 9);
  ctx.lineTo(10, 7);
  ctx.lineTo(10, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = f ? '#ff9999' : '#5a4a3a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // collar
  ctx.fillStyle = f ? '#ff9999' : '#8d6e4f';
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(0, -9);
  ctx.lineTo(6, -4);
  ctx.closePath();
  ctx.fill();

  // ---- arms ----
  const armSwing = walkFrame > 0 ? Math.cos((walkFrame / 8) * Math.PI * 2) * 4 : 0;
  ctx.fillStyle = f ? '#ff9999' : '#e0b090';
  ctx.fillRect(-13, -1 + armSwing, 7, 5);
  ctx.fillRect(6, -1 - armSwing, 7, 5);
  // hands
  ctx.fillStyle = f ? '#ff9999' : '#c0a080';
  ctx.fillRect(-13, 3 + armSwing, 4, 4);
  ctx.fillRect(6, 3 - armSwing, 4, 4);

  // ---- head ----
  ctx.fillStyle = f ? '#ff9999' : '#e0b090';
  ctx.beginPath();
  ctx.arc(0, -11, 8, 0, Math.PI * 2);
  ctx.fill();
  // hair (top of head)
  ctx.fillStyle = f ? '#ff9999' : '#3e2723';
  ctx.beginPath();
  ctx.arc(0, -13, 8, 0, Math.PI);
  ctx.fill();
  // eyes (facing direction)
  ctx.fillStyle = '#000';
  const eyeX = facingX >= 0 ? 3 : -3;
  ctx.fillRect(eyeX - 1, -12, 2, 2);
  ctx.fillRect(eyeX - 1, -10, 2, 2);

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

/** Contact shadow directly under object base (dark ellipse). */
function drawContactShadow(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, h / 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Drop shadow offset bottom-right (consistent light from top-left). */
function drawDropShadow(ctx, x, y, w, h, ox, oy) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + ox, y + oy, w / 2, h / 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Pine tree: tall thin trunk, layered triangular foliage. */
function drawTreePine(ctx, x, y, night) {
  if (!imagesReady || !IMG.tree_pine) return;
  // anchor di alas pohon (center x, base y)
  const cx = x;
  const cy = y;
  ctx.drawImage(IMG.tree_pine, cx - IMG.tree_pine.width / 2, cy - IMG.tree_pine.height);
}

/** Oak tree: gambar dari sprite PNG. */
function drawTreeOak(ctx, x, y, night) {
  if (!imagesReady || !IMG.tree_oak) return;
  const cx = x;
  const cy = y;
  ctx.drawImage(IMG.tree_oak, cx - IMG.tree_oak.width / 2, cy - IMG.tree_oak.height);
}

/** Tree stump: cut trunk with rings. */
function drawStump(ctx, x, y, night) {
  const w = 18, h = 12;
  ctx.fillStyle = night ? '#5a6a5a' : '#7d5a3f';
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.strokeStyle = night ? '#3a424a' : '#5a4a3a';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y - h, w, h);
  // rings
  ctx.strokeStyle = night ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let r = 4; r < w / 2 - 2; r += 4) {
    ctx.beginPath();
    ctx.arc(x, y - h / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawContactShadow(ctx, x, y + 2, w, 6);
}

/** Grass clump: tufts of grass. */
function drawGrassClump(ctx, x, y, night) {
  const grassColor = night ? '#3a4a3a' : '#5a8a5a';
  ctx.fillStyle = grassColor;
  for (let i = 0; i < 5; i++) {
    const dx = ((i * 17) % 7) - 3;
    const dy = y - 4 - (i % 2) * 2;
    ctx.fillRect(x + dx, dy, 2, 6 + (i % 3));
  }
  drawContactShadow(ctx, x, y + 2, 10, 4);
}

/** Jalur tanah: rantai elips sepanjang waypoint (deterministik, tanpa random per frame). */
function drawDirtPath(ctx, pts, halfW, night) {
  const col = night ? '#4a4238' : '#a08a62';
  ctx.fillStyle = col;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const steps = Math.max(2, Math.ceil(distance(a.x, a.y, b.x, b.y) / 12));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      ctx.beginPath();
      ctx.ellipse(x, y, halfW, halfW * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Field rock: small flat stone on ground. */
function drawFieldRock(ctx, x, y, night) {
  const r = 5 + ((x * 7 + y * 11) % 5);
  ctx.fillStyle = night ? '#6a727a' : '#a0a8b0';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.3, y - r * 0.6);
  ctx.lineTo(x + r * 0.8, y - r * 0.1);
  ctx.lineTo(x + r * 0.6, y + r * 0.4);
  ctx.lineTo(x - r * 0.1, y + r * 0.7);
  ctx.lineTo(x - r * 0.8, y + r * 0.2);
  ctx.lineTo(x - r * 0.5, y - r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = night ? '#4a525a' : '#7a828a';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawContactShadow(ctx, x, y + r * 0.5, r * 2, 5);
}

/** Food bush: round bush with berry dots when ripe. */
function drawFoodBush(ctx, x, y, ripe, night) {
  const bushColor = night ? '#3a4a3a' : '#5a8a5a';
  const berryColor = ripe ? '#e85d75' : '#7cb342';

  // drop shadow
  drawDropShadow(ctx, x, y, 22, 14, 4, 6);

  // bush body
  ctx.fillStyle = bushColor;
  ctx.beginPath();
  ctx.arc(x - 6, y, 9, 0, Math.PI * 2);
  ctx.arc(x + 6, y, 9, 0, Math.PI * 2);
  ctx.arc(x, y - 6, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = night ? '#2a322a' : '#3a5a3a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // berries
  ctx.fillStyle = berryColor;
  for (let i = 0; i < 5; i++) {
    const bx = x + ((i * 13) % 9) - 4;
    const by = y + ((i * 7) % 9) - 4;
    ctx.beginPath();
    ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // stem
  ctx.fillStyle = night ? '#3a4a3a' : '#3e5a3e';
  ctx.fillRect(x - 1, y - 10, 2, 6);

  drawContactShadow(ctx, x, y + 8, 20, 6);
}

export function render(ctx, w, h) {
  const light = World.lightLevel();
  const night = World.isNight();

  // ---- PALETTE (nature harmony, value contrast for readability) ----
  const SKY = night ? '#1e2a3a' : '#6a9edb';
  const GROUND = night ? '#4a5a5a' : '#7fb06f';
  const GROUND_DARK = night ? '#324040' : '#6a9a5f';
  const WATER_DAY = '#4a90d9';
  const WATER_NIGHT = '#2a4a6a';
  const TREE_TRUNK = '#7d5a3f';
  const TREE_TRUNK_NIGHT = '#5a6a5a';
  const TREE_LEAF = '#6fa86f';
  const TREE_LEAF_NIGHT = '#4a5a4a';
  const STONE = '#a0a8b0';
  const STONE_NIGHT = '#7a828a';

  // ---- SKY & GROUND ----
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, w, h);

  // sun / moon sebagai indikator waktu di sudut kanan atas (HUD layer, bukan world)
  // Render di akhir, setelah HUD, sebagai indikator kecil

  // ambient night tint (subtle, keeps world readable)
  if (night) {
    ctx.fillStyle = 'rgba(10, 16, 30, 0.20)';
    ctx.fillRect(0, 0, w, h);
  }

  // ---- CLEARING MARKAS + JALUR TANAH (deterministik, di bawah objek) ----
  ctx.fillStyle = night ? '#453d33' : '#93805c';
  ctx.beginPath();
  ctx.ellipse(Layout.spawn.x, Layout.spawn.y, 120, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = night ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawDirtPath(ctx, Layout.pathForest, 16, night);
  drawDirtPath(ctx, Layout.pathWater, 16, night);

  // ---- WATER POOLS (organic edge with sand transition) ----
  for (const p of WaterPools) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const rx = p.w / 2;
    const ry = p.h / 2;

    // sand transition ring around water
    ctx.fillStyle = night ? '#5a6a5a' : '#b39a70';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 8, ry + 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // water body: irregular organic shape using multiple arcs
    const waterGrad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
    waterGrad.addColorStop(0, night ? WATER_NIGHT : WATER_DAY);
    waterGrad.addColorStop(1, night ? '#2d4a6e' : '#5aa0e9');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    // draw irregular blob with 8 control points around center
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const variance = 1 + 0.15 * Math.sin(i * 2.3 + (p.x * 0.01));
      const px = cx + Math.cos(angle) * rx * variance;
      const py = cy + Math.sin(angle) * ry * variance * 0.85;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = night ? '#4a6a8a' : '#6ea8d9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // water highlight (top-left)
    ctx.fillStyle = night ? 'rgba(200,220,240,0.15)' : 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.arc(cx - rx * 0.3, cy - ry * 0.3, rx * 0.25, 0, Math.PI * 2);
    ctx.fill();

    drawContactShadow(ctx, cx, cy + ry + 2, rx * 1.5, 6);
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

  // ---- STONES (sprite PNG, shadow baked di dalam) ----
  for (const s of Stones) {
    if (!imagesReady || !IMG.stone_field) continue;
    ctx.drawImage(IMG.stone_field, s.x - IMG.stone_field.width / 2, s.y - IMG.stone_field.height / 2);
  }

  // ---- COMPONENT PICKUPS (puing logam kecil, gather dengan E) ----
  for (const c of Components) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 6, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // badan puing
    ctx.fillStyle = night ? '#8a6a3a' : '#b08040';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = night ? '#3a322a' : '#5a4222';
    ctx.lineWidth = 2;
    ctx.stroke();
    // poros tengah (baca sebagai komponen mesin)
    ctx.fillStyle = night ? '#c8c0b0' : '#e8e0d0';
    ctx.fillRect(c.x - 1.5, c.y - 5, 3, 10);
    ctx.fillRect(c.x - 5, c.y - 1.5, 10, 3);
  }

  // ---- TREES (two types: pine and oak, sorted by base Y via renderables) ----
  for (const t of Trees) {
    if (t.type === 'pine') {
      drawTreePine(ctx, t.x, t.y, night);
    } else {
      drawTreeOak(ctx, t.x, t.y, night);
    }
    // damage bar if being chopped (above tree)
    if (t.hp < 3) {
      ctx.fillStyle = '#000';
      ctx.fillRect(t.x - 14, t.y - 56, 28, 5);
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(t.x - 13, t.y - 55, (t.hp / 3) * 26, 3);
    }
  }

  // ---- ENVIRONMENT DETAILS (deterministic, cached by position) ----
  // Stumps near some trees, grass clumps, field rocks
  for (let i = 0; i < 12; i++) {
    const sx = ((i * 137) % World.width);
    const sy = ((i * 97) % World.height);
    // skip if too close to a tree or stone
    let tooClose = false;
    for (const t of Trees) { if (Math.hypot(sx - t.x, sy - t.y) < 40) { tooClose = true; break; } }
    for (const s of Stones) { if (Math.hypot(sx - s.x, sy - s.y) < 30) { tooClose = true; break; } }
    if (tooClose) continue;
    if (i % 3 === 0) drawStump(ctx, sx, sy, night);
    else if (i % 3 === 1) drawGrassClump(ctx, sx, sy, night);
    else drawFieldRock(ctx, sx, sy, night);
  }

  // ---- FOOD PLANTS (bushes with berries) ----
  for (const f of FoodPlants) {
    drawFoodBush(ctx, f.x, f.y, f.ripe, night);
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
      drawContactShadow(ctx, b.x + b.w / 2, b.y + b.h + 4, b.w, 8);
      // roof line
      ctx.fillStyle = night ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.15)';
      ctx.fillRect(b.x, b.y, b.w, 6);
      // campfire: logs + flames + glow
      if (b.type === 'campfire') {
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const burning = b.on;

        // logs around fire
        ctx.fillStyle = '#4a3222';
        ctx.fillRect(cx - 14, cy + 2, 8, 10);
        ctx.fillRect(cx + 6, cy + 2, 8, 10);
        ctx.fillRect(cx - 6, cy - 4, 10, 6);
        ctx.strokeStyle = '#3a2212';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 14, cy + 2, 8, 10);
        ctx.strokeRect(cx + 6, cy + 2, 8, 10);
        ctx.strokeRect(cx - 6, cy - 4, 10, 6);

        if (burning) {
          // flames (animated by frame)
          const flamePhase = (World.frame / 10) % 1;
          const flameH = 18 + Math.sin(flamePhase * Math.PI * 2) * 3;
          const flameGrad = ctx.createRadialGradient(cx, cy - 10, 0, cx, cy - 10, 22);
          flameGrad.addColorStop(0, '#ffd54f');
          flameGrad.addColorStop(0.5, '#ffb74d');
          flameGrad.addColorStop(1, 'rgba(255,120,0,0)');
          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 10 - flameH);
          ctx.quadraticCurveTo(cx - 8, cy - 14, cx - 10, cy - 6);
          ctx.quadraticCurveTo(cx - 2, cy - 8, cx, cy - 10 - flameH);
          ctx.moveTo(cx, cy - 10 - flameH);
          ctx.quadraticCurveTo(cx + 8, cy - 14, cx + 10, cy - 6);
          ctx.quadraticCurveTo(cx + 2, cy - 8, cx, cy - 10 - flameH);
          ctx.fill();

          // inner bright flame
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(cx, cy - 14 - flamePhase * 4, 4, 0, Math.PI * 2);
          ctx.fill();

          // glow around fire
          const glowGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 70);
          glowGrad.addColorStop(0, 'rgba(255,180,80,0.35)');
          glowGrad.addColorStop(0.5, 'rgba(255,180,80,0.15)');
          glowGrad.addColorStop(1, 'rgba(255,180,80,0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, 70, 0, Math.PI * 2);
          ctx.fill();

          // fuel bar above fire
          ctx.fillStyle = '#000';
          ctx.fillRect(b.x, b.y - 7, b.w, 5);
          ctx.fillStyle = '#ffb74d';
          ctx.fillRect(b.x + 1, b.y - 6, (b.w - 2) * (b.fuel / 100), 3);
        }

        drawContactShadow(ctx, cx, cy + 10, b.w, 6);
      }
      // radio as antenna device
      if (b.type === 'radio') {
        const repaired = Progression.radioHp >= 100;
        const bodyColor = repaired ? '#4caf50' : '#b04040';
        const cx = b.x + b.w / 2;

        // body
        ctx.fillStyle = bodyColor;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // antenna: thin mast with tip
        ctx.strokeStyle = repaired ? '#a5d6a7' : '#ef9a9a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, b.y);
        ctx.lineTo(cx, b.y - 24);
        ctx.stroke();
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.arc(cx, b.y - 24, 4, 0, Math.PI * 2);
        ctx.fill();

        // base feet
        ctx.fillStyle = '#5d4037';
        ctx.fillRect(b.x - 4, b.y + b.h, b.w + 8, 6);

        // progress band on body
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(b.x + 4, b.y + 7, b.w - 8, 5);
        ctx.fillStyle = repaired ? '#a5d6a7' : '#ef9a9a';
        ctx.fillRect(b.x + 4, b.y + 7, (b.w - 8) * (Progression.radioHp / 100), 5);

        // label above antenna, never covers actor
        ctx.fillStyle = '#fff';
        ctx.font = '11px bold sans-serif';
        const label = repaired ? 'Radio siap' : 'Radio rusak';
        ctx.fillText(label, cx - ctx.measureText(label).width / 2, b.y - 30);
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
  const panelX = 12, panelY = 12, panelW = 300, panelH = 210;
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

  // Controls hint: tetap di dalam panel HUD, baris terakhir
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD gerak | Shift sprint | Spasi/Enter/E aksi | C craft | 1-4 slot | T tutorial', lx, ly);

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
    const tx = 12, pad = 12, tw = 300;
    const textMaxWidth = tw - pad * 2;

    ctx.font = '12px sans-serif';
    const words = Tutorial.currentText().split(' ');
    const lines = [];
    let cur = '';
    for (const word of words) {
      const trial = cur ? cur + ' ' + word : word;
      if (ctx.measureText(trial).width > textMaxWidth && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = trial;
      }
    }
    if (cur) lines.push(cur);

    const lineH = 16;
    const th = pad * 2 + 24 + lines.length * lineH + 34; // header + lines + footer
    // Posisikan di kiri atas, tepat di bawah panel HUD (tidak menabrak hotbar di kiri bawah)
    const ty = panelY + panelH + 12;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx, ty, tw, th);
    ctx.fillStyle = '#fff';
    ctx.font = '13px bold sans-serif';
    ctx.fillText('TUTORIAL', tx + pad, ty + 20);
    ctx.font = '12px sans-serif';
    let tyLine = ty + 40;
    for (const line of lines) {
      ctx.fillText(line, tx + pad, tyLine);
      tyLine += lineH;
    }
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Tekan T untuk tutup/buka tutorial', tx + pad, tyLine + 6);
    ctx.fillText('Langkah ' + (Tutorial.step + 1) + ' dari 8', tx + pad, tyLine + 22);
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
