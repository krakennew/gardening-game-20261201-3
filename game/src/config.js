// Every tuning number, crop and colour in one place. The playfield is a fixed logical width
// of 1280; its height follows the window's aspect (480..760), so the same layout fills both a
// desktop window and a 1280x480 screenshot frame. No rule below depends on the screen size.

export const FIELD = { width: 1280, minHeight: 420, maxHeight: 760 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Days in each season, and the season order. Winter's last day is the deadline. */
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, sky: '#bfe3c0', ground: '#8fbf6f', soil: '#7a5230', leaf: '#5da24a', accent: '#f2a7c3' },
  { id: 'summer', name: 'Summer', days: 7, sky: '#aee3f5', ground: '#6faf4e', soil: '#6e4a26', leaf: '#3f8f3a', accent: '#ffd23f' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: '#f5cf9a', ground: '#a8a04e', soil: '#5f3d20', leaf: '#c97b2e', accent: '#e4572e' },
  { id: 'winter', name: 'Winter', days: 7, sky: '#cfdcea', ground: '#9db3a4', soil: '#4e3d2c', leaf: '#7d9b8a', accent: '#7fb3d5' },
];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;

/** The goal: earn this many coins from selling harvests before Winter ends. */
export const GOAL_COINS = 500;
export const START_COINS = 40;

/** Water a bed holds: 0 dry, 1 moist, 2 soaked. One watering adds one level. */
export const WATER_MAX = 2;

/**
 * The six original crops. growDays is days of watered growth to ripen at multiplier 1.
 * seasons maps each season to a growth multiplier: 1.5 is the crop's home season, 1 is fine,
 * 0.5 is a poor season. sell is the coins one harvested crop sells for.
 */
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', seedCost: 4, sell: 12, growDays: 3,
    seasons: { spring: 1.5, summer: 1.5, autumn: 1, winter: 0.5 },
    petal: '#ffd23f', heart: '#e07b39', leaf: '#4e9b47', blurb: 'A sunflower that hums at dawn.',
  },
  {
    id: 'cloud-carrot', name: 'Cloud Carrot', seedCost: 3, sell: 9, growDays: 3,
    seasons: { spring: 1.5, summer: 1, autumn: 1.5, winter: 0.5 },
    petal: '#f08a24', heart: '#d96c1e', leaf: '#5da24a', blurb: 'Sweet roots, fluffy tops.',
  },
  {
    id: 'mist-lettuce', name: 'Mist Lettuce', seedCost: 2, sell: 6, growDays: 2,
    seasons: { spring: 1, summer: 0.5, autumn: 1.5, winter: 1.5 },
    petal: '#8fce7a', heart: '#5da24a', leaf: '#6faf4e', blurb: 'Crisp even under frost.',
  },
  {
    id: 'ember-tomato', name: 'Ember Tomato', seedCost: 6, sell: 18, growDays: 4,
    seasons: { spring: 1, summer: 1.5, autumn: 1.5, winter: 0.5 },
    petal: '#e4572e', heart: '#c93a1e', leaf: '#3f8f3a', blurb: 'Warm to the touch, even raw.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', seedCost: 8, sell: 24, growDays: 5,
    seasons: { spring: 0.5, summer: 1.5, autumn: 1, winter: 0.5 },
    petal: '#b8a7e6', heart: '#8f7cc9', leaf: '#4e9b47', blurb: 'Ripens pale as moonlight.',
  },
  {
    id: 'starberry', name: 'Starberry', seedCost: 10, sell: 30, growDays: 6,
    seasons: { spring: 1.5, summer: 1.5, autumn: 0.5, winter: 0.5 },
    petal: '#e75480', heart: '#c22e5e', leaf: '#3f8f3a', blurb: 'One berry, five points of light.',
  },
];

export const BED_COUNT = 12;
export const BED_COLS = 4;

export const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#d9c39a',
  text: '#3a2c1c',
  muted: '#8a7a5f',
  coin: '#f2c94c',
  water: '#4aa8e0',
  dry: '#c9a06a',
  button: '#5da24a',
  buttonText: '#ffffff',
  danger: '#c0392b',
  overlay: 'rgba(46, 34, 18, 0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best earnings total is kept between visits (this browser only). */
export const BEST_KEY = 'emberbrook-garden.best';
