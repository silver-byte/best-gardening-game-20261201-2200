// The game's rules and state, with no drawing in it: the 6x4 grid of beds, each bed's moisture
// and the plant growing in it, the day and weather, the coins, score, orders and the harvest
// bookkeeping. stepDay() advances one day at once; waterBed/plant/fertilize/harvest/shovel are
// the tool effects. Nothing here touches the DOM, three.js or the clock, so it is deterministic
// from the seed and a fixed sequence of calls.
import { BED, CROPS, GRID, GROW, ORDER_BONUS_SCORE, ORDER_REWARD, SEASON_DAYS, START_COINS, START_SEEDS, WEATHER } from './config.js';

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
    calendar: [],
    harvested: 0,
    seeds: {},
    produce: {},
    planted: 0,
    growing: 0,
    seasonOver: false,
    lastMessage: '',
  };
  const rng = random;

  const cropIds = Object.keys(CROPS);
  const cropId = (key) => Object.hasOwn(CROPS, key) ? key : cropIds.find((id) => CROPS[id].key === key);

  function dealOrders() {
    if (orders.length === 2) return;
    const date = state.calendar[state.day - 1];
    while (orders.length < 2) {
      const available = ORDER_TEMPLATES.filter((item) => !orders.some((o) => o.crop === item.crop));
      const template = available[Math.floor(rng() * available.length)];
      orders.push({ crop: template.crop, need: template.count, have: 0, want: template.want, done: false });
      date.orders += 1;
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
    state.calendar = Array.from({ length: SEASON_DAYS }, (_, i) => ({
      weather: i === 0 ? 'sunny' : WEATHER_LIST[Math.floor(rng() * WEATHER_LIST.length)],
      orders: 0,
    }));
    state.harvested = 0;
    state.seeds = { ...START_SEEDS };
    state.produce = Object.fromEntries(cropIds.map((id) => [id, 0]));
    state.planted = 0;
    state.growing = 0;
    state.seasonOver = false;
    state.lastMessage = '';
    dealOrders();
    countGrowing();
  }

  function buySeed(id) {
    if (!Object.hasOwn(CROPS, id) || state.seasonOver) return false;
    const crop = CROPS[id];
    if (state.coins < crop.seedCost) return false;
    state.coins -= crop.seedCost;
    state.seeds[id] += 1;
    return true;
  }

  function plantBed(bed, cropKey) {
    if (bed.plant !== null || state.seasonOver) return null;
    const id = cropId(cropKey);
    if (!id || (state.seeds[id] === 0 && !buySeed(id))) return null;
    state.seeds[id] -= 1;
    bed.plant = { crop: id, stage: STAGE_SEED, progress: 0, dryDays: 0, fertilized: false, fertDays: 0 };
    state.planted += 1;
    countGrowing();
    return CROPS[id].name;
  }

  function waterBed(bed) {
    if (state.seasonOver) return false;
    bed.moisture = BED.fullMoisture;
    bed.watered = true;
    return true;
  }

  function fertilizeBed(bed) {
    if (state.seasonOver || bed.plant === null || bed.plant.fertilized) return false;
    if (state.coins < 1) return false;
    state.coins -= 1;
    bed.plant.fertilized = true;
    bed.plant.fertDays = BED.fertBoostDays;
    return true;
  }

  function shovelBed(bed) {
    if (state.seasonOver || bed.plant === null) return false;
    bed.plant = null;
    countGrowing();
    return true;
  }

  function harvestBed(bed) {
    if (state.seasonOver || bed.plant === null || bed.plant.stage !== STAGE_MATURE) return null;
    const id = bed.plant.crop;
    const crop = CROPS[id];
    const bonus = bed.plant.fertilized ? BED.fertValueBonus : 0;
    const value = crop.harvestValue + bonus;
    state.coins += value;
    state.score += value;
    state.harvested += 1;
    state.produce[id] += 1;
    for (const order of state.orders) {
      if (order.crop === id && !order.done) {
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

  function nextMoisture(bed, weather, moisture = bed.moisture) {
    if (weather === 'rainy') return BED.fullMoisture;
    return bed.plant ? Math.max(0, moisture - BED.decayPerDay * WEATHER[weather].dryRate) : moisture;
  }

  function dailyProgress(moisture, weather, fertDays) {
    const base = moisture >= BED.growthWaterNeed ? GROW.progressPerWateredDay : GROW.progressPerDryDay;
    return base * WEATHER[weather].growthScale + (fertDays > 0 ? 0.5 : 0);
  }

  function forecastBed(bed) {
    const tomorrow = state.calendar[state.day];
    const moisture = tomorrow ? nextMoisture(bed, tomorrow.weather) : null;
    if (!bed.plant) return { moisture, crop: null, days: null };
    const plant = bed.plant;
    const crop = CROPS[plant.crop];
    if (plant.stage === STAGE_MATURE) return { moisture, crop, days: 0 };
    // Honor today's moisture, then assume daily watering from tomorrow onward.
    let progress = plant.progress;
    for (let day = state.day + 1; day <= SEASON_DAYS; day += 1) {
      const elapsed = day - state.day;
      const weather = state.calendar[day - 1].weather;
      const water = elapsed === 1 ? moisture : nextMoisture(bed, weather, BED.fullMoisture);
      progress += dailyProgress(water, weather, plant.fertDays - elapsed + 1);
      if (progress >= crop.growDays) return { moisture, crop, days: elapsed };
    }
    return { moisture, crop, days: null };
  }

  function stepDay() {
    if (state.seasonOver) return state;
    if (state.day >= SEASON_DAYS) {
      state.seasonOver = true;
      return state;
    }
    state.day += 1;
    state.weather = state.calendar[state.day - 1].weather;
    for (const bed of beds) {
      bed.watered = false;
      bed.moisture = nextMoisture(bed, state.weather);
      const plant = bed.plant;
      if (plant === null) continue;
      const watered = bed.moisture >= BED.growthWaterNeed;
      if (watered) plant.dryDays = 0;
      else plant.dryDays += 1;
      plant.progress += dailyProgress(bed.moisture, state.weather, plant.fertDays);
      if (plant.fertDays > 0) plant.fertDays -= 1;
      const crop = CROPS[plant.crop];
      const marks = [crop.growDays * 0.25, crop.growDays * 0.55, crop.growDays];
      let stage = plant.stage;
      while (stage < STAGE_MATURE && plant.progress >= marks[stage]) {
        stage += 1;
      }
      plant.stage = stage;
    }
    for (let i = orders.length - 1; i >= 0; i -= 1) {
      if (orders[i].done) orders.splice(i, 1);
    }
    dealOrders();
    countGrowing();
    return state;
  }

  function countGrowing() {
    state.growing = beds.reduce((acc, bed) => (bed.plant !== null ? acc + 1 : acc), 0);
  }

  reset();
  return { state, beds, reset, buySeed, plantBed, waterBed, fertilizeBed, shovelBed, harvestBed, stepDay, forecastBed };
}
