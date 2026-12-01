// Sunnypatch Garden — everything the player sees, drawn by hand on one
// canvas: the beds, every crop at every growth stage, the watering can, the
// seed shop, the harvest basket, the season calendar and the title screen.
// No images are loaded; every leaf and fruit is a canvas path.
import {
  BED_COLS, BED_ROWS, BOTTOM_BAR_HEIGHT, CANVAS_HEIGHT, CANVAS_WIDTH,
  CROP_BY_ID, CROPS, DAYS_PER_SEASON, GARDEN_HEIGHT, GARDEN_WIDTH, GARDEN_X,
  GARDEN_Y, LEFT_PANEL_WIDTH, MAX_MOISTURE, PLOT_HEIGHT, PLOT_WIDTH,
  RIGHT_PANEL_WIDTH, SEASONS, SEASON_GOAL_COINS, STAGE_NAMES, TOOL_CAN,
  TOOL_SEED_PREFIX, TOOL_SHOVEL, TOP_BAR_HEIGHT,
} from './config.js';
import {
  cropInSeason, dayInSeason, gardenSummary, growthStage, harvestValue,
  seasonOfDay, yearOfDay,
} from './garden.js';

// ---- small drawing helpers ---------------------------------------------------
export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- layout: where every clickable thing lives -------------------------------
export function plotRect(index) {
  const row = Math.floor(index / BED_COLS);
  const col = index % BED_COLS;
  return {
    x: GARDEN_X + col * (PLOT_WIDTH + 18),
    y: GARDEN_Y + row * (PLOT_HEIGHT + 16),
    w: PLOT_WIDTH,
    h: PLOT_HEIGHT,
  };
}

export function seedRowRect(i) {
  return { x: 14, y: 112 + i * 56, w: LEFT_PANEL_WIDTH - 28, h: 50 };
}

export function seedBuyButtonRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 38, y: row.y + 8, w: 30, h: 34 };
}

export function toolButtonRect(tool) {
  const x = CANVAS_WIDTH - RIGHT_PANEL_WIDTH + 14;
  if (tool === TOOL_CAN) return { x, y: 104, w: RIGHT_PANEL_WIDTH - 28, h: 46 };
  return { x, y: 158, w: RIGHT_PANEL_WIDTH - 28, h: 46 };
}

export function endDayButtonRect() {
  return {
    x: CANVAS_WIDTH - RIGHT_PANEL_WIDTH + 14,
    y: CANVAS_HEIGHT - BOTTOM_BAR_HEIGHT - 96,
    w: RIGHT_PANEL_WIDTH - 28,
    h: 46,
  };
}

export function sellButtonRect() {
  return { x: 14, y: 540, w: LEFT_PANEL_WIDTH - 28, h: 36 };
}

export function helpButtonRect() {
  return { x: CANVAS_WIDTH - RIGHT_PANEL_WIDTH + 14, y: CANVAS_HEIGHT - BOTTOM_BAR_HEIGHT - 42, w: 74, h: 32 };
}

export function pauseButtonRect() {
  return { x: CANVAS_WIDTH - RIGHT_PANEL_WIDTH + 100, y: CANVAS_HEIGHT - BOTTOM_BAR_HEIGHT - 42, w: 74, h: 32 };
}

export function soundButtonRect() {
  return { x: CANVAS_WIDTH - 46, y: 16, w: 32, h: 32 };
}

export function startButtonRect() {
  return { x: CANVAS_WIDTH / 2 - 130, y: 512, w: 260, h: 58 };
}

export function summaryContinueRect() {
  return { x: CANVAS_WIDTH / 2 - 110, y: 470, w: 220, h: 48 };
}

export function overlayCloseRect() {
  return { x: CANVAS_WIDTH / 2 - 90, y: 596, w: 180, h: 44 };
}

// ---- the frame ----------------------------------------------------------------
export function drawGame(ctx, state) {
  const { garden } = state;
  const season = seasonOfDay(garden.day);
  drawBackground(ctx, season);
  drawTopBar(ctx, garden, state);
  drawSeedPanel(ctx, garden, state);
  drawGardenBeds(ctx, state);
  drawRightPanel(ctx, garden, state);
  drawBottomBar(ctx, garden, state);
  drawParticles(ctx, state);
  drawFloatingTexts(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  else if (state.screen === 'pause') drawPauseOverlay(ctx);
  else if (state.screen === 'help') drawHelpOverlay(ctx);
  else if (state.screen === 'summary') drawDaySummary(ctx, state);
  if (state.screen === 'play') drawCursorTool(ctx, state);
}

function drawBackground(ctx, season) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.45, '#eef7dd');
  sky.addColorStop(1, '#dcefc2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Soft sun and drifting clouds for a garden morning.
  ellipse(ctx, 1150, 52, 34, 34, '#fff3b0');
  ellipse(ctx, 1150, 52, 46, 46, 'rgba(255,243,176,0.35)');
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[220, 40, 1], [520, 28, 0.7], [820, 46, 0.85]]) {
    ellipse(ctx, cx, cy, 34 * s, 13 * s, 'rgba(255,255,255,0.8)');
    ellipse(ctx, cx + 22 * s, cy + 3, 24 * s, 10 * s, 'rgba(255,255,255,0.8)');
  }
  // Grass strip behind the beds.
  ctx.fillStyle = season.id === 'winter' ? '#cfe0d8' : '#a8d97e';
  roundRect(ctx, GARDEN_X - 10, GARDEN_Y - 10, GARDEN_WIDTH + 20, GARDEN_HEIGHT + 20, 18);
  ctx.fill();
}

function drawTopBar(ctx, garden, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 8, 8, CANVAS_WIDTH - 16, TOP_BAR_HEIGHT - 16, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  text(ctx, '🌻 Sunnypatch Garden', 24, 32, 22, '#3c5a1e', 'left', '800');
  text(ctx, 'grow · water · harvest', 24, 52, 11, '#7a8a5a');
  drawSeasonCalendar(ctx, garden);
  // Coins, energy, day on the right.
  const rightX = CANVAS_WIDTH - 62;
  text(ctx, `🪙 ${garden.coins}`, rightX - 230, 30, 20, '#8a6d1a', 'left', '800');
  text(ctx, `⚡ ${garden.energy}/${12}`, rightX - 230, 52, 12, '#5a6b3a');
  text(ctx, `Day ${garden.day} · Year ${yearOfDay(garden.day)}`, rightX, 30, 15, '#3c5a1e', 'right', '700');
  text(ctx, state.soundOn ? '🔊' : '🔇', CANVAS_WIDTH - 30, 32, 18, '#3c5a1e', 'center');
}

function drawSeasonCalendar(ctx, garden) {
  const season = seasonOfDay(garden.day);
  const day = dayInSeason(garden.day);
  const startX = 356;
  const chipW = 86;
  const chipH = 36;
  const y = 12;
  text(ctx, 'SEASON', startX - 8, y + 8, 10, '#7a8a5a', 'right', '700');
  SEASONS.forEach((s, i) => {
    const x = startX + i * (chipW + 6);
    const current = s.id === season.id;
    ctx.fillStyle = current ? s.color : 'rgba(0,0,0,0.06)';
    roundRect(ctx, x, y, chipW, chipH, 10);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = s.dark;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, s.name, x + chipW / 2, y + 13, 13, current ? '#ffffff' : '#6b7a52', 'center', '800');
    text(ctx, current ? `Day ${day}/${DAYS_PER_SEASON}` : s.short, x + chipW / 2, y + 27, 10, current ? '#ffffff' : '#8a9870', 'center', '700');
  });
  // Progress dots for the current season, tucked inside the bar.
  const dotsY = y + chipH + 4;
  for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
    const cx = startX + 8 + (d - 1) * 13;
    ctx.fillStyle = d <= day ? season.dark : 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.arc(cx, dotsY, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- left panel: seeds and basket ---------------------------------------------
function drawSeedPanel(ctx, garden, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 8, TOP_BAR_HEIGHT + 8, LEFT_PANEL_WIDTH, 560, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '🌱 SEED SHOP', 22, 88, 13, '#3c5a1e', 'left', '800');
  text(ctx, 'click a row to pick · 1-5', 22, 106, 10, '#8a9870');
  CROPS.forEach((crop, i) => {
    const row = seedRowRect(i);
    const owned = garden.seeds[crop.id] ?? 0;
    const selected = state.tool === `${TOOL_SEED_PREFIX}${crop.id}`;
    const inSeason = cropInSeason(crop, garden.day);
    ctx.fillStyle = selected ? '#e6f3c8' : (i % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(0,0,0,0)');
    roundRect(ctx, row.x, row.y, row.w, row.h, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#6a9a2e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawCropIcon(ctx, crop, row.x + 20, row.y + 40, 0.45);
    text(ctx, crop.name, row.x + 42, row.y + 15, 11, '#2f4a1a', 'left', '700');
    text(ctx, `×${owned} · 🪙${crop.price} · ${crop.growDays}d${inSeason ? ' ★' : ''}`, row.x + 42, row.y + 33, 10, inSeason ? '#b97f06' : '#7a8a5a');
    const buy = seedBuyButtonRect(i);
    ctx.fillStyle = garden.coins >= crop.price ? '#6a9a2e' : '#b9c4a8';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 7);
    ctx.fill();
    text(ctx, '+', buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 18, '#ffffff', 'center', '800');
  });
  // Harvest basket.
  const basketY = 392;
  text(ctx, '🧺 HARVEST BASKET', 22, basketY + 16, 13, '#3c5a1e', 'left', '800');
  const entries = Object.entries(garden.basket).filter(([, n]) => n > 0);
  if (entries.length === 0) {
    text(ctx, 'Empty — harvest ripe crops', 22, basketY + 42, 11, '#8a9870');
  } else {
    entries.forEach(([cropId, n], i) => {
      const crop = CROP_BY_ID[cropId];
      const y = basketY + 36 + i * 19;
      drawCropDot(ctx, crop, 32, y);
      text(ctx, `${crop.name} ×${n}`, 48, y, 12, '#2f4a1a');
      text(ctx, `🪙${harvestValue(crop, garden.day) * n}`, 186, y, 12, '#8a6d1a', 'right', '700');
    });
  }
  const sell = sellButtonRect();
  const total = entries.reduce((sum, [cropId, n]) => sum + harvestValue(CROP_BY_ID[cropId], garden.day) * n, 0);
  ctx.fillStyle = total > 0 ? '#d99a26' : '#b9c4a8';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9);
  ctx.fill();
  text(ctx, total > 0 ? `Sell harvest  🪙${total}` : 'Sell harvest', sell.x + sell.w / 2, sell.y + sell.h / 2 + 1, 13, '#ffffff', 'center', '800');
}

// ---- the garden beds ---------------------------------------------------------
function drawGardenBeds(ctx, state) {
  const { garden } = state;
  const season = seasonOfDay(garden.day);
  garden.plots.forEach((plot, index) => {
    const rect = plotRect(index);
    drawPlot(ctx, plot, rect, state.hoverPlot === index, season, state);
  });
}

function drawPlot(ctx, plot, rect, hovered, season, state) {
  // Wooden bed frame.
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 12);
  ctx.fill();
  ctx.fillStyle = '#a4713a';
  roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, 8, 6);
  ctx.fill();
  // Soil: darker and bluer the wetter it is.
  const wet = plot.moisture / MAX_MOISTURE;
  const soil = plot.moisture > 0 ? '#5d3d22' : '#6f4a2c';
  ctx.fillStyle = soil;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const y = rect.y + (rect.h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, y);
    ctx.lineTo(rect.x + rect.w - 10, y);
    ctx.stroke();
  }
  if (wet > 0) {
    ctx.fillStyle = `rgba(60,120,200,${0.12 + wet * 0.12})`;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
  }
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 14;
  if (plot.cropId !== null) {
    const crop = CROP_BY_ID[plot.cropId];
    if (plot.withered) {
      drawWitheredPlant(ctx, cx, baseY);
      text(ctx, 'WITHERED', cx, rect.y + 16, 10, '#e8d8b0', 'center', '800');
    } else {
      const stage = growthStage(crop, plot.growth);
      drawPlant(ctx, crop, stage, cx, baseY, 1.45);
      if (stage === 4) {
        ctx.fillStyle = '#2f7a1e';
        roundRect(ctx, rect.x + 6, rect.y + 6, 66, 18, 9);
        ctx.fill();
        text(ctx, '✓ READY', rect.x + 39, rect.y + 15, 10, '#ffffff', 'center', '800');
      } else {
        text(ctx, `${crop.name} · ${STAGE_NAMES[stage]}`, cx, rect.y + 15, 10, '#f5e8c8', 'center', '700');
        // Growth progress pips.
        for (let p = 0; p < crop.growDays; p += 1) {
          const px = cx - ((crop.growDays - 1) * 9) / 2 + p * 9;
          ctx.fillStyle = p < plot.growth ? '#9ed65a' : 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(px, rect.y + 28, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else {
    text(ctx, 'empty soil', cx, rect.y + rect.h / 2 - 6, 12, 'rgba(245,232,200,0.55)', 'center', '600');
    text(ctx, 'click to plant', cx, rect.y + rect.h / 2 + 12, 10, 'rgba(245,232,200,0.4)', 'center');
  }
  // Moisture droplets, bottom-left of the plot.
  drawMoistureDrops(ctx, rect.x + 12, rect.y + rect.h - 12, plot.moisture);
  // Season tint on the bed edge.
  if (season.id === 'autumn') {
    ctx.fillStyle = 'rgba(224,123,57,0.08)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
  } else if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, rect.x, rect.y, rect.w, 10, 9);
    ctx.fill();
  }
  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 11);
    ctx.stroke();
  }
  void state;
}

function drawMoistureDrops(ctx, x, y, moisture) {
  for (let i = 0; i < MAX_MOISTURE; i += 1) {
    const filled = i < moisture;
    ctx.fillStyle = filled ? '#4aa3df' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x + i * 13, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (filled) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(x + i * 13 - 1.5, y - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- plants, one drawing per crop per stage -----------------------------------
// Every plant is drawn from the same stem-and-leaves grammar, but each crop
// has its own silhouette, fruit and colours, so it reads at a glance.
function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const s = scale;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seeds tucked in the soil.
    ctx.fillStyle = '#3a2415';
    for (const [dx, dy] of [[-10, -4], [0, -7], [10, -4]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 3.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (crop.id === 'sunflower') drawSunflower(ctx, stage);
  else if (crop.id === 'pumpkin') drawPumpkin(ctx, stage);
  else if (crop.id === 'carrot') drawCarrot(ctx, stage);
  else if (crop.id === 'berry') drawBerry(ctx, stage);
  else drawTomato(ctx, stage);
  ctx.restore();
}

function stem(ctx, height, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -height / 2, 0, -height);
  ctx.stroke();
}

function drawSunflower(ctx, stage) {
  const h = [0, 26, 48, 66, 78][stage];
  stem(ctx, h, 5, '#4c8a3f');
  leaf(ctx, -2, -h * 0.4, 22, -2.4, '#4c8a3f');
  leaf(ctx, 2, -h * 0.65, 22, -0.7, '#5da24a');
  if (stage >= 2) {
    const headR = [0, 0, 9, 13, 17][stage];
    const hy = -h - 6;
    // Petals.
    ctx.fillStyle = '#f7c948';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(Math.cos(a) * headR, hy + Math.sin(a) * headR);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(headR * 0.7, 0, headR * 0.75, headR * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ellipse(ctx, 0, hy, headR, headR, '#6b4423');
    ctx.fillStyle = '#8a5a2b';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * headR * 0.5, hy + Math.sin(a) * headR * 0.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPumpkin(ctx, stage) {
  const h = [0, 16, 26, 34, 38][stage];
  // Sprawling vine along the soil.
  ctx.strokeStyle = '#3d7a2c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.quadraticCurveTo(0, -10, 34, -2);
  ctx.stroke();
  leaf(ctx, -18, -6, 18, -2.2, '#3d7a2c');
  leaf(ctx, 12, -8, 18, -0.9, '#4c8a3f');
  if (stage >= 2) {
    stem(ctx, h, 4, '#3d7a2c');
    leaf(ctx, 0, -h * 0.6, 20, -1.8, '#4c8a3f');
  }
  if (stage >= 3) {
    const r = stage === 3 ? 13 : 20;
    const py = stage === 3 ? -8 : -12;
    ellipse(ctx, 0, py, r, r * 0.82, '#ef7d1a');
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2;
    for (const dx of [-r * 0.45, 0, r * 0.45]) {
      ctx.beginPath();
      ctx.moveTo(dx, py - r * 0.7);
      ctx.quadraticCurveTo(dx * 1.3, py, dx, py + r * 0.7);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3d7a2c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, py - r * 0.8);
    ctx.quadraticCurveTo(4, py - r * 1.2, 8, py - r * 1.1);
    ctx.stroke();
  }
}

function drawCarrot(ctx, stage) {
  const h = [0, 18, 30, 40, 44][stage];
  // Leafy green top.
  for (const [ang, len] of [[-2.5, 22], [-1.9, 26], [-1.2, 24], [-0.6, 22]]) {
    leaf(ctx, 0, -2, len * (0.5 + stage * 0.14), ang, '#5da24a');
  }
  if (stage >= 3) {
    // Orange shoulder poking out of the soil.
    ctx.fillStyle = '#e8822e';
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.quadraticCurveTo(-11, 8, -4, 12);
    ctx.quadraticCurveTo(0, 14, 4, 12);
    ctx.quadraticCurveTo(11, 8, 9, -2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 1.5;
    for (const y of [2, 6, 10]) {
      ctx.beginPath();
      ctx.moveTo(-6, y);
      ctx.lineTo(6, y);
      ctx.stroke();
    }
  }
  void h;
}

function drawBerry(ctx, stage) {
  const h = [0, 16, 26, 34, 40][stage];
  // Low bushy mound.
  ctx.fillStyle = '#2f7a2e';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.55, 24 + stage * 2, h * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  leaf(ctx, -14, -h * 0.7, 16, -2.6, '#3f9a3a');
  leaf(ctx, 14, -h * 0.7, 16, -0.5, '#3f9a3a');
  leaf(ctx, 0, -h, 16, -1.57, '#4cb144');
  if (stage >= 3) {
    const berries = stage === 3 ? [[-12, -14], [10, -18], [0, -8]] : [[-16, -12], [12, -20], [-4, -24], [16, -8], [-2, -6]];
    for (const [bx, by] of berries) {
      ellipse(ctx, bx, by, 5, 6, '#d9264f');
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(bx - 1.5, by - 2, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9264f';
    }
  }
}

function drawTomato(ctx, stage) {
  const h = [0, 22, 38, 52, 60][stage];
  stem(ctx, h, 5, '#3f7d33');
  leaf(ctx, -2, -h * 0.35, 22, -2.4, '#3f7d33');
  leaf(ctx, 2, -h * 0.55, 22, -0.7, '#4c8a3f');
  leaf(ctx, 0, -h * 0.8, 20, -1.57, '#5da24a');
  if (stage >= 2) {
    const fruits = stage === 2
      ? [[-8, -h * 0.45, 4]]
      : stage === 3
        ? [[-10, -h * 0.5, 6], [9, -h * 0.62, 6]]
        : [[-12, -h * 0.45, 8], [11, -h * 0.6, 8], [0, -h * 0.78, 7]];
    for (const [fx, fy, fr] of fruits) {
      ellipse(ctx, fx, fy, fr, fr, stage >= 4 ? '#e23b2e' : '#7cb342');
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(fx - fr * 0.3, fy - fr * 0.3, fr * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWitheredPlant(ctx, cx, baseY) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(14, -14, 10, -30);
  ctx.stroke();
  leaf(ctx, 10, -28, 16, -0.4, '#a8873f');
  leaf(ctx, 8, -18, 14, -2.6, '#8a6d3b');
  ctx.restore();
}

/** The little plant icon used in the seed shop and basket rows. */
export function drawCropIcon(ctx, crop, x, y, scale) {
  ctx.save();
  ctx.translate(x, y + 8 * scale);
  ctx.scale(scale, scale);
  const stage = 4;
  if (crop.id === 'sunflower') drawSunflower(ctx, stage);
  else if (crop.id === 'pumpkin') drawPumpkin(ctx, stage);
  else if (crop.id === 'carrot') drawCarrot(ctx, stage);
  else if (crop.id === 'berry') drawBerry(ctx, stage);
  else drawTomato(ctx, stage);
  ctx.restore();
}

/** One small fruit with a leaf — the basket row's compact marker. */
export function drawCropDot(ctx, crop, x, y) {
  leaf(ctx, x - 2, y - 6, 10, -2.2, crop.leaf);
  leaf(ctx, x + 2, y - 6, 10, -0.9, crop.leaf);
  ellipse(ctx, x, y - 1, 5.5, 5.5, crop.fruit);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(x - 1.8, y - 3, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

// ---- right panel: tools, today, goal ------------------------------------------
function drawRightPanel(ctx, garden, state) {
  const x = CANVAS_WIDTH - RIGHT_PANEL_WIDTH;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x - 6, TOP_BAR_HEIGHT + 8, RIGHT_PANEL_WIDTH, 560, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '🧰 TOOLS', x + 8, 88, 13, '#3c5a1e', 'left', '800');
  const can = toolButtonRect(TOOL_CAN);
  const canSelected = state.tool === TOOL_CAN;
  ctx.fillStyle = canSelected ? '#bcd9f7' : 'rgba(0,0,0,0.05)';
  roundRect(ctx, can.x, can.y, can.w, can.h, 10);
  ctx.fill();
  if (canSelected) {
    ctx.strokeStyle = '#2f6db3';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawWateringCanIcon(ctx, can.x + 18, can.y + 23, 0.9);
  text(ctx, 'Watering Can', can.x + 40, can.y + 18, 13, '#2f4a1a', 'left', '700');
  text(ctx, 'key C · click a plant', can.x + 40, can.y + 34, 10, '#7a8a5a');
  const shovel = toolButtonRect(TOOL_SHOVEL);
  const shovelSelected = state.tool === TOOL_SHOVEL;
  ctx.fillStyle = shovelSelected ? '#e8d9b0' : 'rgba(0,0,0,0.05)';
  roundRect(ctx, shovel.x, shovel.y, shovel.w, shovel.h, 10);
  ctx.fill();
  if (shovelSelected) {
    ctx.strokeStyle = '#8a6d2e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, '⛏️', shovel.x + 18, shovel.y + 23, 20, '#2f4a1a', 'center');
  text(ctx, 'Shovel', shovel.x + 40, shovel.y + 18, 13, '#2f4a1a', 'left', '700');
  text(ctx, 'key X · clear withered', shovel.x + 40, shovel.y + 34, 10, '#7a8a5a');

  // Today.
  const summary = gardenSummary(garden);
  text(ctx, '📅 TODAY', x + 8, 230, 13, '#3c5a1e', 'left', '800');
  text(ctx, `Energy  ⚡ ${garden.energy} / 12`, x + 8, 252, 12, '#2f4a1a');
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  roundRect(ctx, x + 8, 262, RIGHT_PANEL_WIDTH - 36, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#e8a13a';
  roundRect(ctx, x + 8, 262, (RIGHT_PANEL_WIDTH - 36) * (garden.energy / 12), 10, 5);
  ctx.fill();
  text(ctx, `Planted ${summary.planted} · Ripe ${summary.ripe} · Free ${summary.free}`, x + 8, 290, 11, '#5a6b3a');
  if (summary.withered > 0) text(ctx, `⚠️ ${summary.withered} withered — clear them!`, x + 8, 308, 11, '#b0553a', 'left', '700');

  // Season goal.
  const seasonIndex = SEASONS.findIndex((s) => s.id === seasonOfDay(garden.day).id);
  const goal = SEASON_GOAL_COINS[seasonIndex];
  text(ctx, '🎯 SEASON GOAL', x + 8, 338, 13, '#3c5a1e', 'left', '800');
  text(ctx, `Reach 🪙${goal} by end of`, x + 8, 358, 11, '#5a6b3a');
  text(ctx, `${seasonOfDay(garden.day).name} (Day ${dayInSeason(garden.day)}/10)`, x + 8, 374, 11, '#5a6b3a');
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  roundRect(ctx, x + 8, 384, RIGHT_PANEL_WIDTH - 36, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#6a9a2e';
  roundRect(ctx, x + 8, 384, (RIGHT_PANEL_WIDTH - 36) * Math.min(1, garden.coins / goal), 10, 5);
  ctx.fill();
  text(ctx, `🪙${garden.coins} / ${goal}`, x + 8, 410, 11, '#2f4a1a', 'left', '700');

  // End day, help, pause.
  const end = endDayButtonRect();
  ctx.fillStyle = '#3f7d33';
  roundRect(ctx, end.x, end.y, end.w, end.h, 11);
  ctx.fill();
  text(ctx, '🌙 End Day  (Space)', end.x + end.w / 2, end.y + end.h / 2 + 1, 15, '#ffffff', 'center', '800');
  const help = helpButtonRect();
  const pause = pauseButtonRect();
  for (const [rect, label] of [[help, '❓ Help (H)'], [pause, '⏸ Pause (P)']]) {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 11, '#3c5a1e', 'center', '700');
  }
}

function drawWateringCanIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5b8fd6';
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.lineTo(8, -6);
  ctx.lineTo(8, 10);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f6db3';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(20, -8);
  ctx.lineTo(24, -4);
  ctx.lineTo(10, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-14, 2, 6, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7fb3e8';
  ctx.beginPath();
  ctx.arc(25, -3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- bottom bar: diary and toast ------------------------------------------------
function drawBottomBar(ctx, garden, state) {
  const y = CANVAS_HEIGHT - BOTTOM_BAR_HEIGHT + 8;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(ctx, 8, y, CANVAS_WIDTH - 16, BOTTOM_BAR_HEIGHT - 16, 12);
  ctx.fill();
  garden.log.forEach((line, i) => {
    text(ctx, i === 0 ? `📝 ${line}` : line, 22, y + 14 + i * 16, 11, i === 0 ? '#2f4a1a' : '#7a8a5a', 'left', i === 0 ? '700' : '400');
  });
  if (state.toast) {
    text(ctx, state.toast, CANVAS_WIDTH - 24, y + 30, 13, '#8a5a2b', 'right', '700');
  }
}

// ---- particles, floating text, cursor -------------------------------------------
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    if (p.kind === 'drop') {
      ctx.fillStyle = '#4aa3df';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'sparkle') {
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color ?? '#9ed65a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, state) {
  for (const f of state.floats) {
    const alpha = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = alpha;
    text(ctx, f.text, f.x, f.y, 15, f.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
}

function drawCursorTool(ctx, state) {
  if (state.tool !== TOOL_CAN) return;
  const { x, y } = state.mouse;
  if (x < GARDEN_X || x > GARDEN_X + GARDEN_WIDTH || y < GARDEN_Y || y > GARDEN_Y + GARDEN_HEIGHT) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  drawWateringCanIcon(ctx, 0, 0, 1.25);
  ctx.restore();
  // Droplets falling from the spout, and a soft ring where they will land.
  const drops = [[26, 10, 1], [30, 18, 0.75], [28, 26, 0.5]];
  for (const [dx, dy, alpha] of drops) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#4aa3df';
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(47,109,179,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x + 28, y + 34, 16, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ---- overlays -------------------------------------------------------------------
function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(30,50,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const panel = { x: 190, y: 70, w: 900, h: 580 };
  ctx.fillStyle = '#fdf8e7';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 22);
  ctx.fill();
  ctx.strokeStyle = '#6a9a2e';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌻 Sunnypatch Garden', CANVAS_WIDTH / 2, 140, 46, '#3c5a1e', 'center', '800');
  text(ctx, 'A tiny garden, four seasons, and twelve plots of your own.', CANVAS_WIDTH / 2, 186, 16, '#7a8a5a', 'center');
  // Crop parade.
  CROPS.forEach((crop, i) => {
    const x = 320 + i * 136;
    drawCropIcon(ctx, crop, x, 288, 0.85);
    text(ctx, crop.name, x, 316, 13, '#2f4a1a', 'center', '700');
    text(ctx, `${crop.growDays} days · 🪙${crop.value}`, x, 334, 11, '#7a8a5a', 'center');
    text(ctx, crop.seasons.map((s) => SEASONS.find((v) => v.id === s).name).join(' / '), x, 350, 11, '#b97f06', 'center', '700');
  });
  const lines = [
    '🖱️  Click a plot to plant, water or harvest — pick seeds with keys 1–5,',
    '      the watering can with C, the shovel with X.',
    '💧  Watered soil grows crops overnight and stays damp for days.',
    '🌦️  Crops grow faster — and sell for more — in their favourite season.',
    '⚡  Each day gives you 12 energy. Spend it well, then press Space to sleep.',
    '🎯  Meet each season’s coin goal before the season turns.',
  ];
  lines.forEach((line, i) => text(ctx, line, CANVAS_WIDTH / 2, 386 + i * 24, 14, '#2f4a1a', 'center'));
  const start = startButtonRect();
  ctx.fillStyle = '#3f7d33';
  roundRect(ctx, start.x, start.y, start.w, start.h, 14);
  ctx.fill();
  text(ctx, '▶  Start Gardening', start.x + start.w / 2, start.y + start.h / 2 + 1, 20, '#ffffff', 'center', '800');
  text(ctx, 'Endless mode — the garden keeps growing as long as you do.', CANVAS_WIDTH / 2, 600, 12, '#8a9870', 'center');
  void state;
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(30,50,20,0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  text(ctx, '⏸  Paused', CANVAS_WIDTH / 2, 330, 44, '#ffffff', 'center', '800');
  text(ctx, 'Press P or click anywhere to keep gardening.', CANVAS_WIDTH / 2, 384, 16, '#e8f3d8', 'center');
}

function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(30,50,20,0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const panel = { x: 340, y: 110, w: 600, h: 500 };
  ctx.fillStyle = '#fdf8e7';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 20);
  ctx.fill();
  text(ctx, '❓ How to play', CANVAS_WIDTH / 2, 150, 28, '#3c5a1e', 'center', '800');
  const lines = [
    ['1–5', 'Pick a seed, then click empty soil to plant it.'],
    ['C', 'Watering can — click a planted plot to water it.'],
    ['X', 'Shovel — click a withered plant to clear it.'],
    ['Click', 'A ripe crop (✓ READY) is harvested on click.'],
    ['Space', 'End the day: crops grow, soil dries, seasons turn.'],
    ['💧', 'Moist soil carries over — water today, grow tomorrow.'],
    ['★', 'In-season crops grow twice as fast and sell for +50%.'],
    ['🥀', 'A thirsty crop out of season withers after 2 dry days.'],
    ['🪙', 'Sell your basket at the market, buy more seeds, repeat.'],
    ['P / H', 'Pause / this help. M toggles sound.'],
  ];
  lines.forEach(([key, line], i) => {
    const y = 196 + i * 36;
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    roundRect(ctx, panel.x + 36, y - 14, 74, 28, 7);
    ctx.fill();
    text(ctx, key, panel.x + 73, y, 13, '#2f4a1a', 'center', '800');
    text(ctx, line, panel.x + 124, y, 13, '#2f4a1a', 'left');
  });
  const close = overlayCloseRect();
  ctx.fillStyle = '#3f7d33';
  roundRect(ctx, close.x, close.y, close.w, close.h, 10);
  ctx.fill();
  text(ctx, 'Got it!  (H)', close.x + close.w / 2, close.y + close.h / 2 + 1, 15, '#ffffff', 'center', '800');
}

function drawDaySummary(ctx, state) {
  ctx.fillStyle = 'rgba(30,50,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const panel = { x: 390, y: 170, w: 500, h: 340 };
  ctx.fillStyle = '#fdf8e7';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 20);
  ctx.fill();
  ctx.strokeStyle = '#6a9a2e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const season = seasonOfDay(state.garden.day);
  text(ctx, `🌙 Day ${state.garden.day - 1} ends — ${season.name}, Day ${dayInSeason(state.garden.day)}`, CANVAS_WIDTH / 2, 214, 19, '#3c5a1e', 'center', '800');
  state.summaryLines.forEach((line, i) => {
    text(ctx, line, CANVAS_WIDTH / 2, 258 + i * 28, 14, '#2f4a1a', 'center');
  });
  const summary = gardenSummary(state.garden);
  text(ctx, `Planted ${summary.planted} · Ripe ${summary.ripe} · 🪙 ${state.garden.coins} coins`, CANVAS_WIDTH / 2, 258 + state.summaryLines.length * 28 + 12, 14, '#7a8a5a', 'center', '700');
  const cont = summaryContinueRect();
  ctx.fillStyle = '#3f7d33';
  roundRect(ctx, cont.x, cont.y, cont.w, cont.h, 12);
  ctx.fill();
  text(ctx, '☀️  Start the new day', cont.x + cont.w / 2, cont.y + cont.h / 2 + 1, 16, '#ffffff', 'center', '800');
}
