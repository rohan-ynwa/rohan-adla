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
  // Every absolute link to this site shares the canonical's origin, structured data included
  'index.html': (s) => s
    .replaceAll(new URL(s.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin, origin)
    .replace(/("alternateName": ")[^"]*(")/, (_, a, b) => a + new URL(origin).host + b)
    .replace(/(<a data-config="calendly" href=")[^"]*(")/g, (_, a, b) => a + cfg.calendlyUrl + b),
  'sitemap.xml': (s) => s.replace(/(<(?:image:)?loc>)([^<]+)(<\/(?:image:)?loc>)/g, (_, a, u, b) => a + reorigin(u) + b),
  'robots.txt': (s) => s.replace(/(Sitemap: )(\S+)/, (_, a, u) => a + reorigin(u)),
  'llms.txt': (s) => s.replace(/(Home: )(\S+)/, (_, a, u) => a + reorigin(u)),
};
for (const [file, fn] of Object.entries(edits)) {
  const p = path.join(root, file);
  const before = readFileSync(p, 'utf8');
  const after = fn(before);
  if (after !== before) { writeFileSync(p, after); console.log('updated', file); } else console.log('unchanged', file);
}
