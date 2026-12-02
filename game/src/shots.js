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
      [null,      null,       null,      null, null,      null],
      [null,      sprout(T),  null,      null, null,      null],
      [null,      seedbed(T), sprout(B), null, null,      null],
    ],
    hud: { day: 1, weather: 'sunny', coins: 27, score: 0, harvested: 0 },
    orders: [[T, 3, 0], [P, 2, 0]],
    flags: { tool: 'plant', showHint: true, camera: [3, 12, 11] },
  }],
  ['play', {
    rows: [
      [growing(S), null,      almost(S), null,      almost(P), null],
      [null,       almost(P), sprout(T), growing(B), null,      sprout(S)],
      [ripe(T),    null,      growing(T), null,      ripe(B),   null],
      [null,       growing(P), null,      sprout(B), almost(T), sprout(P)],
    ],
    hud: { day: 7, weather: 'cloudy', coins: 18, score: 113, harvested: 10 },
    orders: [[T, 3, 3], [B, 3, 1]],
    flags: { tool: 'water', showHint: false, camera: [7, 9, 12], waterBed: 3 * GRID.cols + 1 },
  }],
  ['end', {
    rows: [
      [ripe(S), ripe(S), ripe(B),    ripe(S),    ripe(S), ripe(T)],
      [ripe(T), ripe(B), ripe(S),    ripe(T),    null,    ripe(S)],
      [ripe(P), ripe(T), ripe(B),    almost(T),  ripe(T), ripe(B)],
      [ripe(P), null,    ripe(P),    ripe(B),    ripe(P), growing(B)],
    ],
    hud: { day: 14, weather: 'sunny', coins: 147, score: 444, harvested: 37 },
    orders: [[P, 3, 3], [S, 3, 2]],
    flags: { tool: 'harvest', showHint: false, camera: [-6, 9, 13] },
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
  if (flags.waterBed !== undefined) garden.waterBed(garden.beds[flags.waterBed]);
  Object.assign(garden.state, scene.hud, { planted: planted + scene.hud.harvested, growing: planted });
  garden.state.orders.splice(0, garden.state.orders.length, ...scene.orders.map(stageOrder));
  return { garden, flags };
}
