// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the garden's visitors. ?shot=start|water|harvest|shop (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_LOSE, EVENT_PLANT, EVENT_SELL, EVENT_WATER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createAudio } from './audio.js';
import { computeLayout, hit } from './layout.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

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
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.pointer ?? { x: 0, y: 0, inside: false }, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Earn 500 coins before Winter ends.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(world.state.over === 'win' ? `You win! Earned ${world.state.earned} coins.` : `Winter came. Earned ${world.state.earned} coins.`);
  }

  function playSound(events) {
    if (events & EVENT_WIN) audio.win();
    else if (events & EVENT_LOSE) audio.lose();
    else if (events & EVENT_SELL) audio.coin();
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_DAY) audio.day();
  }

  function applyEvents(events) {
    playSound(events);
    if (events & (EVENT_WIN | EVENT_LOSE)) endGame();
  }

  function handleClick(at) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    const state = world.state;
    const layout = computeLayout(1280, renderer.logicalSize().h);
    // Seed shop: click a card to buy that seed (and select it).
    for (const card of layout.seedCards) {
      if (hit(card, at.x, at.y)) {
        applyEvents(world.buySeed(card.crop.id));
        return;
      }
    }
    // Tool buttons.
    for (const btn of layout.toolButtons) {
      if (hit(btn, at.x, at.y)) {
        state.tool = btn.tool;
        state.message = btn.tool === 'water' ? 'Watering can in hand — click a bed to water it.'
          : btn.tool === 'plant' ? 'Planting — pick a seed below, then click a tilled bed.'
          : btn.tool === 'till' ? 'Tilling — click an untilled bed.'
          : 'Harvesting — click a ripe, golden crop.';
        return;
      }
    }
    if (hit(layout.sellButton, at.x, at.y)) {
      applyEvents(world.sellAll());
      return;
    }
    if (hit(layout.endDayButton, at.x, at.y)) {
      applyEvents(world.endDay());
      return;
    }
    // Beds: the sensible action for the bed under the pointer.
    for (let i = 0; i < layout.beds.length; i += 1) {
      if (!hit(layout.beds[i], at.x, at.y)) continue;
      const bed = state.beds[i];
      if (!bed.tilled) {
        applyEvents(world.till(i));
      } else if (bed.crop !== null && bed.growth >= 1) {
        applyEvents(world.harvest(i));
      } else if (bed.crop === null) {
        if (state.seeds[state.selectedSeed] <= 0) {
          applyEvents(world.buySeed(state.selectedSeed));
          if (state.seeds[state.selectedSeed] > 0) applyEvents(world.plant(i));
        } else {
          applyEvents(world.plant(i));
        }
      } else if (state.tool === 'water' || state.tool === 'plant') {
        applyEvents(world.water(i, layout.beds[i] && { x: at.x, y: at.y }));
      } else if (state.tool === 'harvest') {
        state.message = 'Not ripe yet — water it and wait for the sun.';
      } else {
        applyEvents(world.water(i, { x: at.x, y: at.y }));
      }
      return;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    const seedKey = input.takeSeedKey();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.state.message = muted ? 'Sound off.' : 'Sound on.';
    }
    if (toolKey) {
      world.state.tool = toolKey;
      world.state.message = `Tool: ${toolKey}.`;
    }
    if (seedKey) {
      world.state.selectedSeed = seedKey;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      applyEvents(world.endDay());
    } else if (actions & ACTION_SELL && screen === SCREEN_PLAY) {
      applyEvents(world.sellAll());
    }
    const click = input.takeClick();
    if (click) handleClick(click);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, best, input.pointer(), audio.isMuted());
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberbrook Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
