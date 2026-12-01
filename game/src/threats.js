// The hollows: what walks in from the dark, and what the light does to it.
import { nightAmount, dist, clamp } from './config.js';
import { lightSources } from './craft.js';
import { isLand, pickSpawn } from './world.js';

export function updateThreats(state, dt) {
  const world = state.world;
  const player = state.player;
  const dark = nightAmount(state.t);

  for (const hollow of world.hollows) {
    if (hollow.dead) {
      hollow.fade -= dt;
      continue;
    }
    hollow.hit = Math.max(0, hollow.hit - dt);
    hollow.phase += dt * (2.2 + hollow.speed * 0.01);

    // Daylight unmakes them.
    if (dark < 0.12) {
      hollow.burn = (hollow.burn ?? 0) + dt;
      if (hollow.burn > 0.7) {
        hollow.dead = true;
        hollow.fade = 0.6;
      }
      continue;
    }

    const dPlayer = dist(hollow.x, hollow.y, player.x, player.y);
    let tx = player.x;
    let ty = player.y;

    // Fire is a wall they will not cross: they press at its edge and wait.
    let pushX = 0;
    let pushY = 0;
    let burned = 0;
    for (const light of lightSources(world)) {
      const d = dist(hollow.x, hollow.y, light.x, light.y);
      if (d < light.r * 0.92) {
        const away = Math.atan2(hollow.y - light.y, hollow.x - light.x);
        const urgency = (1 - d / (light.r * 0.92)) * 150;
        pushX += Math.cos(away) * urgency;
        pushY += Math.sin(away) * urgency;
        if (d < light.r * 0.55) burned += dt * 26;
      }
    }
    hollow.hp -= burned;
    if (hollow.hp <= 0) {
      hollow.dead = true;
      hollow.fade = 0.5;
      continue;
    }

    if (dPlayer < 300 || pushX === 0) {
      tx = player.x;
      ty = player.y;
    }
    const angle = Math.atan2(ty - hollow.y, tx - hollow.x);
    const speed = hollow.speed * (1 + state.day * 0.08);
    let vx = Math.cos(angle) * speed + pushX;
    let vy = Math.sin(angle) * speed + pushY;

    // Barricades are a detour, not a suggestion.
    for (const s of world.structures) {
      if (s.kind !== 'barricade') continue;
      const d = dist(hollow.x, hollow.y, s.x, s.y);
      if (d < 48) {
        const away = Math.atan2(hollow.y - s.y, hollow.x - s.x);
        const push = (48 - d) * 4.2;
        vx += Math.cos(away) * push;
        vy += Math.sin(away) * push;
      }
    }

    const nx = hollow.x + vx * dt;
    const ny = hollow.y + vy * dt;
    if (isLand(nx, hollow.y, 0.95)) hollow.x = nx;
    if (isLand(hollow.x, ny, 0.95)) hollow.y = ny;

    if (dist(hollow.x, hollow.y, player.x, player.y) < 34 && hollow.attackCooldown <= 0) {
      hollow.attackCooldown = 1.15;
      player.hp -= 9 + state.day * 1.2;
      player.hurt = 0.35;
      state.shake = 10;
      state.audio?.hurt();
      const away = Math.atan2(player.y - hollow.y, player.x - hollow.x);
      player.x += Math.cos(away) * 18;
      player.y += Math.sin(away) * 18;
      if (player.hp <= 0) state.screen = 'dead';
    }
    hollow.attackCooldown = Math.max(0, hollow.attackCooldown - dt);
  }

  world.hollows = world.hollows.filter((h) => !(h.dead && h.fade <= 0));

  if (dark > 0.2) {
    state.spawnTimer -= dt;
    const cap = Math.min(12, 3 + state.day * 2);
    if (state.spawnTimer <= 0 && world.hollows.filter((h) => !h.dead).length < cap) {
      state.spawnTimer = Math.max(1.6, 3.6 - state.day * 0.35);
      spawnHollow(state);
    }
  }
}

export function spawnHollow(state, at = null) {
  const spot = at ?? pickSpawn(state.world, state.player, 320);
  state.world.hollows.push({
    x: spot.x,
    y: spot.y,
    hp: 2,
    speed: 52 + state.world.random() * 17,
    phase: state.world.random() * 6.28,
    hit: 0,
    dead: false,
    fade: 0,
    burn: 0,
    attackCooldown: 0.6,
    size: 0.9 + state.world.random() * 0.25,
  });
}

export function hollowThreatNear(world, x, y) {
  let closest = 999;
  for (const h of world.hollows) {
    if (h.dead) continue;
    closest = Math.min(closest, dist(x, y, h.x, h.y));
  }
  return closest;
}

export function nightPressure(t) {
  return clamp((nightAmount(t) - 0.15) / 0.7, 0, 1);
}
