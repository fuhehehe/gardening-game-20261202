// Sunnypatch Garden — the entry point: canvas setup, the game loop, the
// screen state machine, and the ?shot= staging hook the screenshots use.
// The rules live in garden.js, the drawing in render.js, the gestures in
// input.js; this file only wires them together and keeps time.
import { CANVAS_HEIGHT, CANVAS_WIDTH, TOOL_CAN } from './config.js';
import { createGarden, endDay } from './garden.js';
import { drawGame, plotRect } from './render.js';
import { handleClick, handleKey, plotAtPoint } from './input.js';
import { stageShot } from './shots.js';
import {
  isSoundOn, playEndDaySound, playGoalSound, setSoundOn,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

/** The whole mutable state of one game session. */
export const state = {
  garden: createGarden(),
  screen: 'title',
  tool: TOOL_CAN,
  mouse: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
  hoverPlot: -1,
  particles: [],
  floats: [],
  toast: '',
  toastUntil: 0,
  summaryLines: [],
  requestEndDay: false,
  soundOn: true,
  shot: null,
};

function resizeCanvasToWindow() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}

/** Translate a pointer event into canvas coordinates. */
function eventToCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

function announceStatus() {
  const { garden } = state;
  const season = garden.day;
  statusLine.textContent = `Sunnypatch Garden, day ${season}, ${garden.coins} coins, ${garden.energy} energy.`;
}

/** Run the end-of-day rules and show the night summary. */
function runEndDay() {
  state.requestEndDay = false;
  const result = endDay(state.garden);
  state.summaryLines = result.lines;
  state.screen = 'summary';
  playEndDaySound();
  if (result.seasonChanged && state.garden.seasonGoalsMet.length > 0) playGoalSound();
  announceStatus();
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'drop' ? 60 * dt : 0;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 28 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.toast && performance.now() > state.toastUntil) state.toast = '';
}

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.screen === 'play') {
    state.hoverPlot = plotAtPoint(state.mouse);
    updateParticles(dt);
    if (state.requestEndDay) runEndDay();
  }
  drawGame(ctx, state);
  requestAnimationFrame(gameLoop);
}

function boot() {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  resizeCanvasToWindow();
  window.addEventListener('resize', resizeCanvasToWindow);

  canvas.addEventListener('mousemove', (event) => {
    state.mouse = eventToCanvasPoint(event);
  });
  canvas.addEventListener('mouseleave', () => {
    state.hoverPlot = -1;
  });
  canvas.addEventListener('click', (event) => {
    handleClick(state, eventToCanvasPoint(event));
  });
  window.addEventListener('keydown', (event) => {
    if (handleKey(state, event.key)) event.preventDefault();
  });

  // Screenshot staging: ?shot=start|play|harvest|season&seed=1
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    state.shot = shot;
    state.screen = stageShot(shot, state);
    state.soundOn = false;
    setSoundOn(false);
  }

  drawGame(ctx, state);
  announceStatus();
  // The screenshot helper waits for this flag before capturing.
  window.__shotReady = true;
  // Exposed for automated play-testing (clicks and state checks).
  window.__gardenState = state;
  requestAnimationFrame(gameLoop);
  void isSoundOn;
  void plotRect;
}

boot();
