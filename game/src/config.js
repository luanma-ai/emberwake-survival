// Balance, palette and the one-page rules of Emberwake.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 1600;
export const WORLD_H = 1120;
export const CENTER = { x: 800, y: 560 };

// A full day runs four minutes: long light, short dusk, a night that asks for a plan.
export const DAY_SECONDS = 240;
export const NIGHT_START = 0.615;
export const DAWN_START = 0.945;

export const COLORS = {
  ink: '#16110c',
  inkSoft: '#2a2118',
  cream: '#f2e7cd',
  creamDim: '#c9b999',
  seaDeep: '#12333d',
  seaMid: '#1b4a53',
  seaLight: '#2f6a6d',
  foam: '#b9d7ce',
  sand: '#d8b97a',
  sandDark: '#b08f56',
  sandWet: '#8f7448',
  grass: '#5c7a41',
  grassDark: '#3d5730',
  grassLight: '#78934f',
  rock: '#79766a',
  rockDark: '#4c4a43',
  wood: '#8a5a33',
  woodDark: '#5b3a20',
  ember: '#ff9b3d',
  emberHot: '#ffd68a',
  blood: '#b4402f',
  moon: '#dfe9f2',
  hollow: '#12101a',
  hollowEye: '#b8ffd0',
  uiPanel: 'rgba(18, 24, 27, 0.92)',
  uiPanelSoft: 'rgba(21, 29, 32, 0.82)',
  uiGold: '#e7b667',
};

export const RESOURCES = {
  wood: { name: 'Driftwood', short: 'WOOD', color: '#a87343' },
  fiber: { name: 'Reed fibre', short: 'FIBRE', color: '#c8b06a' },
  stone: { name: 'Flint stone', short: 'STONE', color: '#9a978c' },
  berry: { name: 'Emberberry', short: 'BERRY', color: '#c9523e' },
};

export const RECIPES = {
  torch: {
    name: 'Pine torch',
    cost: { wood: 1, fiber: 1 },
    note: 'A wider circle of light. Hollows hate it.',
    once: true,
  },
  spear: {
    name: 'Flint spear',
    cost: { wood: 2, stone: 1 },
    note: 'Two hits to break a hollow. Click to strike.',
    once: true,
  },
  campfire: {
    name: 'Campfire',
    cost: { wood: 4, stone: 2 },
    note: 'A safe ring at the centre of camp.',
    once: false,
  },
  barricade: {
    name: 'Spiked barricade',
    cost: { wood: 3, fiber: 2 },
    note: 'Funnels the dark away from your fire.',
    once: false,
  },
};

export const BEACON_COST = { wood: 5, stone: 3, fiber: 2 };
export const BEACON_LIGHT = 250;
export const FIRE_LIGHT = 165;
export const TORCH_LIGHT = 135;
export const LANTERN_LIGHT = 88;

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

// How dark the world is at time t of the day (0 = noon-bright, 1 = deep night).
export function nightAmount(t) {
  if (t < 0.5) return 0;
  if (t < NIGHT_START) return smooth((t - 0.5) / (NIGHT_START - 0.5)) * 0.86;
  if (t < DAWN_START) return 0.86;
  return (1 - smooth((t - DAWN_START) / (1 - DAWN_START))) * 0.86;
}

export function phaseName(t) {
  if (t < 0.5) return 'DAY';
  if (t < NIGHT_START) return 'DUSK';
  if (t < DAWN_START) return 'NIGHT';
  return 'DAWN';
}

export function clockLabel(t) {
  const total = 6 * 60 + t * 24 * 60;
  const h = Math.floor(total / 60) % 24;
  const m = Math.floor(total % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function canAfford(inv, cost) {
  return Object.keys(cost).every((k) => (inv[k] ?? 0) >= cost[k]);
}

export function payCost(inv, cost) {
  for (const k of Object.keys(cost)) inv[k] = (inv[k] ?? 0) - cost[k];
}

export function costText(cost) {
  return Object.keys(cost).map((k) => `${cost[k]} ${RESOURCES[k].short.toLowerCase()}`).join(' · ');
}
