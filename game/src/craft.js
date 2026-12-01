// Recipes and the two kinds of thing you can leave standing in the dark.
import { RECIPES, canAfford, payCost, costText } from './config.js';
import { isLand } from './world.js';

export function craftRecipe(state, id, aim) {
  const recipe = RECIPES[id];
  if (!recipe) return false;
  const player = state.player;
  if (recipe.once) {
    if (id === 'torch' && player.torch) {
      state.toast = 'You already carry a torch.';
      return false;
    }
    if (id === 'spear' && player.spear) {
      state.toast = 'You already carry a spear.';
      return false;
    }
  }
  if (!canAfford(player.inv, recipe.cost)) {
    state.toast = `Not enough: ${costText(recipe.cost)}.`;
    return false;
  }

  if (id === 'torch' || id === 'spear') {
    payCost(player.inv, recipe.cost);
    if (id === 'torch') player.torch = true;
    else player.spear = true;
    player.crafted += 1;
    state.toast = `${recipe.name} ready.`;
    state.audio?.craft();
    return true;
  }

  // Buildings need a clear patch of land and a little room from each other.
  let angle = Math.atan2(aim.y - player.y, aim.x - player.x);
  let x = player.x + Math.cos(angle) * 54;
  let y = player.y + Math.sin(angle) * 54;
  if (!isLand(x, y, 0.93)) {
    x = player.x;
    y = player.y;
  }
  if (state.world.structures.some((s) => Math.hypot(s.x - x, s.y - y) < 58)) {
    state.toast = 'Too close to something already built.';
    return false;
  }
  if (Math.hypot(x - state.world.beacon.x, y - state.world.beacon.y) < 72) {
    state.toast = 'Leave the beacon room to breathe.';
    return false;
  }

  payCost(player.inv, recipe.cost);
  player.crafted += 1;
  state.world.structures.push({
    kind: id,
    x,
    y,
    angle: id === 'barricade' ? angle + Math.PI / 2 : 0,
    phase: Math.random() * 6.28,
    lit: true,
  });
  state.toast = `${recipe.name} built.`;
  state.audio?.build();
  for (let i = 0; i < 14; i += 1) {
    state.world.particles.push({
      kind: 'dust', x, y, life: 0.7, max: 0.7,
      vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 70,
    });
  }
  return true;
}

export function lightSources(world) {
  const lights = [];
  for (const s of world.structures) {
    if (s.kind === 'campfire') lights.push({ x: s.x, y: s.y, r: 178, kind: 'fire' });
  }
  if (world.beacon.lit) lights.push({ x: world.beacon.x, y: world.beacon.y - 34, r: 278, kind: 'beacon' });
  return lights;
}

export function structureAt(world, x, y) {
  return world.structures.find((s) => Math.hypot(s.x - x, s.y - y) < 34) ?? null;
}
