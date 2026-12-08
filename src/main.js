import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { createSequence } from './sequence.js';
import { FILM } from './film.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
if (import.meta.env.DEV) Object.assign(window, { __gsap: gsap, __st: ScrollTrigger });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BASE = import.meta.env.BASE_URL;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* smooth scroll */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  if (import.meta.env.DEV) window.__lenis = lenis;
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  const el = $(id); if (!el) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(el, { duration: 1.6 }) : el.scrollIntoView();
}));

/* 01 the rise: drone film frames scrubbed by scroll */
const film = createSequence($('#film'), {
  base: `${BASE}frames/rise/rise_`, count: FILM.count,
  onFirst: () => $('#film-poster').classList.add('is-gone'),
});
film.set(0);

/* loader: wait for the first film frame (or 2.5 s at most) */
const count = $('#loader-count');
let shown = 0;
const tick = setInterval(() => { shown = Math.min(99, shown + 7); count.textContent = shown + '%'; }, 60);
const ready = new Promise((res) => {
  const img = new Image(); img.onload = img.onerror = res; img.src = `${BASE}frames/rise/rise_0001.webp`;
  setTimeout(res, 2500);
});
ready.then(() => {
  clearInterval(tick); count.textContent = '100%';
  gsap.to('#loader', { yPercent: -100, duration: 1, ease: 'expo.inOut', delay: 0.15, onComplete: () => {
    $('#loader').remove(); document.body.classList.remove('is-loading'); lenis && lenis.start();
  } });
  gsap.from('.rise__copy .eyebrow, .rise__title, .rise__bar', { y: 30, opacity: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out', delay: 0.6, clearProps: 'transform,opacity' });
  setup();
});

function setup() {
  const steps = $$('.step'), level = $('#level');
  ScrollTrigger.create({
    trigger: '.rise', start: 'top top', end: 'bottom bottom', scrub: reduced ? false : 0.4,
    onUpdate: (st) => {
      const p = st.progress;
      film.set(Math.min(1, p / 0.92));
      const s = p < 0.12 ? 0 : p < 0.82 ? 1 : 2;
      steps.forEach((el, i) => el.classList.toggle('is-on', i === s));
      // floors appear between FILM.buildStart and FILM.buildEnd of the clip
      const b = Math.min(1, Math.max(0, (p / 0.92 - FILM.buildStart) / (FILM.buildEnd - FILM.buildStart)));
      level.textContent = String(Math.round(b * 62)).padStart(2, '0');
    },
  });

  // nav goes solid after the film, WhatsApp pill appears
  const nav = $('#nav'), wa = $('.wa');
  let lastY = 0;
  ScrollTrigger.create({ trigger: '#intro', start: 'top 80px', onEnter: () => { nav.classList.add('is-solid'); wa.classList.add('is-on'); }, onLeaveBack: () => { nav.classList.remove('is-solid'); wa.classList.remove('is-on'); } });
  ScrollTrigger.create({ onUpdate: (st) => { const y = st.scroll(); nav.classList.toggle('is-hidden', y > lastY && y > 600 && y > innerHeight * 4); lastY = y; } });

  if (reduced) return;

  // 03 step inside: push into the terrace, cross into the living room
  gsap.timeline({ scrollTrigger: { trigger: '#inside', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
    .fromTo('.inside__a', { scale: 1 }, { scale: 2.1, ease: 'power1.in', duration: 1 })
    .to('.inside__a', { opacity: 0, duration: 0.25 }, 0.6)
    .fromTo('.inside__b', { scale: 1.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'power2.out' }, 0.58)
    .to('.inside__copy', { y: -30, opacity: 0, duration: 0.25 }, 0.5)
    .to('#inside-note', { opacity: 0, duration: 0.2 }, 0.3);

  // headings rise in line by line
  $$('.band h2.serif').forEach((h) => {
    const split = SplitText.create(h, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, { yPercent: 105, duration: 1.2, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
  gsap.utils.toArray('.card, .plan-pay > *, .amen li, .rooms__views figure').forEach((el, i) =>
    gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', delay: (i % 5) * 0.06, scrollTrigger: { trigger: el, start: 'top 90%' } }));
}

/* 04 rooms: golden hour / night */
const roomImg = $('#room-img'), roomCap = $('#room-cap');
$$('.toggle button').forEach((b) => b.addEventListener('click', () => {
  $$('.toggle button').forEach((x) => x.classList.toggle('is-on', x === b));
  const night = b.dataset.time === 'night';
  roomImg.style.opacity = 0;
  setTimeout(() => {
    roomImg.src = `${BASE}img/${night ? 'living_night' : 'living_golden'}.webp`;
    roomImg.alt = `Living room of Residence 4802 ${night ? 'at night, lamps on and the city lit across the Creek' : 'at golden hour'}`;
    roomCap.textContent = night ? 'Living room · evening · city lights across the Creek' : 'Living room · travertine floor · boucle sofa · Creek view';
    roomImg.onload = () => { roomImg.style.opacity = 1; };
  }, 300);
}));

/* 05 plan: level 48 drawn from the tower geometry */
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
const pathD = (pts, close = true) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + (close ? ' Z' : '');
const se = (t, a, b, p) => { const c = Math.cos(t), s = Math.sin(t); return [a * Math.sign(c) * Math.abs(c) ** (2 / p), b * Math.sign(s) * Math.abs(s) ** (2 / p)]; };
function outline(i, kind) {
  const zf = (i - 4) / 58, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const taper = 1 - 0.3 * sm(0.62, 1, zf), tw = (28 * Math.PI / 180) * zf, pts = [];
  for (let k = 0; k < 128; k++) {
    const t = 2 * Math.PI * k / 128; let x, y, w;
    if (kind === 'bal') { [x, y] = se(t, 23, 15.5, 2.6); w = 1 + 0.11 * Math.sin(2 * t + zf * 2 * Math.PI * 0.9) + 0.045 * Math.sin(3 * t - zf * 2 * Math.PI * 1.6); }
    else { [x, y] = se(t, 18, 11, 2.8); w = 1 + 0.02 * Math.sin(2 * t + zf * 2 * Math.PI * 0.9); }
    x *= w * taper; y *= w * taper;
    pts.push([x * Math.cos(tw) - y * Math.sin(tw), x * Math.sin(tw) + y * Math.cos(tw)]);
  }
  return pts;
}
function clip(poly, test, cross) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ia = test(a), ib = test(b);
    if (ia && ib) out.push(b); else if (ia && !ib) out.push(cross(a, b)); else if (!ia && ib) out.push(cross(a, b), b);
  }
  return out;
}
const atX = (x) => (a, b) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
const atY = (y) => (a, b) => [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y];
(function drawPlan() {
  const svg = $('#plan-svg'), S2 = 19, cx = 450, cy = 300, map = (pts) => pts.map(([x, y]) => [cx + x * S2, cy - y * S2]);
  const bal = map(outline(48, 'bal')), gls = map(outline(48, 'glass'));
  el('path', { d: pathD(bal), fill: '#E9E2D5', stroke: '#0B0B0C', 'stroke-width': 1.5 }, svg);
  el('path', { d: pathD(gls), fill: '#F3EEE6', stroke: '#0B0B0C', 'stroke-width': 1 }, svg);
  const south = clip(gls, (p) => p[1] >= cy, atY(cy));
  el('path', { d: pathD(south), fill: 'rgba(193,154,107,.18)', stroke: '#C19A6B', 'stroke-width': 2 }, svg);
  const core = []; for (let j = 0; j < 32; j++) { const [x, y] = se(2 * Math.PI * j / 32, 7.5, 5, 3); core.push([cx + x * S2, cy - y * S2]); }
  el('path', { d: pathD(core), fill: '#D8CEBC', stroke: '#0B0B0C' }, svg);
  const xs = south.map((p) => p[0]); const minX = Math.min(...xs), maxX = Math.max(...xs);
  el('line', { x1: minX, y1: cy, x2: maxX, y2: cy, stroke: '#0B0B0C', 'stroke-width': 2 }, svg);
  const walls = [minX, cx - 190, cx + 40, cx + 170, maxX], names = ['Master suite', 'Living + dining', 'Kitchen', 'Bed 2 · Bed 3'];
  for (let i = 0; i < 4; i++) {
    let poly = clip(south, (p) => p[0] >= walls[i], atX(walls[i]));
    poly = clip(poly, (p) => p[0] <= walls[i + 1], atX(walls[i + 1]));
    if (poly.length < 3) continue;
    el('path', { d: pathD(poly), class: 'room', stroke: '#0B0B0C', 'stroke-opacity': 0.6, 'stroke-width': 1.2 }, svg);
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]);
    el('text', { x: c[0], y: c[1] + 4, 'text-anchor': 'middle' }, svg).textContent = names[i];
  }
  el('text', { x: cx, y: cy - 150, 'text-anchor': 'middle', fill: '#68625A' }, svg).textContent = 'Residence 4801';
  el('text', { x: cx, y: Math.max(...bal.map((p) => p[1])) - 12, 'text-anchor': 'middle', fill: '#68625A' }, svg).textContent = 'Terrace';
})();

/* 09 form */
const form = $('#form-register');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let ok = true;
  const check = (name, test, msg) => { const f = form.elements[name], err = f.closest('.field').querySelector('.err'); const bad = !test(f.value.trim()); err.textContent = bad ? msg : ''; if (bad && ok) f.focus(); ok = ok && !bad; };
  check('name', (v) => v.length > 1, 'Enter your name.');
  check('email', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter a valid email address.');
  if (ok) { $('#form-note').textContent = 'Thank you. This is a concept site, so nothing was sent.'; form.reset(); }
});
form.addEventListener('input', (e) => { const err = e.target.closest('.field')?.querySelector('.err'); if (err) err.textContent = ''; });

addEventListener('load', () => ScrollTrigger.refresh());
