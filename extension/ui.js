/* Pieces the pop-up and the full site share: drawing, saving, undo, and the company profile. */
import * as C from './core.js';
import * as O from './org.js';
const { NAME, SEC, ALL, secOf, AREAS, JOBS } = C;
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (q, e = document) => e.querySelector(q),
  $$ = (q, e = document) => [...e.querySelectorAll(q)];
const I = (d) =>
  `<svg class=ic viewBox="0 0 20 20" fill=none stroke=currentColor stroke-width=1.7 stroke-linecap=round stroke-linejoin=round aria-hidden=true>${d}</svg>`;
export const G = {
  folder: I(
    '<path d="M3 6a1.6 1.6 0 011.6-1.6h3L9.400 6.500h6A1.600 1.600 0 0117 8.100v5.800a1.600 1.600 0 01-1.600 1.600H4.600A1.600 1.600 0 013 13.900z"/>',
  ),
  you: I('<circle cx=10 cy=7 r=3.2 /><path d="M4 16.500c.8-3 3.200-4.500 6-4.500s5.200 1.500 6 4.500"/>'),
  compass: I('<circle cx=10 cy=10 r=7 /><path d="M12.8 7.2l-1.6 4-4 1.6 1.6-4z"/>'),
  spark: I('<path d="M10 3v3.2M10 13.8V17M3 10h3.2M13.8 10H17M5.1 5.1l2.2 2.2M12.7 12.7l2.2 2.2M5.1 14.9l2.2-2.2M12.7 7.3l2.2-2.2"/>'),
  x: I('<path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/>'),
  pool: I('<rect x=3 y=3.5 width=5.6 height=13 rx=1.8 /><rect x=11.4 y=3.5 width=5.6 height=8 rx=1.8 />'),
  aim: I('<circle cx=10 cy=10 r=7 /><circle cx=10 cy=10 r=2.6 />'),
  find: I('<circle cx=9 cy=9 r=5.6 /><path d="M13.2 13.2l3.6 3.6"/>'),
  plus: I('<path d="M10 4v12M4 10h12"/>'),
  clock: I('<circle cx=10 cy=10 r=7 /><path d="M10 6v4.2l2.8 1.7"/>'),
  side: I('<rect x=2.8 y=3.5 width=14.4 height=13 rx=3 /><path d="M7.8 3.5v13"/>'),
  down: I('<path d="M5.5 8l4.5 4.5L14.5 8"/>'),
  link: I('<path d="M8.4 11.6a3 3 0 004.2 0l2.6-2.6A3 3 0 0011 4.8l-.9.9M11.6 8.4a3 3 0 00-4.2 0L4.8 11A3 3 0 009 15.2l.9-.9"/>'),
  note: I('<path d="M4.5 3.5h11v9l-4 4h-7z"/><path d="M7.5 7.5h5M7.5 10.5h3"/>'),
  card: I('<rect x=3 y=4 width=14 height=12 rx=2.5 /><path d="M6.5 8.2h7M6.5 11.6h4"/>'),
  doc: I('<path d="M5 2.8h6.5L15 6.3v10.9H5z"/><path d="M7.8 10h4.4M7.8 13h4.4"/>'),
  tick: I('<path d="M4.5 10.5l3.6 3.6 7.4-8"/>'),
  ai: I('<path d="M7.5 2.8v4M12.5 2.8v4M5 6.8h10v2.7a5 5 0 01-10 0zM10 14.5v2.7"/>'),
  page: I('<path d="M5.5 3h9v14L10 13.6 5.5 17z"/>'),
  full: I('<path d="M8 4H4.5v11.5H16V12M11.5 4H16v4.5M16 4l-6.5 6.5"/>'),
  copy: I('<rect x=7 y=7 width=9.5 height=9.5 rx=2.2 /><path d="M4 12.5V5.2C4 4.500 4.500 4 5.200 4h7.300"/>'),
};
/* the logo: drawn by build/render_horizon.py */
export const LOGO = (big) => `<img class=mk src="assets/${big ? 'logo' : 'mark'}.png" alt="" draggable=false>`;
export const ICON = (() => {
  const s = (b, c) => `<svg class=ic viewBox="0 0 20 20" fill=none aria-hidden=true style="color:${c}">${b}</svg>`,
    p = 'stroke=currentColor stroke-width=1.8 stroke-linecap=round stroke-linejoin=round';
  return {
    yes: s(
      '<circle cx=10 cy=10 r=9 fill=currentColor /><path d="M6 10.4l2.7 2.6L14 7.4" stroke="var(--tick,#fff)" stroke-width=1.9 stroke-linecap=round stroke-linejoin=round />',
      'var(--blue)',
    ),
    mid: s(`<circle cx=10 cy=10 r=8.1 ${p} /><path d="M10 1.9a8.1 8.1 0 010 16.2z" fill=currentColor />`, 'var(--ink)'),
    no: s(
      '<circle cx=10 cy=10 r=9 fill=currentColor /><path d="M6.9 6.9l6.2 6.2M13.1 6.9l-6.2 6.2" stroke=#fff stroke-width=1.9 stroke-linecap=round />',
      'var(--red)',
    ),
    na: s(`<circle cx=10 cy=10 r=8.1 ${p} stroke-dasharray="2.6 3.6"/>`, 'var(--soft)'),
  };
})();

/* ---- state: read here, changed only by the background worker ---- */
export const U = {
  wide: false,
  tab: 'profile',
  sec: 'Funding',
  edit: '',
  pick: null,
  capSec: '',
  menu: false,
  ask: false,
  nopen: false,
  areas: false,
  busy: '',
};
export let S = null;
let seen = '',
  paint = () => {};
export const onDraw = (f) => {
  paint = f;
};
export async function load() {
  const r = await send('state');
  S = r.S;
  seen = JSON.stringify(S);
}
chrome.storage.onChanged.addListener((c, a) => {
  if (a !== 'local' || !c.S?.newValue || !S) return;
  const j = JSON.stringify(c.S.newValue);
  if (j === seen) return;
  seen = j;
  S = c.S.newValue;
  draw(1);
});
export async function send(op, args = {}) {
  const r = await chrome.runtime.sendMessage({ op, args });
  if (!r) throw Error('Arc did not answer. Try again');
  if (r.e) throw Error(r.e);
  return r.r;
}
export const hooks = {
  connect() {},
  here: async () => ({ url: '', title: '' }),
  ensure: async (id) => id,
  skip: () => false,
  drawn() {},
  screen: () => '',
};
/* run a change, show what went wrong in plain words, and offer undo when it can be undone */
export async function act(op, args = {}, undo = '') {
  const was = args.id && S.co[args.id] ? JSON.stringify(S.co[args.id]) : '';
  try {
    const r = await send(op, args);
    await fresh();
    if (undo && was) toast(undo, was);
    return { r };
  } catch (e) {
    if (e.message === 'connect') hooks.connect();
    else toast(e.message);
    return null;
  }
}
export async function fresh() {
  const r = (await chrome.storage.local.get('S')).S;
  if (r) {
    S = r;
    seen = JSON.stringify(r);
  }
}
let timer;
export function toast(t, was = '') {
  const el = $('#toast');
  el.innerHTML = `<div class="glass ts ${was ? '' : 'one'}"><span>${esc(t)}</span>${was ? '<button data-a=undo>Undo</button>' : ''}</div>`;
  toast.was = was;
  clearTimeout(timer);
  timer = setTimeout(
    () => {
      el.innerHTML = '';
      toast.was = '';
    },
    was ? 6000 : 4500,
  );
}

/* ---- small pieces ---- */
export const ago = (t) => {
  const m = (Date.now() - Date.parse(t)) / 6e4;
  return m < 1
    ? 'now'
    : m < 60
      ? `${Math.floor(m)}m`
      : m < 1440
        ? `${Math.floor(m / 60)}h`
        : m < 1440 * 6
          ? `${Math.floor(m / 1440)}d`
          : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
export const day = (t) => {
  if (/^\d{4}$/.test(t)) return String(t);
  const d = new Date(/^\d{4}-\d\d-\d\d$/.test(t) ? t + 'T12:00' : t);
  return isNaN(d)
    ? String(t || '')
    : d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }),
      });
};
export const tile = (c, s = '') => `<span class="tile ${s}">${face(c)}</span>`;
/* a pale logo on a clear background would vanish on a white tile, so it gets a dark one */
const PALE = new Map();
const img = (src, l) => `<img src="${esc(src)}" alt="" data-l="${esc(l)}"${PALE.get(src) ? ' class=pale' : ''} referrerpolicy=no-referrer>`;
export const face = (c) => {
  const l = (c.name || '?')[0].toUpperCase();
  return /^(https?:|data:image\/)/.test(c.icon || '') ? img(c.icon, l) : esc(l);
};
function pale(m) {
  /* would anything show on white? */
  const N = 64,
    v = document.createElement('canvas');
  v.width = v.height = N;
  const g = v.getContext('2d', { willReadFrequently: true });
  g.drawImage(m, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data;
  let ink = 0,
    seen = 0;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    if (a > 0.3) seen++;
    if (255 - a * (255 - (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2])) < 205) ink++;
  }
  return seen > 20 && ink < N * N * 0.015;
}
document.addEventListener(
  'load',
  async (e) => {
    const i = e.target,
      src = i.tagName === 'IMG' && i.closest('.tile,.orb') && i.getAttribute('src');
    if (!src || PALE.has(src)) return;
    PALE.set(src, false);
    try {
      let m = i;
      if (!src.startsWith('data:')) {
        m = new Image();
        m.crossOrigin = 'anonymous';
        m.referrerPolicy = 'no-referrer';
        m.src = src;
        await m.decode();
      }
      if (pale(m)) {
        PALE.set(src, true);
        document.querySelectorAll('.tile img,.orb img').forEach((x) => {
          if (x.getAttribute('src') === src) x.classList.add('pale');
        });
      }
    } catch {}
  },
  true,
);
document.addEventListener(
  'error',
  (e) => {
    const i = e.target;
    if (i.tagName === 'IMG' && i.dataset.l) i.replaceWith(i.dataset.l);
  },
  true,
);
export const ring = (p, mid, lab, s = 96) => {
  const r = 42,
    L = 2 * Math.PI * r;
  return `<svg class=ring viewBox="0 0 100 100" width=${s} height=${s} role=img aria-label="${mid} ${lab}"><circle cx=50 cy=50 r=${r} fill=none stroke=currentColor stroke-opacity=.2 stroke-width=7 />${p ? `<circle class=arc cx=50 cy=50 r=${r} fill=none stroke=currentColor stroke-width=7 stroke-linecap=round stroke-dasharray="${L * p} ${L}" transform="rotate(-90 50 50)" style="--c:${L}"/>` : ''}<text x=50 y=${lab ? 50 : 56} text-anchor=middle${String(mid).length > 7 ? ` style="font-size:${(96 / String(mid).length).toFixed(1)}px"` : ''}>${mid}</text>${lab ? `<text class=l x=50 y=65 text-anchor=middle>${lab}</text>` : ''}</svg>`;
};
const safe = (u) => (/^https?:\/\//.test(u || '') ? u : '');
const a = (u, t) => (safe(u) ? `<a href="${esc(u)}" target=_blank rel="noopener noreferrer">${esc(t)}</a>` : esc(t));
export const plural = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
/* the bar starts partly full and moves a whole step at a time */
export const pct = (j) => Math.min(96, 15 + (85 * j.step) / JOBS[j.k][1].length);
/* the page is redrawn while work runs, so moving parts pick up where they were instead of starting over */
const keepOn = (ms) => `style="animation-delay:-${Date.now() % ms}ms"`;
export const busy = (t) => `<span class=shim ${keepOn(1800)}>${t}</span>`;
const landed = (c, j) => (j.k !== 'profile' || !j.at ? [] : ALL.filter((k) => c.facts?.[k]?.some((x) => x.s.some((s) => s.at >= j.at))));
const found = (c, j) => {
  const L = landed(c, j);
  return L.length
    ? `<div class=fnd><h3>${plural(L.length, 'fact')} so far</h3>${L.map((k) => `<div class=fdr data-fk="${k}"><span>${k}</span><span>${esc(c.facts[k].map((x) => x.v).join(', or '))}</span></div>`).join('')}</div>`
    : '';
};
export const steps = (c, j) => {
  const [t, L] = JOBS[j.k],
    list = L.map((x, i) => [x, i]).filter(([, i]) => S.ai.web || j.k !== 'profile' || i !== 2);
  return `<div class=steps><h2>${t}</h2>${list.map(([x, i]) => `<p class="${i < j.step ? 'ok' : i === j.step ? 'on' : ''}"><i ${i === j.step ? keepOn(800) : ''}>${i < j.step ? G.tick : ''}</i>${i === j.step ? busy(x) : x}</p>`).join('')}<div class=prog data-pg="${c.id}"><i style="width:${pct(j)}%"></i></div>${found(c, j)}<button class="btn quiet sm stopb" data-a=stop data-id=${c.id}>Stop</button></div>`;
};
export const runs = (k) => {
  if (!S.ai.on) return '';
  const big = /verdict|both/.test(k),
    m = big || !S.ai.lite ? S.ai.model : C.lightModel(S.ai.model),
    pc = C.perCo(S);
  return `<div class=run>${
    m === C.lightModel(S.ai.model) && !big
      ? `<span>${C.modelName(m)}</span>`
      : `<select data-model aria-label="Your model">${C.modelsFor(S)
          .map((x) => `<option value=${x.id} ${x.id === S.ai.model ? 'selected' : ''}>${x.n}</option>`)
          .join('')}</select>`
  }${k === 'both' && pc.real ? `<span>Usually ${C.usd(pc.usd)}</span>` : ''}</div>`;
};

/* ---- facts ---- */
const hint = {
  'Raising now': 'Yes, $2M at $8M pre-money',
  'Yearly revenue': '$500K',
  Growth: '15% a month',
  Customers: '42 paying',
  Price: '$99 a month',
  CEO: 'Name, and what they did before',
  Founders: 'Names, and what they did before',
  'Based in': 'Raleigh, NC',
  Founded: '2024',
};
const srcs = (x) => x.s.map((s) => a(s.url, s.src)).join(', ');
const srcLine = (x) =>
  `<small class="${x.s.some((s) => /^You/.test(s.src)) ? 'me' : ''}">${esc(C.srcText(x))}${x.was ? `, was ${esc(x.was)}` : ''}</small>`;
export const form = (c, k) => {
  const L = c.facts[k] || [];
  return `<form class=ff data-f=fact data-id="${c.id}" data-k="${k}">${L.map((x) => `<p class=src>${x.s.map((s) => `${s.q ? `“${esc(s.q)}” ` : ''}${a(s.url, s.src)}, ${day(s.at)}`).join('<br>')}</p>`).join('')}<label>${L.length ? `New value for ${k.toLowerCase().replace(/^(ceo|cto)$/, (m) => m.toUpperCase())}` : k}<input name=v autocomplete=off placeholder="${esc(hint[k] || 'What did you find?')}" required></label><div class=acts><button class="btn sm">Add</button><button type=button class="btn quiet sm" data-a=edit data-k="">Cancel</button></div></form>`;
};
export const two = (c, k) =>
  `<div class=two><b>Sources disagree</b>${c.facts[k].map((x, i) => `<div class=opt><div>${esc(x.v)}<small>${srcs(x)}, ${day(x.s[0].at)}</small></div><button class="btn quiet sm" data-a=use data-id="${c.id}" data-k="${k}" data-i=${i}>Use This</button></div>`).join('')}</div>`;
export function factRow(c, k) {
  const L = c.facts[k] || [];
  if (U.edit === k) return form(c, k);
  if (!L.length)
    return k === 'Raising now'
      ? `<div class="fr none"><span>${k}?</span><span></span><span class=yn><button data-a=raise data-id="${c.id}" data-v=Yes>Yes</button><button data-a=raise data-id="${c.id}" data-v=No>No</button></span></div>`
      : '';
  if (L.length > 1) return `<div class=fr><span>${k}</span>${two(c, k)}</div>`;
  return `<button class=fr data-a=edit data-k="${k}" title="See the source or add a new value"><span>${k}</span><div>${esc(L[0].v)}${srcLine(L[0])}</div></button>`;
}
/* what was found, then one quiet line to add the rest. A gap is only called a gap when the whole section is empty */
export const adds = (c, K) => {
  const L = K.filter((k) => !/^(Raising now|Latest filing)$/.test(k) && !c.facts[k]?.length && U.edit !== k);
  return L.length ? `<p class=adds><span>Add</span>${L.map((k) => `<button data-a=edit data-k="${k}">${k}</button>`).join('')}</p>` : '';
};
export const facts = (c, K) => {
  const named =
    K.includes('Founders') && !c.facts.Founders?.length && !c.facts.CEO?.length && c.people?.length
      ? `<div class=fr><span>On their site</span><div>${esc(c.people.slice(0, 3).join(', '))}<small class=soft>Role not stated</small></div></div>`
      : '';
  return (
    K.map((k) => factRow(c, k)).join('') +
    named +
    (named || K.some((k) => c.facts[k]?.length || U.edit === k)
      ? ''
      : `<p class="soft none0">${c.built ? 'Nothing found' : 'Nothing yet'}</p>`) +
    adds(c, K)
  );
};
export { srcLine };
/* your own information: what this page already says, one tap to add, then the facts worth asking for. No AI and no cost */
export function know(c, hints = [], n = 5) {
  const H = hints.filter((h) => !c.facts[h.k]?.length),
    left = C.gaps(c)
      .filter((k) => k !== U.edit && !H.some((h) => h.k === k))
      .slice(0, n),
    mine = c.built ? [] : ALL.filter((k) => c.facts[k]?.length);
  if (!H.length && !left.length && !mine.length && !U.edit) return '';
  return `<section class=know><h3>Add What You Know</h3>${mine.map((k) => factRow(c, k)).join('')}${U.edit && !mine.includes(U.edit) && !c.built ? form(c, U.edit) : ''}${H.length ? `<p class="soft small">On this page</p>${H.map((h) => `<button class=hint data-a=hint data-id="${c.id}" data-k="${h.k}" data-v="${esc(h.v)}" data-q="${esc(h.q)}" title="“${esc(h.q)}”"><span>${h.k}</span><span>${esc(h.v)}</span><b>Add</b></button>`).join('')}` : ''}${left.length ? `<p class="soft small">${c.built ? 'Still missing' : 'Worth adding if you know it'}</p><div class=mf>${left.map((k) => `<button data-a=miss data-k="${k}">${k}</button>`).join('')}</div>` : ''}</section>`;
}
/* nothing pulled yet, and every fact so far is one you typed */
export const start = (c) =>
  !c.built && !c.deck && !c.recs.length && ALL.every((k) => (c.facts[k] || []).every((x) => x.s.every((s) => /^You/.test(s.src))));
const touch = (c) => {
  const t = C.lastTouch(c);
  return t || c.lists?.length
    ? `<p class="soft small tch">${t ? `Last touch: ${esc(t.t)}, ${day(t.at)}` : ''}${t && c.lists?.length ? ' · ' : ''}${c.lists?.length ? `From ${c.lists.map(esc).join(', ')}` : ''}</p>`
    : '';
};
/* which folders a company is in, and a list to change it. Shared by the pop-up and the full site */
export function folders(c) {
  if (!S.co[c.id]?.saved) return '';
  const L = O.foldersOf(S, c),
    open = U.fold === c.id;
  return `<div class=fds>${G.folder}<span>${L.length ? L.map((f) => (U.wide ? `<button data-a=to data-p="folder/${f.id}">${esc(f.name)}</button>` : esc(f.name))).join(', ') : ''}</span><button data-a=fds data-id="${c.id}" aria-expanded=${open}>${open ? 'Done' : L.length ? 'Change' : 'Add To Folder'}</button></div>${open ? `<div class="box fdb">${(S.folders || []).map((f) => `<label class=ck><input type=checkbox data-infold="${f.id}" data-id="${c.id}" ${L.includes(f) ? 'checked' : ''}><span>${esc(f.name)}</span></label>`).join('')}<form class=addr data-f=newfold data-id="${c.id}"><input name=a placeholder="New folder" aria-label="New folder" maxlength=40 autocomplete=off required><button class="btn sm quiet">Create</button></form></div>` : ''}`;
}
export const about = (c) =>
  (c.about?.length
    ? c.about.map((p) => `<p>${esc(p)}</p>`).join('')
    : `<p class=soft>${c.built ? 'No description found. Add a note with what you know.' : esc(c.line || 'Nothing looked up yet.')}</p>`) +
  touch(c) +
  folders(c);
const noteRow = (c, n) =>
  `<li>${n.kind === 'link' || n.kind === 'page' ? G.link : n.kind === 'deck' ? G.doc : G.note}<div>${n.kind === 'quote' ? `“${esc(n.t)}”` : n.kind === 'page' || n.kind === 'link' ? a(n.url, n.t) : esc(n.t)}<small>${[n.kind === 'page' || n.kind === 'link' ? esc(C.domain(n.url)) : n.url ? a(n.url, C.domain(n.url)) : n.kind === 'deck' ? esc(n.title) : '', ago(n.at) === 'now' ? 'Just now' : day(n.at)].filter(Boolean).join(', ')}</small></div><button data-a=unnote data-id="${c.id}" data-n="${n.id}" aria-label="Remove note">${G.x}</button></li>`;
export const notes = (c) =>
  `<ul class=notes>${c.notes.map((n) => noteRow(c, n)).join('') || '<li class=soft>Add what you find. Text you highlight on any page can land here too.</li>'}</ul>`;

/* when almost nothing turns up, say what was tried. Otherwise one quiet line at the end */
const looked = (c) => {
  const n = c.tried?.length || 0;
  return `ead ${plural(c.read?.length || 0, 'page')} of the website${n ? ` and ran ${plural(n, 'web search', 'web searches')}` : ''}`;
};
export const searched = (c) =>
  c.tried?.length ? `<details><summary>What it searched</summary>${c.tried.map((q) => `<small>${esc(q)}</small>`).join('')}</details>` : '';
export const tried = (c) =>
  !c.built || S.jobs[c.id] || known(c) >= 3
    ? ''
    : `<div class="box glassy"><b>${known(c) ? `Only ${plural(known(c), 'fact')} found` : 'No facts found'}</b><span>${C.NAME} r${looked(c)}.${c.noweb ? ' Web search is off in Your Profile, so it looked nowhere else.' : ''}</span>${searched(c)}<div class=acts>${c.noweb ? '<button class="btn quiet sm" data-a=ai>Your Profile</button>' : ''}<button class="btn quiet sm" data-a=build data-id="${c.id}">Look Again</button></div></div>`;
export const lookedLine = (c) =>
  !c.built || known(c) < 3
    ? ''
    : `<p class="soft small lk"><span>R${looked(c)}</span><button data-a=build data-id="${c.id}">Look Again</button></p>`;

/* ---- things that need an answer: a problem, a filing to confirm, a deck to check ---- */
/* where Arc put a new company and why, for its first day */
const filed = (c) => {
  const s = c.sorted,
    F = s && Date.now() - Date.parse(s.at) < 864e5 ? (S.folders || []).filter((f) => s.f.includes(f.id)) : [];
  return !F.length || U.tab !== 'profile' || U.fold === c.id
    ? ''
    : `<div class="${U.wide ? 'glass hero1' : 'box'} srt">${G.folder}<div><b>Sorted into ${F.map((f) => esc(f.name)).join(' and ')}</b>${s.why ? `<small>${esc(s.why)}</small>` : ''}</div><div class=acts><button class="btn quiet sm" data-a=refile data-id="${c.id}">Change</button><button class="btn quiet sm" data-a=unsort data-id="${c.id}">Undo</button></div></div>`;
};
export function asks(c, pdf) {
  const j = S.jobs[c.id],
    R = [];
  if (j?.k === 'deck') R.push(`<div class="box glassy">${steps(c, j)}</div>`);
  if (c.err)
    R.push(
      `<div class="err glassy"><span>${esc(c.err.t)}</span>${c.err.k === 'key' ? '<button class="btn quiet sm" data-a=ai>Your Profile</button>' : { profile: 1, verdict: 1 }[c.err.job] ? `<button class="btn quiet sm" data-a=${c.err.job === 'verdict' ? 'verdict' : 'build'} data-id="${c.id}">Try Again</button>` : `<button class="btn quiet sm" data-a=clear data-id="${c.id}">OK</button>`}</div>`,
    );
  if (c.soft) R.push(`<p class="soft small" style="margin:0 2px 10px">${esc(c.soft)}</p>`);
  if (c.maybe)
    R.push(
      `<div class="box glassy"><b>Is this the same company?</b><span>${a(c.maybe.url, c.maybe.name)} in ${esc(c.maybe.where || 'an unknown place')}. ${esc(c.maybe.v)}.</span><div class=acts><button class="btn sm" data-a=filing data-id="${c.id}" data-y=1>Yes, Add It</button><button class="btn quiet sm" data-a=filing data-id="${c.id}">No</button></div></div>`,
    );
  if (c.deck) {
    const odd =
      c.deck.company &&
      !C.same('', c.deck.company, c.name) &&
      !c.deck.company.toLowerCase().includes(c.name.toLowerCase()) &&
      !c.name.toLowerCase().includes(c.deck.company.toLowerCase());
    R.push(
      `<form class="box glassy" data-f=deck data-id="${c.id}"><b>Found in ${esc(c.deck.name)}</b>${odd ? `<span class=red>This deck looks like it is about ${esc(c.deck.company)}</span>` : ''}${c.deck.facts.map((f, i) => `<label class=ck><input type=checkbox name=k value=${i} ${odd ? '' : 'checked'}><span>${esc(f.v)}<small>${f.k}, page ${f.p}</small></span></label>`).join('')}${c.deck.finds?.length ? `<b>Worth Knowing</b>${c.deck.finds.map((f, i) => `<label class=ck><input type=checkbox name=w value=${i} ${odd ? '' : 'checked'}><span>${esc(f.t)}<small>Page ${f.p}</small></span></label>`).join('')}` : ''}<div class=acts><button class="btn sm">Add To Profile</button><button type=button class="btn quiet sm" data-a=nodeck data-id="${c.id}">Discard</button></div></form>`,
    );
  } else if (pdf && !j)
    R.push(
      `<div class="dk rowy"><b>Add this PDF as a deck</b><button class="btn sm" data-a=deckhere data-id="${c.id}">Read Deck</button></div>`,
    );
  if (!j) R.push(filed(c));
  return R.join('');
}

/* ---- companies like this one, shown where you asked for them ---- */
export const NONE = 'No new similar companies found. Any already in your pool are left out.';
export const foundOn = (y) =>
  /^https?:/.test(y.src || '')
    ? `Found on <a href="${esc(y.src)}" target=_blank rel="noopener noreferrer">${esc(C.domain(y.src))}</a>`
    : '';
export function alike(c) {
  const [id, j] = Object.entries(S.jobs).find(([, j]) => j.k === 'similar' && j.of && j.of === c.id) || [];
  if (j) return steps({ id }, j);
  const bad =
    c.id && S.findErr?.of === c.id
      ? `<div class=err><span>${esc(S.findErr.t)}</span><button class="btn sm" data-a=similar data-id="${c.id}">Try Again</button></div>`
      : '';
  const f = (S.finds || []).find((f) => !f.hid && f.kind === 'similar' && (f.of ? f.of === c.id : f.title === `Like ${c.name}`)),
    o = U.sec === 'Similar Companies';
  if (!f) return bad;
  const L = f.items.map((y, i) => [y, i]).filter(([y]) => !y.no),
    P = Object.values(S.co).filter((x) => x.saved);
  return `${bad}<section class="ps ${o ? 'o' : ''}"><button class=ph data-a=sec data-k="Similar Companies" aria-expanded=${o}><b>Similar Companies</b><span>${o ? '' : L.length ? `${L.length} found` : 'None found'}</span>${G.down}</button>${
    o
      ? `<div class=pb>${
          L.map(([y, i]) => {
            const has = (y.id && S.co[y.id]) || P.find((x) => (y.url && x.url === y.url) || x.name.toLowerCase() === y.name.toLowerCase());
            return `<div class=sim><div><b>${esc(y.name)}</b><p>${esc(y.line.replace(/[.\s]+$/, ''))}</p><small>${y.url ? `<a href="https://${esc(y.url)}" target=_blank rel="noopener noreferrer">${esc(y.url)}</a>` : foundOn(y)}</small></div>${has ? `<button class="btn quiet sm" data-a=go data-id="${has.id}">Open</button>` : `<button class="btn quiet sm" data-a=addlead data-f="${f.id}" data-i=${i}>Add</button>`}</div>`;
          }).join('') || `<p class=soft>${NONE}</p>`
        }</div>`
      : ''
  }</section>`;
}

/* ---- the box at the bottom: notes, links, highlights, questions ---- */
export function composer(c) {
  const pop = !U.wide,
    miss = ALL.filter((k) => k !== 'Latest filing' && !c.facts[k]?.length),
    N = c.notes.length,
    j = S.jobs[c.id],
    ans = j?.k === 'ask' ? { q: j.q, a: 'Looking through the research' } : c.ans,
    can = S.ai.on && (known(c) > 0 || N > 0);
  return `<div class="dock ${pop ? '' : 'in0'}">${ans && !U.menu ? `<div class=ans><div><b>${esc(ans.q)}</b>${esc(ans.a)}${ans.refs?.length ? `<small>${ans.refs.map(esc).join(', ')}</small>` : ''}</div><button data-a=noans data-id="${c.id}" aria-label=Close>${G.x}</button></div>` : ''}${U.menu ? `<div class=menu>${pop ? `<button data-a=page data-id="${c.id}">${G.page}Save This Page</button>` : ''}<label class="up si" style="margin:0;padding:0 10px;font-weight:400">${G.doc}<span>Upload A Deck Or Financials</span><input type=file accept="application/pdf,.pdf" data-deck="${c.id}" aria-label="Upload a deck"></label>${can ? `<button data-a=ask>${G.find}Ask About ${esc(c.name)}</button>` : ''}${S.ai.on && S.ai.web ? `<button data-a=similar data-id="${c.id}">${G.spark}Find Similar Companies</button>` : ''}${miss.length ? `<b>Add A Missing Fact</b><div class=mf>${miss.map((k) => `<button data-a=miss data-k="${k}">${k}</button>`).join('')}</div>` : ''}</div>` : ''}
  <div class=nb>${pop && !N ? '<div class=nh><b>Personal Notes</b></div>' : pop ? `<button class=nh data-a=notes aria-expanded=${U.nopen}><b>Personal Notes</b><span>${N} saved</span>${G.down}</button>` : ''}${!pop || (U.nopen && N) ? `<div class=nl>${notes(c)}</div>` : ''}<form class=cap data-f=cap data-id="${c.id}">${U.pick ? `<p class=pk>“${esc(U.pick.t.length > 150 ? U.pick.t.slice(0, 150) + '…' : U.pick.t)}”<button type=button data-a=unpick aria-label=Clear>${G.x}</button></p>` : ''}<button type=button class="rd ${U.menu || U.ask ? 'on' : ''}" data-a=${U.ask ? 'ask' : 'menu'} aria-label="${U.ask ? 'Back to notes' : 'More to add'}" aria-expanded=${U.menu}>${G.plus}</button>${U.pick ? `<select name=k aria-label="Where to add it"><option value="">Save as a quote</option>${SEC.map(([s, K]) => `<optgroup label="${s}">${K.map((k) => `<option ${U.capSec === k ? 'selected' : ''}>${k}</option>`).join('')}</optgroup>`).join('')}</select>` : `<input name=t placeholder="${U.ask ? 'What do you want to know?' : N ? 'Add to this research' : 'How you met, what stood out'}" aria-label="${U.ask ? 'Ask a question' : 'Add a note or link'}" autocomplete=off>`}<button class="btn sm">${U.ask ? 'Ask' : 'Add'}</button></form></div></div>`;
}
const known = C.known;

/* ---- Thesis Fit ---- */
const refs = (L) =>
  L?.length
    ? `<span class=rf>${L.map((r) => (ALL.includes(r) ? `<button data-a=miss data-k="${r}">${r}</button>` : esc(r))).join(', ')}</span>`
    : '';
export function verdict(c) {
  const g = U.wide ? 'glass ' : '',
    j = S.jobs[c.id],
    r = c.recs[0];
  if (j?.k === 'verdict') return `<div class="${g}pad">${steps(c, j)}</div>`;
  if (!r && !c.built)
    return `<div class="${g}pad lock"><h2>Not screened yet</h2><p class=soft>${NAME} pulls the facts, then weighs them against ${S.th.sample ? 'the sample thesis' : 'your thesis'}.</p>${hooks.screen(c)}</div>`;
  if (!r)
    return known(c) < 3
      ? `<div class="${g}pad lock"><h2>Too few facts</h2><p class=soft>A recommendation needs at least three facts to stand on.</p></div>`
      : `<div class="${g}pad lock"><h2>No recommendation yet</h2><p class=soft>It will weigh ${plural(known(c), 'fact')}${c.notes.length ? ` and ${plural(c.notes.length, 'note')}` : ''} against ${S.th.sample ? 'the sample thesis' : 'your thesis'}.</p>${S.ai.on ? `<button class=btn data-a=verdict data-id="${c.id}">Get Recommendation</button>${runs('verdict')}` : '<button class=btn data-a=ai>Connect AI</button>'}</div>`;
  const v = C.call(c, S.th),
    F = C.fit(c, S.th),
    ok = F.filter((x) => x[2]).length,
    n = C.fresh(c),
    mine = c.calls[0],
    li = (i, x) => `<li>${ICON[i]}<div>${esc(x.t)}${refs(x.refs)}</div></li>`;
  const rules = `<ul class=sig>${F.map((x) => `<li>${ICON[x[2] === null ? 'na' : x[2] ? 'yes' : x[3] ? 'no' : 'mid']}<div>${esc(x[0])}${x[1] ? `<small>${esc(x[1])}</small>` : ''}</div></li>`).join('')}</ul>`;
  const areas = `<ul class=sig>${AREAS.map((k) => {
    const x = c.a.areas[k];
    return `<li>${ICON[{ strong: 'yes', mixed: 'mid', weak: 'no' }[x.r] || 'na']}<div><b>${k}</b><small>${esc(x.why || 'Not enough to say')}</small>${refs(x.refs)}</div></li>`;
  }).join('')}</ul>`;
  const like = r.like?.length
    ? `<h3>Calls Like This</h3>${r.like.map((p) => `<div class=like>${p.id && S.co[p.id] ? `<button data-a=go data-id="${p.id}"><b>${esc(p.n)}</b></button>` : `<b>${esc(p.n)}</b>`}<span class=soft> ${esc(p.o)}${p.at ? `, ${esc(day(p.at))}` : ''}</span><br>${esc(p.t)}<small>Your reason: ${esc(p.w)}</small></div>`).join('')}`
    : '';
  const own = `<h3>Your Call</h3><div class=seg aria-label="Your call">${['Meet', 'Watch', 'Pass'].map((k) => `<button data-a=call data-id="${c.id}" data-k=${k} aria-pressed=${mine?.call === k} aria-selected=${mine?.call === k}>${k}</button>`).join('')}</div>${mine ? `<textarea data-why="${c.id}" rows=2 aria-label="Your reason" placeholder="Why? ${NAME} remembers this for the next one">${esc(mine.text)}</textarea>${mine.said && mine.call !== mine.said ? '<p class="soft small">You disagree with the recommendation. Both are kept.</p>' : ''}` : ''}${c.calls
    .slice(1, 5)
    .map((x) => `<p class="soft small">${day(x.at)}: ${x.call}${x.text ? `. ${esc(x.text)}` : ''}</p>`)
    .join('')}`;
  const was = c.recs.find((x) => x !== r && x.said !== v[0]);
  const main = `${c.turned || n > 0 ? `<div class=stale><span>${c.turned ? `News on ${esc(c.turned.k.toLowerCase())}` : `${n} new since this`}</span><button class="btn white sm" data-a=verdict data-id="${c.id}">Update</button></div>` : ''}<h3>${NAME} Recommendation</h3><h2 class=say>${v[0]}</h2><ul class=sig>${r.pro
    .slice(0, U.wide ? 3 : 2)
    .map((x) => li('yes', x))
    .join('')}${r.con
    .slice(0, U.wide ? 3 : 2)
    .map((x) => li('mid', x))
    .join(
      '',
    )}</ul>${r.stop ? `<p class=soft>One fact settled it, so Arc stopped there and saved the rest.</p>${S.ai.on ? `<button class="btn quiet" style="margin-top:10px" data-a=deeper data-id="${c.id}">Look Deeper</button>` : ''}` : ''}${r.turn ? `<p><b>Would change it:</b> ${esc(r.turn.t)}</p>` : ''}${r.ask?.length ? `<h3 style="margin-top:14px">Ask In The First Call</h3><ol class=qs>${r.ask.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>` : ''}<p class=rf style="margin-top:9px">${day(r.at)}${r.stop ? ', from your thesis' : `, ${C.modelName(r.model)}`}${S.th.sample ? ', judged on the sample thesis' : ''}${was ? `. Was ${esc(was.said.toLowerCase())} on ${day(was.at)}` : ''}</p>`;
  return U.wide
    ? `<div class=vw><div class="glass pad rec">${main}</div><div class=stk><div class="glass pad mine">${own}</div>${reach(c)}${like ? `<div class="glass pad">${like}</div>` : ''}</div>${r.stop ? '' : `<div class="glass pad fitb"><div>${ring(ok / F.length, `${ok}/${F.length}`, '', 92)}<h3>Fits ${ok} of ${F.length} thesis rules</h3></div>${rules}</div>`}${r.stop ? '' : `<div class="glass pad fitb"><h3 style="margin-bottom:14px">How Each Area Rates</h3>${areas}</div>`}</div>`
    : `<div class="pv rec">${main}</div><div class="mine box">${own}</div>${reach(c)}${like ? `<div class=box>${like}</div>` : ''}${r.stop ? '' : `<details data-d=fit ${U.fit ? 'open' : ''}><summary>${ring(ok / F.length, '', '', 30)}<span>Fits ${ok} of ${F.length} thesis rules</span>${G.down}</summary>${rules}</details>`}${r.stop ? '' : `<details data-d=areas ${U.areas ? 'open' : ''}><summary><span>How Each Area Rates</span>${G.down}</summary>${areas}</details>`}`;
}

/* ---- Reach Out: a first email you can edit and copy, plus a follow-up reminder ---- */
function reach(c) {
  const g = U.wide ? 'glass pad' : 'box',
    j = S.jobs[c.id];
  if (j?.k === 'outreach') return `<div class="${g} reach"><h3>Reach Out</h3>${steps(c, j)}</div>`;
  const due = c.followUp && Date.parse(c.followUp) <= Date.now();
  const rem = `<div class=remind><span class=soft>${c.followUp ? (due ? 'Follow-up due' : `Follow up on ${day(c.followUp)}`) : 'Set a follow-up reminder'}</span><div class=seg2>${[
    ['3 days', 3],
    ['1 week', 7],
    ['2 weeks', 14],
  ]
    .map(([t, n]) => `<button class="btn quiet sm" data-a=remind data-id="${c.id}" data-d=${n}>${t}</button>`)
    .join('')}${c.followUp ? `<button class="btn quiet sm" data-a=remind data-id="${c.id}" data-d=0>Clear</button>` : ''}</div></div>`;
  const d = c.draft;
  if (!d)
    return `<div class="${g} reach"><h3>Reach Out</h3>${S.ai.on ? `<div class=lock><p class=soft>Draft a first email to the founder, grounded in what Arc pulled.</p><button class=btn data-a=draft data-id="${c.id}">Draft Outreach</button></div>` : `<button class=btn data-a=ai>Connect AI</button>`}${rem}</div>`;
  return `<div class="${g} reach"><h3>Reach Out</h3><form class=draftf data-f=draftf data-id="${c.id}"><label class=dsub>Subject<input name=subject data-draftsub="${c.id}" value="${esc(d.subject)}" autocomplete=off></label><textarea name=body data-draftbody="${c.id}" rows=8 aria-label="Email body">${esc(C.signed(S, d.body))}</textarea><div class=acts><button type=button class="btn sm" data-a=copydraft data-id="${c.id}">Copy</button><button type=button class="btn quiet sm" data-a=draft data-id="${c.id}">Redraft</button><button type=button class="btn quiet sm" data-a=nodraft data-id="${c.id}">Discard</button></div></form>${d.note ? `<p class="soft small">${esc(d.note)}</p>` : ''}${rem}</div>`;
}

/* ---- the answer first: a one-glance verdict at the top of the profile, then a finish state once you act ---- */
const TONE = { Meet: 'go', Watch: 'watch', Pass: 'pass' };
export function hero(c) {
  if (S.jobs[c.id]) return '';
  const said = c.calls[0];
  if (c.stage === 'Passed') return finish(c, { ...said, call: 'Pass' });
  if (said) return finish(c, said);
  const r = c.recs[0];
  if (r) {
    const v = C.call(c, S.th),
      t = v[1],
      why = (t === 'Pass' ? r.con[0] || r.pro[0] : r.pro[0] || r.con[0])?.t || '';
    const act =
      t === 'Meet'
        ? `<button class="btn sm" data-a=draft data-id="${c.id}">Draft Outreach</button>`
        : `<button class="btn quiet sm" data-a=call data-id="${c.id}" data-k=${t}>${{ Watch: 'Keep Watching', Pass: 'Pass For Now' }[t]}</button>`;
    return `<div class="qv ${TONE[t]}"><div class=qvl><span class=qvd></span><div><b>${esc(v[0])}</b>${why ? `<span class=soft>${esc(why)}</span>` : ''}</div></div>${act}</div>`;
  }
  if (S.ai.on && c.built && known(c) >= 3)
    return `<div class="qv watch"><div class=qvl><span class=qvd></span><div><b>Profile ready</b><span class=soft>Judge it against ${S.th.sample ? 'the sample thesis' : 'your thesis'}.</span></div></div><button class="btn sm" data-a=verdict data-id="${c.id}">Get Recommendation</button></div>`;
  return '';
}
function finish(c, said) {
  const t = said.call,
    due = c.followUp && Date.parse(c.followUp) <= Date.now();
  const head = { Meet: `You’re meeting ${c.name}`, Watch: `Watching ${c.name}`, Pass: `Passed on ${c.name}` }[t];
  const bits = [
    c.draft ? 'Outreach drafted' : '',
    c.followUp ? (due ? 'Follow-up due' : `Follow-up ${day(c.followUp)}`) : '',
    `In ${c.stage}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const draft =
    t === 'Meet' && S.ai.on
      ? c.draft
        ? `<button class="btn sm" data-a=copydraft data-id="${c.id}">Copy Email</button>`
        : `<button class="btn sm" data-a=draft data-id="${c.id}">Draft Outreach</button>`
      : '';
  const rem =
    !c.followUp && t !== 'Pass'
      ? `<div class=finrem><span class=soft>Remind me in</span><div class=seg2>${[
          ['3 days', 3],
          ['1 week', 7],
          ['2 weeks', 14],
        ]
          .map(([x, n]) => `<button class="btn quiet sm" data-a=remind data-id="${c.id}" data-d=${n}>${x}</button>`)
          .join('')}</div></div>`
      : '';
  const acts = draft || rem ? `<div class=finact>${draft}${rem}</div>` : '';
  return `<div class="fin ${TONE[t]}"><div class=finh><span class=fintk>${G.tick}</span><div><b>${esc(head)}</b><span class=fsub>${esc(bits)}</span></div></div>${acts}</div>`;
}

/* ---- what every button does ---- */
export const clean = () => {
  U.edit = '';
  U.pick = null;
  U.menu = U.ask = false;
};
const focus = (q) => setTimeout(() => $(q)?.focus());
export const ACT = {
  undo: async () => {
    const w = toast.was;
    $('#toast').innerHTML = '';
    if (w) await act('restore', { was: w });
  },
  hint: async (d) => {
    const id = await hooks.ensure(d.id),
      h = await hooks.here(),
      r = await act('fact', { id, k: d.k, v: d.v, q: d.q, url: h.url, from: C.domain(h.url) });
    if (r) toast(`${d.k} added`);
  },
  edit: (d) => {
    U.edit = d.k;
    if (d.k) focus('.ff input');
  },
  miss: (d) => {
    clean();
    U.tab = 'profile';
    U.sec = secOf(d.k);
    U.edit = d.k;
    focus('.ff input');
    setTimeout(() => $('.ff')?.scrollIntoView({ block: 'center' }), 30);
  },
  unpick: () => {
    U.pick = null;
  },
  menu: () => {
    U.menu = !U.menu;
  },
  notes: () => {
    U.nopen = !U.nopen;
  },
  ask: () => {
    U.ask = !U.ask;
    U.menu = false;
    focus('.cap [name=t]');
  },
  sec: (d) => {
    U.sec = U.sec === d.k ? '' : d.k;
    U.edit = '';
  },
  tab: (d) => {
    U.tab = d.k;
    U.nopen = false;
    clean();
  },
  ai: () => hooks.connect(),
  addlead: async (d) => {
    const f = S.finds.find((y) => y.id === d.f),
      y = f?.items[+d.i];
    if (!y) return;
    const res = await act('add', { url: y.url, name: y.name, line: y.line, list: f.title, facts: y.facts });
    if (res) {
      await act('findAdd', { f: d.f, i: +d.i, id: res.r });
      toast(`${y.name} added to your pool`);
    }
  },
  stop: (d) => act('stop', { id: d.id }),
  deeper: (d) => act('deeper', { id: d.id }),
  clear: (d) => act('clear', { id: d.id }),
  verdict: (d) => {
    U.tab = 'verdict';
    return act('verdict', { id: d.id });
  },
  filing: (d) => act('filing', { id: d.id, yes: !!d.y }, d.y ? 'Filing added' : 'Filing left out'),
  nodeck: (d) => act('take', { id: d.id, take: [] }, 'Deck facts discarded'),
  use: (d) => act('use', { id: d.id, k: d.k, i: +d.i }, `${d.k} settled`),
  unnote: (d) => act('unnote', { id: d.id, n: d.n }, 'Note removed'),
  raise: async (d) => {
    const id = await hooks.ensure(d.id),
      h = await hooks.here();
    await act(
      'fact',
      { id, k: 'Raising now', v: d.v, url: h.url, from: C.domain(h.url) },
      d.v === 'Yes' ? 'Marked as raising' : 'Marked as not raising',
    );
  },
  call: (d) => act('call', { id: d.id, v: d.k }, `Saved as ${d.k.toLowerCase()}`).then(() => focus(`[data-why="${d.id}"]`)),
  fds: (d) => {
    U.fold = U.fold === d.id ? '' : d.id;
  },
  refile: (d) => {
    U.fold = d.id;
    setTimeout(() => $('.fdb')?.scrollIntoView({ block: 'center' }), 30);
  },
  unsort: (d) => act('unsort', { id: d.id }, 'Taken out of the folder'),
  noans: (d) => act('noans', { id: d.id }),
  draft: (d) => {
    U.tab = 'verdict';
    return act('outreach', { id: d.id });
  },
  nodraft: (d) => act('nodraft', { id: d.id }, 'Draft discarded'),
  remind: (d) => act('remind', { id: d.id, days: +d.d }, +d.d ? 'Reminder set' : 'Reminder cleared'),
  copydraft: async (d) => {
    const x = S.co[d.id]?.draft;
    if (!x) return;
    try {
      await navigator.clipboard.writeText(`Subject: ${x.subject}\n\n${C.signed(S, x.body)}`);
      toast('Copied to clipboard');
    } catch {
      toast('Could not copy');
    }
  },
};
export const FORM = {
  fact: async (d, v) => {
    const id = await hooks.ensure(d.id),
      h = await hooks.here(),
      r = await act('fact', { id, k: d.k, v: v.v, url: h.url, from: C.domain(h.url) });
    if (r) {
      U.edit = '';
      toast(
        {
          same: 'Matches what you had. Source added',
          changed: `${d.k} updated, old value kept`,
          clash: 'That disagrees with another source',
        }[r.r] || `${d.k} added`,
      );
    }
  },
  async cap(d, v) {
    const p = U.pick;
    if (p) {
      const id = await hooks.ensure(d.id);
      if (v.k) {
        const r = await act('fact', { id, k: v.k, v: p.t, q: p.t, url: p.url, from: C.domain(p.url) });
        if (r) {
          U.pick = null;
          U.tab = 'profile';
          U.sec = secOf(v.k);
          toast(`${v.k} added`);
        }
      } else {
        const r = await act('note', { id, kind: 'quote', t: p.t, url: p.url, title: p.title }, 'Quote saved');
        if (r) {
          U.pick = null;
          U.nopen = true;
        }
      }
      return;
    }
    const t = (v.t || '').trim();
    if (!t) return;
    const id = await hooks.ensure(d.id);
    if (U.ask) {
      U.ask = false;
      return act('ask', { id, q: t });
    }
    const link = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#]\S*)?$/i.test(t),
      h = await hooks.here();
    U.nopen = true;
    await act(
      'note',
      link
        ? { id, kind: 'link', t: t.replace(/^https?:\/\//, ''), url: /^https?:/i.test(t) ? t : 'https://' + t }
        : { id, t, url: h.url, title: h.title },
      link ? 'Link saved' : 'Note saved',
    );
    focus('.cap [name=t]');
  },
  deck: async (d, v, fd) => {
    const take = fd.getAll('k').map(Number),
      r = await act('take', { id: d.id, take, finds: fd.getAll('w').map(Number) });
    if (r) {
      U.sec = 'Funding';
      toast(r.r ? plural(r.r, 'fact') + ' added' : 'Nothing added');
    }
  },
  newfold: async (d, v) => {
    const r = await act('folder', { name: v.a });
    if (!r) return 0;
    await act('infold', { id: d.id, f: r.r, on: true });
    toast(`Added to ${v.a.trim()}`);
  },
  draftf: (d, v) => act('draftEdit', { id: d.id, subject: v.subject, body: v.body }),
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) {
    if (U.menu && !e.target.closest('.dock')) {
      U.menu = false;
      draw();
    }
    return;
  }
  const f = ACT[b.dataset.a];
  if (!f || b.disabled) return;
  let r;
  try {
    r = f(b.dataset, b, e);
  } catch (x) {
    toast(x.message);
  }
  if (r?.then) {
    b.disabled = true;
    await r.catch((x) => toast(x.message));
    b.disabled = false;
  }
  if (r !== 1) draw();
});
document.addEventListener('submit', async (e) => {
  const m = e.target.dataset.f;
  if (!FORM[m]) return;
  e.preventDefault();
  const fd = new FormData(e.target),
    b = $('button:not([type=button])', e.target);
  if (b?.disabled) return;
  if (b) b.disabled = true;
  let ok = 1;
  try {
    ok = await FORM[m](e.target.dataset, Object.fromEntries(fd), fd, e.target);
  } catch (x) {
    toast(x.message);
    ok = 0;
  }
  if (b) b.disabled = false;
  if (ok !== 0) done = m;
  draw();
});
let wt;
document.addEventListener('input', (e) => {
  const t = e.target,
    w = t.dataset?.why,
    db = t.dataset?.draftbody,
    ds = t.dataset?.draftsub;
  if (!w && !db && !ds) return;
  const arg = w
    ? ['why', { id: w, v: t.value }]
    : db
      ? ['draftEdit', { id: db, body: t.value }]
      : ['draftEdit', { id: ds, subject: t.value }];
  clearTimeout(wt);
  wt = setTimeout(() => send(...arg).catch(() => {}), 500);
});
addEventListener('pagehide', () => {
  const t = document.activeElement,
    s = t?.dataset || {};
  if (s.why) send('why', { id: s.why, v: t.value }).catch(() => {});
  else if (s.draftbody) send('draftEdit', { id: s.draftbody, body: t.value }).catch(() => {});
  else if (s.draftsub) send('draftEdit', { id: s.draftsub, subject: t.value }).catch(() => {});
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.model !== undefined) {
    await act('ai', { set: { model: t.value } });
    draw();
  } else if (t.dataset.infold) {
    await act('infold', { id: t.dataset.id, f: t.dataset.infold, on: t.checked });
    draw();
  } else if (t.dataset.deck) {
    const f = t.files[0],
      id = t.dataset.deck;
    U.menu = false;
    if (!f) return;
    if (f.size > 22e6) toast('That file is too big. Keep it under 22 MB');
    else {
      const data = await new Promise((r) => {
        const R = new FileReader();
        R.onload = () => r(R.result.split(',')[1] || '');
        R.readAsDataURL(f);
      });
      U.tab = 'profile';
      await act('deck', { id: await hooks.ensure(id), name: f.name, data });
    }
    draw();
  }
});
document.addEventListener(
  'toggle',
  (e) => {
    const d = e.target.dataset?.d;
    if (d) U[d] = e.target.open;
  },
  true,
);

/* ---- draw: the white pill slides, numbers count up, and half-typed text is never lost ---- */
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let done = '',
  key = '';
const fieldKey = (t) =>
  t.dataset.why
    ? 'why' + t.dataset.why
    : t.form && t.name
      ? [t.form.dataset.f, t.form.dataset.id, t.form.dataset.k, t.name].join()
      : t.id || '';
const slide = (t) => t.style.setProperty('--p', ((t.value - t.min) / (t.max - t.min)) * 100 + '%');
document.addEventListener('input', (e) => {
  if (e.target.type === 'range') slide(e.target);
});
function pills(old) {
  $$('.seg[aria-label]').forEach((s) => {
    const b = $('[aria-selected=true]', s);
    if (!b) return;
    s.classList.add('pl');
    const i = document.createElement('i');
    i.className = 'pill';
    i.style.cssText = `left:${b.offsetLeft}px;width:${b.offsetWidth}px`;
    s.prepend(i);
    const o = old[s.getAttribute('aria-label')];
    if (o && !still && o[0] !== b.offsetLeft)
      (b.animate([{ color: U.wide ? '#fff' : '#0e1416' }, { color: getComputedStyle(b).color }], 240),
        i.animate(
          [
            { left: o[0] + 'px', width: o[1] + 'px' },
            { left: b.offsetLeft + 'px', width: b.offsetWidth + 'px' },
          ],
          { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' },
        ));
    if (s.scrollWidth > s.clientWidth) s.scrollLeft = b.offsetLeft - 60;
  });
}
function count(s) {
  if (still) return;
  $$('[data-n]').forEach((b) => {
    if (b.tagName === 'BUTTON') return;
    const t = b.textContent,
      m = /[\d.,]+/.exec(t);
    if (!m) return;
    const n = parseFloat(m[0].replace(/,/g, '')),
      dp = (m[0].split('.')[1] || '').length;
    if (!n) return;
    (function f(x) {
      const p = Math.min(1, Math.max(0, (x - s) / 650)),
        q = 1 - (1 - p) ** 3;
      b.textContent = p < 1 ? t.replace(m[0], (n * q).toFixed(dp)) : t;
      p < 1 && b.isConnected && requestAnimationFrame(f);
    })(s);
  });
}
/* a page opens in order the first time you see it: tiles, then numbers and rings, then rows. After that it is one quick fade.
   Only what is on screen moves. A redraw halfway through carries on from the same moment */
const EASE = 'cubic-bezier(.2,.8,.2,1)',
  LONG = 900,
  opened = new Set();
let t0 = -1e9,
  full = false,
  side = false;
const NEAT = '#v>*:not(.leads):not(.g12):not(.board):not(.two1),#v>.two1>*,#v>.g12>*:not(.stk),#v .stk>*,#v>.board>*,#v .th>*',
  ROWS = '#v .nd,#v .ln1,#v .tgh,#v button.tgr,#v .lead,#v .kc,#v .orb,#v .fr,#v .ch';
const seen1 = (q) =>
  $$(q).filter((e) => {
    const r = e.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0 && r.width;
  });
function opening(at) {
  const go = (e, k, delay, duration) => {
    if (at < delay + duration) e.animate(k, { delay, duration, easing: EASE, fill: 'backwards' }).currentTime = at;
  };
  const A = seen1(NEAT).filter((e) => !hooks.skip(e)),
    B = full ? seen1(ROWS) : [],
    rings = full ? $$('#v .ring .arc') : [],
    C = full && side ? $$('.side .firm,.side .sr,.side .cl h3,.side .si') : [];
  A.forEach((e, i) =>
    full
      ? go(
          e,
          [
            { opacity: 0, scale: '.975', translate: '0 8px' },
            { opacity: 1, scale: '1', translate: '0 0' },
          ],
          Math.min(i * 45, 270),
          380,
        )
      : go(
          e,
          [
            { opacity: 0, translate: '0 5px' },
            { opacity: 1, translate: '0 0' },
          ],
          0,
          220,
        ),
  );
  B.forEach((e, i) =>
    go(
      e,
      [
        { opacity: 0, translate: '0 7px' },
        { opacity: 1, translate: '0 0' },
      ],
      220 + Math.min(i * 26, 340),
      320,
    ),
  );
  C.forEach((e, i) =>
    go(
      e,
      [
        { opacity: 0, translate: '-8px 0' },
        { opacity: 1, translate: '0 0' },
      ],
      Math.min(i * 24, 420),
      340,
    ),
  );
  rings.forEach((e) => go(e, [{ strokeDasharray: `0 ${getComputedStyle(e).getPropertyValue('--c')}` }, {}], 160, 700));
}
/* while a lookup runs, the bar slides from where it was and new facts fade in one after another */
const bars = new Map(),
  facts1 = new Map();
function working() {
  const P = $$('[data-pg]');
  if (!P.length) {
    bars.clear();
    facts1.clear();
    return;
  }
  P.forEach((p) => {
    const id = p.dataset.pg,
      i = p.firstElementChild,
      w = parseFloat(i.style.width),
      b = bars.get(id) || { a: 0, w: 0, t: 0 },
      now = performance.now();
    if (b.w !== w) {
      b.a = b.w;
      b.w = w;
      b.t = now;
      bars.set(id, b);
    }
    if (!still && now - b.t < 700)
      i.animate([{ width: b.a + '%' }, { width: w + '%' }], { duration: 700, easing: EASE }).currentTime = now - b.t;
  });
  const now = performance.now();
  let n = 0;
  $$('.fdr').forEach((r) => {
    const k = r.dataset.fk;
    if (!facts1.has(k)) facts1.set(k, now + 70 * n++);
    const at = now - facts1.get(k);
    if (!still && at < 450)
      r.animate(
        [
          { opacity: 0, filter: 'blur(6px)', translate: '0 6px' },
          { opacity: 1, filter: 'blur(0)', translate: '0 0' },
        ],
        { duration: 450, delay: Math.max(0, -at), easing: EASE, fill: 'backwards' },
      ).currentTime = Math.max(0, at);
  });
}
/* the chosen shade colours everything that is not neutral */
let lit = '';
function light() {
  const s = C.shade(S);
  if (lit === s.id) return;
  lit = s.id;
  const y = document.documentElement.style,
    [p, q] = U.wide ? [s.leaf, s.to] : [s.pop, s.pto];
  document.documentElement.classList.toggle('art', !!s.art);
  for (const [k, v] of [
    ['--leaf', p],
    ['--fill', q ? `linear-gradient(100deg,${p},${q})` : 'none'],
    ['--art', s.art ? `url(assets/g/${s.id}.jpg)` : 'none'],
    ['--base', s.base || '#0f1214'],
    ['--leafink', s.ink],
    ['--leafdk', s.dk],
    ['--iced', U.wide ? s.num : 'currentColor'],
  ])
    y.setProperty(k, v);
}
export function draw() {
  if (!S) return;
  light();
  const old = {};
  $$('.seg.pl').forEach((s) => {
    const p = $('.pill', s);
    if (p) old[s.getAttribute('aria-label')] = [p.offsetLeft, p.offsetWidth];
  });
  const at = document.activeElement,
    on = at && at !== document.body ? fieldKey(at) : '',
    held = new Map(),
    boxes = new Map();
  $$('#stage input:not([type=file]),#stage textarea,#stage select[name]').forEach((t) => {
    const k = fieldKey(t);
    if (!k || (done && t.form?.dataset.f === done)) return;
    if (t.type === 'checkbox') boxes.set(k + t.value, t.checked);
    else if (t.tagName !== 'SELECT' && t.value !== t.defaultValue) held.set(k, t.value);
  });
  done = '';
  const sel = on && at.selectionStart !== undefined && at.type !== 'checkbox' ? [at.selectionStart, at.selectionEnd] : null,
    k = paint();
  pills(old);
  $$('input[type=range]').forEach(slide);
  $$('#stage input:not([type=file]),#stage textarea').forEach((t) => {
    const n = fieldKey(t);
    if (!n) return;
    if (t.type === 'checkbox') {
      if (boxes.has(n + t.value)) t.checked = boxes.get(n + t.value);
    } else if (held.has(n)) t.value = held.get(n);
    if (n === on && t.type !== 'checkbox') {
      t.focus({ preventScroll: true });
      if (sel)
        try {
          t.setSelectionRange(...sel);
        } catch {}
    }
  });
  if (k !== key) {
    if (U.wide) {
      side = !key || key === 'hi';
      full = !opened.has(k);
      opened.add(k);
      t0 = performance.now();
      if (full) count(t0 + 120);
    } else $('.pbody')?.classList.add('fade');
    key = k;
  }
  if (U.wide && !still && performance.now() - t0 < LONG) opening(performance.now() - t0);
  working();
  hooks.drawn();
}
