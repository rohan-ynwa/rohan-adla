'use strict';
// Two things happen here: projects open in place, and two bands drift (cells under the opening, fish below the production work).

// ---- Projects
function setOpen(button, open) {
  button.setAttribute('aria-expanded', open);
  document.getElementById(button.getAttribute('aria-controls')).classList.toggle('is-open', open);
}
document.querySelectorAll('.toggle').forEach((button) => {
  button.addEventListener('click', () => setOpen(button, button.getAttribute('aria-expanded') !== 'true'));
});
// A link such as /#pwr-up arrives with that project open
function openFromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const button = id && document.getElementById(id)?.querySelector(':scope > h3 > .toggle');
  if (button) setOpen(button, true);
}
addEventListener('hashchange', openFromHash);
openFromHash();

// ---- Bands
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
let INK, PAPER, ACCENT;
// On a first visit Safari can run this before the stylesheet arrives, so colours are read when first needed
function coloursReady() {
  if (!INK) { INK = token('--ink'); PAPER = token('--bg'); ACCENT = token('--accent'); }
  return Boolean(INK);
}
const PHONE = 760;      // px, same breakpoint as the stylesheet
const SQUARES_FROM = 0.66; // past this share of the width, everything is drawn as squares
const SQUARE = 6;       // px

// Small seeded random numbers, so the opening looks the same on every visit
function random(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function drawCell(c, o, x, y, t, body, mark) {
  const R = o.size / 2, long = o.shape === 2;
  c.save(); c.translate(x, y); c.rotate(o.phase + t * .22); c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = i / 40 * Math.PI * 2;
    const wobble = 1 + .045 * Math.sin(a * 3 + o.seed + t * 1.1) + .03 * Math.sin(a * 5 - o.seed - t * .8);
    c.lineTo(Math.cos(a) * R * wobble * (long ? 1.16 : 1), Math.sin(a) * R * wobble * (long ? .84 : 1));
  }
  c.closePath(); c.fillStyle = body; c.fill();
  c.lineWidth = o.accent ? Math.max(3, R * .07) : 2; c.strokeStyle = mark; c.stroke();
  // nucleus: round, three-lobed, or off to one side
  c.fillStyle = mark;
  const lobe = (lx, ly, r) => { c.beginPath(); c.arc(lx * R, ly * R, r * R, 0, 7); c.fill(); };
  if (o.shape === 0) lobe(.1, -.06, .46);
  else if (long) lobe(-.22, 0, .36);
  else {
    lobe(-.3, -.14, .27); lobe(.1, -.32, .25); lobe(.32, .1, .27);
    c.lineWidth = R * .14; c.beginPath(); c.moveTo(-.3 * R, -.14 * R); c.lineTo(.1 * R, -.32 * R); c.lineTo(.32 * R, .1 * R); c.stroke();
  }
  c.restore();
}

function drawFish(c, o, x, y, t, body, mark) {
  const L = o.size; // u runs from the nose (0) to the tail (1.17)
  const half = (u) => .128 * Math.pow(Math.sin(Math.PI * Math.pow(u, .62) * .93 + .05), .85) + .012;
  const X = (u) => x + L / 2 - u * L;
  const Y = (u) => y + Math.sin(t * (o.speed / 14) + o.phase - u * 3.6) * .075 * u * u * L;
  c.lineJoin = 'round'; c.beginPath();
  for (const [from, to, height, side] of [[.42, .56, .06, -1], [.8, .86, .028, -1], [.5, .6, .05, 1], [.74, .84, .05, 1]]) {
    c.moveTo(X(from), Y(from) + side * half(from) * L * .96);
    c.lineTo(X(to + .02), Y(to) + side * (half(to) + height) * L);
    c.lineTo(X(to), Y(to) + side * half(to) * L * .96); c.closePath();
  }
  c.fillStyle = o.accent ? mark : body; c.fill();
  c.beginPath();
  for (let i = 0; i <= 22; i++) { const u = i / 22; c.lineTo(X(u), Y(u) - half(u) * L); }
  c.lineTo(X(1.17), Y(1.17) - .115 * L); c.lineTo(X(1.12), Y(1.12)); c.lineTo(X(1.17), Y(1.17) + .115 * L);
  for (let i = 22; i >= 0; i--) { const u = i / 22; c.lineTo(X(u), Y(u) + half(u) * L * .95); }
  c.closePath(); c.fillStyle = body; c.fill(); c.lineWidth = o.accent ? 3 : 2; c.strokeStyle = mark; c.stroke();
  c.beginPath(); c.arc(X(.085), Y(.085) - .02 * L, Math.max(1.6, L * .011), 0, 7); c.fillStyle = mark; c.fill();
}

// What is in a band. Each one gets its own size and speed, and one in four is blue
function makeFlock(isFish) {
  const rand = random(isFish ? 4 : 8);
  let items = [], made = 0, wait = 0, width = 0;
  function add(w, h, at) {
    const phone = innerWidth < PHONE;
    const size = isFish ? (phone ? 112 + rand() * 40 : .8 * (150 + rand() * 190)) : (phone ? .74 : 1) * (56 + rand() * 46);
    const pad = size * (isFish ? .23 : .63) + 6; // room for the tail, the wobble and the bobbing
    made++;
    items.push({
      x: at ?? -size, y: h > pad * 2 ? pad + rand() * (h - pad * 2) : h / 2, size,
      speed: (isFish ? 70 : 46) + rand() * 60, phase: rand() * 9, accent: made % 4 === 2,
      shape: Math.floor(rand() * 3), seed: rand() * 99,
    });
  }
  return {
    get items() { return items; },
    step(dt, w, h) {
      const count = innerWidth < PHONE ? (isFish ? 2 : 4) : (isFish ? 4 : 8);
      if (width !== w) { width = w; items = []; for (let i = 0; i < count; i++) add(w, h, w * (i + .5) / count); }
      if (!dt) return;
      wait -= dt;
      if (wait < 0) { add(w, h); wait = w / count / (isFish ? 100 : 76) * (.7 + rand() * .6); }
      for (const o of items) o.x += o.speed * dt;
      items = items.filter((o) => o.x < w + o.size);
    },
  };
}

function startBand(host) {
  const isFish = host.dataset.band === 'fish', draw = isFish ? drawFish : drawCell, flock = makeFlock(isFish);
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  const small = document.createElement('canvas'), s = small.getContext('2d', { willReadFrequently: true });
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', host.dataset.label); host.append(canvas);
  let W = 0, H = 0, t = STILL ? 6 : 0, last = 0, frame = 0;

  const drawAll = (ctx, accent, body, mark) => {
    for (const o of flock.items) if (o.accent === accent) draw(ctx, o, o.x, o.y + Math.sin(t * .8 + o.phase) * 5, t, body, mark);
  };
  // Draw small, then read it back as squares. Red marks the body and blue the details
  function drawSquares(accent, body, mark) {
    const nx = small.width = Math.ceil(W / SQUARE), ny = small.height = Math.ceil(H / SQUARE);
    s.setTransform(1 / SQUARE, 0, 0, 1 / SQUARE, 0, 0); drawAll(s, accent, '#f00', '#00f');
    const d = s.getImageData(0, 0, nx, ny).data;
    for (let j = 0; j < ny; j++) for (let i = Math.floor(W * SQUARES_FROM / SQUARE); i < nx; i++) {
      const k = (j * nx + i) * 4;
      if (d[k + 3] < 110) continue;
      const detail = d[k + 2] > d[k];
      if (detail && !mark) continue;
      const z = (SQUARE - 1.44) * Math.min(1, d[k + 3] / 225);
      c.fillStyle = detail ? mark : body;
      c.fillRect(i * SQUARE + (SQUARE - z) / 2, j * SQUARE + (SQUARE - z) / 2, z, z);
    }
  }
  function paint() {
    if (!W || !H || !coloursReady()) return;
    const cut = W * SQUARES_FROM;
    c.clearRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(0, 0, cut, H); c.clip();
    drawAll(c, false, INK, PAPER); drawAll(c, true, ACCENT, INK); c.restore();
    c.save(); c.beginPath(); c.rect(cut, 0, W - cut, H); c.clip();
    drawSquares(false, INK, null); drawSquares(true, ACCENT, INK); c.restore();
  }
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    flock.step(dt * .6, W, H); paint(); frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    W = host.clientWidth; H = host.clientHeight;
    canvas.width = W * ratio; canvas.height = H * ratio; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    c.setTransform(ratio, 0, 0, ratio, 0, 0); flock.step(0, W, H); paint();
  }).observe(host);
  if (STILL) return; // reduced motion keeps the first still, so there is nothing to pause
  // Runs only while the band is on screen and nobody has paused it
  let onScreen = false;
  const run = () => {
    cancelAnimationFrame(frame);
    if (onScreen && !paused) { last = performance.now(); frame = requestAnimationFrame(tick); }
  };
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }).observe(host);
  // Every band has a pause button, and any of them stops them all
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'pause'; host.append(button);
  const label = () => { button.setAttribute('aria-label', paused ? 'Play the moving drawings' : 'Pause the moving drawings'); button.classList.toggle('is-paused', paused); };
  button.addEventListener('click', () => { paused = !paused; bands.forEach((update) => update()); });
  bands.push(() => { label(); run(); }); label();
}
let paused = false;
const bands = [];
document.querySelectorAll('[data-band]').forEach(startBand);
