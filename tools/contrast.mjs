// WCAG contrast check for the colors in assets/css/site.css. Usage: node tools/contrast.mjs
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../assets/css/site.css', import.meta.url), 'utf8');
const color = (name) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))[1];
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
let fail = 0;
for (const [a, b] of [['ink', 'bg'], ['ink', 'accent']]) {
  const r = ratio(color(a), color(b)); if (r < 4.5) fail++;
  console.log(`${r < 4.5 ? 'FAIL' : 'ok  '} ${a} on ${b} ${r.toFixed(2)} (min 4.5)`);
}
process.exit(fail ? 1 : 0);
