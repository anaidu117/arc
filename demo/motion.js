/* How the full site moves: a company travels to its page and back, the sidebar highlight glides, a row shows a peek, and the filter grows from its button.
   The page is redrawn often, so each move remembers when it began and carries on. */
import * as C from './core.js';
import * as O from './org.js';
import { S, U, $, $$, esc, hooks } from './ui.js';
const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
  EASE = 'cubic-bezier(.2,.8,.2,1)',
  now = () => performance.now();
const play = (e, k, duration, at = 0, delay = 0) => {
  const a = e.animate(k, { duration, delay, easing: EASE, fill: 'both' });
  a.currentTime = at;
  return a;
};

/* ---- company zoom: the logo and name fly above the page, so nothing they pass over can clip them ---- */
const FLY = 420;
let fly = null,
  sky = null;
const box = (e) => {
  const r = e.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height, f: parseFloat(getComputedStyle(e).fontSize) };
};
const inView = (r) => r.w > 0 && r.y + r.h > 0 && r.y < innerHeight;
const parts = (e) => {
  const orb = e.matches('.orb'),
    t = orb ? e : $('.tile', e),
    n = orb ? null : e.matches('.si') ? $(':scope>span', e) : $('b', e);
  return t && { t, n: n && n.getBoundingClientRect().width ? n : null };
};
const header = () => {
  const t = $('.coh .tile'),
    n = $('.coh h1');
  return t && n && { t, n };
};
const rowOf = (id) =>
  $$('#v .tgr[data-id],#v .kc[data-id],#v .nd>button:first-child')
    .filter((e) => e.dataset.id === id)
    .map((e) => parts(e.closest('.nd') || e))
    .find((p) => p && inView(box(p.t)));
const lift = (id, to, p) => {
  if (still || !p || !inView(box(p.t))) return;
  land();
  fly = { id, to, t0: 0, from: { t: box(p.t), n: p.n && box(p.n) } };
};
export const leave = (id, el) => {
  if (U.page === 'co' && U.co === id) return;
  const h = el?.closest('.tgr,.kc,.lead,.nd,.si,.orb');
  if (h) lift(id, 'page', parts(h));
};
function land() {
  sky?.remove();
  sky = null;
  fly = null;
  $$('.aloft').forEach((e) => e.classList.remove('aloft'));
}
function flight() {
  if (!fly) return;
  const d = fly.to === 'page' ? header() : rowOf(fly.id);
  if (!d || (fly.to === 'page' && U.co !== fly.id)) return land();
  fly.t0 = fly.t0 || now();
  const at = now() - fly.t0;
  if (at >= FLY) return land();
  const first = !sky;
  if (first) {
    sky = document.createElement('div');
    sky.id = 'sky';
    sky.setAttribute('aria-hidden', 'true');
    document.body.append(sky);
  }
  for (const k of ['t', 'n']) {
    const e = d[k],
      a = fly.from[k];
    if (!e || !a) continue;
    e.classList.add('aloft');
    if (!first) continue;
    const b = box(e),
      s = k === 't' ? a.w / b.w : a.f / b.f,
      c = e.cloneNode(true),
      cs = getComputedStyle(e);
    c.classList.remove('aloft');
    c.style.cssText = `position:fixed;margin:0;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;transform-origin:0 0;font:${cs.font};color:${cs.color};${k === 'n' ? 'white-space:nowrap;' : ''}`;
    sky.append(c);
    const m = play(
      c,
      [{ transform: `translate(${a.x - b.x}px,${a.y + a.h / 2 - (s * b.h) / 2 - b.y}px) scale(${s})` }, { transform: 'none' }],
      FLY,
    );
    if (k === 't')
      m.finished.then(
        () => {
          if (c.isConnected) land();
        },
        () => {},
      );
  }
  if (fly.to === 'page')
    $$('.coh>div:nth-child(2)>span,.coh>:nth-child(n+3)').forEach((e) => play(e, [{ opacity: 0 }, { opacity: 1 }], 260, at, 140));
}

/* ---- gliding selection ---- */
const GLIDE = 320;
let was = null,
  glide = null;
const cur = () => $('.side .si[aria-current]'),
  keyOf = (e) => [e.dataset.a, e.dataset.k, e.dataset.p, e.dataset.id].join();
const spot = (e) => {
  const p = $('.side .pnl')?.getBoundingClientRect(),
    r = e.getBoundingClientRect(),
    l = e.closest('.cl')?.getBoundingClientRect();
  return !p || !r.height || (l && (r.bottom < l.top + 8 || r.top > l.bottom - 8))
    ? null
    : { left: r.left - p.left + 'px', top: r.top - p.top + 'px', width: r.width + 'px', height: r.height + 'px' };
};
function slideTo() {
  const e = cur();
  if (still || !e || !was || U.hi) {
    glide = null;
    return;
  }
  const k = keyOf(e);
  if (k !== was.k) glide = { k, from: was.at, t0: now() };
  if (!glide || glide.k !== k) return;
  const at = now() - glide.t0,
    to = spot(e);
  if (at >= GLIDE || !to || !glide.from) {
    glide = null;
    return;
  }
  const i = document.createElement('i');
  i.className = 'glide';
  $('.side .pnl').prepend(i);
  e.classList.add('gd');
  play(e, [{ color: '#fff' }, { color: getComputedStyle(e).color }], GLIDE, at).finished.then(
    (x) => x.cancel(),
    () => {},
  );
  play(i, [glide.from, to], GLIDE, at).finished.then(
    () => {
      i.remove();
      e.classList.remove('gd');
    },
    () => {},
  );
}

/* ---- row peek ---- */
const card = Object.assign(document.createElement('div'), { id: 'peek' });
card.setAttribute('role', 'tooltip');
document.body.append(card);
let wait,
  on = '';
const one = (c, k) => {
  const L = c.facts[k] || [];
  return L.length > 1 ? 'Sources disagree' : L[0]?.v || '';
};
export const peekRows = (c) =>
  [
    ['Raising', O.raise(c)],
    ['CEO', one(c, 'CEO')],
    ['Founders', one(c, 'CEO') ? '' : one(c, 'Founders')],
    ['Customers', one(c, 'Customers')],
    ['Revenue', one(c, 'Yearly revenue')],
    ['Based in', one(c, 'Based in')],
    ['Stage', c.stage],
    ['Your note', c.notes[0]?.t || ''],
  ].filter((x) => x[1]);
export function unpeek() {
  clearTimeout(wait);
  if (on) {
    on = '';
    card.className = '';
  }
}
function peek(row) {
  const c = S.co[row.dataset.id];
  if (!c || !row.isConnected) return;
  const r = row.getBoundingClientRect();
  if (r.width < 640) return;
  const R = document.createRange(),
    t = $('.tgn small', row);
  R.selectNodeContents(t);
  const end = Math.min(R.getBoundingClientRect().right, t.getBoundingClientRect().right);
  card.innerHTML = `<b>${esc(c.name)}</b>${peekRows(c)
    .map(([k, v]) => `<p><span>${k}</span><span>${esc(v)}</span></p>`)
    .join('')}${C.known(c) || c.built ? '' : '<small>Not screened yet</small>'}`;
  const x = Math.min(Math.max(r.left + 320, end + 22), innerWidth - card.offsetWidth - 16),
    y = Math.max(12, Math.min(r.top + r.height / 2 - card.offsetHeight / 2, innerHeight - card.offsetHeight - 12));
  if (!on) {
    card.style.transition = 'none';
    card.style.translate = `${x}px ${y}px`;
    card.offsetWidth;
    card.style.transition = '';
  } else card.style.translate = `${x}px ${y}px`;
  on = c.id;
  card.className = 'on';
}
const over = (row) => {
  if (!row) return unpeek();
  if (row.dataset.id === on) return clearTimeout(wait);
  clearTimeout(wait);
  wait = setTimeout(peek, on ? 70 : 380, row);
};
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'mouse' && !e.buttons) over(e.target.closest?.('button.tgr[data-id]'));
});
document.addEventListener('focusin', (e) => {
  const r = e.target.closest?.('button.tgr[data-id]');
  if (r?.matches(':focus-visible')) over(r);
  else if (on) unpeek();
});
document.documentElement.addEventListener('pointerleave', unpeek);
for (const x of ['pointerdown', 'dragstart']) document.addEventListener(x, unpeek, true);
addEventListener('scroll', unpeek, { passive: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') unpeek();
});

/* ---- growing filter ---- */
const GROW = 280;
let grown = 0;
const folded = (p, b) => {
    const P = p.getBoundingClientRect(),
      B = b.getBoundingClientRect(),
      n = (x) => Math.max(0, x) + 'px';
    return `inset(${n(B.top - P.top)} ${n(P.right - B.right)} ${n(P.bottom - B.bottom)} ${n(B.left - P.left)} round 17px)`;
  },
  open = 'inset(-60px -60px -60px -60px round 60px)';
function grow() {
  const p = $('.fpop');
  if (!p) {
    grown = 0;
    return;
  }
  const fresh = !grown;
  grown = grown || now();
  if (fresh) p.focus({ preventScroll: true });
  const at = now() - grown;
  if (still || at >= GROW) return;
  p.animate([{ clipPath: folded(p, $('[data-a=fopen]')) }, { clipPath: open }], { duration: GROW, easing: EASE }).currentTime = at;
  [...p.children].forEach((e) => play(e, [{ opacity: 0 }, { opacity: 1 }], 200, at, 60));
}
export async function fold() {
  const p = $('.fpop');
  if (!p || still) return;
  [...p.children].forEach((e) => play(e, [{ opacity: 1 }, { opacity: 0 }], 100));
  await p
    .animate([{ clipPath: open }, { clipPath: folded(p, $('[data-a=fopen]')) }], {
      duration: 190,
      easing: 'cubic-bezier(.4,0,.7,.4)',
      fill: 'forwards',
    })
    .finished.catch(() => {});
}

/* ---- the sun ---- twelve rays, so one ray's turn always lands on the same picture. From the welcome it drifts home from the middle */
let place = '',
  hi0 = false;
export function turn(p) {
  const from = hi0 && !U.hi ? 'translate(-34vw,-25.5vh) ' : '';
  if (p === place && !from) return;
  place = p;
  hi0 = !!U.hi;
  if (!still && !U.hi)
    $('.sun')?.animate([{ transform: from + 'rotate(-30deg)' }, { transform: from ? 'translate(0,0) rotate(0deg)' : 'none' }], {
      duration: from ? 1100 : 900,
      easing: 'cubic-bezier(.3,0,.1,1)',
    });
}

/* the page is about to be replaced: note where things are. Then set them moving on the new one */
let before = '';
export function prepare() {
  const p = U.page === 'co' ? U.co : '';
  if (before && !p && !U.hi) lift(before, 'row', header());
  before = p;
  const e = cur();
  if (e && !glide) {
    const at = spot(e);
    if (at) was = { k: keyOf(e), at };
  }
}
hooks.skip = (e) => !!fly && (fly.to === 'page' ? e.matches('.coh') : e.matches('.tgw,.bc,.hero1'));
hooks.drawn = () => {
  flight();
  slideTo();
  grow();
  if (on && !$$('button.tgr[data-id]').some((r) => r.dataset.id === on)) unpeek();
};
