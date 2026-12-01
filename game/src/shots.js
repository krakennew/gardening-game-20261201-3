// The screenshot scenes behind ?shot=start|water|harvest|shop. Each one plays the real rules
// forward from a fresh world with a scripted gardener (buy, till, plant, water, end days,
// harvest, sell), so the frame is what a short game really looks like and the same seed always
// gives the same frame. Every scene keeps the beds, the calendar, the seed shop, the harvest
// basket and the watering can on screen — the screenshots are the entry.

import { CROPS, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Till every bed, plant a spread of crops and water them all. */
function plantGarden(world, seedIds) {
  const state = world.state;
  for (let i = 0; i < 12; i += 1) world.till(i);
  seedIds.forEach((id, i) => {
    state.selectedSeed = id;
    if (state.seeds[id] <= 0) world.buySeed(id);
    world.plant(i);
    world.water(i);
  });
}

/** Run `days` day-end cycles, watering every planted bed each morning. */
function playDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    world.state.beds.forEach((bed, i) => {
      if (bed.crop !== null) world.water(i);
    });
    world.endDay();
    for (let s = 0; s < 30; s += 1) world.step(STEP);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the best earnings to
 * show, and (for the watering scene) where to hold the can. Unknown names stage the start.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'water') {
    plantGarden(world, ['sunpetal', 'cloud-carrot', 'mist-lettuce', 'ember-tomato', 'sunpetal', 'cloud-carrot', 'mist-lettuce', 'ember-tomato', 'starberry', 'moonmelon', 'sunpetal', 'cloud-carrot']);
    playDays(world, 2);
    state.tool = 'water';
    state.message = 'Watering the beds — every crop drinks before the sun climbs.';
    // Hold the can over a thirsty bed (bed 5, centre of the garden), droplets falling.
    state.waterFx = { x: 482, y: 224, life: 0.5 };
    return { screen: SCREEN_PLAY, best: 0, pointer: { x: 482, y: 224, inside: true } };
  }
  if (name === 'harvest') {
    plantGarden(world, ['mist-lettuce', 'mist-lettuce', 'sunpetal', 'sunpetal', 'cloud-carrot', 'cloud-carrot', 'ember-tomato', 'ember-tomato', 'mist-lettuce', 'sunpetal', 'cloud-carrot', 'ember-tomato']);
    playDays(world, 4);
    // Pick every ripe crop into the basket, and leave two more ripe on the beds.
    state.beds.forEach((bed, i) => {
      if (bed.crop !== null && bed.growth >= 1 && i % 3 !== 0) world.harvest(i);
    });
    state.tool = 'harvest';
    state.message = 'Golden and ready — the basket is filling fast!';
    return { screen: SCREEN_PLAY, best: 212, pointer: { x: 797, y: 224, inside: true } };
  }
  if (name === 'shop') {
    plantGarden(world, ['sunpetal', 'moonmelon', 'starberry', 'ember-tomato', 'mist-lettuce', 'cloud-carrot', 'sunpetal', 'moonmelon', 'starberry', 'ember-tomato', 'mist-lettuce', 'cloud-carrot']);
    playDays(world, 8);
    // Sell once so the coin purse shows the loop paying off, then replant for autumn.
    state.beds.forEach((bed, i) => {
      if (bed.crop !== null && bed.growth >= 1) world.harvest(i);
    });
    world.sellAll();
    state.beds.forEach((bed, i) => {
      if (bed.crop === null && bed.tilled) {
        state.selectedSeed = CROPS[i % CROPS.length].id;
        if (state.seeds[state.selectedSeed] <= 0) world.buySeed(state.selectedSeed);
        world.plant(i);
        world.water(i);
      }
    });
    playDays(world, 6);
    state.tool = 'water';
    state.message = 'Autumn has turned the leaves — Moonmelon and Ember Tomato love it here.';
    return { screen: SCREEN_PLAY, best: 486, pointer: { x: 797, y: 314, inside: true } };
  }
  // start: a young garden under the title banner, two days in.
  plantGarden(world, ['sunpetal', 'cloud-carrot', 'mist-lettuce', 'ember-tomato', 'sunpetal', 'cloud-carrot', 'mist-lettuce', 'ember-tomato', 'sunpetal', 'cloud-carrot', 'mist-lettuce', 'ember-tomato']);
  playDays(world, 1);
  state.tool = 'water';
  return { screen: SCREEN_TITLE, best: 0, pointer: { x: 482, y: 224, inside: true } };
}
