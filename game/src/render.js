// Gobble Escape — pixel-art renderer. The same world, the same rules,
// but everything the player sees is drawn from small pixel grids: each
// sprite is an array of strings, one character per palette colour, blown
// up with smoothing off so every pixel stays crisp. Text is a 5x7 bitmap
// font drawn the same way. No images, no network fonts, no libraries.
import { FARMER, GOAL_DISTANCE, GROUND_Y, METRES_PER_PIXEL, STAGES, TURKEY, VIEW } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_OVEN, KIND_PUDDLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** One grid cell on screen, in pixels. Everything snaps to this. */
const PX = 4;

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Turn a string grid into a tiny offscreen canvas: one canvas pixel per
 * grid cell. Ragged rows are padded with transparent cells, so a grid
 * never has to be counted exactly.
 */
function makeSprite(rows, palette) {
  const width = Math.max(...rows.map((row) => row.length));
  const canvas = makeCanvas(width, rows.length);
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = palette[row[x]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  return { canvas, width, height: rows.length };
}

/** Blit a sprite at screen pixels, snapped to the pixel grid. */
function drawSprite(ctx, sprite, x, y, scale = PX) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    sprite.canvas,
    Math.round(x / scale) * scale,
    Math.round(y / scale) * scale,
    sprite.width * scale,
    sprite.height * scale,
  );
}

/**
 * 5x7 bitmap font. Each glyph is 7 rows; each row is 5 bits, the
 * leftmost column in the highest bit (0x10). Uppercase only — the game
 * shouts all its text anyway.
 */
const FONT = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  ',': [0x00, 0x00, 0x00, 0x00, 0x0c, 0x04, 0x08],
  ':': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  ';': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x04, 0x08],
  '-': [0x00, 0x00, 0x00, 0x0e, 0x00, 0x00, 0x00],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
  '•': [0x00, 0x04, 0x0e, 0x0e, 0x04, 0x00, 0x00],
  '+': [0x00, 0x04, 0x04, 0x1f, 0x04, 0x04, 0x00],
  '=': [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  '←': [0x04, 0x08, 0x1f, 0x08, 0x04, 0x00, 0x00],
  '→': [0x04, 0x02, 0x1f, 0x02, 0x04, 0x00, 0x00],
  '↓': [0x04, 0x04, 0x04, 0x04, 0x04, 0x0e, 0x04],
  '↑': [0x04, 0x0e, 0x04, 0x04, 0x04, 0x04, 0x00],
};

function pixelTextWidth(text, scale) {
  return text.length * 6 * scale - scale;
}

/**
 * Draw text in the bitmap font. `x, y` is the top edge; `align` is
 * left, center or right. A one-pixel (one `scale`) dark copy underneath
 * keeps it readable over the bright sky.
 */
function drawPixelText(ctx, text, x, y, scale, color, align = 'left', shadow = null) {
  const upper = String(text).toUpperCase();
  let startX = x;
  if (align === 'center') startX = x - pixelTextWidth(upper, scale) / 2;
  if (align === 'right') startX = x - pixelTextWidth(upper, scale);
  const draw = (offsetX, offsetY, fill) => {
    ctx.fillStyle = fill;
    let cursorX = startX + offsetX;
    for (const ch of upper) {
      const glyph = FONT[ch] ?? FONT[' '];
      for (let row = 0; row < 7; row += 1) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col += 1) {
          if (bits & (0x10 >> col)) {
            ctx.fillRect(cursorX + col * scale, y + offsetY + row * scale, scale, scale);
          }
        }
      }
      cursorX += 6 * scale;
    }
  };
  if (shadow) draw(scale, scale, shadow);
  draw(0, 0, color);
}

// --- Sprite palettes -------------------------------------------------------

const TURKEY_PALETTE = {
  T: '#5d3a1a', // tail, dark brown
  G: '#e8a33d', // tail tip, gold
  B: '#8d5524', // body, brown
  W: '#6f3f16', // wing, darker brown
  H: '#f4e3c2', // head, cream
  K: '#e07b39', // beak, orange
  R: '#c0392b', // wattle, red
  E: '#1d1d1d', // eye
  L: '#e07b39', // legs, orange
};

// The turkey, facing right: tail fan on the left, head high on the right.
// Two frames differ only in the legs, so the run reads as a waddle.
const TURKEY_A = makeSprite([
  '..GG..............',
  '.GGTTGG....HHH....',
  '.GTTTTG....HHHH...',
  'GTTTTTG...HEHHKK..',
  'GTTTTTTG..HHHHK...',
  '.GTTTTTG...HHR....',
  '..TTTTTG...BB.....',
  '..BBBBBB...BB.....',
  '.BBBBBBBBB.BB.....',
  '.BBBBWWBBBBBBB....',
  '.BBBBWWBBBBBBBB...',
  '.BBBBBBBBBBBBBB...',
  '..BBBBBBBBBBBB....',
  '..BBBBBBBBBB......',
  '...BBBBBBBB.......',
  '....L....L........',
], TURKEY_PALETTE);

const TURKEY_B = makeSprite([
  '..GG..............',
  '.GGTTGG....HHH....',
  '.GTTTTG....HHHH...',
  'GTTTTTG...HEHHKK..',
  'GTTTTTTG..HHHHK...',
  '.GTTTTTG...HHR....',
  '..TTTTTG...BB.....',
  '..BBBBBB...BB.....',
  '.BBBBBBBBB.BB.....',
  '.BBBBWWBBBBBBB....',
  '.BBBBWWBBBBBBBB...',
  '.BBBBBBBBBBBBBB...',
  '..BBBBBBBBBBBB....',
  '..BBBBBBBBBB......',
  '...BBBBBBBB.......',
  '.....L...L........',
], TURKEY_PALETTE);

// Sliding: low and long, head stretched forward, tail kicked up behind.
const TURKEY_SLIDE = makeSprite([
  '....................',
  '............HHH.....',
  '.BBBBBBBBBBHHHHK....',
  'BBBBBBBBBBBBHHHK....',
  'BBBBBBBBBBBBBHHR....',
  '.BBBBBBBBBBBBBB.....',
  '..BBBBBBBBBB........',
  '...TTTT.............',
  '....L...............',
], TURKEY_PALETTE);

const FARMER_PALETTE = {
  H: '#7a4a21', // hat, brown
  S: '#f0c8a0', // skin
  M: '#5d3a1a', // moustache
  R: '#c0392b', // shirt, red
  B: '#2e5fa3', // overalls, blue
};

// The farmer, facing right: hat, moustache, red shirt, blue overalls,
// one arm reaching for the turkey, the other cocked back to throw.
const FARMER_A = makeSprite([
  '.......HHHHHH.......',
  '.......HHHHHH.......',
  '......HHHHHHHH......',
  '..HHHHHHHHHHHHHH....',
  '......SSSSSS........',
  '......SSSSSS........',
  '......SSMMSS........',
  '......SSSSSS........',
  '.......RRRR.........',
  '.....RRRRRRRR.......',
  'RR..RRRRRRRRRRRRRS..',
  'RRR.RRRRRRRRRRRRS...',
  '....RRRRRRRRRR......',
  '....BBBBBBBBBB......',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '....BBBB.BBBB.......',
  '....BBBB.BBBB.......',
  '....BBBB.BBBB.......',
  '....BBBB.BBBB.......',
  '....BBBB.BBBB.......',
  '....BBBB.BBBB.......',
  '....BBBB.BBBB.......',
  '...BBBBB.BBBBB......',
], FARMER_PALETTE);

const FARMER_B = makeSprite([
  '.......HHHHHH.......',
  '.......HHHHHH.......',
  '......HHHHHHHH......',
  '..HHHHHHHHHHHHHH....',
  '......SSSSSS........',
  '......SSSSSS........',
  '......SSMMSS........',
  '......SSSSSS........',
  '.......RRRR.........',
  '.....RRRRRRRR.......',
  'RR..RRRRRRRRRRRRRS..',
  'RRR.RRRRRRRRRRRRS...',
  '....RRRRRRRRRR......',
  '....BBBBBBBBBB......',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBBBBBBBBBB.....',
  '...BBBB..BBBB.......',
  '...BBBB..BBBB.......',
  '...BBBB..BBBB.......',
  '...BBBB..BBBB.......',
  '...BBBB..BBBB.......',
  '...BBBB..BBBB.......',
  '...BBBB..BBBB.......',
  '..BBBBB..BBBBB......',
], FARMER_PALETTE);

// A carving knife, blade left, handle right; the world spins it.
const KNIFE = makeSprite([
  '....SSSSSS',
  'SSSSSSSSHH',
  '....SSSSSS',
], { S: '#dfe6ea', H: '#4a2c14' });

// A corn cob: golden kernels, green husk leaves at the base.
const CORN_ROWS = [
  '...YYY...',
  '..YYYYY..',
  '..YYWYY..',
  '..YYYYY..',
  '..YYYYY..',
  '..YYYYY..',
  '...YYY...',
  '....G....',
  '...GGG...',
];
const CORN = makeSprite(CORN_ROWS, { Y: '#f7d154', W: '#ffedb0', G: '#4e9b47' });
const CORN_GOLDEN = makeSprite(CORN_ROWS, { Y: '#ffd700', W: '#ffffff', G: '#7ed957' });

// A fence: posts with two rails.
const FENCE = makeSprite([
  'P..P..P..P',
  'P..P..P..P',
  'RRRRRRRRRRRR',
  'RRRRRRRRRRRR',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'RRRRRRRRRRRR',
  'RRRRRRRRRRRR',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
  'P..P..P..P',
], { P: '#7b5233', R: '#9c6b3f' });

// A hay bale: a golden dome with darker straw strokes.
const HAY = makeSprite([
  '.......HHHHHHH.......',
  '.....HHHHHHHHHHH.....',
  '....HHHHHHHHHHHHH....',
  '...HHHHHHHHHHHHHHH...',
  '..HHHHHHHHHHHHHHHHH..',
  '..HHHhHHHHHHHHHHhHH..',
  '..HHhHHHHHHHHHHHhHH..',
  '..HHHHHHHHHHHHHHHHH..',
  '..HHhHHHHHHHhHHHHHH..',
  '..HHHHHHHHHHHHHHHHH..',
  '..HHhHHHHHHHHHHhHHH..',
  '..HHHHHHHHHHHHHHHHH..',
  '.HHHHHHHHHHHHHHHHHHH.',
  '.HHHHHHHHHHHHHHHHHHH.',
  '.HHHHHHHHHHHHHHHHHHH.',
  'HHHHHHHHHHHHHHHHHHHHH',
], { H: '#d9a441', h: '#b57e1e' });

// The oven: brick body, dark door, chimney; the flame is drawn above it
// separately so it can flicker.
const OVEN = makeSprite([
  '......................CCCC..',
  '......................CCCC..',
  'BBBBBBBBBBBBBBBBBBBBBBBBCCCC..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBbBBBBBbBBBBBbBBBBBbBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBbBBBBBbBBBBBbBBBBBbBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBbBBBBBbBBBBBbBBBBBbBBBB..',
  'BBBBBBBBBBBBBBBBBBBBBBBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
  'BBBBBBBBBBDDDDDDDDDDDBBBBBB..',
], { B: '#9c4a2f', b: '#7c3620', C: '#6b6b6b', D: '#2b1a12' });

// The oven's flame, two frames so it flickers.
const FLAME_A = makeSprite([
  '...OO...',
  '..OOOO..',
  '..OYYO..',
  '..OYYO..',
  '.OYYYYO.',
  '.OYRRYO.',
  '.OYYYYO.',
  '..OOOO..',
], { O: '#ff9f1c', Y: '#ffd94d', R: '#ff6b35' });
const FLAME_B = makeSprite([
  '...OO...',
  '...OO...',
  '..OYYO..',
  '.OYYYYO.',
  '.OYRRYO.',
  '..YYYY..',
  '..OYYO..',
  '...OO...',
], { O: '#ff9f1c', Y: '#ffd94d', R: '#ff6b35' });

// A mud puddle: a flat blue slab with a pale streak.
const PUDDLE = makeSprite([
  '.....WWWWWWWWWWWWWWWWWWWW.......',
  '..WWWWWWWWWWWWWWWWWWWWWWWWWW....',
  '.WWWWWWWWWWLLLLLWWWWWWWWWWWWWW..',
  '..WWWWWWWWWWWWWWWWWWWWWWWWWW....',
], { W: '#5d8fb5', L: '#a8c8dd' });

// The old red barn that scrolls past behind the run.
const BARN = makeSprite([
  '..................RR..................',
  '.................RRRR.................',
  '................RRRRRR................',
  '...............RRRRRRRR...............',
  '..............RRRRRRRRRR..............',
  '.............RRRRRRRRRRRR.............',
  '............RRRRRRRRRRRRRR............',
  '...........RRRRRRRRRRRRRRRR...........',
  '..........RRRRRRRRRRRRRRRRRR..........',
  '.........RRRRRRRRRRRRRRRRRRRR.........',
  '........RRRRRRRRRRRRRRRRRRRRRR........',
  '.......RRRRRRRRRRRRRRRRRRRRRRRR.......',
  '......RRRRRRRRRRRRRRRRRRRRRRRRRR......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBBBBBBBBBBBBBBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
  '......BBBBBBBBBDDDDDDDD.BBBBBB......',
], { R: '#7b241c', B: '#a93226', D: '#f4e3c2' });

// A pine: stepped triangle over a trunk.
const TREE = makeSprite([
  '........T........',
  '.......TTT.......',
  '.......TTT.......',
  '......TTTTT......',
  '......TTTTT......',
  '.....TTTTTTT.....',
  '.....TTTTTTT.....',
  '....TTTTTTTTT....',
  '....TTTTTTTTT....',
  '...TTTTTTTTTTT...',
  '...TTTTTTTTTTT...',
  '..TTTTTTTTTTTTT..',
  '..TTTTTTTTTTTTT..',
  '.TTTTTTTTTTTTTTT.',
  '.TTTTTTTTTTTTTTT.',
  'TTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTT',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
  '.......KKK.......',
], { T: '#3e6b34', K: '#5b4630' });

// A puffy cloud, drawn twice where the old game drew two ellipses.
const CLOUD = makeSprite([
  '........CCCC........',
  '......CCCCCCCC......',
  '.....CCCCCCCCCC.....',
  '....CCCCCCCCCCCC....',
  '...CCCCCCCCCCCCCC...',
  '..CCCCCCCCCCCCCCCC..',
  '..CCCCCCCCCCCCCCCC..',
  '...CCCCCCCCCCCCCC...',
], { C: 'rgba(255,255,255,0.85)' });

// A blocky sun.
const SUN = makeSprite([
  '.........SSSSSS.........',
  '.......SSSSSSSSSS.......',
  '......SSSSSSSSSSSS......',
  '.....SSSSSSSSSSSSSS.....',
  '....SSSSSSSSSSSSSSSS....',
  '....SSSSSSSSSSSSSSSS....',
  '...SSSSSSSSSSSSSSSSSS...',
  '...SSSSSSSSSSSSSSSSSS...',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '..SSSSSSSSSSSSSSSSSSSS..',
  '...SSSSSSSSSSSSSSSSSS...',
  '...SSSSSSSSSSSSSSSSSS...',
  '....SSSSSSSSSSSSSSSS....',
  '....SSSSSSSSSSSSSSSS....',
  '.....SSSSSSSSSSSSSS.....',
  '......SSSSSSSSSSSS......',
  '.......SSSSSSSSSS.......',
  '.........SSSSSS.........',
], { S: '#fff3c4' });

// A pixel heart for the HUD lives.
const HEART = makeSprite([
  '.HH..HH.',
  'HHHHHHHH',
  'HHHHHHHH',
  'HHHHHHHH',
  '.HHHHHH.',
  '..HHHH..',
  '...HH...',
], { H: '#e63946' });
const HEART_EMPTY = makeSprite([
  '.HH..HH.',
  'HHHHHHHH',
  'HHHHHHHH',
  'HHHHHHHH',
  '.HHHHHH.',
  '..HHHH..',
  '...HH...',
], { H: 'rgba(255,255,255,0.25)' });

// A grass tuft for the scrolling ground.
const GRASS = makeSprite([
  'G.G',
  'GGG',
  'GGG',
  '.G.',
], { G: '#4e9b47' });

// A forest-gate pillar, built in code: a light cap over dark posts.
const GATE_PILLAR = (() => {
  const rows = ['LLLLLLL', 'LLLLLLL'];
  for (let i = 0; i < 63; i += 1) rows.push('GGGGGGG');
  return makeSprite(rows, { L: '#3e6b34', G: '#2e4a26' });
})();

function hexToRgb(hex) {
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
}

function lerpColor(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}

/** Snap a scroll distance to the pixel grid, so motion steps chunkily. */
function scrollSnap(value) {
  return Math.floor(value / PX) * PX;
}

function drawTurkey(ctx, x, y, time, sliding, running) {
  if (sliding) {
    drawSprite(ctx, TURKEY_SLIDE, x - 3, GROUND_Y - 36);
    return;
  }
  const frame = running && Math.floor(time * 7) % 2 === 1 ? TURKEY_B : TURKEY_A;
  const bob = running && Math.abs(Math.sin(time * 14)) > 0.5 ? PX : 0;
  drawSprite(ctx, frame, x - 3, y - 64 - bob);
}

function drawFarmer(ctx, x, y, time, running) {
  const frame = running && Math.floor(time * 5.5) % 2 === 1 ? FARMER_B : FARMER_A;
  drawSprite(ctx, frame, x - 1, y - 112);
}

function drawKnife(ctx, knife) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(knife.x, knife.y);
  ctx.rotate(knife.angle);
  ctx.drawImage(KNIFE.canvas, -20, -6, KNIFE.width * PX, KNIFE.height * PX);
  ctx.restore();
}

function drawCorn(ctx, corn) {
  const y = corn.y + Math.round(Math.sin(corn.bob)) * PX;
  drawSprite(ctx, corn.kind === KIND_GOLDEN ? CORN_GOLDEN : CORN, corn.x - 1, y - 1);
}

function drawObstacle(ctx, obstacle, time) {
  const { kind, x, y } = obstacle;
  if (kind === KIND_FENCE) {
    drawSprite(ctx, FENCE, x - 1, y - 1);
  } else if (kind === KIND_HAY) {
    drawSprite(ctx, HAY, x, y);
  } else if (kind === KIND_OVEN) {
    drawSprite(ctx, OVEN, x - 1, y);
    const flame = Math.floor(time * 6 + obstacle.seed * 9) % 2 === 0 ? FLAME_A : FLAME_B;
    drawSprite(ctx, flame, x + 46, y - 32);
  } else if (kind === KIND_PUDDLE) {
    drawSprite(ctx, PUDDLE, x, y - 1);
  }
}

function drawBackground(ctx, world, time) {
  const stage = world.stage;
  // Banded retro sky: 12 flat bands from the stage's top colour to its
  // bottom colour, no smooth gradient anywhere.
  const bands = 12;
  for (let band = 0; band < bands; band += 1) {
    ctx.fillStyle = lerpColor(stage.skyTop, stage.skyBottom, (band + 0.5) / bands);
    ctx.fillRect(0, band * 50, VIEW.width, 50);
  }
  // Sun and drifting clouds.
  drawSprite(ctx, SUN, 1080 - 52, 110 - 52);
  const scroll = scrollSnap(world.distance / METRES_PER_PIXEL);
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 - scroll * 0.12) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 42;
    drawSprite(ctx, CLOUD, cx - 48, cy - 16);
    drawSprite(ctx, CLOUD, cx + 20, cy + 8, 3);
  }
  // Rolling hills, sampled from the same two quadratic curves as the
  // flat version but filled in 8-pixel stepped columns.
  const hillAt = (cx) => {
    if (cx < 640) {
      const t = cx / 640;
      return (1 - t) * (1 - t) * 600 + 2 * (1 - t) * t * 470 + t * t * 560;
    }
    const t = (cx - 640) / 640;
    return (1 - t) * (1 - t) * 560 + 2 * (1 - t) * t * 490 + t * t * 570;
  };
  ctx.fillStyle = stage.hill;
  for (let cx = 0; cx < VIEW.width; cx += 8) {
    const top = Math.round(hillAt(cx + 4) / PX) * PX;
    ctx.fillRect(cx, top, 8, GROUND_Y - top);
  }
  // The old red barn, drifting past slower than the world.
  const barnX = 980 - ((scroll * 0.25) % 1600);
  drawSprite(ctx, BARN, barnX, GROUND_Y - 152);
  // Pine trees marching past.
  for (let i = 0; i < 6; i += 1) {
    const tx = ((i * 260 - scroll * 0.5) % 1560 + 1560) % 1560 - 140;
    drawSprite(ctx, TREE, tx, GROUND_Y - 120);
  }
  // Ground, with a dark top edge and speckles that scroll with the world.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let col = 0; col < 54; col += 1) {
    const wx = ((col * 53 - scroll) % 1320 + 1320) % 1320 - 20;
    const wy = GROUND_Y + 20 + ((col * 37) % 84);
    ctx.fillRect(wx, wy, PX, PX);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let col = 0; col < 30; col += 1) {
    const wx = ((col * 89 - scroll) % 1320 + 1320) % 1320 - 20;
    const wy = GROUND_Y + 12 + ((col * 53) % 92);
    ctx.fillRect(wx, wy, PX, PX);
  }
  // Fence posts and grass tufts scrolling by.
  for (let i = 0; i < 10; i += 1) {
    const fx = ((i * 150 - scroll) % 1500 + 1500) % 1500 - 75;
    ctx.fillStyle = '#7b5233';
    ctx.fillRect(fx, GROUND_Y - 44, 12, 44);
    ctx.fillStyle = '#9c6b3f';
    ctx.fillRect(fx, GROUND_Y - 44, 12, PX);
  }
  for (let i = 0; i < 14; i += 1) {
    const gx = ((i * 97 - scroll) % 1450 + 1450) % 1450 - 85;
    drawSprite(ctx, GRASS, gx, GROUND_Y + 18);
  }
  // The forest gate, looming as the turkey nears freedom.
  const remaining = GOAL_DISTANCE - world.distance;
  if (remaining < 160) {
    const gateX = TURKEY.x + remaining / METRES_PER_PIXEL;
    drawSprite(ctx, GATE_PILLAR, gateX - 14, GROUND_Y - 260);
    drawSprite(ctx, GATE_PILLAR, gateX + 130, GROUND_Y - 260);
    // Stepped solid dome between the pillars.
    ctx.fillStyle = '#3e6b34';
    for (let dx = -84; dx <= 84; dx += PX) {
      const dy = Math.sqrt(86 * 86 - dx * dx);
      const top = Math.round((GROUND_Y - 262 - dy) / PX) * PX;
      ctx.fillRect(gateX + 72 + dx, top, PX, GROUND_Y - 262 - top);
    }
    drawPixelText(ctx, 'FREEDOM', gateX + 72, GROUND_Y - 200, 3, '#f4e3c2', 'center', 'rgba(0,0,0,0.5)');
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  ctx.fillRect(16, 14, 1248, 64);
  for (let i = 0; i < 3; i += 1) {
    drawSprite(ctx, i < world.lives ? HEART : HEART_EMPTY, 44 + i * 40, 32);
  }
  drawPixelText(ctx, `SCORE ${world.score}`, 170, 26, 4, '#ffffff', 'left', 'rgba(0,0,0,0.5)');
  drawPixelText(ctx, world.stage.name, 470, 34, 2, '#ffd97a', 'left', 'rgba(0,0,0,0.5)');
  // Distance bar to the forest gate, filled in whole 4-pixel blocks.
  const barX = 700;
  const barWidth = 420;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(barX, 30, barWidth, 16);
  const progress = Math.min(1, world.distance / GOAL_DISTANCE);
  ctx.fillStyle = '#7fd069';
  ctx.fillRect(barX, 30, Math.floor((barWidth * progress) / PX) * PX, 16);
  drawPixelText(ctx, `${Math.floor(world.distance)} / ${GOAL_DISTANCE} M`, barX, 52, 3, '#ffffff', 'left', 'rgba(0,0,0,0.5)');
  drawPixelText(ctx, `GAP ${Math.round(world.gap)}`, 1248, 26, 4, '#ffffff', 'right', 'rgba(0,0,0,0.5)');
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(30,16,4,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPixelText(ctx, 'GOBBLE ESCAPE', VIEW.width / 2, 120, 12, '#ffe9b0', 'center', 'rgba(60,30,0,0.8)');
  drawPixelText(ctx, 'A THANKSGIVING GETAWAY', VIEW.width / 2, 232, 4, '#ffffff', 'center', 'rgba(60,30,0,0.8)');
  drawPixelText(ctx, 'THE FARMER WANTS YOU FOR DINNER. RUN 1000 M TO THE FOREST GATE!', VIEW.width / 2, 292, 3, '#ffe9b0', 'center', 'rgba(60,30,0,0.8)');
  drawPixelText(ctx, '← → RUN • SPACE / CLICK JUMP (TWICE TO FLAP) • ↓ SLIDE UNDER KNIVES', VIEW.width / 2, 332, 3, '#ffffff', 'center', 'rgba(60,30,0,0.8)');
  drawPixelText(ctx, 'EAT CORN TO PULL AHEAD. DODGE FENCES, HAY, MUD AND THE OVEN.', VIEW.width / 2, 368, 3, '#ffffff', 'center', 'rgba(60,30,0,0.8)');
  const blink = Math.floor(world.time * 2) % 2 === 0;
  drawPixelText(ctx, 'PRESS ENTER OR CLICK TO RUN', VIEW.width / 2, 420, 4, blink ? '#ffd97a' : '#ffffff', 'center', 'rgba(60,30,0,0.8)');
  if (best > 0) {
    drawPixelText(ctx, `BEST SCORE: ${best}`, VIEW.width / 2, 480, 3, '#ffffff', 'center', 'rgba(60,30,0,0.8)');
  }
}

function drawEnd(ctx, world, best) {
  ctx.fillStyle = world.won ? 'rgba(20,60,20,0.5)' : 'rgba(60,10,10,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPixelText(
    ctx,
    world.won ? 'ESCAPED!' : 'CAUGHT!',
    VIEW.width / 2, 150, 12,
    world.won ? '#b6f09a' : '#ffb3a7',
    'center', 'rgba(0,0,0,0.6)',
  );
  drawPixelText(
    ctx,
    world.won
      ? 'YOU REACHED THE FOREST GATE - NO THANKSGIVING DINNER TODAY!'
      : 'THE FARMER GOT HIS THANKSGIVING DINNER... THIS TIME.',
    VIEW.width / 2, 270, 3, '#ffffff', 'center', 'rgba(0,0,0,0.6)',
  );
  drawPixelText(ctx, `SCORE ${world.score} • DISTANCE ${Math.floor(world.distance)} M`, VIEW.width / 2, 330, 4, '#ffffff', 'center', 'rgba(0,0,0,0.6)');
  if (world.score >= best && world.score > 0) {
    drawPixelText(ctx, 'NEW BEST SCORE!', VIEW.width / 2, 386, 4, '#ffd97a', 'center', 'rgba(0,0,0,0.6)');
  }
  drawPixelText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW.width / 2, 440, 4, '#ffffff', 'center', 'rgba(0,0,0,0.6)');
}

/** Draw one frame of the game. `screen` is title, play or over. */
export function drawGame(ctx, world, screen, best, paused) {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (world.shake > 0) {
    const magnitude = world.shake * 14;
    ctx.translate(
      Math.round(((Math.random() - 0.5) * magnitude) / PX) * PX,
      Math.round(((Math.random() - 0.5) * magnitude) / PX) * PX,
    );
  }
  drawBackground(ctx, world, world.time);
  for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle, world.time);
  for (const corn of world.corns) {
    if (!corn.taken) drawCorn(ctx, corn, world.time);
  }
  for (const knife of world.knives) drawKnife(ctx, knife);
  // The farmer, then the turkey (blinking while invulnerable).
  drawFarmer(ctx, world.farmerX, GROUND_Y, world.time, screen === SCREEN_PLAY);
  const turkey = world.turkey;
  // The turkey blinks while invulnerable mid-run; on the end screen it is
  // always drawn, so the final frame shows the caught bird.
  if (screen !== SCREEN_PLAY || turkey.invulnerable <= 0 || Math.floor(world.time * 12) % 2 === 0) {
    const running = screen === SCREEN_PLAY && turkey.onGround;
    drawTurkey(ctx, TURKEY.x, GROUND_Y, world.time, turkey.sliding, running);
  }
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.color;
    const size = Math.max(PX, Math.round(particle.size / PX) * PX);
    ctx.fillRect(
      Math.round(particle.x / PX) * PX,
      Math.round(particle.y / PX) * PX,
      size,
      size,
    );
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (screen === SCREEN_PLAY || screen === SCREEN_OVER) drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, best);
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawPixelText(ctx, 'PAUSED - PRESS P TO RESUME', VIEW.width / 2, VIEW.height / 2 - 20, 6, '#ffffff', 'center', 'rgba(0,0,0,0.6)');
  }
}
