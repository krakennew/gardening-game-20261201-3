// One place that turns the logical field size into every rectangle the renderer draws and the
// input code hit-tests, so the garden fills a tall desktop window and a short 1280x480 frame
// alike. Nothing here draws; render.js paints what this returns.

import { BED_COLS, BED_COUNT, CROPS } from './config.js';

/**
 * Layout for a logical field of `width` x `height`. Returns the top bar, the season-calendar
 * strip, the 12 bed rectangles, the seed-shop cards, the harvest slots, the tool buttons and
 * the End Day button, all in logical coordinates.
 */
export function computeLayout(width, height) {
  const pad = 16;
  const topBar = { x: 0, y: 0, w: width, h: 46 };
  const calendar = { x: pad, y: topBar.h + 6, w: width - pad * 2, h: 34 };
  const bottomH = 124;
  const bottom = { x: 0, y: height - bottomH, w: width, h: bottomH };
  const garden = {
    x: pad,
    y: calendar.y + calendar.h + 8,
    w: width - pad * 2,
    h: bottom.y - (calendar.y + calendar.h + 8) - 8,
  };

  // Beds: 4 columns, 3 rows, with a gap between them.
  const gap = 10;
  const rows = Math.ceil(BED_COUNT / BED_COLS);
  const bedW = (garden.w - gap * (BED_COLS - 1)) / BED_COLS;
  const bedH = (garden.h - gap * (rows - 1)) / rows;
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    const col = i % BED_COLS;
    const row = Math.floor(i / BED_COLS);
    beds.push({
      x: garden.x + col * (bedW + gap),
      y: garden.y + row * (bedH + gap),
      w: bedW,
      h: bedH,
    });
  }

  // Bottom panel: seed shop on the left, tools in the middle, harvest on the right.
  const seedW = 470;
  const seedCards = CROPS.map((crop, i) => {
    const cw = (seedW - 6 * 5) / 6;
    return { x: pad + i * (cw + 5), y: bottom.y + 38, w: cw, h: 74, crop };
  });
  const toolsX = pad + seedW + 14;
  const toolNames = ['till', 'plant', 'water', 'harvest'];
  const toolButtons = toolNames.map((tool, i) => ({
    tool,
    x: toolsX,
    y: bottom.y + 38 + i * 20,
    w: 132,
    h: 18,
  }));
  const harvestX = toolsX + 146;
  const harvestW = width - harvestX - pad - 150;
  const harvestSlots = CROPS.map((crop, i) => {
    const cw = (harvestW - 6 * 5) / 6;
    return { x: harvestX + i * (cw + 5), y: bottom.y + 38, w: cw, h: 74, crop };
  });
  const sellButton = { x: width - pad - 138, y: bottom.y + 38, w: 138, h: 34 };
  const endDayButton = { x: width - pad - 138, y: bottom.y + 80, w: 138, h: 34 };
  const message = { x: pad, y: bottom.y + 2, w: width - pad * 2, h: 18 };

  return {
    width, height, pad, topBar, calendar, garden, beds, bottom,
    seedCards, toolButtons, harvestSlots, sellButton, endDayButton, message,
  };
}

/** True when the logical point (x, y) falls inside rect. */
export function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
