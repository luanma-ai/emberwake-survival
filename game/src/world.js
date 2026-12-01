// The island: a tide-cut coast, its palms, its flotsam, and the signal beacon at its heart.
import { CENTER, WORLD_W, WORLD_H } from './config.js';

const COAST_POINTS = 128;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The same angular shape drives both the coast and every land test, so nothing
// the game walks on can disagree with the beach it draws.
export function coastRadius(angle) {
  return 1
    + 0.085 * Math.sin(3 * angle + 1.1)
    + 0.050 * Math.sin(7 * angle + 0.4)
    + 0.025 * Math.sin(11 * angle + 2.1);
}

export const COAST_RX = 638;
export const COAST_RY = 452;

export function landRadius(x, y) {
  const dx = (x - CENTER.x) / COAST_RX;
  const dy = (y - CENTER.y) / COAST_RY;
  return Math.hypot(dx, dy) / coastRadius(Math.atan2(dy, dx));
}

export function isLand(x, y, margin = 0.975) {
  return landRadius(x, y) <= margin;
}

function ringPath(rx, ry, wobble, phase) {
  const points = [];
  for (let i = 0; i < COAST_POINTS; i += 1) {
    const a = (i / COAST_POINTS) * Math.PI * 2;
    const wob = 1
      + 0.06 * Math.sin(3 * a + phase)
      + 0.035 * Math.sin(7 * a + phase * 2)
      + 0.018 * Math.sin(11 * a + phase * 3);
    const r = wobble * wob;
    points.push({ x: CENTER.x + Math.cos(a) * rx * r, y: CENTER.y + Math.sin(a) * ry * r });
  }
  return points;
}

export function createWorld(seed = 20261201) {
  const random = mulberry32(seed);
  const coast = ringPath(COAST_RX, COAST_RY, 1, 1.1);
  const grass = ringPath(COAST_RX, COAST_RY, 0.805, 1.1);
  const wet = ringPath(COAST_RX + 16, COAST_RY + 16, 1, 1.1);

  const palms = [];
  for (let i = 0; i < 19; i += 1) {
    const a = (i / 19) * Math.PI * 2 + random() * 0.22;
    const r = 0.72 + random() * 0.17;
    palms.push({
      x: CENTER.x + Math.cos(a) * COAST_RX * r,
      y: CENTER.y + Math.sin(a) * COAST_RY * r,
      scale: 0.8 + random() * 0.45,
      lean: -0.25 + random() * 0.5,
      phase: random() * Math.PI * 2,
    });
  }

  const rocks = [];
  for (let i = 0; i < 13; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.38 + random() * 0.5;
    rocks.push({
      x: CENTER.x + Math.cos(a) * COAST_RX * r,
      y: CENTER.y + Math.sin(a) * COAST_RY * r,
      size: 12 + random() * 26,
      phase: random() * Math.PI * 2,
    });
  }

  const nodes = [];
  const yields = { wood: 2, fiber: 2, stone: 1, berry: 1 };
  const pushNode = (type, x, y) => {
    if (!isLand(x, y, 0.9)) return;
    if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 58)) return;
    nodes.push({ type, x, y, amount: yields[type], max: yields[type], respawn: 0, phase: random() * 6.28 });
  };

  // Driftwood along the tide line; reeds where the beach turns to marsh; berries
  // in the grass; flint at the rock line.
  for (let i = 0; i < 26; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.86 + random() * 0.07;
    pushNode('wood', CENTER.x + Math.cos(a) * COAST_RX * r, CENTER.y + Math.sin(a) * COAST_RY * r);
  }
  for (let i = 0; i < 18; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.76 + random() * 0.1;
    pushNode('fiber', CENTER.x + Math.cos(a) * COAST_RX * r, CENTER.y + Math.sin(a) * COAST_RY * r);
  }
  for (let i = 0; i < 22; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.32 + random() * 0.55;
    pushNode('berry', CENTER.x + Math.cos(a) * COAST_RX * r, CENTER.y + Math.sin(a) * COAST_RY * r);
  }
  for (let i = 0; i < 16; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.5 + random() * 0.38;
    pushNode('stone', CENTER.x + Math.cos(a) * COAST_RX * r, CENTER.y + Math.sin(a) * COAST_RY * r);
  }
  // A reliable starter patch within sight of the beacon, so no run is a dead start.
  pushNode('wood', 690, 690);
  pushNode('wood', 905, 665);
  pushNode('fiber', 715, 760);
  pushNode('berry', 880, 735);
  pushNode('stone', 745, 640);

  const tufts = [];
  for (let i = 0; i < 150; i += 1) {
    const a = random() * Math.PI * 2;
    const r = random() * 0.78;
    const x = CENTER.x + Math.cos(a) * COAST_RX * r;
    const y = CENTER.y + Math.sin(a) * COAST_RY * r;
    if (isLand(x, y, 0.79)) tufts.push({ x, y, s: 0.6 + random() * 1.1, phase: random() * 6.28 });
  }

  const shells = [];
  for (let i = 0; i < 34; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.83 + random() * 0.14;
    shells.push({ x: CENTER.x + Math.cos(a) * COAST_RX * r, y: CENTER.y + Math.sin(a) * COAST_RY * r, s: 0.5 + random(), rot: random() * 6.28 });
  }

  return {
    seed,
    random,
    coast,
    grass,
    wet,
    palms,
    rocks,
    nodes,
    tufts,
    shells,
    beacon: { x: CENTER.x, y: 532, repaired: false, lit: false, flame: 0 },
    structures: [],
    hollows: [],
    particles: [],
    floaters: [],
    toasts: [],
    spawn: { x: CENTER.x, y: 690 },
    weather: { rain: 0, wind: 0.35 },
  };
}

export function pickSpawn(world, awayFrom, minDistance = 260) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const a = world.random() * Math.PI * 2;
    const r = 0.94;
    const x = CENTER.x + Math.cos(a) * COAST_RX * r;
    const y = CENTER.y + Math.sin(a) * COAST_RY * r;
    if (Math.hypot(x - awayFrom.x, y - awayFrom.y) > minDistance) return { x, y };
  }
  return { x: 200, y: 300 };
}

export function worldBounds() {
  return { w: WORLD_W, h: WORLD_H };
}
