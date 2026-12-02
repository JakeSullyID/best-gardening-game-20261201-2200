// Sunspill Terraces — the garden itself: beds, crops, water, seasons, coins and the
// market order. Pure rules, no drawing: the renderer only reads this state, and the
// screenshot scenes drive it through these same functions.
import {
  BEDS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, MOISTURE_MAX, ORDER_BONUS,
  SEASONS, SEASON_BONUS, START_COINS, START_SEEDS, WEATHER, WITHER_DRY_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_WITHERED = 8;
export const EVENT_ORDER_DONE = 16;
export const EVENT_SEASON = 32;

/** Stage of a crop from its watered-day count: 0 seed, 1 sprout, 2 growing, 3 ready. */
export function stageOf(crop, progress) {
  if (progress >= crop.days) return 3;
  if (progress <= 0) return 0;
  return progress === 1 ? 1 : 2;
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function sellPrice(crop, season) {
  const base = crop.sell * (crop.season === season.id ? SEASON_BONUS : 1);
  return Math.round(base);
}

export function createGarden(random) {
  const state = {
    day: 1,
    weather: 'sun',
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    beds: Array.from({ length: BEDS.count }, () => ({ crop: null, progress: 0, moisture: 0, dryDays: 0 })),
    order: null,
    ordersDone: 0,
    earned: 0,
    planted: 0,
    watered: 0,
    harvested: 0,
    withered: 0,
    gardener: { x: 470, y: 560, tool: 'water' },
    selectedSeed: 'sunpetal',
    message: '',
    messageUntil: 0,
  };

  function pickWeather() {
    const total = Object.values(WEATHER).reduce((s, w) => s + w.weight, 0);
    let roll = random() * total;
    for (const [id, w] of Object.entries(WEATHER)) {
      roll -= w.weight;
      if (roll <= 0) return id;
    }
    return 'sun';
  }

  function newOrder() {
    const season = seasonOf(state.day);
    const inSeason = CROPS.filter((c) => c.season === season.id);
    const crop = inSeason[Math.floor(random() * inSeason.length)];
    const qty = 2 + Math.floor(random() * 2);
    state.order = { crop: crop.id, qty, got: 0, done: false };
  }

  function say(text, now) {
    state.message = text;
    state.messageUntil = now + 3;
  }

  const garden = {
    state,
    reset() {
      const fresh = createGarden(random);
      Object.assign(state, fresh.state);
      state.gardener = { x: 470, y: 560, tool: 'water' };
    },
    plant(bedIndex, cropId, now) {
      const bed = state.beds[bedIndex];
      const crop = CROP_BY_ID[cropId];
      if (!bed || bed.crop || !crop) return EVENT_NONE;
      if ((state.seeds[cropId] ?? 0) <= 0) { say(`No ${crop.name} seeds left — buy more at the market.`, now); return EVENT_NONE; }
      state.seeds[cropId] -= 1;
      bed.crop = cropId;
      bed.progress = 0;
      bed.dryDays = 0;
      state.planted += 1;
      say(`Planted ${crop.name}. Water it so it grows.`, now);
      return EVENT_PLANTED;
    },
    water(bedIndex, now) {
      const bed = state.beds[bedIndex];
      if (!bed) return EVENT_NONE;
      if (bed.moisture >= MOISTURE_MAX) { say('This bed is soaked already.', now); return EVENT_NONE; }
      bed.moisture = MOISTURE_MAX;
      state.watered += 1;
      say('Watered. Moist soil carries into the next days.', now);
      return EVENT_WATERED;
    },
    harvest(bedIndex, now) {
      const bed = state.beds[bedIndex];
      if (!bed || !bed.crop) return EVENT_NONE;
      const crop = CROP_BY_ID[bed.crop];
      if (stageOf(crop, bed.progress) !== 3) { say(`${crop.name} is not ready yet — let it grow.`, now); return EVENT_NONE; }
      const season = seasonOf(state.day);
      let price = sellPrice(crop, season);
      let note = '';
      if (state.order && !state.order.done && state.order.crop === crop.id) {
        price = Math.round(price * ORDER_BONUS);
        note = ' Festival order bonus!';
        state.order.got += 1;
      }
      state.harvest[crop.id] += 1;
      state.coins += price;
      state.earned += price;
      state.harvested += 1;
      bed.crop = null;
      bed.progress = 0;
      bed.dryDays = 0;
      let events = EVENT_HARVESTED;
      if (state.order && !state.order.done && state.order.got >= state.order.qty) {
        state.order.done = true;
        state.ordersDone += 1;
        state.coins += 15;
        state.earned += 15;
        say(`Festival order filled! +15 coins.${note}`, now);
        events |= EVENT_ORDER_DONE;
      } else {
        say(`Harvested ${crop.name} for ${price} coins.${note}`, now);
      }
      return events;
    },
    buySeed(cropId, now) {
      const crop = CROP_BY_ID[cropId];
      if (!crop) return false;
      if (state.coins < crop.buy) { say(`Not enough coins for ${crop.name} seeds (${crop.buy} coins).`, now); return false; }
      state.coins -= crop.buy;
      state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
      say(`Bought 1 ${crop.name} seed.`, now);
      return true;
    },
    /** End the day: weather rolls in, moist beds grow, dry crops thirst, seasons turn. */
    sleep(now) {
      let events = EVENT_NONE;
      const raining = state.weather === 'rain';
      for (const bed of state.beds) {
        if (raining) bed.moisture = Math.min(MOISTURE_MAX, bed.moisture + 1);
        if (!bed.crop) { bed.moisture = Math.max(0, bed.moisture - 1); continue; }
        const crop = CROP_BY_ID[bed.crop];
        if (bed.moisture > 0) {
          bed.progress += 1;
          bed.moisture -= 1;
          bed.dryDays = 0;
        } else {
          bed.dryDays += 1;
          if (bed.dryDays >= WITHER_DRY_DAYS) {
            bed.crop = null;
            bed.progress = 0;
            bed.dryDays = 0;
            state.withered += 1;
            events |= EVENT_WITHERED;
          }
        }
      }
      state.day += 1;
      state.weather = pickWeather();
      if (dayInSeason(state.day) === 1) {
        events |= EVENT_SEASON;
        newOrder();
        say(`${seasonOf(state.day).name} begins! ${CROP_BY_ID[seasonOf(state.day).star].name} is the season star.`, now);
      } else if (events & EVENT_WITHERED) {
        say('A thirsty crop withered away. Water beds before they dry out.', now);
      } else {
        say(raining ? 'Rain today kept the beds moist.' : `Day ${state.day} — the garden wakes.`, now);
      }
      return events;
    },
    season() { return seasonOf(state.day); },
    seasonDay() { return dayInSeason(state.day); },
  };

  newOrder();
  return garden;
}
