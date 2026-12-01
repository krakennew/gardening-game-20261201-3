// Everything the player sees: the sky and soil in the season's palette, the season calendar,
// the twelve beds with crops at four growth stages, the seed shop, the harvest basket, the
// tool row with the watering can in hand, and the title / pause / end overlays. The renderer
// only reads state; it never changes a rule.

import {
  CROPS, DAYS_PER_SEASON, FIELD, FONT, GOAL_COINS, PALETTE, SEASONS, TOTAL_DAYS,
} from './config.js';
import { computeLayout, hit } from './layout.js';
import { seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '400') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A crop at growth stage 0..3, drawn at (cx, baseY) with `size` roughly its height. */
function drawCrop(ctx, crop, stage, cx, baseY, size, t) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 1.5;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.lineCap = 'round';
  if (stage === 0) {
    leaf(ctx, cx - 3, baseY - size * 0.08, -0.6, size * 0.28, crop.leaf);
    leaf(ctx, cx + 3, baseY - size * 0.08, 0.6, size * 0.28, crop.leaf);
    return;
  }
  const stemH = size * (stage === 1 ? 0.35 : stage === 2 ? 0.6 : 0.72);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - stemH * 0.6, cx + sway, baseY - stemH);
  ctx.stroke();
  leaf(ctx, cx, baseY - stemH * 0.45, -0.7, size * 0.3, crop.leaf);
  leaf(ctx, cx, baseY - stemH * 0.6, 0.7, size * 0.3, crop.leaf);
  const topX = cx + sway;
  const topY = baseY - stemH;
  if (stage === 1) return;
  if (stage === 2) {
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.arc(topX, topY, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.heart;
    ctx.beginPath();
    ctx.arc(topX, topY, size * 0.045, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Stage 3, ripe: each crop fruits in its own shape.
  if (crop.id === 'sunpetal') {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(a) * size * 0.14, topY + Math.sin(a) * size * 0.14, size * 0.1, size * 0.06, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.heart;
    ctx.beginPath();
    ctx.arc(topX, topY, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'cloud-carrot') {
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.moveTo(topX - size * 0.08, topY - size * 0.1);
    ctx.lineTo(topX + size * 0.08, topY - size * 0.1);
    ctx.lineTo(topX, topY + size * 0.16);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, topX, topY - size * 0.1, -0.9, size * 0.3, '#7fce8a');
    leaf(ctx, topX, topY - size * 0.1, 0.9, size * 0.3, '#7fce8a');
  } else if (crop.id === 'mist-lettuce') {
    ctx.fillStyle = crop.petal;
    ellipse(ctx, topX, topY + size * 0.02, size * 0.2, size * 0.13);
    ctx.fillStyle = crop.heart;
    ellipse(ctx, topX, topY - size * 0.02, size * 0.13, size * 0.09);
  } else if (crop.id === 'ember-tomato') {
    for (const [dx, dy] of [[-0.12, 0.02], [0.12, -0.04], [0, 0.1]]) {
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.arc(topX + dx * size, topY + dy * size, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'moonmelon') {
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.arc(topX, topY + size * 0.04, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.heart;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(topX, topY + size * 0.04, size * 0.13, 0, Math.PI * 2);
    ctx.stroke();
  } else if (crop.id === 'starberry') {
    for (const [dx, dy] of [[-0.13, 0.05], [0.13, 0.02], [0, -0.08]]) {
      ctx.fillStyle = crop.petal;
      ctx.save();
      ctx.translate(topX + dx * size, topY + dy * size);
      for (let i = 0; i < 5; i += 1) {
        ctx.rotate((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(size * 0.03, -size * 0.09);
        ctx.lineTo(-size * 0.03, -size * 0.09);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/** The watering can, drawn at (x, y) as its top-left corner, `s` pixels tall. */
function drawWateringCan(ctx, x, y, s, tilt = -0.15) {
  ctx.save();
  ctx.translate(x + s * 0.45, y + s * 0.5);
  ctx.rotate(tilt);
  ctx.translate(-s * 0.45, -s * 0.5);
  ctx.fillStyle = '#4aa8e0';
  roundRect(ctx, x, y + s * 0.28, s * 0.62, s * 0.5, s * 0.08);
  ctx.fill();
  ctx.fillStyle = '#3a8cc2';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.6, y + s * 0.42);
  ctx.lineTo(x + s * 0.95, y + s * 0.18);
  ctx.lineTo(x + s * 1.0, y + s * 0.3);
  ctx.lineTo(x + s * 0.66, y + s * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f7ab0';
  ctx.beginPath();
  ctx.arc(x + s * 0.98, y + s * 0.24, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f7ab0';
  ctx.lineWidth = s * 0.07;
  ctx.beginPath();
  ctx.arc(x + s * 0.14, y + s * 0.45, s * 0.2, Math.PI * 0.6, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let logicalW = FIELD.width;
  let logicalH = 600;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth || 1280;
    const ch = canvas.clientHeight || 600;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    logicalH = Math.max(FIELD.minHeight, Math.min(FIELD.maxHeight, (FIELD.width * ch) / cw));
    scale = (canvas.width / dpr / FIELD.width);
    offsetX = 0;
    offsetY = 0;
    ctx.setTransform((canvas.width / FIELD.width), 0, 0, (canvas.width / FIELD.width), 0, 0);
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width + offsetX,
      y: ((clientY - rect.top) / rect.height) * logicalH + offsetY,
    };
  }

  function drawCalendar(layout, state) {
    const { calendar } = layout;
    const { season, dayInSeason } = seasonOf(state.day);
    const cellW = calendar.w / TOTAL_DAYS;
    SEASONS.forEach((s, si) => {
      const gx = calendar.x + si * DAYS_PER_SEASON * cellW;
      text(ctx, s.name.toUpperCase(), gx + 2, calendar.y + 12, 10, PALETTE.muted, 'left', '700');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNo = si * DAYS_PER_SEASON + d + 1;
        const cx = calendar.x + (si * DAYS_PER_SEASON + d) * cellW;
        ctx.fillStyle = s.accent;
        ctx.globalAlpha = dayNo < state.day ? 0.35 : dayNo === state.day ? 1 : 0.75;
        roundRect(ctx, cx + 1, calendar.y + 14, cellW - 2, calendar.h - 16, 3);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (dayNo === state.day) {
          ctx.strokeStyle = PALETTE.text;
          ctx.lineWidth = 2;
          roundRect(ctx, cx + 1, calendar.y + 14, cellW - 2, calendar.h - 16, 3);
          ctx.stroke();
        }
        text(ctx, String(d + 1), cx + cellW / 2, calendar.y + calendar.h - 3, 10, '#ffffff', 'center', '700');
      }
    });
    text(ctx, `${season.name} · Day ${dayInSeason} of 7`, calendar.x + calendar.w, calendar.y, 11, PALETTE.text, 'right', '700');
  }

  function drawBed(layout, bed, index, state, pointer, t) {
    const rect = layout.beds[index];
    const hovered = pointer.inside && hit(rect, pointer.x, pointer.y);
    const { season } = seasonOf(state.day);
    ctx.fillStyle = hovered ? '#a97c50' : season.soil;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      const fy = rect.y + (rect.h * i) / 4;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, fy);
      ctx.lineTo(rect.x + rect.w - 8, fy);
      ctx.stroke();
    }
    // Moisture tint: dry soil is pale, soaked soil is dark and glossy.
    if (bed.water > 0) {
      ctx.fillStyle = bed.water >= 2 ? 'rgba(40, 90, 160, 0.35)' : 'rgba(40, 90, 160, 0.18)';
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
    }
    if (!bed.tilled) {
      text(ctx, 'untilled', rect.x + rect.w / 2, rect.y + rect.h / 2 + 4, 12, 'rgba(255,255,255,0.65)', 'center');
      if (hovered) text(ctx, 'click to till', rect.x + rect.w / 2, rect.y + rect.h - 8, 11, '#ffffff', 'center', '700');
      return;
    }
    if (bed.crop === null) {
      text(ctx, 'ready', rect.x + rect.w / 2, rect.y + rect.h / 2 + 4, 12, 'rgba(255,255,255,0.6)', 'center');
      if (hovered) text(ctx, 'click to plant', rect.x + rect.w / 2, rect.y + rect.h - 8, 11, '#ffffff', 'center', '700');
      return;
    }
    const crop = CROPS.find((c) => c.id === bed.crop);
    const stage = bed.growth >= 1 ? 3 : Math.floor(bed.growth * 4);
    const size = Math.min(rect.h * 0.62, 64);
    drawCrop(ctx, crop, stage, rect.x + rect.w / 2, rect.y + rect.h - 10, size, t);
    // Growth bar under the plant.
    const barW = rect.w * 0.6;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, rect.x + (rect.w - barW) / 2, rect.y + rect.h - 7, barW, 5, 2);
    ctx.fill();
    ctx.fillStyle = bed.growth >= 1 ? '#ffd23f' : '#8fce7a';
    roundRect(ctx, rect.x + (rect.w - barW) / 2, rect.y + rect.h - 7, barW * bed.growth, 5, 2);
    ctx.fill();
    if (bed.growth >= 1) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 4);
      ctx.fillStyle = `rgba(255, 210, 63, ${pulse})`;
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 14, rect.y + 14, 7, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '!', rect.x + rect.w - 14, rect.y + 18, 12, '#3a2c1c', 'center', '700');
      if (hovered) text(ctx, 'ripe — click to harvest', rect.x + rect.w / 2, rect.y + 12, 11, '#ffffff', 'center', '700');
    } else if (bed.water === 0 && hovered) {
      text(ctx, 'thirsty — click to water', rect.x + rect.w / 2, rect.y + 12, 11, '#ffffff', 'center', '700');
    }
    if (bed.sparkle > 0) {
      ctx.fillStyle = `rgba(255, 255, 180, ${bed.sparkle})`;
      for (let i = 0; i < 3; i += 1) {
        const sx = rect.x + rect.w * (0.25 + i * 0.25);
        const sy = rect.y + rect.h * 0.3 + Math.sin(t * 3 + i) * 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawSeedCard(layout, card, state, pointer) {
    const { crop } = card;
    const count = state.seeds[crop.id] ?? 0;
    const selected = state.selectedSeed === crop.id;
    const hovered = pointer.inside && hit(card, pointer.x, pointer.y);
    ctx.fillStyle = selected ? '#ffe9a8' : PALETTE.panel;
    roundRect(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e0a92e' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.stroke();
    drawCrop(ctx, crop, 3, card.x + card.w / 2, card.y + 34, 30, 0);
    text(ctx, crop.name, card.x + card.w / 2, card.y + 52, 11, PALETTE.text, 'center', '700');
    text(ctx, `${crop.seedCost}c`, card.x + 6, card.y + 68, 11, '#b8860b', 'left', '700');
    text(ctx, `x${count}`, card.x + card.w - 6, card.y + 68, 11, count > 0 ? PALETTE.text : PALETTE.danger, 'right', '700');
    if (hovered && state.coins < crop.seedCost && count === 0) {
      text(ctx, 'need coins', card.x + card.w / 2, card.y + 12, 9, PALETTE.danger, 'center', '700');
    }
  }

  function drawHarvestSlot(layout, slot, state) {
    const { crop } = slot;
    const count = state.harvest[crop.id] ?? 0;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.stroke();
    if (count > 0) drawCrop(ctx, crop, 3, slot.x + slot.w / 2, slot.y + 34, 30, 0);
    else {
      ctx.globalAlpha = 0.35;
      drawCrop(ctx, crop, 3, slot.x + slot.w / 2, slot.y + 34, 30, 0);
      ctx.globalAlpha = 1;
    }
    text(ctx, crop.name, slot.x + slot.w / 2, slot.y + 52, 11, PALETTE.text, 'center', '700');
    text(ctx, `x${count}`, slot.x + slot.w - 6, slot.y + 68, 11, count > 0 ? PALETTE.text : PALETTE.muted, 'right', '700');
    text(ctx, `${crop.sell}c`, slot.x + 6, slot.y + 68, 11, '#b8860b', 'left', '700');
  }

  function drawButton(rect, label, enabled, hovered, color = PALETTE.button) {
    ctx.fillStyle = enabled ? color : '#b9b2a4';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 5, 13, '#ffffff', 'center', '700');
    if (hovered && enabled) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.stroke();
    }
  }

  function draw(state, screen, best, pointer, muted) {
    resize();
    const layout = computeLayout(FIELD.width, logicalH);
    const t = state.tick;
    const { season, index: seasonIndex, dayInSeason } = seasonOf(state.day);

    // Sky and ground in the season's palette.
    ctx.fillStyle = season.sky;
    ctx.fillRect(0, 0, FIELD.width, logicalH);
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, layout.calendar.y + layout.calendar.h + 4, FIELD.width, logicalH - layout.calendar.y - layout.calendar.h - 4);

    // Butterflies drift over the garden (positions from the seeded state).
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const b of state.butterflies) {
      const bx = ((b.x + t * 0.004 * b.speed) % 1.1) * FIELD.width;
      const by = layout.garden.y + b.y * layout.garden.h + Math.sin(t * 2 + b.phase) * 6;
      ctx.beginPath();
      ctx.ellipse(bx - 4, by, 4, 3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(bx + 4, by, 4, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Winter snow, spring petals: the season shows itself.
    if (seasonIndex === 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 24; i += 1) {
        const sx = ((i * 137.5 + t * 12) % (FIELD.width + 20)) - 10;
        const sy = ((i * 89.3 + t * 26) % (logicalH + 20)) - 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (seasonIndex === 0) {
      ctx.fillStyle = 'rgba(242, 167, 195, 0.7)';
      for (let i = 0; i < 12; i += 1) {
        const sx = ((i * 211.7 + t * 20) % (FIELD.width + 20)) - 10;
        const sy = ((i * 131.1 + t * 14) % (logicalH + 20)) - 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(layout.topBar.x, layout.topBar.y, layout.topBar.w, layout.topBar.h);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, layout.topBar.h - 2, FIELD.width, 2);
    text(ctx, '🌱 Emberbrook Garden', layout.pad, 30, 20, PALETTE.text, 'left', '800');
    const coinX = 330;
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(coinX, 23, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(coinX, 23, 10, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'c', coinX, 27, 12, '#7a5c00', 'center', '800');
    text(ctx, `${state.coins} coins`, coinX + 16, 28, 16, PALETTE.text, 'left', '700');
    // Goal progress.
    const goalX = 520;
    const goalW = 260;
    text(ctx, `Goal: earn ${GOAL_COINS}c`, goalX, 20, 12, PALETTE.muted, 'left', '700');
    ctx.fillStyle = '#e8dcc3';
    roundRect(ctx, goalX, 24, goalW, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#5da24a';
    roundRect(ctx, goalX, 24, goalW * Math.min(1, state.earned / GOAL_COINS), 12, 6);
    ctx.fill();
    text(ctx, `${state.earned}/${GOAL_COINS} earned`, goalX + goalW + 10, 35, 12, PALETTE.text, 'left', '700');
    text(ctx, `Day ${state.day} / ${TOTAL_DAYS}`, FIELD.width - layout.pad - 150, 20, 12, PALETTE.muted, 'right', '700');
    text(ctx, `${season.name} · Day ${dayInSeason}/7`, FIELD.width - layout.pad - 150, 36, 13, PALETTE.text, 'right', '700');
    text(ctx, muted ? '🔇 M to unmute' : '🔊 M to mute', FIELD.width - layout.pad, 28, 11, PALETTE.muted, 'right');

    drawCalendar(layout, state);

    // Beds.
    state.beds.forEach((bed, i) => drawBed(layout, bed, i, state, pointer, t));

    // Bottom panel.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(layout.bottom.x, layout.bottom.y, layout.bottom.w, layout.bottom.h);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, layout.bottom.y, FIELD.width, 2);
    text(ctx, state.message, layout.message.x, layout.message.y + 13, 13, PALETTE.text, 'left');
    text(ctx, 'SEED SHOP — click a seed to buy & select it (keys 1–6 select)', layout.pad, layout.bottom.y + 32, 11, PALETTE.muted, 'left', '700');
    layout.seedCards.forEach((card) => drawSeedCard(layout, card, state, pointer));
    const toolsX = layout.toolButtons[0].x;
    text(ctx, 'TOOLS', toolsX, layout.bottom.y + 32, 11, PALETTE.muted, 'left', '700');
    const toolLabels = { till: '🪏 Till (T)', plant: '🌱 Plant (P)', water: '🚿 Water (W)', harvest: '🧺 Harvest (H)' };
    layout.toolButtons.forEach((btn) => {
      const active = state.tool === btn.tool;
      const hovered = pointer.inside && hit(btn, pointer.x, pointer.y);
      ctx.fillStyle = active ? '#2f7ab0' : '#e8dcc3';
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 5);
      ctx.fill();
      text(ctx, toolLabels[btn.tool], btn.x + 6, btn.y + 14, 11, active ? '#ffffff' : PALETTE.text, 'left', active ? '700' : '400');
      if (hovered && !active) {
        ctx.strokeStyle = '#2f7ab0';
        ctx.lineWidth = 1.5;
        roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 5);
        ctx.stroke();
      }
    });
    text(ctx, 'HARVEST BASKET', layout.harvestSlots[0].x, layout.bottom.y + 32, 11, PALETTE.muted, 'left', '700');
    layout.harvestSlots.forEach((slot) => drawHarvestSlot(layout, slot, state));
    drawButton(layout.sellButton, 'Sell All  (S)', state.harvest && CROPS.some((c) => (state.harvest[c.id] ?? 0) > 0), pointer.inside && hit(layout.sellButton, pointer.x, pointer.y), '#b8860b');
    drawButton(layout.endDayButton, 'End Day ▶  (N)', !state.over, pointer.inside && hit(layout.endDayButton, pointer.x, pointer.y));

    // Watering can in hand: the tool follows the pointer while the water tool is active.
    if (screen === SCREEN_PLAY && state.tool === 'water' && pointer.inside) {
      drawWateringCan(ctx, pointer.x - 8, pointer.y - 34, 34);
      // Label sits below the can, clear of the bed's own hover hint at its top edge,
      // and is pulled left when the pointer is near the right edge so it never clips.
      const label = 'watering can in hand';
      ctx.font = `700 11px ${FONT}`;
      const labelW = ctx.measureText(label).width;
      const lx = Math.min(pointer.x + 32, FIELD.width - 8 - labelW);
      text(ctx, label, lx, pointer.y + 16, 11, PALETTE.text, 'left', '700');
    }
    // Watering droplets while a bed is being watered.
    if (state.waterFx) {
      const fx = state.waterFx;
      ctx.fillStyle = 'rgba(74, 168, 224, 0.85)';
      for (let i = 0; i < 9; i += 1) {
        const dx = ((i * 37) % 46) - 23;
        const dy = ((1 - fx.life / 0.5) * 46 + (i % 3) * 8);
        ctx.beginPath();
        ctx.arc(fx.x + dx, fx.y + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // (Best earnings is shown on the end screen, not over the garden.)

    // Overlays.
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = PALETTE.overlay;
      ctx.fillRect(0, 0, FIELD.width, logicalH);
      const bw = 640;
      const bh = 250;
      const bx = (FIELD.width - bw) / 2;
      const by = (logicalH - bh) / 2 - 20;
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 2;
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.stroke();
      text(ctx, '🌱 Emberbrook Garden', bx + bw / 2, by + 52, 34, PALETTE.text, 'center', '800');
      text(ctx, 'Till, plant, water, harvest, sell — earn 500 coins before Winter ends!', bx + bw / 2, by + 86, 15, PALETTE.text, 'center');
      text(ctx, 'Click a bed to till it · click a seed, then a bed, to plant · click to water', bx + bw / 2, by + 114, 13, PALETTE.muted, 'center');
      text(ctx, 'Ripe crops glow gold — click them to harvest · Sell All turns harvest into coins', bx + bw / 2, by + 136, 13, PALETTE.muted, 'center');
      text(ctx, 'Keys: 1–6 seeds · T/P/W/H tools · N end day · S sell · M mute', bx + bw / 2, by + 158, 13, PALETTE.muted, 'center');
      ctx.fillStyle = PALETTE.button;
      roundRect(ctx, bx + bw / 2 - 130, by + 178, 260, 44, 10);
      ctx.fill();
      text(ctx, 'Click or press Space to play', bx + bw / 2, by + 207, 16, '#ffffff', 'center', '700');
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = PALETTE.overlay;
      ctx.fillRect(0, 0, FIELD.width, logicalH);
      text(ctx, 'Paused — press Esc or click to keep gardening', FIELD.width / 2, logicalH / 2, 24, '#ffffff', 'center', '700');
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = PALETTE.overlay;
      ctx.fillRect(0, 0, FIELD.width, logicalH);
      const bw = 620;
      const bh = 230;
      const bx = (FIELD.width - bw) / 2;
      const by = (logicalH - bh) / 2 - 20;
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.fill();
      const won = state.over === 'win';
      text(ctx, won ? '🎉 The Garden Thrives!' : '🥀 Winter Has Come', bx + bw / 2, by + 52, 30, won ? '#2e7d32' : '#8a5a2e', 'center', '800');
      text(ctx, state.message, bx + bw / 2, by + 88, 15, PALETTE.text, 'center');
      text(ctx, `Earned ${state.earned} of ${GOAL_COINS} coins · ${state.coins} coins in hand · Day ${state.day}`, bx + bw / 2, by + 116, 14, PALETTE.muted, 'center');
      if (best > 0) text(ctx, `Best earnings: ${best} coins`, bx + bw / 2, by + 140, 13, PALETTE.muted, 'center');
      ctx.fillStyle = PALETTE.button;
      roundRect(ctx, bx + bw / 2 - 130, by + 162, 260, 44, 10);
      ctx.fill();
      text(ctx, 'Click or press Space to play again', bx + bw / 2, by + 191, 15, '#ffffff', 'center', '700');
    }
  }

  return { draw, toLogical, logicalSize: () => ({ w: FIELD.width, h: logicalH }) };
}
