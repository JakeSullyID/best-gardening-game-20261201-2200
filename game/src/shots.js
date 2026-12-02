// The screenshot scenes behind ?shot=cover|play|harvest. Each one plays the real rules
// forward from a fresh garden for a fixed number of days, steered by a simple
// autopilot (harvest what is ready, replant the festival order first, then the
// season star, water every planted bed), so each frame is what a real game looks
// like and the same seed always gives the same frame. The cover scene is scripted
// bed by bed so every growth stage shows at once.
import { CROP_BY_ID, CROPS } from './config.js';
import { stageOf } from './world.js';
import { SCREEN_END, SCREEN_PLAY } from './render.js';

const STEP_NOW = 0;

function buyIfNeeded(garden, cropId, now) {
  const state = garden.state;
  if ((state.seeds[cropId] ?? 0) <= 0) garden.buySeed(cropId, now);
}

/** One day of the autopilot: harvest, replant, water, sleep. Replanting mixes the
 *  festival order (at most 3 beds of it) with a rotation of the other crops, so the
 *  garden stays varied instead of turning into one crop. */
function autoDay(garden, now) {
  const state = garden.state;
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop && stageOf(CROP_BY_ID[bed.crop], bed.progress) === 3) garden.harvest(i, now);
  }
  let orderBeds = state.beds.filter((b) => state.order && b.crop === state.order.crop).length;
  let rotate = 0;
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop) continue;
    let cropId = null;
    if (state.order && !state.order.done && orderBeds < 3) {
      cropId = state.order.crop;
      orderBeds += 1;
    }
    if (!cropId) {
      const pool = [garden.season().star, ...CROPS.map((c) => c.id).filter((id) => id !== garden.season().star)];
      cropId = pool[rotate % pool.length];
      rotate += 1;
    }
    buyIfNeeded(garden, cropId, now);
    garden.plant(i, cropId, now);
  }
  for (let i = 0; i < state.beds.length; i += 1) {
    if (state.beds[i].crop) garden.water(i, now);
  }
  garden.sleep(now);
}

/** Stock the seed shelf so it reads as a real inventory, not an empty row. */
function stockShelves(garden) {
  const now = STEP_NOW;
  const state = garden.state;
  const want = { sunpetal: 2, moonberry: 2, embertomato: 1, goldpumpkin: 1, frostmint: 2 };
  for (const [cropId, qty] of Object.entries(want)) {
    while ((state.seeds[cropId] ?? 0) < qty && state.coins >= CROP_BY_ID[cropId].buy) {
      garden.buySeed(cropId, now);
    }
  }
}

/** The cover: Spring day 6, beds at all four stages, can in hand, baskets full. */
function stageCover(garden) {
  const state = garden.state;
  const now = STEP_NOW;
  const plant = (bed, crop) => { buyIfNeeded(garden, crop, now); garden.plant(bed, crop, now); };
  const waterAll = (except = []) => {
    for (let i = 0; i < 12; i += 1) if (state.beds[i].crop && !except.includes(i)) garden.water(i, now);
  };
  // Day 1: four beds in.
  plant(0, 'sunpetal'); plant(1, 'sunpetal'); plant(2, 'moonberry'); plant(3, 'embertomato');
  waterAll(); garden.sleep(now);
  // Day 2: four more.
  plant(4, 'goldpumpkin'); plant(5, 'goldpumpkin'); plant(6, 'frostmint'); plant(7, 'moonberry');
  waterAll(); garden.sleep(now);
  // Day 3: two more.
  plant(8, 'sunpetal'); plant(9, 'embertomato');
  waterAll(); garden.sleep(now);
  // Day 4: pick the two ready sunpetals, replant with summer crops.
  garden.harvest(0, now); garden.harvest(1, now);
  plant(0, 'moonberry'); plant(1, 'embertomato');
  waterAll(); garden.sleep(now);
  // Day 5: pick the ready moonberry, tomato and frostmint; replant; one more frostmint.
  garden.harvest(2, now); garden.harvest(3, now); garden.harvest(6, now);
  plant(2, 'goldpumpkin'); plant(3, 'sunpetal'); plant(6, 'moonberry'); plant(10, 'frostmint');
  waterAll([4, 5]); garden.sleep(now);
  // Day 6: one fresh seed in the last bed, gardener at the goldpumpkins, can raised.
  plant(11, 'sunpetal');
  garden.water(11, now);
  stockShelves(garden);
  state.gardener = { x: 300, y: 400, tool: 'water' };
  state.selectedSeed = 'sunpetal';
  state.message = 'Spring day 6 — the terraces are in full bloom. Water, pick, fill the festival order!';
  state.messageUntil = 999;
  return { screen: SCREEN_PLAY, watering: { x: 335, y: 385, until: 2.5 } };
}

/** Mid-game: Summer day 12, basket tool out, ready beds waiting to be picked. */
function stagePlay(garden) {
  const now = STEP_NOW;
  stageCover(garden);
  const state = garden.state;
  for (let d = 0; d < 6; d += 1) autoDay(garden, now);
  stockShelves(garden);
  state.gardener = { x: 640, y: 650, tool: 'harvest' };
  state.selectedSeed = 'moonberry';
  state.message = 'Summer day 12 — the basket is filling up. Moonberries are the season star!';
  state.messageUntil = 999;
  return { screen: SCREEN_PLAY, watering: null };
}

/** The festival: play to the end of the first year, orders filled, year complete. */
function stageHarvest(garden) {
  const now = STEP_NOW;
  stageCover(garden);
  const state = garden.state;
  let guard = 0;
  while (state.ordersDone < 4 && guard < 40) {
    autoDay(garden, now);
    guard += 1;
  }
  stockShelves(garden);
  state.gardener = { x: 520, y: 470, tool: 'harvest' };
  state.selectedSeed = 'goldpumpkin';
  return { screen: SCREEN_END, watering: null };
}

/**
 * Set `garden` to the named scene (cover, play or harvest; any other name is cover)
 * and return the screen to draw and the watering effect to show.
 */
export function stageShot(name, garden) {
  garden.reset();
  if (name === 'play') return stagePlay(garden);
  if (name === 'harvest') return stageHarvest(garden);
  return stageCover(garden);
}
