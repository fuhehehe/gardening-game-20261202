// Sunnypatch Garden — the staged scenes behind ?shot=start|play|harvest|
// season. Each scene builds a fixed garden by hand (no randomness at all),
// so the same query always shows the same frame, and the frame is what a
// real game looks like after a few days of honest gardening.
import { TOOL_CAN, TOOL_SEED_PREFIX } from './config.js';
import { createGarden } from './garden.js';

function setPlot(garden, index, cropId, growth, moisture) {
  const plot = garden.plots[index];
  plot.cropId = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.withered = false;
  plot.plantedDay = 1;
}

function fillBasket(garden, entries) {
  for (const [cropId, n] of entries) garden.basket[cropId] = n;
}

/**
 * Stage the named scene into a fresh state and return the screen to show.
 * Unknown names stage the start scene. The mouse is parked over a plot with
 * the watering can in hand, so the screenshots show the can at work.
 */
export function stageShot(name, state) {
  const garden = createGarden();
  state.garden = garden;
  state.particles = [];
  state.floats = [];
  state.toast = '';
  state.screen = 'play';

  if (name === 'harvest') {
    // Late autumn: pumpkins and berries ripe, a full basket, coins to spend.
    garden.day = 26;
    garden.coins = 148;
    garden.energy = 7;
    garden.seeds = { carrot: 3, tomato: 2, sunflower: 1, berry: 2, pumpkin: 1 };
    setPlot(garden, 0, 'pumpkin', 6, 1);
    setPlot(garden, 1, 'pumpkin', 6, 0);
    setPlot(garden, 2, 'berry', 5, 1);
    setPlot(garden, 3, 'berry', 5, 2);
    setPlot(garden, 4, 'tomato', 4, 0);
    setPlot(garden, 5, 'tomato', 3, 1);
    setPlot(garden, 6, 'sunflower', 4, 1);
    setPlot(garden, 7, 'carrot', 3, 0);
    setPlot(garden, 8, 'carrot', 2, 2);
    setPlot(garden, 9, 'pumpkin', 4, 1);
    setPlot(garden, 10, 'berry', 3, 0);
    fillBasket(garden, [['pumpkin', 3], ['berry', 4], ['tomato', 2], ['carrot', 3]]);
    garden.harvestedTotal = 12;
    garden.soldTotal = 86;
    garden.log = [
      'Harvested a Moon Pumpkin — worth 27 coins at the market.',
      'The basket is full! Sell it before winter comes.',
      'Autumn suits the pumpkins — they grew twice as fast.',
    ];
    state.tool = `${TOOL_SEED_PREFIX}pumpkin`;
    state.mouse = { x: 700, y: 300 };
    state.toast = 'So many ripe crops — click one to harvest!';
    state.toastUntil = Number.POSITIVE_INFINITY;
    return 'play';
  }

  if (name === 'season') {
    // First day of winter after a golden autumn: the calendar turns, the
    // garden rests under a pale sky, a few hardy crops hold on.
    garden.day = 31;
    garden.coins = 212;
    garden.energy = 12;
    garden.seeds = { carrot: 4, tomato: 1, sunflower: 2, berry: 1, pumpkin: 2 };
    setPlot(garden, 0, 'carrot', 3, 1);
    setPlot(garden, 1, 'carrot', 2, 2);
    setPlot(garden, 2, 'pumpkin', 6, 0);
    setPlot(garden, 3, 'pumpkin', 5, 1);
    setPlot(garden, 5, 'sunflower', 4, 0);
    setPlot(garden, 6, 'berry', 4, 1);
    setPlot(garden, 8, 'tomato', 2, 2);
    setPlot(garden, 9, 'carrot', 1, 1);
    garden.harvestedTotal = 21;
    garden.soldTotal = 164;
    garden.seasonGoalsMet = ['spring', 'summer', 'autumn'];
    garden.log = [
      'A new season: Winter! Goal: reach 480 coins by its end.',
      'Season goal met for Autumn!',
      'The garden sleeps under the first frost.',
    ];
    state.tool = TOOL_CAN;
    state.mouse = { x: 620, y: 420 };
    state.toast = 'Winter is here — hardy carrots still grow. Keep them watered!';
    state.toastUntil = Number.POSITIVE_INFINITY;
    return 'play';
  }

  if (name === 'play') {
    // High summer, day 14: every bed busy, crops at every stage, the can
    // mid-water over a thirsty tomato. This is the cover shot.
    garden.day = 14;
    garden.coins = 96;
    garden.energy = 6;
    garden.seeds = { carrot: 2, tomato: 3, sunflower: 2, berry: 1, pumpkin: 1 };
    setPlot(garden, 0, 'tomato', 4, 1);
    setPlot(garden, 1, 'tomato', 3, 2);
    setPlot(garden, 2, 'sunflower', 4, 0);
    setPlot(garden, 3, 'sunflower', 2, 1);
    setPlot(garden, 4, 'carrot', 3, 1);
    setPlot(garden, 5, 'carrot', 1, 2);
    setPlot(garden, 6, 'berry', 5, 1);
    setPlot(garden, 7, 'berry', 2, 0);
    setPlot(garden, 8, 'pumpkin', 6, 1);
    setPlot(garden, 9, 'pumpkin', 3, 2);
    setPlot(garden, 10, 'tomato', 1, 1);
    setPlot(garden, 11, 'sunflower', 3, 1);
    fillBasket(garden, [['carrot', 2], ['tomato', 1]]);
    garden.harvestedTotal = 6;
    garden.soldTotal = 41;
    garden.log = [
      'Watered the Sun Tomato. The soil drinks it in.',
      'Golden Sunflowers love the summer sun.',
      'A Ruby Berry is almost ripe — one more sunny day.',
    ];
    state.tool = TOOL_CAN;
    state.mouse = { x: 660, y: 250 };
    state.toast = 'Summer! Sun Tomatoes grow twice as fast — keep them watered.';
    state.toastUntil = Number.POSITIVE_INFINITY;
    return 'play';
  }

  // start: spring morning, day 1 — a new garden, first sprouts, can in hand.
  garden.day = 1;
  garden.coins = 40;
  garden.energy = 10;
  setPlot(garden, 0, 'carrot', 1, 1);
  setPlot(garden, 1, 'carrot', 0, 2);
  setPlot(garden, 4, 'tomato', 1, 1);
  setPlot(garden, 5, 'berry', 0, 1);
  setPlot(garden, 8, 'sunflower', 1, 0);
  garden.log = [
    'Planted Sun Tomato. Sun Tomato is out of season here — keep it watered.',
    'Planted Amber Carrot. Amber Carrot loves this season — it will grow fast!',
    'Welcome to Sunnypatch Garden!',
  ];
  state.tool = TOOL_CAN;
  state.mouse = { x: 560, y: 330 };
  state.toast = 'Spring Day 1 — pick a seed (1–5) and click a plot to plant.';
  state.toastUntil = Number.POSITIVE_INFINITY;
  return 'play';
}
