// Every tuning number, crop definition and colour in one place. The garden is a 6x4 grid of
// raised beds on a grass plane; all geometry sizes below are in three.js world units.

export const GRID = { cols: 6, rows: 4 };

// The garden's ground layout and where the camera looks from.
export const SCENE = {
  groundSize: 26,
  bedWidth: 1.9,
  bedDepth: 1.3,
  bedSpacingX: 2.7,
  bedSpacingZ: 2.2,
  bedY: 0.35,
  cameraPosition: [3.6, 11, 12.2],
};

// The season runs for this many days; day 14 ends with a summary.
export const SEASON_DAYS = 14;
export const START_COINS = 40;
export const START_SEEDS = { tomato: 2, sunflower: 1, pumpkin: 1, berry: 1 };

// Each crop: its seed cost, how many days to grow, how thirsty it is and what a mature plant is
// worth. `tint` colours its leaves/stem; `produce` is what the harvest creates.
export const CROPS = {
  tomato: {
    name: 'Tomato',
    key: 1,
    seedCost: 4,
    growDays: 5,
    waterNeed: 0.65,
    harvestValue: 8,
    tint: 0x3f8f3f,
    produce: 0xe53935,
  },
  sunflower: {
    name: 'Sunflower',
    key: 2,
    seedCost: 6,
    growDays: 7,
    waterNeed: 0.5,
    harvestValue: 11,
    tint: 0x3f8f3f,
    produce: 0xffd54f,
  },
  pumpkin: {
    name: 'Pumpkin',
    key: 3,
    seedCost: 8,
    growDays: 9,
    waterNeed: 0.7,
    harvestValue: 15,
    tint: 0x2e7d32,
    produce: 0xef6c00,
  },
  berry: {
    name: 'Berry Bush',
    key: 4,
    seedCost: 5,
    growDays: 6,
    waterNeed: 0.6,
    harvestValue: 10,
    tint: 0x33691e,
    produce: 0x7b1fa2,
  },
};

// Tools by index and the letter key that selects them.
export const TOOLS = [
  { id: 'plant', label: 'Plant', key: 'KeyP', letter: 'P' },
  { id: 'water', label: 'Water', key: 'KeyW', letter: 'W' },
  { id: 'fertilize', label: 'Fertilize', key: 'KeyF', letter: 'F' },
  { id: 'harvest', label: 'Harvest', key: 'KeyH', letter: 'H' },
  { id: 'shovel', label: 'Shovel', key: 'KeyX', letter: 'X' },
];

export const WEATHER = {
  sunny: { name: 'Sunny', dryRate: 1.0, growthScale: 1.0 },
  rainy: { name: 'Rainy', dryRate: 0.0, growthScale: 1.15 },
  cloudy: { name: 'Cloudy', dryRate: 0.5, growthScale: 1.0 },
};

// How much moisture a bed holds and how fast it drains; moisture is 0..1.
export const BED = {
  fullMoisture: 1.0,
  decayPerDay: 0.34,
  growthWaterNeed: 0.4,
  wiltingThreshold: 0.18,
  fertBoostDays: 1,
  fertValueBonus: 1,
};

// Growth advances by growDays of progress; a plant needs watering to accumulate progress.
export const GROW = {
  progressPerWateredDay: 1.0,
  progressPerDryDay: 0.25,
};

export const ORDER_REWARD = 3;
export const ORDER_BONUS_SCORE = 12;

export const COLORS = {
  sky: 0x9fd4f0,
  grass: 0x6aab4e,
  dirt: 0x8a5a32,
  wood: 0x9c6b3a,
  stone: 0xbfbfbf,
  fence: 0x8d6b3f,
  water: 0x4fa8e8,
  gold: 0xffd54f,
  panel: 'rgba(28,34,24,0.88)',
  text: '#f4f7ea',
  muted: '#c8d2b8',
  accent: '#ffd54f',
  red: 0xe53935,
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'verdant-vale.best';
