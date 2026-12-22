// Draws every icon from code, so they can be changed and rebuilt: node scripts/build-icons.mjs
import { Buffer } from 'node:buffer';

import sharp from 'sharp';

const INK = '#15224A';
const PAGE = '#F7FAFC';
const RULE = '#B4C7DB';
const PEN = '#B3142B';
const LIGHT_INK = '#EDF2FA';

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${body}</svg>`;

/** The present mark: a square-ended P that sits inside Android's icon safe zone. */
const mark = (color) =>
  `<path d="M418 742V306H556a126 126 0 0 1 0 252H418" fill="none" stroke="${color}" stroke-width="88"/>`;

/** A register page: blue ruling and the red margin. */
const page = `<rect width="1024" height="1024" fill="${PAGE}"/>
  <path d="M0 240H1024M0 512H1024M0 784H1024" stroke="${RULE}" stroke-width="14"/>
  <path d="M290 0V1024" stroke="${PEN}" stroke-width="18"/>`;

const files = {
  'icon.png': [page + mark(INK), 1024],
  'adaptive-background.png': [page, 1024],
  'adaptive-foreground.png': [mark(INK), 1024],
  'adaptive-monochrome.png': [mark('#FFFFFF'), 1024],
  'splash.png': [mark(INK), 512],
  'splash-dark.png': [mark(LIGHT_INK), 512],
  'notification.png': [mark('#FFFFFF'), 96],
};

await Promise.all(
  Object.entries(files).map(([name, [body, size]]) =>
    sharp(Buffer.from(svg(body)))
      .resize(size)
      .png()
      .toFile(`assets/${name}`),
  ),
);
