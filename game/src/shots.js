// The deterministic screenshot scenes behind ?shot=plant|grow|harvest|tools. Each one stages the
// garden directly (beds, moisture, plants, day, orders) so every capture is stable from the same
// seed, then returns the flags the loop uses to pick the toolbar highlight and a bed effect.
import { createGarden, STAGE_GROWING, STAGE_MATURE, STAGE_SPROUT } from './garden.js';
import { createRandom } from './random.js';

function setBed(garden, index, crop, stage, progress, moisture, fertilized) {
  const bed = garden.beds[index];
  bed.plant = { crop, stage, progress, dryDays: 0, fertilized: fertilized || false, fertDays: fertilized ? 1 : 0 };
  bed.moisture = moisture;
}

function stagePlant(garden) {
  setBed(garden, 0, 'tomato', STAGE_SPROUT, 0.2, 0.1, false);
  setBed(garden, 1, 'sunflower', STAGE_SPROUT, 0.3, 0.2, false);
  setBed(garden, 12, 'pumpkin', STAGE_SPROUT, 0.2, 0.15, false);
  setBed(garden, 13, 'berry', STAGE_SPROUT, 0.25, 0.3, false);
  garden.state.coins = 20;
  garden.state.day = 1;
  garden.state.harvested = 0;
  return { showHint: true, tool: 'plant' };
}

function stageGrow(garden) {
  setBed(garden, 0, 'tomato', STAGE_SPROUT, 0.3, 0.5, false);
  setBed(garden, 1, 'tomato', STAGE_GROWING, 0.6, 0.4, false);
  setBed(garden, 2, 'sunflower', STAGE_SPROUT, 0.3, 0.45, false);
  setBed(garden, 3, 'sunflower', STAGE_GROWING, 0.55, 0.35, false);
  setBed(garden, 12, 'pumpkin', STAGE_GROWING, 0.5, 0.4, false);
  setBed(garden, 13, 'berry', STAGE_SPROUT, 0.35, 0.5, false);
  setBed(garden, 14, 'berry', STAGE_GROWING, 0.6, 0.45, false);
  garden.state.coins = 26;
  garden.state.day = 5;
  garden.state.weather = 'sunny';
  garden.state.harvested = 1;
  return { showHint: false, tool: 'water', waterBed: 3 };
}

function stageHarvest(garden) {
  setBed(garden, 0, 'tomato', STAGE_MATURE, 1.2, 0.6, false);
  setBed(garden, 1, 'sunflower', STAGE_MATURE, 1.4, 0.6, false);
  setBed(garden, 2, 'pumpkin', STAGE_MATURE, 1.6, 0.6, false);
  setBed(garden, 3, 'berry', STAGE_MATURE, 1.2, 0.6, false);
  setBed(garden, 12, 'tomato', STAGE_GROWING, 0.7, 0.4, false);
  setBed(garden, 13, 'sunflower', STAGE_GROWING, 0.6, 0.4, false);
  garden.state.coins = 58;
  garden.state.score = 90;
  garden.state.day = 11;
  garden.state.weather = 'sunny';
  garden.state.harvested = 6;
  return { showHint: false, tool: 'harvest', sparkleBed: 1 };
}

function stageTools(garden) {
  setBed(garden, 0, 'tomato', STAGE_MATURE, 1.1, 0.6, false);
  setBed(garden, 1, 'sunflower', STAGE_SPROUT, 0.3, 0.5, true);
  setBed(garden, 2, 'pumpkin', STAGE_GROWING, 0.55, 0.4, false);
  setBed(garden, 3, 'berry', STAGE_GROWING, 0.6, 0.4, false);
  setBed(garden, 12, 'tomato', STAGE_SPROUT, 0.3, 0.5, false);
  setBed(garden, 13, 'pumpkin', STAGE_MATURE, 1.4, 0.6, false);
  garden.state.coins = 44;
  garden.state.day = 9;
  garden.state.weather = 'cloudy';
  garden.state.harvested = 3;
  return { showHint: false, tool: 'fertilize' };
}

/**
 * Stage the named scene into a fresh garden and return it plus flags: which tool to highlight,
 * whether the hint shows, and which bed is watered or sparkling for the frame.
 */
export function stageShot(name, seed) {
  const garden = createGarden(createRandom(seed));
  let flags;
  if (name === 'plant') flags = stagePlant(garden);
  else if (name === 'grow') flags = stageGrow(garden);
  else if (name === 'harvest') flags = stageHarvest(garden);
  else flags = stageTools(garden);
  return { garden, flags };
}