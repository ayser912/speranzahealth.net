/**
 * App icon, Android adaptive icon, splash image and notification icon, drawn from the logo mark
 * (public/brand/speranza-mark.svg, original colours). Run from mobile/: `npm run assets`.
 * Uses sharp from the gallery app (../gallery/node_modules), so the app itself does not depend on it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..');
const site = path.resolve(app, '..');
const sharp = createRequire(path.join(site, 'gallery/package.json'))('sharp');
const mark = fs.readFileSync(path.join(site, 'public/brand/speranza-mark.svg'), 'utf8');
const IVORY = '#F4F7F6';
const out = (f) => path.join(app, 'assets', f);

/** The mark as a PNG of `size` px, optionally in one colour (for monochrome and notification icons). */
async function markPng(size, mono) {
  const svg = mono ? mark.replace(/fill="#[0-9a-fA-F]{3,6}"/g, `fill="${mono}"`) : mark;
  return sharp(Buffer.from(svg), { density: 600 }).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
}
/** `inner` px mark centred on a `size` px canvas. */
async function canvas(size, inner, background, mono) {
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: await markPng(inner, mono), gravity: 'center' }])
    .png();
}
const clear = { r: 0, g: 0, b: 0, alpha: 0 };

await (await canvas(1024, 700, IVORY)).flatten({ background: IVORY }).toFile(out('icon.png'));
// Android adaptive icon: 108dp canvas, keep the mark inside the 66dp safe zone (~61%).
await (await canvas(1024, 600, clear)).toFile(out('android-icon-foreground.png'));
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: IVORY } }).png().toFile(out('android-icon-background.png'));
await (await canvas(1024, 600, clear, '#000000')).toFile(out('android-icon-monochrome.png'));
await (await canvas(1024, 1024, clear)).toFile(out('splash-icon.png'));
await (await canvas(96, 80, clear, '#FFFFFF')).toFile(out('notification-icon.png'));
await (await canvas(196, 180, clear)).toFile(out('favicon.png'));
console.log('assets written');
