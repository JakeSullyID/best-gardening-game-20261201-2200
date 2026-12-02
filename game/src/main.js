// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and the harvest festival. Clicking a bed acts at once with the
// tool in hand (the gardener walks over to it for show); N or the Sleep button ends
// the day; four festival orders filled ends the year.
//
// ?seed=N fixes the weather and market. ?shot=cover|play|harvest (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGarden, EVENT_HARVESTED, EVENT_ORDER_DONE, EVENT_PLANTED, EVENT_WATERED } from './world.js';
import {
  ACTION_CONFIRM, ACTION_HARVEST_TOOL, ACTION_PAUSE, ACTION_SEED_TOOL,
  ACTION_SLEEP, ACTION_WATER_TOOL, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { bedRect, createRenderer, hitTest, SCREEN_END, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const WALK_SPEED = 260;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const fx = { watering: null, audioOn: true };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden);
  fx.watering = scene.watering;
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, readBest(), fx, 1.0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (px, py) => renderer.toLogical(px, py));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let target = null;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden.reset();
    accumulator = 0;
    target = null;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water the beds, harvest when ready.');
  }

  function endYear() {
    screen = SCREEN_END;
    if (garden.state.earned > best) {
      best = garden.state.earned;
      saveBest(best);
    }
    announce(`Harvest festival! ${garden.state.earned} coins earned this year.`);
  }

  function note(text) {
    garden.state.message = text;
    garden.state.messageUntil = performance.now() / 1000 + 2.5;
  }

  function actOnBed(index, now) {
    const state = garden.state;
    const bed = state.beds[index];
    let events = 0;
    if (state.gardener.tool === 'water') {
      events = garden.water(index, now);
      if (events & EVENT_WATERED) {
        audio.playWater();
        const r = bedRect(index);
        fx.watering = { x: r.x + r.w * 0.7, y: r.y + r.h * 0.4, until: now + 0.45 };
      } else audio.playError();
    } else if (state.gardener.tool === 'harvest') {
      events = garden.harvest(index, now);
      if (events & EVENT_HARVESTED) {
        audio.playHarvest();
        if (events & EVENT_ORDER_DONE) audio.playCoin();
      } else audio.playError();
    } else {
      if (bed.crop) { note('That bed is already planted — water it or wait for harvest.'); audio.playError(); return; }
      events = garden.plant(index, state.selectedSeed, now);
      if (events & EVENT_PLANTED) audio.playPlant();
      else audio.playError();
    }
    target = (() => {
      const r = bedRect(index);
      return { x: r.x + r.w / 2, y: r.y + r.h + 6 };
    })();
  }

  function handleClick(now) {
    const at = input.takeClick();
    if (!at) return;
    const hit = hitTest(at);
    const state = garden.state;
    if (hit.kind === 'bed') actOnBed(hit.index, now);
    else if (hit.kind === 'seed') {
      state.selectedSeed = hit.id;
      state.gardener.tool = 'seed';
      note(`${CROPS.find((c) => c.id === hit.id).name} seeds picked — click a bed to plant.`);
    } else if (hit.kind === 'tool') {
      state.gardener.tool = hit.id;
    } else if (hit.kind === 'sleep') {
      sleepDay(now);
    } else if (hit.kind === 'sound') {
      fx.audioOn = audio.toggle();
    } else if (hit.kind === 'pause') {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (hit.kind === 'garden') {
      target = { x: at.x, y: at.y };
    }
  }

  function sleepDay(now) {
    garden.sleep(now);
    audio.playSleep();
    if (garden.state.ordersDone >= 4) endYear();
  }

  function handleActions(now) {
    const actions = input.takeActions();
    const seedPick = input.takeSeedPick();
    if (seedPick >= 0) {
      garden.state.selectedSeed = CROPS[seedPick].id;
      garden.state.gardener.tool = 'seed';
    }
    if (actions & ACTION_WATER_TOOL) garden.state.gardener.tool = 'water';
    if (actions & ACTION_HARVEST_TOOL) garden.state.gardener.tool = 'harvest';
    if (actions & ACTION_SEED_TOOL) garden.state.gardener.tool = 'seed';
    if (actions & ACTION_SLEEP && screen === SCREEN_PLAY) sleepDay(now);
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_END) startGame();
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
      else handleClick(now);
    }
  }

  function step(now) {
    const state = garden.state;
    const move = input.move();
    if (move.x !== 0 || move.y !== 0) {
      target = null;
      state.gardener.x = Math.min(940, Math.max(30, state.gardener.x + move.x * WALK_SPEED * STEP));
      state.gardener.y = Math.min(690, Math.max(130, state.gardener.y + move.y * WALK_SPEED * STEP));
    } else if (target) {
      const dx = target.x - state.gardener.x;
      const dy = target.y - state.gardener.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) target = null;
      else {
        state.gardener.x += (dx / dist) * WALK_SPEED * STEP;
        state.gardener.y += (dy / dist) * WALK_SPEED * STEP;
      }
    }
  }

  function frame(nowMs) {
    requestAnimationFrame(frame);
    const now = nowMs / 1000;
    accumulator += Math.min((nowMs - last) / 1000, MAX_FRAME);
    last = nowMs;
    handleActions(now);
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        step(now);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(garden.state, screen, best, fx, now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunspill Terraces. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
