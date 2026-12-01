// Sunnypatch Garden — mouse and keyboard: which plot or button the pointer
// is over, what a click does with the tool in hand, and the keyboard
// shortcuts. No game rule lives here; this file only translates gestures
// into calls on the garden.
import { CROP_BY_ID, CROP_BY_KEY, TOOL_CAN, TOOL_SEED_PREFIX, TOOL_SHOVEL } from './config.js';
import { buySeed, clearPlot, harvestPlot, plantCrop, sellBasket, waterPlot } from './garden.js';
import {
  endDayButtonRect, helpButtonRect, overlayCloseRect, pauseButtonRect,
  plotRect, seedBuyButtonRect, seedRowRect, sellButtonRect, soundButtonRect,
  startButtonRect, summaryContinueRect, toolButtonRect,
} from './render.js';
import {
  playCoinSound, playErrorSound, playHarvestSound, playPlantSound,
  playWaterSound, unlockSound,
} from './audio.js';

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/** Which plot (if any) the canvas point `at` is over. */
export function plotAtPoint(at) {
  for (let index = 0; index < 12; index += 1) {
    if (inside(at, plotRect(index))) return index;
  }
  return -1;
}

/** Which seed row (if any) the canvas point `at` is over. */
export function seedRowAtPoint(at) {
  for (let i = 0; i < 5; i += 1) {
    if (inside(at, seedRowRect(i))) return i;
  }
  return -1;
}

function burstWaterDrops(state, index) {
  const rect = plotRect(index);
  for (let i = 0; i < 14; i += 1) {
    state.particles.push({
      kind: 'drop',
      x: rect.x + 20 + Math.random() * (rect.w - 40),
      y: rect.y + 6 + Math.random() * 10,
      vx: (Math.random() - 0.5) * 20,
      vy: 90 + Math.random() * 60,
      life: 0.7,
      maxLife: 0.7,
      size: 3,
    });
  }
}

function burstSparkles(state, index, color = '#ffd94a') {
  const rect = plotRect(index);
  for (let i = 0; i < 12; i += 1) {
    state.particles.push({
      kind: 'sparkle',
      x: rect.x + rect.w / 2 + (Math.random() - 0.5) * 60,
      y: rect.y + rect.h / 2 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 40,
      vy: -30 - Math.random() * 40,
      life: 0.8,
      maxLife: 0.8,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function burstLeaves(state, index) {
  const rect = plotRect(index);
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      kind: 'leaf',
      x: rect.x + rect.w / 2 + (Math.random() - 0.5) * 50,
      y: rect.y + rect.h - 20,
      vx: (Math.random() - 0.5) * 50,
      vy: -40 - Math.random() * 50,
      life: 0.7,
      maxLife: 0.7,
      size: 3 + Math.random() * 3,
      color: '#7ec850',
    });
  }
}

function showToast(state, message, ok) {
  state.toast = message;
  state.toastUntil = performance.now() + 2600;
  if (!ok) playErrorSound();
}

/** The click on a plot: plant, water, harvest or clear, by the tool in hand. */
export function clickPlot(state, index) {
  const { garden } = state;
  const plot = garden.plots[index];
  if (!plot) return;
  unlockSound();
  if (state.tool === TOOL_SHOVEL) {
    const result = clearPlot(garden, index);
    showToast(state, result.message, result.ok);
    if (result.ok) burstLeaves(state, index);
    return;
  }
  if (plot.cropId !== null && plot.withered) {
    showToast(state, 'Withered — pick the shovel (X) to clear it.', false);
    return;
  }
  if (plot.cropId !== null && plot.growth >= CROP_BY_ID[plot.cropId].growDays && !plot.withered) {
    // A ripe crop is always harvested on click, whatever the tool.
    const result = harvestPlot(garden, index);
    showToast(state, result.message, result.ok);
    if (result.ok) {
      playHarvestSound();
      burstSparkles(state, index);
      state.floats.push({
        text: `+🪙${result.value} at market`,
        x: plotRect(index).x + plotRect(index).w / 2,
        y: plotRect(index).y + 30,
        life: 1.2,
        maxLife: 1.2,
        color: '#8a6d1a',
      });
    }
    return;
  }
  if (state.tool === TOOL_CAN) {
    const result = waterPlot(garden, index);
    showToast(state, result.message, result.ok);
    if (result.ok) {
      playWaterSound();
      burstWaterDrops(state, index);
    }
    return;
  }
  if (state.tool.startsWith(TOOL_SEED_PREFIX)) {
    const cropId = state.tool.slice(TOOL_SEED_PREFIX.length);
    if (plot.cropId !== null) {
      // A planted plot with a seed in hand: water it instead of complaining.
      const result = waterPlot(garden, index);
      showToast(state, result.message, result.ok);
      if (result.ok) {
        playWaterSound();
        burstWaterDrops(state, index);
      }
      return;
    }
    const result = plantCrop(garden, index, cropId);
    showToast(state, result.message, result.ok);
    if (result.ok) {
      playPlantSound();
      burstLeaves(state, index);
    }
    return;
  }
  showToast(state, 'Pick a seed (1–5) or the watering can (C) first.', false);
}

/** Handle a click at canvas coordinates `at` for the current screen. */
export function handleClick(state, at) {
  unlockSound();
  if (state.screen === 'title') {
    if (inside(at, startButtonRect())) {
      state.screen = 'play';
      state.toast = 'Welcome! Pick a seed (1–5) and click a plot to plant.';
      state.toastUntil = performance.now() + 4000;
    }
    return;
  }
  if (state.screen === 'pause') {
    state.screen = 'play';
    return;
  }
  if (state.screen === 'help') {
    if (inside(at, overlayCloseRect())) state.screen = 'play';
    return;
  }
  if (state.screen === 'summary') {
    if (inside(at, summaryContinueRect())) state.screen = 'play';
    return;
  }
  // Playing.
  if (inside(at, soundButtonRect())) {
    state.soundOn = !state.soundOn;
    return;
  }
  if (inside(at, endDayButtonRect())) {
    state.requestEndDay = true;
    return;
  }
  if (inside(at, helpButtonRect())) {
    state.screen = 'help';
    return;
  }
  if (inside(at, pauseButtonRect())) {
    state.screen = 'pause';
    return;
  }
  if (inside(at, sellButtonRect())) {
    const result = sellBasket(state.garden);
    showToast(state, result.message, result.ok);
    if (result.ok) playCoinSound();
    return;
  }
  if (inside(at, toolButtonRect(TOOL_CAN))) {
    state.tool = TOOL_CAN;
    state.toast = 'Watering can — click a planted plot to water it.';
    state.toastUntil = performance.now() + 2600;
    return;
  }
  if (inside(at, toolButtonRect(TOOL_SHOVEL))) {
    state.tool = TOOL_SHOVEL;
    state.toast = 'Shovel — click a withered plant to clear it.';
    state.toastUntil = performance.now() + 2600;
    return;
  }
  for (let i = 0; i < 5; i += 1) {
    if (inside(at, seedBuyButtonRect(i))) {
      const cropId = ['carrot', 'tomato', 'sunflower', 'berry', 'pumpkin'][i];
      const result = buySeed(state.garden, cropId);
      showToast(state, result.message, result.ok);
      if (result.ok) playCoinSound();
      return;
    }
  }
  const row = seedRowAtPoint(at);
  if (row >= 0) {
    const cropId = ['carrot', 'tomato', 'sunflower', 'berry', 'pumpkin'][row];
    state.tool = `${TOOL_SEED_PREFIX}${cropId}`;
    return;
  }
  const plot = plotAtPoint(at);
  if (plot >= 0) clickPlot(state, plot);
}

/** Handle a key press. Returns true when the key was used by the game. */
export function handleKey(state, key) {
  unlockSound();
  const lower = key.toLowerCase();
  if (state.screen === 'title') {
    if (key === 'Enter' || key === ' ') {
      state.screen = 'play';
      return true;
    }
    return false;
  }
  if (state.screen === 'summary') {
    if (key === 'Enter' || key === ' ') {
      state.screen = 'play';
      return true;
    }
    return false;
  }
  if (state.screen === 'pause') {
    if (lower === 'p' || key === 'Escape') {
      state.screen = 'play';
      return true;
    }
    return false;
  }
  if (state.screen === 'help') {
    if (lower === 'h' || key === 'Escape') {
      state.screen = 'play';
      return true;
    }
    return false;
  }
  // Playing.
  if (CROP_BY_KEY[key]) {
    state.tool = `${TOOL_SEED_PREFIX}${CROP_BY_KEY[key].id}`;
    return true;
  }
  if (lower === 'c') {
    state.tool = TOOL_CAN;
    return true;
  }
  if (lower === 'x') {
    state.tool = TOOL_SHOVEL;
    return true;
  }
  if (key === ' ') {
    state.requestEndDay = true;
    return true;
  }
  if (lower === 'p' || key === 'Escape') {
    state.screen = 'pause';
    return true;
  }
  if (lower === 'h') {
    state.screen = 'help';
    return true;
  }
  if (lower === 'm') {
    state.soundOn = !state.soundOn;
    return true;
  }
  return false;
}
