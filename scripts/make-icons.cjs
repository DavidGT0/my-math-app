// Draws the app icon / splash as SVG and rasterizes with sharp. Usage: node scripts/make-icons.cjs . [feature]  (then: npx capacitor-assets generate --android)
const path = require('path');
const root = process.argv[2];
const sharp = require(path.join(root, 'node_modules', 'sharp'));
const fs = require('fs');
const out = path.join(root, 'assets');
fs.mkdirSync(out, { recursive: true });

const INK = '#2f2f2f';
const bg = (w, h) => `
  <defs><pattern id="dots" width="${w/12}" height="${w/12}" patternUnits="userSpaceOnUse">
    <circle cx="${w/48}" cy="${w/48}" r="${w/96}" fill="#fff"/>
    <circle cx="${w/16}" cy="${w/16}" r="${w/96}" fill="#fff"/></pattern></defs>
  <rect width="${w}" height="${h}" fill="#a8edea"/><rect width="${w}" height="${h}" fill="url(#dots)"/>`;

// One tile with an operator drawn from shapes (no font dependency).
function tile(x, y, s, color, op) {
  const b = s * 0.07, sh = s * 0.07, r = s * 0.22, cx = x + s / 2, cy = y + s / 2;
  const L = s * 0.52, T = s * 0.13; // stroke length / thickness
  const bar = (w, h, rot = 0) =>
    `<rect x="${cx - w/2}" y="${cy - h/2}" width="${w}" height="${h}" rx="${T/2}" fill="${INK}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  let sym = '';
  if (op === '+') sym = bar(L, T) + bar(T, L);
  if (op === '-') sym = bar(L, T);
  if (op === 'x') sym = bar(L, T, 45) + bar(L, T, -45);
  if (op === '/') sym = bar(L, T) +
    `<circle cx="${cx}" cy="${cy - s*0.19}" r="${T*0.75}" fill="${INK}"/><circle cx="${cx}" cy="${cy + s*0.19}" r="${T*0.75}" fill="${INK}"/>`;
  return `<rect x="${x + sh}" y="${y + sh}" width="${s}" height="${s}" rx="${r}" fill="${INK}"/>
    <rect x="${x + b/2}" y="${y + b/2}" width="${s - b}" height="${s - b}" rx="${r}" fill="${color}" stroke="${INK}" stroke-width="${b}"/>${sym}`;
}
// 2x2 grid of width g centered in a WxH canvas
function grid(W, H, g) {
  const gap = g * 0.1, s = (g - gap) / 2, x0 = (W - g) / 2, y0 = (H - g) / 2;
  return tile(x0, y0, s, '#ff6b6b', '+') + tile(x0 + s + gap, y0, s, '#4ecdc4', '-') +
         tile(x0, y0 + s + gap, s, '#ffe66d', 'x') + tile(x0 + s + gap, y0 + s + gap, s, '#ffffff', '/');
}
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const png = (name, w, h, body) => sharp(svg(w, h, body)).png().toFile(path.join(out, name));

(async () => {
  await png('icon-background.png', 1024, 1024, bg(1024, 1024));
  await png('icon-foreground.png', 1024, 1024, grid(1024, 1024, 430)); // inside adaptive-icon safe zone
  await png('icon-only.png', 1024, 1024, bg(1024, 1024) + grid(1024, 1024, 640));
  await png('splash.png', 2732, 2732, bg(2732, 2732) + grid(2732, 2732, 700));
  await png('splash-dark.png', 2732, 2732, bg(2732, 2732) + grid(2732, 2732, 700));
  await sharp(path.join(out, 'icon-only.png')).resize(512, 512).png().toFile(path.join(root, 'store', 'play-icon-512.png'));
  console.log('done');
})();

// Feature graphic for the Play listing: 1024x500, four tiles in a row.
if (process.argv[3] === 'feature') (async () => {
  const W = 1024, H = 500, s = 170, gap = 40, x0 = (W - (4 * s + 3 * gap)) / 2, y = (H - s) / 2;
  const row = [['#ff6b6b', '+'], ['#4ecdc4', '-'], ['#ffe66d', 'x'], ['#ffffff', '/']]
    .map(([c, op], i) => tile(x0 + i * (s + gap), y, s, c, op)).join('');
  await sharp(svg(W, H, bg(W, H) + row)).png()
    .toFile(path.join(root, 'store', 'feature-graphic-1024x500.png'));
  console.log('feature done');
})();
