// Sunnypatch Garden — the garden itself: plots, crops, soil moisture, days and
// seasons. This file owns every rule: what planting, watering, harvesting and
// ending a day do, and how the season treats each crop. The renderer only
// draws what this state says.
import {
  BED_COLS, BED_ROWS, CROP_BY_ID, CROPS, DAYS_PER_SEASON, DRY_DAYS_TO_WITHER,
  ENERGY_PER_DAY, IN_SEASON_BONUS, MAX_MOISTURE, SEASONS, SEASON_GOAL_COINS,
  START_COINS, START_SEEDS, STAGE_NAMES,
} from './config.js';

/** The season a day number falls in (day 1 is the first day of spring). */
export function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** Which day of its season a day number is (1..10). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Which year a day number falls in (year 1 starts on day 1). */
export function yearOfDay(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

/** True when the crop feels at home in the season of `day`. */
export function cropInSeason(crop, day) {
  return crop.seasons.includes(seasonOfDay(day).id);
}

/** The growth stage (0..4) of a crop with `growth` steps out of `growDays`. */
export function growthStage(crop, growth) {
  if (growth <= 0) return 0;
  if (growth >= crop.growDays) return 4;
  if (growth >= Math.ceil(crop.growDays * 0.66)) return 3;
  if (growth >= Math.ceil(crop.growDays * 0.33)) return 2;
  return 1;
}

/** Coins a harvest of `crop` sells for on `day` (in-season crops pay more). */
export function harvestValue(crop, day) {
  const bonus = cropInSeason(crop, day) ? IN_SEASON_BONUS : 0;
  return Math.round(crop.value * (1 + bonus));
}

/** A fresh, empty plot. */
export function makeEmptyPlot() {
  return { cropId: null, growth: 0, moisture: 0, dryDays: 0, withered: false, plantedDay: 0 };
}

/** A fresh garden: 4 beds of 3 plots, some starting coins and seeds. */
export function createGarden() {
  const plots = [];
  for (let row = 0; row < BED_ROWS; row += 1) {
    for (let col = 0; col < BED_COLS; col += 1) plots.push(makeEmptyPlot());
  }
  return {
    plots,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: {}, // cropId -> harvested count waiting to be sold
    energy: ENERGY_PER_DAY,
    soldTotal: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    seasonGoalsMet: [],
    log: [], // short diary lines shown under the garden
  };
}

/** Spend one unit of energy; false when the gardener is out of energy. */
export function spendEnergy(garden) {
  if (garden.energy <= 0) return false;
  garden.energy -= 1;
  return true;
}

function addLog(garden, line) {
  garden.log.unshift(line);
  if (garden.log.length > 3) garden.log.length = 3;
}

/** Plant one seed of `cropId` in plot `index`. Returns a short result message. */
export function plantCrop(garden, index, cropId) {
  const plot = garden.plots[index];
  const crop = CROP_BY_ID[cropId];
  if (!plot || !crop) return { ok: false, message: 'Nothing to plant there.' };
  if (plot.cropId !== null) return { ok: false, message: 'That plot is already planted.' };
  if ((garden.seeds[cropId] ?? 0) <= 0) return { ok: false, message: `No ${crop.name} seeds left — buy more!` };
  if (!spendEnergy(garden)) return { ok: false, message: 'Out of energy — end the day to rest.' };
  garden.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.withered = false;
  plot.plantedDay = garden.day;
  garden.plantedTotal += 1;
  const note = cropInSeason(crop, garden.day)
    ? `${crop.name} loves this season — it will grow fast!`
    : `${crop.name} is out of season here — keep it watered.`;
  addLog(garden, `Planted ${crop.name}. ${note}`);
  return { ok: true, message: `Planted ${crop.name}!`, planted: true };
}

/** Water plot `index`: soil holds the water into the next days. */
export function waterPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || plot.cropId === null) return { ok: false, message: 'Water bare soil? Plant a seed first.' };
  if (plot.withered) return { ok: false, message: 'That crop has withered — clear it with the shovel.' };
  if (plot.moisture >= MAX_MOISTURE) return { ok: false, message: 'The soil is already soaked.' };
  if (!spendEnergy(garden)) return { ok: false, message: 'Out of energy — end the day to rest.' };
  plot.moisture += 1;
  plot.dryDays = 0;
  garden.wateredTotal += 1;
  const crop = CROP_BY_ID[plot.cropId];
  addLog(garden, `Watered the ${crop.name}. The soil drinks it in.`);
  return { ok: true, message: 'Watered!', watered: true, x: index, y: 0 };
}

/** Harvest a ripe plot into the basket. */
export function harvestPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || plot.cropId === null) return { ok: false, message: 'Nothing to harvest here.' };
  const crop = CROP_BY_ID[plot.cropId];
  if (plot.withered) return { ok: false, message: 'Withered — clear it with the shovel.' };
  if (plot.growth < crop.growDays) {
    return { ok: false, message: `${crop.name} is still ${STAGE_NAMES[growthStage(crop, plot.growth)].toLowerCase()} — not ripe yet.` };
  }
  if (!spendEnergy(garden)) return { ok: false, message: 'Out of energy — end the day to rest.' };
  garden.basket[crop.id] = (garden.basket[crop.id] ?? 0) + 1;
  garden.harvestedTotal += 1;
  garden.plots[index] = makeEmptyPlot();
  garden.plots[index].moisture = 0;
  const value = harvestValue(crop, garden.day);
  addLog(garden, `Harvested a ${crop.name} — worth ${value} coins at the market.`);
  return { ok: true, message: `Harvested ${crop.name}! (+${value} coins at market)`, harvested: true, value };
}

/** Clear a withered plot with the shovel. */
export function clearPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plot.withered) return { ok: false, message: 'Nothing to clear here.' };
  if (!spendEnergy(garden)) return { ok: false, message: 'Out of energy — end the day to rest.' };
  garden.plots[index] = makeEmptyPlot();
  addLog(garden, 'Cleared a withered plant. The soil is ready again.');
  return { ok: true, message: 'Cleared!', cleared: true };
}

/** Buy one seed of `cropId` from the market stall. */
export function buySeed(garden, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, message: 'No such seed.' };
  if (garden.coins < crop.price) return { ok: false, message: `Need ${crop.price} coins for ${crop.name} seeds.` };
  garden.coins -= crop.price;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + 1;
  addLog(garden, `Bought a ${crop.name} seed for ${crop.price} coins.`);
  return { ok: true, message: `Bought ${crop.name} seed!`, bought: true };
}

/** Sell everything in the harvest basket at the market. */
export function sellBasket(garden) {
  let total = 0;
  let count = 0;
  for (const [cropId, n] of Object.entries(garden.basket)) {
    if (n <= 0) continue;
    total += harvestValue(CROP_BY_ID[cropId], garden.day) * n;
    count += n;
  }
  if (count === 0) return { ok: false, message: 'The basket is empty — harvest something first.' };
  garden.coins += total;
  garden.soldTotal += total;
  garden.basket = {};
  addLog(garden, `Sold ${count} harvests for ${total} coins!`);
  return { ok: true, message: `Sold the harvest for ${total} coins!`, sold: total };
}

/**
 * End the day: watered crops grow (faster in season), soil dries by one,
 * thirsty crops out of season may wither, and a new day begins with full
 * energy. Returns a summary of what happened overnight.
 */
export function endDay(garden) {
  const seasonBefore = seasonOfDay(garden.day);
  const grown = [];
  const withered = [];
  for (const plot of garden.plots) {
    if (plot.cropId === null || plot.withered) continue;
    const crop = CROP_BY_ID[plot.cropId];
    if (plot.moisture > 0) {
      let steps = 1;
      if (cropInSeason(crop, garden.day)) steps += 1;
      const before = plot.growth;
      plot.growth = Math.min(crop.growDays, plot.growth + steps);
      if (plot.growth > before) grown.push(crop.name);
      plot.moisture -= 1;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= DRY_DAYS_TO_WITHER && !cropInSeason(crop, garden.day)) {
        plot.withered = true;
        withered.push(crop.name);
      }
    }
  }
  garden.day += 1;
  garden.energy = ENERGY_PER_DAY;
  const seasonAfter = seasonOfDay(garden.day);
  const seasonChanged = seasonAfter.id !== seasonBefore.id;
  const lines = [];
  if (grown.length > 0) lines.push(`${grown.length} crop${grown.length > 1 ? 's' : ''} grew overnight.`);
  if (withered.length > 0) lines.push(`${withered.join(', ')} withered from thirst!`);
  if (seasonChanged) {
    const seasonIndex = SEASONS.findIndex((s) => s.id === seasonAfter.id);
    const goal = SEASON_GOAL_COINS[seasonIndex];
    lines.push(`A new season: ${seasonAfter.name}! Goal: reach ${goal} coins by its end.`);
    if (garden.coins >= SEASON_GOAL_COINS[SEASONS.findIndex((s) => s.id === seasonBefore.id)]) {
      garden.seasonGoalsMet.push(seasonBefore.id);
      lines.push(`Season goal met for ${seasonBefore.name}!`);
    }
  }
  if (lines.length === 0) lines.push('A quiet night. The garden rests.');
  garden.log.unshift(...lines.slice().reverse());
  garden.log.length = Math.min(garden.log.length, 3);
  return { grown: grown.length, withered, seasonChanged, lines };
}

/** How many plots are planted, ripe, withered or free — for the HUD. */
export function gardenSummary(garden) {
  let planted = 0;
  let ripe = 0;
  let withered = 0;
  for (const plot of garden.plots) {
    if (plot.cropId === null) continue;
    planted += 1;
    if (plot.withered) withered += 1;
    else if (plot.growth >= CROP_BY_ID[plot.cropId].growDays) ripe += 1;
  }
  return { planted, ripe, withered, free: garden.plots.length - planted };
}

/** The seed rows the shop panel shows, in key order. */
export function seedShopRows() {
  return CROPS.map((crop) => ({ ...crop }));
}
