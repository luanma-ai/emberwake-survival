// The castaway: walking the tideline, gathering, striking, and keeping warm.
import {
  BEACON_COST, FIRE_LIGHT, LANTERN_LIGHT, TORCH_LIGHT,
  RESOURCES, canAfford, payCost, clamp, dist,
} from './config.js';
import { isLand } from './world.js';

export function createPlayer(world) {
  return {
    x: world.spawn.x,
    y: world.spawn.y,
    vx: 0,
    vy: 0,
    face: -Math.PI / 2,
    hp: 100,
    hunger: 100,
    inv: { wood: 0, fiber: 0, stone: 0, berry: 2 },
    spear: false,
    torch: false,
    lightRadius: LANTERN_LIGHT,
    attackCooldown: 0,
    swing: 0,
    swingArc: 0,
    hurt: 0,
    bob: 0,
    moving: false,
    gathers: 0,
    kills: 0,
    crafted: 0,
    eaten: 0,
  };
}

export function updatePlayer(state, dt, input, aim) {
  const p = state.player;
  const w = state.world;
  let mx = 0;
  let my = 0;
  if (input.held('KeyA') || input.held('ArrowLeft')) mx -= 1;
  if (input.held('KeyD') || input.held('ArrowRight')) mx += 1;
  if (input.held('KeyW') || input.held('ArrowUp')) my -= 1;
  if (input.held('KeyS') || input.held('ArrowDown')) my += 1;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
    p.moving = true;
    p.bob += dt * 9;
  } else {
    p.moving = false;
  }

  const speed = 190;
  const nextX = p.x + mx * speed * dt;
  const nextY = p.y + my * speed * dt;
  if (isLand(nextX, p.y, 0.955)) p.x = nextX;
  if (isLand(p.x, nextY, 0.955)) p.y = nextY;

  // Barricades are solid: they narrow the approach instead of being decoration.
  for (const s of w.structures) {
    if (s.kind !== 'barricade') continue;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    const min = 30;
    if (d < min && d > 0.001) {
      p.x = s.x + ((p.x - s.x) / d) * min;
      p.y = s.y + ((p.y - s.y) / d) * min;
    }
  }

  const aimDist = Math.hypot(aim.x - p.x, aim.y - p.y);
  if (aimDist > 8) p.face = Math.atan2(aim.y - p.y, aim.x - p.x);

  p.hunger = clamp(p.hunger - dt * 0.32, 0, 100);
  if (p.hunger <= 0) p.hp -= dt * 2.1;
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.swing = Math.max(0, p.swing - dt);
  p.hurt = Math.max(0, p.hurt - dt);

  const nearFire = w.structures.some((s) => s.kind === 'campfire' && Math.hypot(p.x - s.x, p.y - s.y) < FIRE_LIGHT * 0.62)
    || (w.beacon.lit && Math.hypot(p.x - w.beacon.x, p.y - w.beacon.y) < 190);
  if (nearFire && p.hunger > 25 && p.hp < 100) p.hp = clamp(p.hp + dt * 0.8, 0, 100);

  p.lightRadius = p.torch ? TORCH_LIGHT : LANTERN_LIGHT;
  p.hp = clamp(p.hp, 0, 100);

  if (state.time - state.lastStep > 0.34 && p.moving) {
    state.lastStep = state.time;
    w.particles.push({ kind: 'dust', x: p.x - mx * 10, y: p.y + 8, life: 0.5, max: 0.5, vx: -mx * 8, vy: -my * 8 });
  }
  if (p.hp <= 0) state.screen = 'dead';
}

export function nearestNode(world, player, range = 70) {
  let best = null;
  let bestDist = range;
  for (const node of world.nodes) {
    if (node.amount <= 0 || node.respawn > 0) continue;
    const d = dist(player.x, player.y, node.x, node.y);
    if (d < bestDist) {
      best = node;
      bestDist = d;
    }
  }
  return best;
}

export function gather(state, player) {
  const node = nearestNode(state.world, player);
  if (!node) {
    state.toast = 'Nothing within reach — follow the tide line.';
    return false;
  }
  const yieldAmount = node.type === 'wood' || node.type === 'fiber' ? 2 : 1;
  player.inv[node.type] += yieldAmount;
  player.gathers += 1;
  node.amount -= 1;
  if (node.amount <= 0) node.respawn = 30;
  state.toast = `+${yieldAmount} ${RESOURCES[node.type].name}`;
  for (let i = 0; i < 6; i += 1) {
    state.world.particles.push({
      kind: 'spark', x: node.x, y: node.y, life: 0.6, max: 0.6,
      vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60,
      color: RESOURCES[node.type].color,
    });
  }
  state.audio?.gather(node.type);
  return true;
}

export function eatBerry(state, player) {
  if (player.inv.berry <= 0) {
    state.toast = 'No emberberries left.';
    return false;
  }
  if (player.hunger > 97) {
    state.toast = 'Not hungry yet.';
    return false;
  }
  player.inv.berry -= 1;
  player.hunger = clamp(player.hunger + 17, 0, 100);
  player.hp = clamp(player.hp + 3, 0, 100);
  player.eaten += 1;
  state.toast = 'Emberberry — bitter, then warm.';
  state.audio?.eat();
  return true;
}

export function strike(state, player, aim) {
  if (!player.spear) {
    state.toast = 'Bare hands will not break a hollow. Craft a flint spear.';
    return;
  }
  if (player.attackCooldown > 0) return;
  player.attackCooldown = 0.44;
  player.swing = 0.2;
  player.swingArc = Math.atan2(aim.y - player.y, aim.x - player.x);
  state.shake = 3;
  state.audio?.swing();
  for (const hollow of state.world.hollows) {
    if (hollow.dead) continue;
    const d = dist(player.x, player.y, hollow.x, hollow.y);
    if (d > 84) continue;
    const angle = Math.atan2(hollow.y - player.y, hollow.x - player.x);
    let diff = Math.abs(angle - player.swingArc);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.15) continue;
    hollow.hp -= 1;
    hollow.hit = 0.2;
    hollow.x += Math.cos(angle) * 26;
    hollow.y += Math.sin(angle) * 26;
    state.audio?.hit();
    state.shake = 7;
    for (let i = 0; i < 9; i += 1) {
      state.world.particles.push({
        kind: 'ichor', x: hollow.x, y: hollow.y, life: 0.55, max: 0.55,
        vx: (Math.random() - 0.5) * 150, vy: (Math.random() - 0.5) * 150,
        color: '#8fe8bd',
      });
    }
    if (hollow.hp <= 0) {
      hollow.dead = true;
      hollow.fade = 0.6;
      player.kills += 1;
      state.toast = 'The hollow comes apart like wet ash.';
    }
  }
}

export function useBeacon(state, player) {
  const beacon = state.world.beacon;
  if (dist(player.x, player.y, beacon.x, beacon.y) > 92) return false;
  if (!beacon.repaired) {
    if (!canAfford(player.inv, BEACON_COST)) {
      state.toast = 'The beacon needs 5 wood, 3 stone and 2 fibre.';
      return false;
    }
    payCost(player.inv, BEACON_COST);
    beacon.repaired = true;
    beacon.flame = 0.2;
    state.toast = 'The beacon is whole. Light it when the dark comes.';
    state.audio?.craft();
    return true;
  }
  if (!beacon.lit) {
    beacon.lit = true;
    state.toast = 'The beacon burns — hold until dawn.';
    state.audio?.ignite();
    for (let i = 0; i < 40; i += 1) {
      state.world.particles.push({
        kind: 'spark', x: beacon.x, y: beacon.y - 40, life: 1.2, max: 1.2,
        vx: (Math.random() - 0.5) * 120, vy: -80 - Math.random() * 120,
        color: Math.random() < 0.5 ? '#ffd68a' : '#ff8b3d',
      });
    }
    return true;
  }
  state.toast = 'It is already burning. Keep it between you and the dark.';
  return false;
}
