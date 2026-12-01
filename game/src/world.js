// The garden's rules: beds, seeds, water, growth, seasons, selling and the win/lose line.
// Everything here is pure state plus the actions the player (or the screenshot autopilot)
// performs; rendering lives in render.js and never touches these numbers.

import {
  BED_COUNT, CROPS, DAYS_PER_SEASON, GOAL_COINS, SEASONS, START_COINS, TOTAL_DAYS, WATER_MAX,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_WIN = 32;
export const EVENT_LOSE = 64;

export const TOOL_TILL = 'till';
export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

/** The season (0..3) and the day inside it (1..7) for a day number 1..28. */
export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], index, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

/** Growth multiplier of a crop in the season of `day`. */
export function growthRate(crop, day) {
  return crop.seasons[seasonOf(day).season.id] ?? 1;
}

function freshBed() {
  return { tilled: false, crop: null, growth: 0, water: 0, sparkle: 0 };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { sunpetal: 2, 'cloud-carrot': 2, 'mist-lettuce': 2, 'ember-tomato': 0, moonmelon: 0, starberry: 0 },
    harvest: { sunpetal: 0, 'cloud-carrot': 0, 'mist-lettuce': 0, 'ember-tomato': 0, moonmelon: 0, starberry: 0 },
    beds: Array.from({ length: BED_COUNT }, freshBed),
    tool: TOOL_WATER,
    selectedSeed: 'sunpetal',
    message: 'Till a bed, plant a seed, water it — and sell the harvest!',
    over: null,
    tick: 0,
    // Decorative garden visitors, placed once per reset from the seeded random.
    butterflies: Array.from({ length: 4 }, () => ({
      x: random.next(), y: 0.25 + random.next() * 0.4, phase: random.next() * 6.28, speed: 0.4 + random.next() * 0.5,
    })),
    waterFx: null,
    harvestFx: [],
  };

  function seedCount(id) {
    return state.seeds[id] ?? 0;
  }

  function totalSeeds() {
    return CROPS.reduce((sum, c) => sum + seedCount(c.id), 0);
  }

  function plantedCount() {
    return state.beds.filter((b) => b.crop !== null).length;
  }

  function totalHarvest() {
    return CROPS.reduce((sum, c) => sum + (state.harvest[c.id] ?? 0), 0);
  }

  function checkEnd() {
    if (state.over) return 0;
    if (state.earned >= GOAL_COINS) {
      state.over = 'win';
      state.message = `Harvest goal reached — ${GOAL_COINS} coins earned! Emberbrook blooms!`;
      return EVENT_WIN;
    }
    // Broke with nothing to plant, nothing growing and nothing to sell: the garden is lost.
    if (state.coins < 2 && totalSeeds() === 0 && plantedCount() === 0 && totalHarvest() === 0) {
      state.over = 'lose';
      state.message = 'Out of coins, seeds and crops — the garden has gone to seed.';
      return EVENT_LOSE;
    }
    return 0;
  }

  const world = {
    state,

    reset() {
      state.day = 1;
      state.coins = START_COINS;
      state.earned = 0;
      state.seeds = { sunpetal: 2, 'cloud-carrot': 2, 'mist-lettuce': 2, 'ember-tomato': 0, moonmelon: 0, starberry: 0 };
      state.harvest = { sunpetal: 0, 'cloud-carrot': 0, 'mist-lettuce': 0, 'ember-tomato': 0, moonmelon: 0, starberry: 0 };
      state.beds = Array.from({ length: BED_COUNT }, freshBed);
      state.tool = TOOL_WATER;
      state.selectedSeed = 'sunpetal';
      state.message = 'Till a bed, plant a seed, water it — and sell the harvest!';
      state.over = null;
      state.tick = 0;
      state.waterFx = null;
      state.harvestFx = [];
    },

    /** Till one untilled bed. */
    till(index) {
      const bed = state.beds[index];
      if (!bed || bed.tilled || state.over) return EVENT_NONE;
      bed.tilled = true;
      state.message = 'Bed tilled — ready for seed.';
      return EVENT_PLANT;
    },

    /** Plant the selected seed in a tilled empty bed. */
    plant(index) {
      const bed = state.beds[index];
      if (!bed || !bed.tilled || bed.crop !== null || state.over) return EVENT_NONE;
      const crop = cropById(state.selectedSeed);
      if (seedCount(crop.id) <= 0) {
        state.message = `No ${crop.name} seeds — buy more below.`;
        return EVENT_NONE;
      }
      state.seeds[crop.id] -= 1;
      bed.crop = crop.id;
      bed.growth = 0;
      bed.water = 0;
      state.message = `${crop.name} planted. Water it so it grows!`;
      return EVENT_PLANT;
    },

    /** Water a planted bed: one more level of moisture, up to soaked. */
    water(index, at) {
      const bed = state.beds[index];
      if (!bed || bed.crop === null || state.over) return EVENT_NONE;
      if (bed.water >= WATER_MAX) {
        state.message = 'That bed is already soaked.';
        return EVENT_NONE;
      }
      bed.water += 1;
      state.waterFx = { x: at?.x ?? 0, y: at?.y ?? 0, life: 0.5 };
      state.message = bed.water >= WATER_MAX ? 'Soaked! This crop will grow well.' : 'Watered.';
      return EVENT_WATER;
    },

    /** Pick a ripe crop into the harvest basket. */
    harvest(index) {
      const bed = state.beds[index];
      if (!bed || bed.crop === null || bed.growth < 1 || state.over) return EVENT_NONE;
      const crop = cropById(bed.crop);
      state.harvest[crop.id] += 1;
      state.harvestFx.push({ x: index, life: 0.8 });
      bed.crop = null;
      bed.growth = 0;
      bed.water = 0;
      state.message = `${crop.name} harvested! Sell it for ${crop.sell} coins.`;
      return EVENT_HARVEST;
    },

    /** Buy one seed of a crop, if the coins cover it. */
    buySeed(id) {
      const crop = cropById(id);
      if (!crop || state.over) return EVENT_NONE;
      if (state.coins < crop.seedCost) {
        state.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`;
        return EVENT_NONE;
      }
      state.coins -= crop.seedCost;
      state.seeds[id] += 1;
      state.selectedSeed = id;
      state.message = `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`;
      return checkEnd() | EVENT_PLANT;
    },

    /** Sell the whole harvest basket at once. */
    sellAll() {
      if (state.over) return EVENT_NONE;
      let gained = 0;
      for (const crop of CROPS) {
        const count = state.harvest[crop.id] ?? 0;
        if (count > 0) {
          gained += count * crop.sell;
          state.harvest[crop.id] = 0;
        }
      }
      if (gained === 0) {
        state.message = 'Nothing to sell yet — harvest a ripe crop first.';
        return EVENT_NONE;
      }
      state.coins += gained;
      state.earned += gained;
      state.message = `Sold the harvest for ${gained} coins! (${state.earned}/${GOAL_COINS} earned)`;
      return checkEnd() | EVENT_SELL;
    },

    /**
     * End the day: watered crops grow (faster in their home season), moisture dries by one
     * level, sparkles mark what grew, and the season may turn. Winter's last day ends the game.
     */
    endDay() {
      if (state.over) return EVENT_NONE;
      for (const bed of state.beds) {
        if (bed.crop !== null) {
          if (bed.water > 0) {
            const crop = cropById(bed.crop);
            const before = bed.growth;
            bed.growth = Math.min(1, bed.growth + (growthRate(crop, state.day) / crop.growDays));
            if (bed.growth > before) bed.sparkle = 1;
          }
          bed.water = Math.max(0, bed.water - 1);
        }
        bed.sparkle = Math.max(0, bed.sparkle - 0.2);
      }
      state.day += 1;
      if (state.day > TOTAL_DAYS) {
        state.day = TOTAL_DAYS;
        if (state.earned >= GOAL_COINS) {
          state.over = 'win';
          state.message = `Winter ends with ${state.earned} coins earned — the garden thrives!`;
          return EVENT_DAY | EVENT_WIN;
        }
        state.over = 'lose';
        state.message = `Winter has come and the goal was ${GOAL_COINS - state.earned} coins short.`;
        return EVENT_DAY | EVENT_LOSE;
      }
      const { season, dayInSeason } = seasonOf(state.day);
      state.message = dayInSeason === 1
        ? `${season.name} begins! ${season.id === 'winter' ? 'Last season — finish the harvest goal!' : 'New crops love this season.'}`
        : `Day ${state.day} — ${season.name}. Water what you planted.`;
      return checkEnd() | EVENT_DAY;
    },

    /**
     * One fixed-step tick: only decoration and effect timers move here, so the rules stay
     * deterministic and the same seed always stages the same frame.
     */
    step(dt) {
      state.tick += dt;
      if (state.waterFx) {
        state.waterFx.life -= dt;
        if (state.waterFx.life <= 0) state.waterFx = null;
      }
      state.harvestFx = state.harvestFx.filter((fx) => {
        fx.life -= dt;
        return fx.life > 0;
      });
      for (const bed of state.beds) bed.sparkle = Math.max(0, bed.sparkle - dt * 0.5);
    },

    seedCount,
    totalSeeds,
    totalHarvest,
    plantedCount,
  };
  return world;
}
