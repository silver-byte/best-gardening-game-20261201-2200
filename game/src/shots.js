// Freeze three points in the season for the capture URLs in shots.json.
import { CROPS, GRID } from './config.js';
import { createGarden, STAGE_GROWING, STAGE_MATURE, STAGE_SEED, STAGE_SPROUT } from './garden.js';
import { createRandom } from './random.js';

const T = 'tomato';
const S = 'sunflower';
const P = 'pumpkin';
const B = 'berry';
const seedbed = (crop) => [crop, STAGE_SEED, 0];
const sprout = (crop) => [crop, STAGE_SPROUT, 0.4];
const growing = (crop) => [crop, STAGE_GROWING, 0.65];
const almost = (crop) => [crop, STAGE_GROWING, 0.93];
const ripe = (crop) => [crop, STAGE_MATURE, 1];

// Rows are back to front in the default camera. Leave gaps so each crop has a silhouette.
const scenes = new Map([
  ['start', {
    rows: [
      [null,      null,       null,      null, null,      null],
      [null,      null,       null,      null, seedbed(S), null],
      [null,      sprout(T),  null, growing(S), null,      null],
      [null,      seedbed(T), sprout(B), null, sprout(P),  null],
    ],
    hud: { day: 1, weather: 'sunny', coins: 27, score: 0, seeds: [2, 1, 1, 2], produce: [0, 0, 0, 0] },
    orders: [[T, 3, 0], [P, 2, 0]],
    flags: { tool: 'plant', showHint: true },
  }],
  ['play', {
    rows: [
      [growing(S), null,      almost(S), null,      almost(P), null],
      [null,       almost(P), sprout(T), growing(B), null,      sprout(S)],
      [ripe(T),    null,      growing(T), null,      ripe(B),   null],
      [null,       growing(P), null,      sprout(B), almost(T), sprout(P)],
    ],
    hud: { day: 7, weather: 'cloudy', coins: 18, score: 113, seeds: [3, 2, 1, 2], produce: [4, 2, 1, 3] },
    orders: [[T, 3, 3], [B, 3, 1]],
    wetBeds: [[1, 1], [2, 1], [2, 2], [4, 2], [1, 3], [2, 3], [4, 3]],
    flags: { tool: 'water', showHint: false, pouring: 3 * GRID.cols + 2 },
  }],
  ['end', {
    rows: [
      [ripe(S), ripe(S), ripe(B),    ripe(S),    ripe(S), ripe(T)],
      [ripe(T), ripe(B), ripe(S),    ripe(T),    null,    ripe(S)],
      [ripe(P), ripe(T), ripe(B),    almost(T),  ripe(T), ripe(B)],
      [ripe(P), null,    ripe(P),    ripe(B),    ripe(P), growing(B)],
    ],
    hud: { day: 14, weather: 'sunny', coins: 147, score: 444, seeds: [1, 2, 1, 0], produce: [12, 9, 8, 8], seasonOver: true },
    orders: [[P, 3, 3], [S, 3, 2]],
    flags: { tool: 'harvest', showHint: false },
  }],
]);

function stageOrder([crop, need, have]) {
  const label = crop === B ? 'Berry Bushes' : CROPS[crop].name + (crop === T ? 'es' : 's');
  return { crop, need, have, want: `${need} ${label}`, done: have === need };
}

export function stageShot(name, seed) {
  const scene = scenes.get(name);
  if (!scene) return null;

  const random = createRandom(seed);
  const garden = createGarden(random);
  let planted = 0;
  for (const bed of garden.beds) {
    const item = scene.rows[bed.z][bed.x];
    if (!item) continue;
    const [crop, stage, progress] = item;
    bed.plant = { crop, stage, progress: progress * CROPS[crop].growDays, dryDays: 0, fertilized: false, fertDays: 0 };
    bed.moisture = 0.32 + random() * 0.32;
    planted += 1;
  }
  const { flags } = scene;
  for (const [x, z] of scene.wetBeds ?? []) garden.waterBed(garden.beds[z * GRID.cols + x]);
  const { seeds, produce, weather, ...hud } = scene.hud;
  const harvested = produce.reduce((sum, count) => sum + count, 0);
  for (const { hud: date } of scenes.values()) garden.state.calendar[date.day - 1].weather = date.weather;
  if (hud.day >= 5) garden.state.calendar[4].orders = 1;
  if (hud.day >= 10) garden.state.calendar[9].orders = 1;
  Object.assign(garden.state, hud, { weather, harvested, planted: planted + harvested, growing: planted });
  Object.keys(CROPS).forEach((id, i) => {
    garden.state.seeds[id] = seeds[i];
    garden.state.produce[id] = produce[i];
  });
  garden.state.orders.splice(0, garden.state.orders.length, ...scene.orders.map(stageOrder));
  return { garden, flags };
}
