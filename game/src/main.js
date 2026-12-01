// Emberwake: boot, the day clock, and the handful of verbs that keep a castaway alive.
import { DAY_SECONDS, VIEW_W, VIEW_H, nightAmount, clamp, dist } from './config.js';
import { Input } from './input.js';
import { AudioKit } from './audio.js';
import { createWorld } from './world.js';
import { createPlayer, updatePlayer, gather, eatBerry, strike, useBeacon } from './player.js';
import { updateThreats } from './threats.js';
import { craftRecipe } from './craft.js';
import { renderGame, cameraFor } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new AudioKit();

let state = freshState(20261201);
state.screen = 'title';

function freshState(seed) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  return {
    world,
    player,
    camera: cameraFor(player),
    clock: DAY_SECONDS * 0.12,
    t: 0.12,
    day: 1,
    screen: 'play',
    toast: '',
    toastTimer: 0,
    shake: 0,
    lastStep: 0,
    spawnTimer: 1.2,
    craftHits: [],
    frozen: false,
    shot: 0,
    audio,
  };
}

function setToast(text, seconds = 2.6) {
  state.toast = text;
  state.toastTimer = seconds;
}

function beginRun() {
  state.screen = 'play';
  audio.start();
  setToast('The tide is low. Gather before the light goes.', 4);
}

function restart() {
  const seed = (Date.now() ^ 0x5f3759df) >>> 0;
  state = freshState(seed);
  state.screen = 'play';
  audio.start();
  setToast('Another tide, another chance. Gather wood first.', 4);
}

function aimPoint() {
  return { x: input.pointer.x + state.camera.x, y: input.pointer.y + state.camera.y };
}

function nearBeacon() {
  return dist(state.player.x, state.player.y, state.world.beacon.x, state.world.beacon.y) < 98;
}

function handlePlayInput() {
  const aim = aimPoint();
  if (input.hit('KeyE')) {
    if (nearBeacon()) useBeacon(state, state.player);
    else gather(state, state.player);
  }
  if (input.hit('KeyF')) eatBerry(state, state.player);
  if (input.hit('KeyC')) {
    state.screen = 'craft';
    state.craftHits = [];
    return;
  }
  if (input.hit('Space') || input.pointer.justDown) strike(state, state.player, aim);
}

function handleCraftInput() {
  if (input.hit('KeyC') || input.hit('Escape')) {
    state.screen = 'play';
    return;
  }
  if (!input.pointer.justDown) return;
  const px = input.pointer.x;
  const py = input.pointer.y;
  for (let i = state.craftHits.length - 1; i >= 0; i -= 1) {
    const hit = state.craftHits[i];
    if (px >= hit.x && px <= hit.x + hit.w && py >= hit.y && py <= hit.y + hit.h) {
      if (hit.enabled) craftRecipe(state, hit.id, aimPoint());
      return;
    }
  }
  // A click outside the workbench puts the tools away.
  if (px < VIEW_W - 660 || px > VIEW_W - 10 || py < 80 || py > 620) state.screen = 'play';
}

function update(dt) {
  if (state.frozen) return;

  if (state.screen === 'play') {
    state.clock += dt;
    state.t = (state.clock % DAY_SECONDS) / DAY_SECONDS;
    state.day = 1 + Math.floor(state.clock / DAY_SECONDS);

    updatePlayer(state, dt, input, aimPoint());
    updateThreats(state, dt);

    for (const node of state.world.nodes) {
      if (node.respawn > 0) {
        node.respawn -= dt;
        if (node.respawn <= 0) node.amount = node.max;
      }
    }

    const target = cameraFor(state.player);
    const follow = Math.min(1, dt * 6.5);
    state.camera.x += (target.x - state.camera.x) * follow;
    state.camera.y += (target.y - state.camera.y) * follow;

    if (state.world.beacon.lit && state.t >= 0.945 && state.t < 0.995) {
      state.screen = 'win';
      setToast('The beacon held the whole night.', 3);
      audio.win();
    }
  }

  state.toastTimer = Math.max(0, state.toastTimer - dt);
  state.shake *= Math.max(0, 1 - dt * 7);

  for (const p of state.world.particles) {
    p.life -= dt;
    p.x += (p.vx ?? 0) * dt;
    p.y += (p.vy ?? 0) * dt;
    p.vy = (p.vy ?? 0) + 90 * dt;
  }
  state.world.particles = state.world.particles.filter((p) => p.life > 0);

  audio.update(nightAmount(state.t));
}

let last = performance.now();
let fpsSmooth = 60;

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  fpsSmooth += (1 / Math.max(dt, 0.0001) - fpsSmooth) * 0.02;

  if (state.screen === 'title') {
    if (input.pointer.justDown || input.hit('Space') || input.hit('Enter')) beginRun();
  } else if (state.screen === 'dead' || state.screen === 'win') {
    if (input.hit('KeyR')) restart();
  } else if (state.screen === 'craft') {
    handleCraftInput();
  } else if (state.screen === 'play') {
    handlePlayInput();
  }

  update(dt);
  renderGame(ctx, state, now);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Four fixed tableaux the entrant uses for the screenshot sheet. They are the
// game's own renderer, paused on a chosen beat, not mock-ups.
function setupShot(kind) {
  state = freshState(20261201);
  state.frozen = true;
  state.shot = kind;
  const p = state.player;
  const w = state.world;
  const addStructure = (id, x, y, angle = 0) => {
    w.structures.push({ kind: id, x, y, angle, phase: 1.7, lit: true });
  };
  const addHollow = (x, y, dead = false) => {
    w.hollows.push({
      x, y, hp: 1, speed: 60, phase: 2.1, hit: 0, dead,
      fade: dead ? 0.35 : 0, burn: 0, attackCooldown: 0.5, size: 1,
    });
  };
  const addNode = (type, x, y) => {
    w.nodes.push({ type, x, y, amount: 2, max: 2, respawn: 0, phase: 1.2 });
  };

  if (kind === 'siege') {
    state.clock = DAY_SECONDS * 0.722;
    state.t = 0.722;
    p.x = 790;
    p.y = 650;
    p.hp = 58;
    p.hunger = 44;
    p.inv = { wood: 2, fiber: 1, stone: 1, berry: 2 };
    p.spear = true;
    p.torch = true;
    p.lightRadius = 135;
    w.beacon.repaired = true;
    w.beacon.lit = true;
    addStructure('campfire', 712, 628);
    addStructure('barricade', 872, 636, 0.15);
    addStructure('barricade', 688, 552, -0.35);
    addHollow(1080, 470);
    addHollow(1100, 740);
    addHollow(520, 360);
    addHollow(560, 660);
    addHollow(980, 870);
    w.weather.rain = 0.55;
    setToast('The beacon burns — hold until dawn.', 6);
  } else if (kind === 'gather') {
    state.clock = DAY_SECONDS * 0.17;
    state.t = 0.17;
    p.x = 655;
    p.y = 770;
    p.hp = 86;
    p.hunger = 68;
    p.inv = { wood: 6, fiber: 3, stone: 2, berry: 3 };
    p.spear = true;
    p.torch = false;
    p.lightRadius = 88;
    w.beacon.repaired = true;
    w.beacon.lit = false;
    addStructure('campfire', 628, 706);
    addStructure('barricade', 604, 822, 0.1);
    addNode('wood', 600, 748);
    addNode('fiber', 478, 800);
    addNode('berry', 646, 830);
    addNode('stone', 488, 690);
    w.weather.rain = 0;
    setToast('Low tide leaves the best driftwood.', 6);
  } else if (kind === 'craft') {
    state.clock = DAY_SECONDS * 0.525;
    state.t = 0.525;
    p.x = 430;
    p.y = 700;
    p.hp = 92;
    p.hunger = 60;
    p.inv = { wood: 4, fiber: 3, stone: 2, berry: 2 };
    p.spear = true;
    p.torch = false;
    p.lightRadius = 88;
    w.beacon.repaired = true;
    w.beacon.lit = false;
    addStructure('campfire', 350, 662);
    addStructure('barricade', 512, 738, 0.2);
    addStructure('barricade', 332, 782, -0.4);
    w.weather.rain = 0.2;
    state.camera = { x: 0, y: 340 };
    state.screen = 'craft';
    state.craftHits = [];
    setToast('Pick what the night will need.', 4);
    return;
  } else if (kind === 'dawn') {
    state.clock = DAY_SECONDS * 0.958;
    state.t = 0.958;
    p.x = 800;
    p.y = 620;
    p.hp = 28;
    p.hunger = 18;
    p.inv = { wood: 1, fiber: 0, stone: 1, berry: 1 };
    p.spear = true;
    p.torch = true;
    p.lightRadius = 135;
    w.beacon.repaired = true;
    w.beacon.lit = true;
    addStructure('campfire', 700, 646);
    addStructure('barricade', 884, 606, 0.4);
    addStructure('barricade', 742, 542, -0.2);
    addHollow(1060, 660);
    addHollow(600, 470);
    addHollow(980, 780, true);
    w.weather.rain = 0.85;
    setToast('Dawn is coming. Hold on.', 6);
  }

  state.camera = cameraFor(p);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);

// Draw once immediately so a headless screenshot never catches an empty canvas.
renderGame(ctx, state, performance.now());
requestAnimationFrame(frame);
