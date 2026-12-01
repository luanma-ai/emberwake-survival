// The hand-drawn HUD, the crafting table, and the two ways a night can end.
import {
  COLORS, VIEW_W, VIEW_H, RESOURCES, RECIPES, BEACON_COST,
  phaseName, clockLabel, nightAmount, canAfford, costText, clamp,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  roundRect(ctx, x, y, w, h, 7);
  ctx.fillStyle = COLORS.uiPanel;
  ctx.fill();
  ctx.strokeStyle = 'rgba(231, 182, 103, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 4);
  ctx.strokeStyle = 'rgba(242, 231, 205, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, size, color = COLORS.cream, align = 'left', weight = 'normal') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function iconHeart(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-10, 0, -8, -8, -3, -8);
  ctx.bezierCurveTo(0, -8, 0, -5, 0, -4);
  ctx.bezierCurveTo(0, -5, 0, -8, 3, -8);
  ctx.bezierCurveTo(8, -8, 10, 0, 0, 7);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function iconBerry(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-2, 1, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4, 4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d7a3f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(5, -10, 9, -9);
  ctx.stroke();
  ctx.restore();
}

function iconWood(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 5);
  ctx.lineTo(7, -3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.lineTo(8, -9);
  ctx.stroke();
  ctx.restore();
}

function iconFiber(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 4, 7);
    ctx.quadraticCurveTo(i * 6, -2, i * 5, -8);
    ctx.stroke();
  }
  ctx.restore();
}

function iconStone(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-7, 4);
  ctx.lineTo(-4, -5);
  ctx.lineTo(3, -7);
  ctx.lineTo(7, 0);
  ctx.lineTo(4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function iconFlame(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(-8, 3, -5, -4);
  ctx.quadraticCurveTo(-2, -8, 0, -11);
  ctx.quadraticCurveTo(2, -6, 5, -3);
  ctx.quadraticCurveTo(8, 3, 0, 8);
  ctx.fill();
  ctx.restore();
}

function iconSpear(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.lineTo(5, -6);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(8, -10);
  ctx.lineTo(2, -8);
  ctx.lineTo(7, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function iconTorch(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-3, 9);
  ctx.lineTo(1, -2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(1, -3);
  ctx.quadraticCurveTo(-4, -7, 0, -11);
  ctx.quadraticCurveTo(4, -7, 5, -5);
  ctx.quadraticCurveTo(7, -1, 1, -3);
  ctx.fill();
  ctx.restore();
}

function bar(ctx, x, y, w, h, value, color, back = 'rgba(0,0,0,0.45)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const fill = clamp(value, 0, 1);
  if (fill > 0.001) {
    roundRect(ctx, x + 1, y + 1, Math.max(2, (w - 2) * fill), h - 2, (h - 2) / 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, x + 3, y + 2, Math.max(1, (w - 6) * fill), 3, 1.5);
    ctx.fill();
  }
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.strokeStyle = 'rgba(242,231,205,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawHud(ctx, state, now) {
  const p = state.player;
  const w = state.world;

  // Vital panel.
  panel(ctx, 26, 20, 318, 104);
  iconHeart(ctx, 52, 47, 1.15, '#c9503d');
  label(ctx, 'HEALTH', 72, 36, 13, COLORS.creamDim, 'left', 'bold');
  bar(ctx, 72, 47, 244, 13, p.hp / 100, p.hp < 30 ? '#e0563c' : '#b8492f');
  label(ctx, `${Math.ceil(p.hp)}`, 322, 54, 16, COLORS.cream, 'right', 'bold');

  iconBerry(ctx, 52, 84, 1.0, '#c9523e');
  label(ctx, 'HUNGER', 72, 73, 13, COLORS.creamDim, 'left', 'bold');
  bar(ctx, 72, 84, 244, 13, p.hunger / 100, p.hunger < 25 ? '#d96a3a' : '#d29a45');
  label(ctx, `${Math.ceil(p.hunger)}`, 322, 91, 16, COLORS.cream, 'right', 'bold');

  const b = w.beacon;
  if (state.screen !== 'craft') {
    drawClock(ctx, state, now);

    // Objective panel.
    panel(ctx, 944, 20, 310, 122);
    label(ctx, 'THE SIGNAL FIRE', 962, 38, 13, COLORS.uiGold, 'left', 'bold');
    if (!b.repaired) {
      label(ctx, 'Rebuild the beacon', 962, 58, 18, COLORS.cream);
      drawCostChecks(ctx, p.inv, BEACON_COST, 962, 76, 292);
    } else if (!b.lit) {
      label(ctx, 'Light it when dark falls', 962, 58, 17, COLORS.cream);
      label(ctx, 'Walk to the beacon and press E.', 962, 80, 13, COLORS.creamDim);
      label(ctx, 'Its light holds the hollows back.', 962, 98, 13, COLORS.creamDim);
    } else {
      const remaining = Math.max(0, (0.945 - state.t) * 240);
      label(ctx, 'KEEP IT BURNING', 962, 58, 18, COLORS.emberHot, 'left', 'bold');
      label(ctx, state.t >= 0.945 ? 'First light — hold on.' : `Dawn in ${formatTime(remaining)}`, 962, 80, 14, COLORS.cream);
      label(ctx, `${w.hollows.filter((h) => !h.dead).length} shapes in the dark`, 962, 100, 13, COLORS.creamDim);
    }
  }

  // Inventory strip.
  const slots = ['wood', 'fiber', 'stone', 'berry'];
  const slotW = 74;
  const gap = 10;
  const totalW = slots.length * slotW + (slots.length - 1) * gap;
  const startX = VIEW_W / 2 - totalW / 2;
  panel(ctx, startX - 12, 622, totalW + 24, 78, 0.95);
  for (let i = 0; i < slots.length; i += 1) {
    const key = slots[i];
    const x = startX + i * (slotW + gap);
    roundRect(ctx, x, 632, slotW, 58, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,231,205,0.18)';
    ctx.stroke();
    drawResourceIcon(ctx, key, x + 18, 660, 0.9);
    label(ctx, RESOURCES[key].short, x + 30, 648, 10, COLORS.creamDim, 'left', 'bold');
    label(ctx, `${p.inv[key]}`, x + slotW - 9, 668, 20, COLORS.cream, 'right', 'bold');
  }

  // Equipment.
  panel(ctx, 1012, 622, 242, 78, 0.95);
  label(ctx, 'KIT', 1028, 638, 11, COLORS.creamDim, 'left', 'bold');
  iconSpear(ctx, 1042, 669, 1.0, p.spear ? '#d9d2bd' : '#5c5a52');
  label(ctx, p.spear ? 'SPEAR' : 'no spear', 1058, 669, 12, p.spear ? COLORS.cream : '#7c786c', 'left', 'bold');
  iconTorch(ctx, 1134, 669, 1.0, p.torch ? '#ffb24d' : '#5c5a52');
  label(ctx, p.torch ? 'TORCH' : 'no torch', 1150, 669, 12, p.torch ? COLORS.cream : '#7c786c', 'left', 'bold');

  // Controls.
  label(ctx, 'WASD move  ·  E gather / beacon  ·  C craft  ·  F eat  ·  click strike', 30, 704, 12, 'rgba(242,231,205,0.52)');

  // Toast.
  if (state.toastTimer > 0) {
    const alpha = Math.min(1, state.toastTimer * 3);
    ctx.save();
    ctx.globalAlpha = alpha;
    const text = state.toast;
    ctx.font = 'italic 17px Georgia, serif';
    const width = Math.min(760, ctx.measureText(text).width + 40);
    roundRect(ctx, VIEW_W / 2 - width / 2, 566, width, 36, 18);
    ctx.fillStyle = 'rgba(12, 16, 18, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(231,182,103,0.4)';
    ctx.stroke();
    label(ctx, text, VIEW_W / 2, 584, 17, COLORS.cream, 'center');
    ctx.restore();
  }

  // A quiet prompt when standing at the beacon.
  const nearBeacon = Math.hypot(p.x - w.beacon.x, p.y - w.beacon.y) < 96;
  if (nearBeacon && state.screen === 'play' && state.toastTimer <= 0) {
    let prompt = '';
    if (!b.repaired) prompt = 'E — rebuild the signal beacon';
    else if (!b.lit) prompt = 'E — light the signal beacon';
    else prompt = 'The beacon is lit. Hold the camp.';
    ctx.font = 'bold 15px Georgia, serif';
    const width = ctx.measureText(prompt).width + 34;
    roundRect(ctx, VIEW_W / 2 - width / 2, 540, width, 30, 15);
    ctx.fillStyle = 'rgba(12,16,18,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,155,61,0.5)';
    ctx.stroke();
    label(ctx, prompt, VIEW_W / 2, 556, 15, COLORS.emberHot, 'center');
  }
}

function drawResourceIcon(ctx, key, x, y, s) {
  if (key === 'wood') iconWood(ctx, x, y, s, '#c08a55');
  else if (key === 'fiber') iconFiber(ctx, x, y, s, '#c9b06a');
  else if (key === 'stone') iconStone(ctx, x, y, s, '#a8a496');
  else iconBerry(ctx, x, y, s, '#c9523e');
}

function drawCostChecks(ctx, inv, cost, x, y, width) {
  const keys = Object.keys(cost);
  const colW = width / keys.length;
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    const have = inv[key] ?? 0;
    const need = cost[key];
    const ok = have >= need;
    const cx = x + i * colW;
    drawResourceIcon(ctx, key, cx + 10, y + 12, 0.62);
    label(ctx, `${have}/${need}`, cx + 24, y + 12, 13, ok ? '#a9d18e' : '#d98a6a', 'left', 'bold');
  }
}

function drawClock(ctx, state, now) {
  const cx = VIEW_W / 2;
  const cy = 60;
  panel(ctx, cx - 132, 20, 264, 106);
  const r = 30;
  ctx.save();
  ctx.translate(cx, cy + 2);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(5, 12, 18, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,231,205,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Daylight arc, then the night arc over it.
  const start = -Math.PI / 2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, start, start + Math.PI * 2 * 0.615);
  ctx.strokeStyle = 'rgba(231, 182, 103, 0.85)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, start + Math.PI * 2 * 0.615, start + Math.PI * 2 * 0.945);
  ctx.strokeStyle = 'rgba(84, 112, 148, 0.95)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r - 5, start + Math.PI * 2 * 0.945, start + Math.PI * 2);
  ctx.strokeStyle = 'rgba(180, 130, 120, 0.85)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Marker: sun by day, moon by night.
  const a = start + state.t * Math.PI * 2;
  const mx = Math.cos(a) * (r - 5);
  const my = Math.sin(a) * (r - 5);
  const night = nightAmount(state.t) > 0.35;
  ctx.fillStyle = night ? '#dfe9f2' : '#ffd27a';
  ctx.beginPath();
  ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
  ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(5,12,18,0.95)';
    ctx.beginPath();
    ctx.arc(mx + 2.2, my - 1.2, 4.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.7)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i += 1) {
      const ra = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ra) * 7, my + Math.sin(ra) * 7);
      ctx.lineTo(mx + Math.cos(ra) * 9, my + Math.sin(ra) * 9);
      ctx.stroke();
    }
  }
  ctx.restore();

  label(ctx, `DAY ${state.day}`, cx, 118, 13, COLORS.uiGold, 'center', 'bold');
  label(ctx, `${phaseName(state.t)}  ${clockLabel(state.t)}`, cx, 104, 13, COLORS.cream, 'center');
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawCraftPanel(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(3, 8, 12, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const w = 620;
  const h = 520;
  const x = VIEW_W - w - 20;
  const y = 92;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(17, 22, 24, 0.97)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(231,182,103,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 6);
  ctx.strokeStyle = 'rgba(242,231,205,0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  label(ctx, 'CRAFT & BUILD', x + 28, y + 38, 26, COLORS.cream, 'left', 'bold');
  label(ctx, 'The dark waits while you work.', x + 28, y + 64, 14, COLORS.creamDim);

  // Materials line.
  const mats = ['wood', 'fiber', 'stone', 'berry'];
  for (let i = 0; i < mats.length; i += 1) {
    const key = mats[i];
    const mx = x + 24 + i * 132;
    roundRect(ctx, mx, y + 78, 122, 36, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,231,205,0.16)';
    ctx.stroke();
    drawResourceIcon(ctx, key, mx + 18, y + 96, 0.6);
    label(ctx, RESOURCES[key].short, mx + 32, y + 88, 9, COLORS.creamDim, 'left', 'bold');
    label(ctx, `${p.inv[key]}`, mx + 120, y + 98, 18, COLORS.cream, 'right', 'bold');
  }

  state.craftHits = [];
  const ids = Object.keys(RECIPES);
  for (let i = 0; i < ids.length; i += 1) {
    const id = ids[i];
    const recipe = RECIPES[id];
    const ry = y + 130 + i * 82;
    const owned = (id === 'torch' && p.torch) || (id === 'spear' && p.spear);
    const afford = !owned && canAfford(p.inv, recipe.cost);
    roundRect(ctx, x + 24, ry, w - 48, 70, 6);
    ctx.fillStyle = afford ? 'rgba(58, 46, 30, 0.55)' : 'rgba(0,0,0,0.24)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(231,182,103,0.55)' : 'rgba(242,231,205,0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawRecipeIcon(ctx, id, x + 58, ry + 35);

    label(ctx, recipe.name, x + 90, ry + 25, 18, owned ? '#9a9587' : COLORS.cream, 'left', 'bold');
    label(ctx, recipe.note, x + 90, ry + 46, 12, COLORS.creamDim);

    const cost = costText(recipe.cost);
    label(ctx, cost, x + 340, ry + 25, 13, owned ? '#7c786c' : afford ? '#a9d18e' : '#d98a6a', 'left', 'bold');
    if (owned) label(ctx, 'ALREADY CARRIED', x + 340, ry + 47, 12, '#8c8678');
    else if (!afford) label(ctx, 'need more', x + 340, ry + 47, 12, '#d98a6a');

    // Button.
    const bx = x + w - 150;
    const by = ry + 17;
    roundRect(ctx, bx, by, 108, 36, 5);
    ctx.fillStyle = owned ? 'rgba(60,60,55,0.5)' : afford ? '#b9813f' : 'rgba(80,60,45,0.35)';
    ctx.fill();
    ctx.strokeStyle = afford ? '#e7b667' : 'rgba(200,170,120,0.2)';
    ctx.stroke();
    label(ctx, owned ? 'OWNED' : 'BUILD', bx + 54, by + 19, 13, owned ? '#8c8678' : afford ? '#1b130b' : '#8c7862', 'center', 'bold');
    state.craftHits.push({ id, x: bx, y: by, w: 108, h: 36, enabled: afford });
  }

  label(ctx, 'Click a recipe to build it in front of you.  C or Esc closes.', x + 28, y + h - 34, 13, COLORS.creamDim);
  ctx.restore();
}

function drawRecipeIcon(ctx, id, x, y) {
  roundRect(ctx, x - 26, y - 26, 52, 52, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,231,205,0.18)';
  ctx.stroke();
  if (id === 'torch') iconTorch(ctx, x, y, 1.7, '#ffb24d');
  else if (id === 'spear') iconSpear(ctx, x, y, 1.7, '#d9d2bd');
  else if (id === 'campfire') iconFlame(ctx, x, y, 1.7, '#ff9b3d');
  else {
    ctx.strokeStyle = '#a9743f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 10, y + 16);
      ctx.lineTo(x + i * 6, y - 14);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c2a56c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 2);
    ctx.lineTo(x + 18, y - 2);
    ctx.stroke();
  }
}

export function drawTitleScreen(ctx, state, now) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 9, 13, 0.74)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;

  iconFlame(ctx, cx, 122, 3.6, 'rgba(255, 155, 61, 0.9)');
  label(ctx, 'EMBERWAKE', cx, 248, 82, COLORS.cream, 'center', 'bold');
  ctx.strokeStyle = 'rgba(231,182,103,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 190, 290);
  ctx.lineTo(cx + 190, 290);
  ctx.stroke();
  label(ctx, 'A castaway. A signal fire. One night at a time.', cx, 322, 19, COLORS.creamDim, 'center');
  label(ctx, 'Gather by day. Build before dusk. Keep the beacon burning until dawn.', cx, 358, 15, 'rgba(242,231,205,0.65)', 'center');

  const pulse = 0.65 + Math.sin(now * 0.003) * 0.25;
  ctx.globalAlpha = pulse;
  label(ctx, 'CLICK TO BEGIN', cx, 458, 26, COLORS.emberHot, 'center', 'bold');
  ctx.globalAlpha = 1;

  const lines = [
    'WASD / arrows  walk',
    'E  gather, or work the beacon',
    'C  craft and build',
    'F  eat an emberberry',
    'Click  strike with the spear',
  ];
  for (let i = 0; i < lines.length; i += 1) {
    label(ctx, lines[i], cx, 522 + i * 22, 13, 'rgba(242,231,205,0.62)', 'center');
  }
  ctx.restore();
}

export function drawEndScreen(ctx, state, now) {
  ctx.save();
  const win = state.screen === 'win';
  ctx.fillStyle = win ? 'rgba(8, 14, 16, 0.72)' : 'rgba(10, 4, 5, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  if (win) {
    iconFlame(ctx, cx, 170, 3.2, '#ffd68a');
    label(ctx, 'RESCUED AT DAWN', cx, 268, 58, COLORS.cream, 'center', 'bold');
    label(ctx, 'The signal fire held. A sail answers it.', cx, 314, 18, COLORS.creamDim, 'center');
  } else {
    label(ctx, 'TAKEN BY THE DARK', cx, 268, 58, '#e08a72', 'center', 'bold');
    label(ctx, 'The island keeps what the fire could not.', cx, 314, 18, COLORS.creamDim, 'center');
  }

  const stats = [
    ['DAYS SURVIVED', `${state.day}`],
    ['GATHERED', `${state.player.gathers}`],
    ['HOLLOWS BROKEN', `${state.player.kills}`],
    ['BUILT', `${state.player.crafted}`],
  ];
  const panelW = 560;
  const px = cx - panelW / 2;
  roundRect(ctx, px, 356, panelW, 96, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(231,182,103,0.35)';
  ctx.stroke();
  for (let i = 0; i < stats.length; i += 1) {
    const sx = px + panelW / 4 * (i + 0.5);
    label(ctx, stats[i][0], sx, 382, 10, COLORS.creamDim, 'center', 'bold');
    label(ctx, stats[i][1], sx, 420, 28, COLORS.cream, 'center', 'bold');
  }

  const pulse = 0.6 + Math.sin(now * 0.004) * 0.3;
  ctx.globalAlpha = pulse;
  label(ctx, 'PRESS R TO SAIL AGAIN', cx, 506, 22, COLORS.emberHot, 'center', 'bold');
  ctx.restore();
}
