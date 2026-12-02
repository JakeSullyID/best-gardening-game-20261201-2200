// Sunspill Terraces — every tuning number, colour, crop and season in one place.
// The playfield is a fixed 1280x800 logical area (the screenshot window); the renderer
// scales it to the browser window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Days in one season; four seasons make one year of 28 days. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#bfe6ff', hill: '#8ecb7a', soil: '#7a5230', accent: '#ff8fb3', star: 'sunpetal' },
  { id: 'summer', name: 'Summer', sky: '#ffe9a8', hill: '#6db35a', soil: '#8a5a30', accent: '#ffb02e', star: 'moonberry' },
  { id: 'autumn', name: 'Autumn', sky: '#ffd9b0', hill: '#c98a3f', soil: '#6f4a28', accent: '#ff7a2e', star: 'goldpumpkin' },
  { id: 'winter', name: 'Winter', sky: '#dfe9f5', hill: '#9db8c9', soil: '#5d4a38', accent: '#7fd4ff', star: 'frostmint' },
];

/**
 * The five crops. Each pays off on its own schedule and loves one season:
 * in-season it sells for +25% and the festival order often asks for it, so the
 * player really chooses between planting now and waiting for the season.
 * days: watered days from seed to ready. buy: seed price. sell: base harvest price.
 */
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', days: 2, buy: 4, sell: 9, season: 'spring', colour: '#ffd23e', leaf: '#3f9e4d', blurb: 'Fast golden bloom' },
  { id: 'moonberry', name: 'Moonberry', days: 3, buy: 6, sell: 15, season: 'summer', colour: '#9b6dd6', leaf: '#4d7a3a', blurb: 'Sweet violet berries' },
  { id: 'embertomato', name: 'Ember Tomato', days: 3, buy: 6, sell: 14, season: 'summer', colour: '#e8483f', leaf: '#3f8e3a', blurb: 'Warm and round' },
  { id: 'goldpumpkin', name: 'Goldpumpkin', days: 5, buy: 10, sell: 26, season: 'autumn', colour: '#ff8c1a', leaf: '#5a7a2e', blurb: 'Slow, worth the wait' },
  { id: 'frostmint', name: 'Frostmint', days: 2, buy: 5, sell: 12, season: 'winter', colour: '#4fd2c2', leaf: '#2e7a6a', blurb: 'Cool winter herb' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Beds: 4 columns x 3 rows of terrace beds. */
export const BEDS = { cols: 4, rows: 3, count: 12 };
export const START_COINS = 40;
export const START_SEEDS = { sunpetal: 4, moonberry: 2, embertomato: 2, goldpumpkin: 1, frostmint: 2 };

/** A bed stays moist for this many days after one watering (moisture 3 -> 0). */
export const MOISTURE_MAX = 3;
/** Dry days in a row before a planted crop withers away. */
export const WITHER_DRY_DAYS = 2;
/** In-season sale bonus and festival-order bonus, as multipliers. */
export const SEASON_BONUS = 1.25;
export const ORDER_BONUS = 1.5;

/** Weather: chance weights per day, and what each does at sleep. */
export const WEATHER = {
  sun: { name: 'Sunny', rain: false, weight: 6 },
  cloud: { name: 'Cloudy', rain: false, weight: 3 },
  rain: { name: 'Rain', rain: true, weight: 2 },
};

export const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  ink: '#3a2a18',
  muted: '#8a6f4d',
  soilDry: '#b98a5a',
  soilWet: '#6f4a28',
  grass: '#79b657',
  path: '#e8d3a0',
  stone: '#a89a86',
  water: '#4db2ff',
  gold: '#ffb02e',
  red: '#d94f3d',
  green: '#3f9e4d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best season score is kept between visits (this browser only). */
export const BEST_KEY = 'sunspill-terraces.best';
