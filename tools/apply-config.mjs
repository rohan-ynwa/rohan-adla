// Writes site.config.json into the static files. The ONE place to change the origin
// or the booking link is site.config.json; run `node tools/apply-config.mjs` after.
// Idempotent: it rewrites whatever origin is there now, keeping each URL's path.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const origin = new URL(cfg.origin).origin;
const reorigin = (u) => { const x = new URL(u); return origin + x.pathname + x.search + x.hash; };

const edits = {
  'index.html': (s) => s
    .replace(/(<link rel="canonical" href=")([^"]+)(")/, (_, a, u, b) => a + reorigin(u) + b)
    .replace(/(<meta (?:property|name)="(?:og:url|og:image|twitter:image)" content=")([^"]+)(")/g, (_, a, u, b) => a + reorigin(u) + b)
    .replace(/("url": ")([^"]+)(")/, (_, a, u, b) => a + reorigin(u) + b)
    .replace(/("image": ")([^"]+)(")/, (_, a, u, b) => a + reorigin(u) + b)
    .replace(/(<a data-config="calendly" href=")[^"]*(")/g, (_, a, b) => a + cfg.calendlyUrl + b),
  'sitemap.xml': (s) => s.replace(/(<loc>)([^<]+)(<\/loc>)/g, (_, a, u, b) => a + reorigin(u) + b),
  'robots.txt': (s) => s.replace(/(Sitemap: )(\S+)/, (_, a, u) => a + reorigin(u)),
  'llms.txt': (s) => s.replace(/(Home: )(\S+)/, (_, a, u) => a + reorigin(u)),
};
for (const [file, fn] of Object.entries(edits)) {
  const p = path.join(root, file);
  const before = readFileSync(p, 'utf8');
  const after = fn(before);
  if (after !== before) { writeFileSync(p, after); console.log('updated', file); } else console.log('unchanged', file);
}
