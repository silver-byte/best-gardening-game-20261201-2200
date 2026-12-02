// The game's rules and state, with no drawing in it: the 6x4 grid of beds, each bed's moisture
// and the plant growing in it, the day and weather, the coins, score, orders and the harvest
// bookkeeping. stepDay() advances one day at once; waterBed/plant/fertilize/harvest/shovel are
// the tool effects. Nothing here touches the DOM, three.js or the clock, so it is deterministic
// from the seed and a fixed sequence of calls.
import { BED, CROPS, GRID, ORDER_BONUS_SCORE, ORDER_REWARD, SEASON_DAYS, START_COINS, WEATHER } from './config.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_FERTILIZE = 'fertilize';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;

const WEATHER_LIST = Object.keys(WEATHER);

const ORDER_TEMPLATES = [
  { crop: 'tomato', count: 3, want: '3 Tomatoes' },
  { crop: 'pumpkin', count: 2, want: '2 Pumpkins' },
  { crop: 'sunflower', count: 2, want: '2 Sunflowers' },
  { crop: 'berry', count: 3, want: '3 Berry Bushes' },
  { crop: 'tomato', count: 2, want: '2 Tomatoes' },
  { crop: 'pumpkin', count: 3, want: '3 Pumpkins' },
  { crop: 'sunflower', count: 3, want: '3 Sunflowers' },
  { crop: 'berry', count: 2, want: '2 Berry Bushes' },
];

export function createGarden(random) {
  const beds = [];
  for (let z = 0; z < GRID.rows; z += 1) {
    for (let x = 0; x < GRID.cols; x += 1) {
      beds.push({ x, z, moisture: 0.5, plant: null, watered: false });
    }
  }
  const orders = [];
  const state = {
    beds,
    orders,
    coins: START_COINS,
    score: 0,
    day: 1,
    weather: 'sunny',
    harvested: 0,
    planted: 0,
    growing: 0,
    seasonOver: false,
    lastMessage: '',
  };
  const rng = random;

  function cropOfKey(key) {
    for (const id of Object.keys(CROPS)) {
      if (CROPS[id].key === key) return CROPS[id];
    }
    return null;
  }

  function dealOrders() {
    while (orders.length < 2) {
      const template = ORDER_TEMPLATES[Math.floor(rng() * ORDER_TEMPLATES.length)];
      const existing = orders.some((o) => o.crop === template.crop);
      if (existing) continue;
      orders.push({ crop: template.crop, need: template.count, have: 0, want: template.want, done: false });
    }
  }

  function reset() {
    for (const bed of beds) {
      bed.moisture = 0.5;
      bed.plant = null;
      bed.watered = false;
    }
    orders.length = 0;
    state.coins = START_COINS;
    state.score = 0;
    state.day = 1;
    state.weather = 'sunny';
    state.harvested = 0;
    state.planted = 0;
    state.growing = 0;
    state.seasonOver = false;
    state.lastMessage = '';
    dealOrders();
    countGrowing();
  }

  function plantBed(bed, cropKey) {
    if (bed.plant !== null || state.seasonOver) return null;
    const crop = cropOfKey(cropKey);
    if (!crop || state.coins < crop.seedCost) return null;
    state.coins -= crop.seedCost;
    bed.plant = { crop: cropKey, stage: STAGE_SEED, progress: 0, dryDays: 0, fertilized: false, fertDays: 0 };
    state.planted += 1;
    countGrowing();
    return crop.name;
  }

  function waterBed(bed) {
    bed.moisture = BED.fullMoisture;
    bed.watered = true;
    return true;
  }

  function fertilizeBed(bed) {
    if (bed.plant === null || bed.plant.fertilized) return false;
    if (state.coins < 1) return false;
    state.coins -= 1;
    bed.plant.fertilized = true;
    bed.plant.fertDays = BED.fertBoostDays;
    return true;
  }

  function shovelBed(bed) {
    if (bed.plant === null) return false;
    bed.plant = null;
    countGrowing();
    return true;
  }

  function harvestBed(bed) {
    if (bed.plant === null || bed.plant.stage !== STAGE_MATURE) return null;
    const crop = cropOfKey(bed.plant.crop);
    if (!crop) return null;
    const bonus = bed.plant.fertilized ? BED.fertValueBonus : 0;
    const value = crop.harvestValue + bonus;
    state.coins += value;
    state.score += value;
    state.harvested += 1;
    for (const order of state.orders) {
      if (order.crop === crop.name.toLowerCase().replace(' bush', '') && !order.done) {
        order.have += 1;
        if (order.have >= order.need) {
          order.done = true;
          state.coins += ORDER_REWARD;
          state.score += ORDER_BONUS_SCORE;
          state.lastMessage = 'Order complete: ' + order.want + '!';
        }
        break;
      }
    }
    bed.plant = null;
    countGrowing();
    return crop;
  }

  function stepDay() {
    if (state.seasonOver) return state;
    state.weather = WEATHER_LIST[Math.floor(rng() * WEATHER_LIST.length)];
    const weather = WEATHER[state.weather];
    for (const bed of beds) {
      bed.watered = false;
      if (state.weather === 'rainy') bed.moisture = BED.fullMoisture;
      const plant = bed.plant;
      if (plant === null) continue;
      if (state.weather !== 'rainy') {
        bed.moisture = Math.max(0, bed.moisture - BED.decayPerDay * weather.dryRate);
      }
      const watered = bed.moisture >= BED.growthWaterNeed;
      let progress = watered ? 1.0 : 0.25;
      if (watered) plant.dryDays = 0;
      else plant.dryDays += 1;
      progress *= weather.growthScale;
      plant.progress += progress;
      if (plant.fertDays > 0) {
        plant.progress += 0.5;
        plant.fertDays -= 1;
      }
      const crop = cropOfKey(plant.crop);
      const marks = [crop.growDays * 0.25, crop.growDays * 0.55, crop.growDays];
      let stage = plant.stage;
      while (stage < STAGE_MATURE && plant.progress >= marks[stage]) {
        stage += 1;
      }
      plant.stage = stage;
    }
    state.day += 1;
    if (state.day > SEASON_DAYS) state.seasonOver = true;
    state.orders = state.orders.filter((o) => !o.done);
    dealOrders();
    countGrowing();
    return state;
  }

  function countGrowing() {
    state.growing = beds.reduce((acc, bed) => (bed.plant !== null ? acc + 1 : acc), 0);
  }

  reset();
  return { state, beds, reset, plantBed, waterBed, fertilizeBed, shovelBed, harvestBed, stepDay };
}