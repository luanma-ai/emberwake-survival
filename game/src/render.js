// Everything the eye sees: a charted sea, the island, the camp, the dark and its teeth.
import {
  COLORS, VIEW_W, VIEW_H, WORLD_W, WORLD_H,
  clamp, lerp, nightAmount, dist, RESOURCES,
} from './config.js';
import { drawHud, drawCraftPanel, drawEndScreen, drawTitleScreen } from './hud.js';

let lightCanvas = null;

function screen(ctx, state, x, y) {
  return { x: x - state.camera.x, y: y - state.camera.y };
}

function islandPath(ctx, points, camera) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 1) {
    const x = points[i].x - camera.x;
    const y = points[i].y - camera.y;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function renderGame(ctx, state, now) {
  const t = state.t;
  const dark = nightAmount(t);
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.shake > 0.2) {
    const a = state.shake;
    ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
  }

  drawSea(ctx, state, now, dark);
  drawIsland(ctx, state, now);
  drawGround(ctx, state, now);
  drawStructuresUnder(ctx, state, now);

  const drawables = [];
  for (const palm of state.world.palms) drawables.push({ y: palm.y, kind: 'palm', ref: palm });
  for (const rock of state.world.rocks) drawables.push({ y: rock.y, kind: 'rock', ref: rock });
  for (const node of state.world.nodes) {
    if (node.amount > 0 && node.respawn <= 0) drawables.push({ y: node.y, kind: 'node', ref: node });
  }
  for (const s of state.world.structures) drawables.push({ y: s.y, kind: 'structure', ref: s });
  drawables.push({ y: state.world.beacon.y, kind: 'beacon', ref: state.world.beacon });
  drawables.push({ y: state.player.y, kind: 'player', ref: state.player });
  for (const hollow of state.world.hollows) drawables.push({ y: hollow.y, kind: 'hollow', ref: hollow });
  drawables.sort((a, b) => a.y - b.y);

  for (const item of drawables) {
    if (item.kind === 'palm') drawPalm(ctx, state, item.ref, now);
    else if (item.kind === 'rock') drawRock(ctx, state, item.ref);
    else if (item.kind === 'node') drawNode(ctx, state, item.ref, now);
    else if (item.kind === 'structure') drawStructure(ctx, state, item.ref, now);
    else if (item.kind === 'beacon') drawBeacon(ctx, state, item.ref, now);
    else if (item.kind === 'player') drawPlayer(ctx, state, item.ref, now);
    else if (item.kind === 'hollow') drawHollow(ctx, state, item.ref, now);
  }

  drawSwing(ctx, state, now);
  drawParticles(ctx, state, now);
  drawWeather(ctx, state, now, dark);
  drawLighting(ctx, state, dark, now);
  drawGlow(ctx, state, now);
  drawVignette(ctx, state);
  if (state.screen !== 'title') drawHud(ctx, state, now);

  if (state.screen === 'craft') drawCraftPanel(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state, now);
  if (state.screen === 'dead' || state.screen === 'win') drawEndScreen(ctx, state, now);

  ctx.restore();
}

function drawSea(ctx, state, now, dark) {
  const cam = state.camera;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, dark > 0.4 ? '#0a2029' : '#12333d');
  grad.addColorStop(0.55, dark > 0.4 ? '#0d2a33' : '#1b4a53');
  grad.addColorStop(1, dark > 0.4 ? '#081820' : '#163e47');
  ctx.fillStyle = grad;
  ctx.fillRect(-40, -40, VIEW_W + 80, VIEW_H + 80);

  // Long swell lines.
  ctx.lineWidth = 2;
  for (let row = 0; row < 30; row += 1) {
    const wy = row * 42 - (cam.y % 42) - 42;
    const sway = Math.sin(now * 0.0005 + row * 0.7) * 22;
    ctx.beginPath();
    for (let x = -80; x <= VIEW_W + 80; x += 40) {
      const y = wy + Math.sin((x + cam.x) * 0.008 + now * 0.0009 + row) * 5;
      if (x === -80) ctx.moveTo(x + sway, y);
      else ctx.lineTo(x + sway, y);
    }
    ctx.strokeStyle = `rgba(123, 178, 172, ${0.055 + (row % 3) * 0.012})`;
    ctx.stroke();
  }

  // Whitecaps on the outer water.
  for (let i = 0; i < 26; i += 1) {
    const seed = i * 91.7;
    const x = ((seed * 13) % (WORLD_W + 200)) - 100 - cam.x * 0.65;
    const y = ((seed * 29) % (WORLD_H + 200)) - 100 - cam.y * 0.65;
    const sx = ((x % (VIEW_W + 240)) + VIEW_W + 240) % (VIEW_W + 240) - 120;
    const sy = ((y % (VIEW_H + 240)) + VIEW_H + 240) % (VIEW_H + 240) - 120;
    const glow = 0.12 + 0.1 * Math.sin(now * 0.001 + i);
    ctx.fillStyle = `rgba(185, 215, 206, ${glow})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 16 + (i % 4) * 6, 2, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIsland(ctx, state, now) {
  const cam = state.camera;
  const world = state.world;

  // Wet sand shelf that the tide keeps.
  islandPath(ctx, world.wet, cam);
  ctx.fillStyle = '#7d6744';
  ctx.fill();

  islandPath(ctx, world.coast, cam);
  ctx.fillStyle = COLORS.sand;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.sandDark;
  ctx.stroke();

  // The foam line, breathing in and out.
  islandPath(ctx, world.coast, cam);
  const breathe = 1 + Math.sin(now * 0.0012) * 0.004;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.translate(800, 560);
  ctx.scale(breathe, breathe);
  ctx.translate(-800, -560);
  ctx.translate(cam.x, cam.y);
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(214, 236, 226, 0.30)';
  ctx.stroke();
  ctx.restore();

  // Interior grass.
  islandPath(ctx, world.grass, cam);
  ctx.fillStyle = COLORS.grass;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.grassDark;
  ctx.stroke();

  // A worn path from the camp to the beach.
  ctx.save();
  ctx.strokeStyle = 'rgba(196, 166, 105, 0.34)';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(800 - cam.x, 690 - cam.y);
  ctx.quadraticCurveTo(700 - cam.x, 740 - cam.y, 560 - cam.x, 790 - cam.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(800 - cam.x, 640 - cam.y);
  ctx.quadraticCurveTo(910 - cam.x, 610 - cam.y, 980 - cam.x, 520 - cam.y);
  ctx.stroke();
  ctx.restore();
}

function drawGround(ctx, state, now) {
  const cam = state.camera;
  const world = state.world;

  for (const shell of world.shells) {
    const x = shell.x - cam.x;
    const y = shell.y - cam.y;
    if (x < -20 || y < -20 || x > VIEW_W + 20 || y > VIEW_H + 20) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(shell.rot);
    ctx.fillStyle = 'rgba(244, 228, 195, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 * shell.s, 2.4 * shell.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const tuft of world.tufts) {
    const x = tuft.x - cam.x;
    const y = tuft.y - cam.y;
    if (x < -12 || y < -12 || x > VIEW_W + 12 || y > VIEW_H + 12) continue;
    ctx.strokeStyle = 'rgba(56, 82, 42, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const sway = Math.sin(now * 0.0016 + tuft.phase + i) * 2.2;
      ctx.moveTo(x + i * 2 - 2, y);
      ctx.lineTo(x + i * 2 - 3 + sway, y - 7 * tuft.s);
    }
    ctx.stroke();
  }

  // Shade under the palms, drawn on the ground before the trunks.
  for (const palm of world.palms) {
    const x = palm.x - cam.x;
    const y = palm.y - cam.y;
    if (x < -100 || y < -100 || x > VIEW_W + 100 || y > VIEW_H + 100) continue;
    ctx.fillStyle = 'rgba(24, 34, 20, 0.20)';
    ctx.beginPath();
    ctx.ellipse(x + 12 * palm.scale, y + 8, 46 * palm.scale, 13 * palm.scale, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPalm(ctx, state, palm, now) {
  const cam = state.camera;
  const x = palm.x - cam.x;
  const y = palm.y - cam.y;
  if (x < -150 || y < -180 || x > VIEW_W + 150 || y > VIEW_H + 80) return;
  const s = palm.scale;
  const sway = Math.sin(now * 0.0007 + palm.phase) * 5 * s;
  const topX = x + palm.lean * 34 * s + sway;
  const topY = y - 92 * s;

  ctx.save();
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 9 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + palm.lean * 16 * s, y - 50 * s, topX, topY);
  ctx.stroke();
  ctx.strokeStyle = '#9a7044';
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.quadraticCurveTo(x + palm.lean * 16 * s - 1, y - 50 * s, topX - 1, topY);
  ctx.stroke();

  // Fronds: six broad leaves, dark underside and a lit face.
  for (let i = 0; i < 7; i += 1) {
    const a = -Math.PI * 0.92 + (i / 6) * Math.PI * 1.84 + Math.sin(now * 0.0006 + i) * 0.02;
    const len = (54 + (i % 3) * 15) * s;
    const tipX = topX + Math.cos(a) * len;
    const tipY = topY + Math.sin(a) * len * 0.7 + 10 * s;
    const midX = topX + Math.cos(a) * len * 0.55;
    const midY = topY + Math.sin(a) * len * 0.4 - 10 * s;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(midX - 12 * s, midY - 8 * s, tipX, tipY);
    ctx.quadraticCurveTo(midX + 12 * s, midY + 6 * s, topX, topY);
    ctx.fillStyle = i % 2 === 0 ? '#3f5a32' : '#4d6c3b';
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 41, 24, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.fillStyle = '#5b3a20';
  ctx.beginPath();
  ctx.arc(topX + 5 * s, topY + 6 * s, 4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, state, rock) {
  const cam = state.camera;
  const x = rock.x - cam.x;
  const y = rock.y - cam.y;
  if (x < -80 || y < -80 || x > VIEW_W + 80 || y > VIEW_H + 80) return;
  const s = rock.size;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 22, 18, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.2, y + s * 0.35, s * 1.1, s * 0.35, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s, y + s * 0.3);
  ctx.lineTo(x - s * 0.7, y - s * 0.55);
  ctx.lineTo(x - s * 0.1, y - s * 0.85);
  ctx.lineTo(x + s * 0.65, y - s * 0.4);
  ctx.lineTo(x + s, y + s * 0.3);
  ctx.closePath();
  ctx.fillStyle = COLORS.rock;
  ctx.fill();
  ctx.strokeStyle = COLORS.rockDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220, 216, 198, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.45, y - s * 0.35);
  ctx.lineTo(x - s * 0.05, y - s * 0.62);
  ctx.stroke();
  ctx.restore();
}

function drawNode(ctx, state, node, now) {
  const cam = state.camera;
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  if (x < -60 || y < -80 || x > VIEW_W + 60 || y > VIEW_H + 60) return;
  const bob = Math.sin(now * 0.002 + node.phase) * 1.2;
  ctx.save();
  ctx.translate(x, y + bob);
  if (node.type === 'wood') {
    ctx.strokeStyle = COLORS.woodDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 6);
    ctx.lineTo(14, -6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(16, -14);
    ctx.stroke();
    ctx.strokeStyle = '#c08a55';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 3);
    ctx.lineTo(12, -8);
    ctx.stroke();
    ctx.strokeStyle = '#6d4627';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(8, -3);
    ctx.lineTo(20, -12);
    ctx.stroke();
  } else if (node.type === 'fiber') {
    ctx.strokeStyle = '#8f7d45';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      const sway = Math.sin(now * 0.0018 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(i * 4, 4);
      ctx.quadraticCurveTo(i * 5 + sway, -12, i * 4 + sway * 1.4, -26 - Math.abs(i));
      ctx.stroke();
      ctx.fillStyle = '#c9b06a';
      ctx.beginPath();
      ctx.ellipse(i * 4 + sway * 1.4, -27 - Math.abs(i), 2.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (node.type === 'stone') {
    ctx.fillStyle = COLORS.rock;
    ctx.strokeStyle = COLORS.rockDark;
    ctx.lineWidth = 2;
    for (const [dx, dy, s] of [[-7, 2, 7], [6, -4, 5.5], [2, 6, 4.5]]) {
      ctx.beginPath();
      ctx.moveTo(dx - s, dy + s * 0.5);
      ctx.lineTo(dx - s * 0.4, dy - s);
      ctx.lineTo(dx + s * 0.8, dy - s * 0.3);
      ctx.lineTo(dx + s, dy + s * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Berry bush.
    ctx.fillStyle = '#3c5730';
    ctx.strokeStyle = '#2a3d22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -8, 19, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const [dx, dy] of [[-9, -9], [3, -13], [9, -5], [-3, -2], [4, -1]]) {
      ctx.fillStyle = '#c9523e';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 214, 170, 0.7)';
      ctx.beginPath();
      ctx.arc(dx - 0.8, dy - 0.9, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStructuresUnder(ctx, state, now) {
  // Reserved for ground decals (paths, scorch marks) under the sorted props.
  for (const s of state.world.structures) {
    if (s.kind !== 'campfire') continue;
    const x = s.x - state.camera.x;
    const y = s.y - state.camera.y;
    ctx.fillStyle = 'rgba(36, 24, 16, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStructure(ctx, state, s, now) {
  const cam = state.camera;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (x < -100 || y < -100 || x > VIEW_W + 100 || y > VIEW_H + 100) return;
  if (s.kind === 'campfire') {
    ctx.save();
    ctx.translate(x, y);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#6d6a5e' : '#898577';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 22, Math.sin(a) * 9 + 3, 6, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = COLORS.woodDark;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(10, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(12, 5);
    ctx.stroke();
    const flick = Math.sin(now * 0.012 + s.phase) * 3 + Math.sin(now * 0.027) * 2;
    const flame = ctx.createLinearGradient(0, -4, 0, -34);
    flame.addColorStop(0, '#ffd68a');
    flame.addColorStop(0.45, '#ff9b3d');
    flame.addColorStop(1, 'rgba(180, 52, 22, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-7 + flick, -22, -1 + flick * 0.4, -34);
    ctx.quadraticCurveTo(5 - flick, -20, 10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 229, 170, 0.9)';
    ctx.beginPath();
    ctx.ellipse(0, -10, 4, 7 + flick * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s.angle);
    ctx.strokeStyle = 'rgba(20, 15, 10, 0.25)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-36, 14);
    ctx.lineTo(36, 14);
    ctx.stroke();
    for (let i = -1; i <= 1; i += 1) {
      const px = i * 22;
      ctx.strokeStyle = COLORS.woodDark;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(px, 16);
      ctx.lineTo(px - 6, -30);
      ctx.stroke();
      ctx.strokeStyle = '#a9743f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px - 2, 15);
      ctx.lineTo(px - 7, -27);
      ctx.stroke();
      ctx.fillStyle = '#d9c49a';
      ctx.beginPath();
      ctx.moveTo(px - 6, -30);
      ctx.lineTo(px + 1, -22);
      ctx.lineTo(px - 12, -22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#c2a56c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, 2);
    ctx.lineTo(34, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-34, -8);
    ctx.lineTo(34, 4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBeacon(ctx, state, beacon, now) {
  const cam = state.camera;
  const x = beacon.x - cam.x;
  const y = beacon.y - cam.y;
  if (x < -160 || y < -200 || x > VIEW_W + 160 || y > VIEW_H + 120) return;

  ctx.save();
  ctx.translate(x, y);
  // Stone ring, then a timber frame holding an iron brazier.
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? '#77746a' : '#8d8a7d';
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 38, Math.sin(a) * 16 + 8, 9, 6, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4d4a43';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.strokeStyle = '#4d2f1a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, 2);
  ctx.lineTo(-8, -62);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, 2);
  ctx.lineTo(8, -62);
  ctx.stroke();
  ctx.strokeStyle = '#a9743f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(-8, -59);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(8, -59);
  ctx.stroke();

  // Brazier bowl.
  ctx.fillStyle = '#4a4a44';
  ctx.beginPath();
  ctx.moveTo(-24, -64);
  ctx.quadraticCurveTo(0, -54, 24, -64);
  ctx.lineTo(17, -46);
  ctx.quadraticCurveTo(0, -38, -17, -46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#26241f';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (beacon.lit) {
    const flick = Math.sin(now * 0.011) * 4 + Math.sin(now * 0.027 + 1) * 2.5;
    // Heat bloom.
    ctx.fillStyle = 'rgba(255, 142, 52, 0.14)';
    ctx.beginPath();
    ctx.arc(0, -70, 64 + flick, 0, Math.PI * 2);
    ctx.fill();
    // Three tongues of flame, the outer two leaning with the wind.
    for (const [dx, h, w, color] of [
      [-12, 54, 9, 'rgba(228, 88, 32, 0.92)'],
      [11, 46, 8, 'rgba(240, 118, 38, 0.92)'],
      [0, 78, 12, 'rgba(255, 176, 72, 0.95)'],
    ]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(dx - w, -64);
      ctx.quadraticCurveTo(dx - w - 6, -64 - h * 0.55, dx + flick * 0.6, -64 - h);
      ctx.quadraticCurveTo(dx + w + 4, -64 - h * 0.45, dx + w, -64);
      ctx.closePath();
      ctx.fill();
    }
    // White-hot heart.
    ctx.fillStyle = 'rgba(255, 238, 190, 0.95)';
    ctx.beginPath();
    ctx.ellipse(flick * 0.2, -74, 7, 18 + flick * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Embers climbing.
    for (let i = 0; i < 8; i += 1) {
      const age = ((now * 0.00035 + i * 0.13) % 1);
      const ex = Math.sin(i * 2.1 + now * 0.001) * 20 * age;
      const ey = -80 - age * 100;
      ctx.fillStyle = `rgba(255, 190, 100, ${0.9 * (1 - age)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Smoke column.
    ctx.strokeStyle = 'rgba(110, 132, 132, 0.18)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(0, -120);
    ctx.bezierCurveTo(26, -160, -24, -206, 10, -250);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150, 170, 168, 0.10)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(0, -140);
    ctx.bezierCurveTo(34, -186, -30, -224, 4, -286);
    ctx.stroke();
  } else if (beacon.repaired) {
    // Cold brazier: charred logs and a carved marker.
    ctx.strokeStyle = '#3b2a1b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-12, -62);
    ctx.lineTo(10, -50);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, -64);
    ctx.lineTo(-10, -51);
    ctx.stroke();
    ctx.fillStyle = '#d9c49a';
    ctx.beginPath();
    ctx.moveTo(-5, -92);
    ctx.lineTo(0, -102);
    ctx.lineTo(5, -92);
    ctx.closePath();
    ctx.fill();
  } else {
    // Broken: fallen timber, cold ash, no frame.
    ctx.strokeStyle = '#3d2a19';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.lineTo(-2, -18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(28, -12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(24, 19, 14, 0.6)';
    ctx.beginPath();
    ctx.ellipse(0, -4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 160, 110, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -30);
    ctx.lineTo(6, -46);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, state, p, now) {
  const cam = state.camera;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.bob) * 2 : 0;
  ctx.save();
  ctx.translate(x, y + bob);

  ctx.fillStyle = 'rgba(12, 10, 8, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 20, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(p.face + Math.PI / 2);
  ctx.scale(1.5, 1.5);
  // Coat.
  ctx.fillStyle = '#b8492f';
  ctx.strokeStyle = '#1d0f0a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-11, 10);
  ctx.quadraticCurveTo(-13, -6, -7, -14);
  ctx.quadraticCurveTo(0, -19, 7, -14);
  ctx.quadraticCurveTo(13, -6, 11, 10);
  ctx.quadraticCurveTo(0, 16, -11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.5)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-9, 8);
  ctx.quadraticCurveTo(-10, -5, -5, -12);
  ctx.stroke();
  // Scarf.
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.quadraticCurveTo(0, -8, 7, -11);
  ctx.stroke();
  // Head and hair.
  ctx.fillStyle = '#d9a06a';
  ctx.beginPath();
  ctx.arc(0, -15, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1710';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#2c1d14';
  ctx.beginPath();
  ctx.arc(0, -17.5, 6.2, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  // Lantern in the leading hand.
  const lx = 10;
  const ly = -2;
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(lx - 2, ly - 5, 4, 7);
  ctx.fillStyle = '#ffd68a';
  ctx.beginPath();
  ctx.arc(lx, ly - 6, 3.4 + Math.sin(now * 0.02) * 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Spear.
  if (p.spear) {
    ctx.strokeStyle = '#6d4627';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.lineTo(20, -18);
    ctx.stroke();
    ctx.fillStyle = '#d9d2bd';
    ctx.beginPath();
    ctx.moveTo(23, -27);
    ctx.lineTo(17, -18);
    ctx.lineTo(25, -15);
    ctx.closePath();
    ctx.fill();
  }
  if (p.hurt > 0) {
    ctx.fillStyle = `rgba(220, 60, 40, ${p.hurt * 0.5})`;
    ctx.beginPath();
    ctx.arc(0, -4, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHollow(ctx, state, h, now) {
  const cam = state.camera;
  const x = h.x - cam.x;
  const y = h.y - cam.y;
  if (x < -80 || y < -100 || x > VIEW_W + 80 || y > VIEW_H + 80) return;
  const bob = Math.sin(h.phase) * 2.4;
  const alpha = h.dead ? clamp(h.fade / 0.6, 0, 1) : 1;
  const s = h.size * 1.45;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(8, 8, 12, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 19 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const lean = Math.sin(h.phase * 0.7) * 0.12;
  ctx.rotate(lean);
  // A tall, ragged shape, more smoke than body.
  ctx.fillStyle = COLORS.hollow;
  ctx.beginPath();
  ctx.moveTo(-11 * s, 16 * s);
  ctx.lineTo(-15 * s, 2 * s);
  ctx.lineTo(-10 * s, -12 * s);
  ctx.lineTo(-8 * s, -26 * s);
  ctx.lineTo(-2 * s, -36 * s);
  ctx.lineTo(5 * s, -34 * s);
  ctx.lineTo(10 * s, -20 * s);
  ctx.lineTo(13 * s, -4 * s);
  ctx.lineTo(9 * s, 16 * s);
  ctx.lineTo(2 * s, 10 * s);
  ctx.lineTo(-2 * s, 18 * s);
  ctx.lineTo(-6 * s, 9 * s);
  ctx.closePath();
  ctx.fill();

  // Horns and long arms with claws.
  ctx.strokeStyle = COLORS.hollow;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.moveTo(-7 * s, -30 * s);
  ctx.quadraticCurveTo(-15 * s, -46 * s, -20 * s, -44 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(7 * s, -30 * s);
  ctx.quadraticCurveTo(15 * s, -46 * s, 20 * s, -43 * s);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.moveTo(10 * s * side, -12 * s);
    ctx.quadraticCurveTo(26 * s * side, 0, 24 * s * side, 22 * s);
    ctx.stroke();
    ctx.lineWidth = 1.7 * s;
    for (const claw of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(24 * s * side, 22 * s);
      ctx.lineTo(24 * s * side + Math.cos(claw + 1.4) * 8 * s, 22 * s + Math.sin(claw + 1.4) * 7 * s);
      ctx.stroke();
    }
  }

  // Eyes: the only bright thing in it.
  const blink = (Math.sin(now * 0.003 + h.phase * 3) > 0.96) ? 0.15 : 1;
  ctx.fillStyle = COLORS.hollowEye;
  ctx.shadowColor = '#6dffb0';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.ellipse(-4.2 * s, -21 * s, 2.4 * s, 1.5 * s * blink, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4.2 * s, -21 * s, 2.4 * s, 1.5 * s * blink, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (h.hit > 0) {
    ctx.fillStyle = `rgba(160, 255, 205, ${h.hit * 2.2})`;
    ctx.beginPath();
    ctx.ellipse(0, -10 * s, 22 * s, 30 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSwing(ctx, state, now) {
  const p = state.player;
  if (p.swing <= 0) return;
  const x = p.x - state.camera.x;
  const y = p.y - state.camera.y;
  const progress = 1 - p.swing / 0.2;
  const a0 = p.swingArc - 1.05 + progress * 0.5;
  const a1 = p.swingArc + 1.05 + progress * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = `rgba(255, 236, 190, ${0.75 * (1 - progress)})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 62, a0, a1);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 170, 80, ${0.4 * (1 - progress)})`;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(0, 0, 58, a0, a1);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state, now) {
  const cam = state.camera;
  for (const p of state.world.particles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const life = p.life / p.max;
    if (p.kind === 'spark') {
      ctx.fillStyle = p.color ?? '#ffb24d';
      ctx.globalAlpha = life;
      ctx.beginPath();
      ctx.arc(x, y, 2 + life * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'ichor') {
      ctx.fillStyle = p.color ?? '#8fe8bd';
      ctx.globalAlpha = life * 0.8;
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(190, 160, 110, 0.35)';
      ctx.globalAlpha = life * 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + (1 - life) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawGlow(ctx, state, now) {
  const cam = state.camera;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of state.world.structures) {
    if (s.kind !== 'campfire') continue;
    const x = s.x - cam.x;
    const y = s.y - cam.y - 10;
    const r = 120 + Math.sin(now * 0.01 + s.phase) * 8;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, 'rgba(255, 176, 82, 0.30)');
    grad.addColorStop(0.45, 'rgba(255, 130, 50, 0.10)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.world.beacon.lit) {
    const b = state.world.beacon;
    const x = b.x - cam.x;
    const y = b.y - cam.y - 60;
    const r = 230;
    const grad = ctx.createRadialGradient(x, y, 8, x, y, r);
    grad.addColorStop(0, 'rgba(255, 206, 120, 0.34)');
    grad.addColorStop(0.5, 'rgba(255, 140, 55, 0.12)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWeather(ctx, state, now, dark) {
  const world = state.world;
  const rain = world.weather.rain;
  if (rain > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(186, 214, 214, ${0.16 + rain * 0.22})`;
    ctx.lineWidth = 1.3;
    const count = Math.floor(90 + rain * 150);
    for (let i = 0; i < count; i += 1) {
      const seed = i * 97.13;
      const x = ((seed * 7 + now * 0.35) % (VIEW_W + 160)) - 80;
      const y = ((seed * 13 + now * 1.2) % (VIEW_H + 80)) - 40;
      const len = 10 + (i % 5) * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (dark > 0.3) {
    // Fireflies in the grass.
    ctx.save();
    for (let i = 0; i < 22; i += 1) {
      const seed = i * 53.7;
      const x = ((seed * 11) % VIEW_W);
      const y = ((seed * 17) % VIEW_H);
      const pulse = Math.max(0, Math.sin(now * 0.002 + i * 1.7));
      ctx.fillStyle = `rgba(255, 224, 140, ${pulse * 0.55})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(now * 0.001 + i) * 8, y + Math.cos(now * 0.0013 + i) * 6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sea mist drifting over the beach.
  ctx.save();
  for (let i = 0; i < 5; i += 1) {
    const x = ((now * 0.012 + i * 280) % (VIEW_W + 500)) - 250;
    const y = 80 + i * 130 + Math.sin(now * 0.0007 + i) * 16;
    const grad = ctx.createRadialGradient(x, y, 10, x, y, 180);
    grad.addColorStop(0, 'rgba(190, 214, 205, 0.055)');
    grad.addColorStop(1, 'rgba(190, 214, 205, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, 190, 70, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLighting(ctx, state, dark, now) {
  if (dark < 0.02) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW_W;
    lightCanvas.height = VIEW_H;
  }
  const lc = lightCanvas.getContext('2d');
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, VIEW_W, VIEW_H);
  lc.fillStyle = `rgba(4, 12, 22, ${dark * 0.93})`;
  lc.fillRect(0, 0, VIEW_W, VIEW_H);

  lc.globalCompositeOperation = 'destination-out';
  const p = state.player;
  punchLight(lc, p.x - state.camera.x, p.y - state.camera.y - 8, p.lightRadius + Math.sin(now * 0.01) * 3);
  for (const s of state.world.structures) {
    if (s.kind !== 'campfire') continue;
    punchLight(lc, s.x - state.camera.x, s.y - state.camera.y - 6, 168 + Math.sin(now * 0.012 + s.phase) * 5);
  }
  if (state.world.beacon.lit) {
    punchLight(lc, state.world.beacon.x - state.camera.x, state.world.beacon.y - state.camera.y - 52, 252);
  }
  lc.globalCompositeOperation = 'source-over';

  ctx.save();
  ctx.drawImage(lightCanvas, 0, 0);
  ctx.restore();
}

function punchLight(ctx, x, y, radius) {
  const grad = ctx.createRadialGradient(x, y, 6, x, y, radius);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.72)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawVignette(ctx, state) {
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 260, VIEW_W / 2, VIEW_H / 2, 760);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (state.player.hurt > 0) {
    ctx.fillStyle = `rgba(150, 24, 12, ${state.player.hurt * 0.45})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.player.hp < 30) {
    const pulse = 0.08 + Math.sin(performance.now() * 0.006) * 0.04;
    ctx.fillStyle = `rgba(130, 18, 10, ${pulse})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function worldToScreen(state, x, y) {
  return { x: x - state.camera.x, y: y - state.camera.y };
}

export function cameraFor(player) {
  return {
    x: clamp(player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W),
    y: clamp(player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H),
  };
}
