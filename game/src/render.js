// Wilderness Survival - rendering (authored by the agent).
// Canvas 2D: world, player, animals, resources, UI, day/night overlay.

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

  // UI panel
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(12, 12, 250, 156);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px sans-serif';
  const lines = [
    `Day ${World.day}  ${night ? 'NIGHT' : 'day'}`,
    `HP ${Math.round(Player.health)}/${Player.maxHealth}`,
    `Hunger ${Math.round(Player.hunger)}`,
    `Thirst ${Math.round(Player.thirst)}`,
    `Wood ${Resources.wood}  Stone ${Resources.stone}`,
    `Food ${Resources.food}  Water ${Resources.water}`,
    `Torch ${Resources.torch}  Spear ${Resources.spear}`,
    `Equip: ${Player.selected === 'none' ? 'none' : Player.selected}`,
    'Arrows/WASD move | Space interact | C craft',
  ];
  let yy = 34;
  for (const l of lines) { ctx.fillText(l, 26, yy); yy += 16; }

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

  if (Player.health <= 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '36px sans-serif';
    const t = 'Survival ended';
    ctx.fillText(t, w / 2 - ctx.measureText(t).width / 2, h / 2 - 20);
    ctx.font = '18px sans-serif';
    const s = `Days survived: ${World.day}. Press R to restart.`;
    ctx.fillText(s, w / 2 - ctx.measureText(s).width / 2, h / 2 + 24);
    if (Input.keys.has('r') || Input.keys.has('R')) {
      location.reload();
    }
  }
}

function d(x1, y1, x2, y2) { return Math.hypot(x1 - x2, y1 - y2); }
