// Sunnypatch Garden — the numbers that define the game: canvas size, layout,
// crops, seasons and the little economy of seeds and coins. Nothing here is
// copied from any other game; every crop name and number is our own.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// ---- layout (all in canvas pixels) -----------------------------------------
export const TOP_BAR_HEIGHT = 64;
export const LEFT_PANEL_WIDTH = 208;
export const RIGHT_PANEL_WIDTH = 188;
export const BOTTOM_BAR_HEIGHT = 76;
export const GARDEN_X = LEFT_PANEL_WIDTH + 16;
export const GARDEN_Y = TOP_BAR_HEIGHT + 14;
export const GARDEN_WIDTH = CANVAS_WIDTH - LEFT_PANEL_WIDTH - RIGHT_PANEL_WIDTH - 32;
export const GARDEN_HEIGHT = CANVAS_HEIGHT - TOP_BAR_HEIGHT - BOTTOM_BAR_HEIGHT - 28;

// 3 beds, 4 plots each — tall plots give each plant room to grow.
export const BED_ROWS = 3;
export const BED_COLS = 4;
export const BED_GAP_X = 18;
export const BED_GAP_Y = 16;
export const PLOT_WIDTH = Math.floor((GARDEN_WIDTH - (BED_COLS - 1) * BED_GAP_X) / BED_COLS);
export const PLOT_HEIGHT = Math.floor((GARDEN_HEIGHT - (BED_ROWS - 1) * BED_GAP_Y) / BED_ROWS);

// ---- seasons ----------------------------------------------------------------
export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', color: '#7ec850', dark: '#4a8f2e', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', short: 'SUM', color: '#f2b705', dark: '#b97f06', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', color: '#e07b39', dark: '#a34d16', sky: '#f6c89a' },
  { id: 'winter', name: 'Winter', short: 'WIN', color: '#7fb3d5', dark: '#3f6d8e', sky: '#cfe4f2' },
];
export const DAYS_PER_SEASON = 10;
export const SEASON_GOAL_COINS = [120, 220, 340, 480]; // target coins by end of each season, year 1

// ---- crops ------------------------------------------------------------------
// growDays: sunny days of watering needed to ripen. price: seed cost. value:
// coins a harvest sells for. seasons: where the crop feels at home — in
// season it grows one extra step a watered day and sells for 50% more.
export const CROPS = [
  {
    id: 'carrot', name: 'Amber Carrot', key: '1', price: 2, value: 6, growDays: 3,
    seasons: ['spring', 'autumn'], leaf: '#5da24a', fruit: '#e8822e',
    blurb: 'Quick and thrifty. Loves cool soil.',
  },
  {
    id: 'tomato', name: 'Sun Tomato', key: '2', price: 3, value: 10, growDays: 4,
    seasons: ['summer'], leaf: '#3f7d33', fruit: '#e23b2e',
    blurb: 'Round, red and proud of it.',
  },
  {
    id: 'sunflower', name: 'Golden Sunflower', key: '3', price: 3, value: 11, growDays: 4,
    seasons: ['summer'], leaf: '#4c8a3f', fruit: '#f7c948',
    blurb: 'Turns its face to the sun.',
  },
  {
    id: 'berry', name: 'Ruby Berry', key: '4', price: 4, value: 14, growDays: 5,
    seasons: ['spring'], leaf: '#2f7a2e', fruit: '#d9264f',
    blurb: 'Sweet, small and worth the wait.',
  },
  {
    id: 'pumpkin', name: 'Moon Pumpkin', key: '5', price: 5, value: 18, growDays: 6,
    seasons: ['autumn'], leaf: '#3d7a2c', fruit: '#ef7d1a',
    blurb: 'Slow, heavy, and the pride of autumn.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));
export const CROP_BY_KEY = Object.fromEntries(CROPS.map((c) => [c.key, c]));

// ---- economy & energy --------------------------------------------------------
export const START_COINS = 40;
export const START_SEEDS = { carrot: 2, tomato: 1, sunflower: 0, berry: 0, pumpkin: 0 };
export const ENERGY_PER_DAY = 12;
export const IN_SEASON_BONUS = 0.5; // +50% sale value in season
export const MAX_MOISTURE = 2; // waterings a plot can hold
export const DRY_DAYS_TO_WITHER = 2; // dry days out of season before a crop withers

// ---- tools -------------------------------------------------------------------
export const TOOL_SEED_PREFIX = 'seed:';
export const TOOL_CAN = 'can';
export const TOOL_SHOVEL = 'shovel';

// Growth stages, 0..4: seed, sprout, young, growing, ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Growing', 'Ripe'];
