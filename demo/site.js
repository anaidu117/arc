/* The full website: pool, companies, thesis, your AI. */
import * as C from './core.js';
import * as O from './org.js';
import * as M0 from './motion.js';
import { GOOGLE_ID, HOME, TRY } from './config.js';
import { briefFrom } from './mcp/source.js';
import {
  ICON,
  S,
  U,
  G,
  LOGO,
  $,
  $$,
  esc,
  tile,
  face,
  ring,
  ago,
  day,
  load,
  send,
  act,
  toast,
  hooks,
  onDraw,
  draw,
  steps,
  pct,
  busy,
  runs,
  know,
  start,
  folders,
  asks,
  tried,
  searched,
  facts,
  adds,
  factRow,
  form,
  two,
  srcLine,
  about,
  composer,
  verdict,
  hero,
  clean,
  ACT,
  FORM,
  plural,
  NONE,
  foundOn,
} from './ui.js';
const { OPT, SEC, ALL, AREAS } = C;
U.wide = true;
Object.assign(U, {
  dt: 'raises',
  rq: '',
  rall: 0,
  rfirst: 0,
  rmore: 40,
  lopen: '',
  list: '',
  page: 'pool',
  co: '',
  fid: '',
  pv: 'over',
  t: null,
  fe: null,
  fp: false,
  pq: '',
  fs: ['touched', -1],
  more: {},
  ts: 'Focus',
  filter: '',
  log: false,
  rail: false,
  find: null,
  at: 0,
  draft: null,
  imp: null,
  paste: false,
  reading: '',
});
const pool = () => Object.values(S.co).filter((c) => c.saved),
  M = Object.fromEntries(SEC);
hooks.connect = () => {
  go('ai');
  draw();
  setTimeout(() => $('[name=key]')?.focus());
};
hooks.here = async () => ({ url: '', title: '' });
/* ---- where you are, kept in the address so Back works ---- */
const route = () => {
  const h = location.hash.slice(1).split('/').map(decodeURIComponent);
  clean();
  U.page = ['pool', 'find', 'co', 'thesis', 'ai', 'folder', 'tidy', 'me'].includes(h[0]) ? h[0] : 'pool';
  U.vn = false;
  U.vd = '';
  if (U.page === 'pool') {
    U.pv = ['table', 'view'].includes(h[1]) ? 'table' : 'over';
    if (h[1] === 'view') {
      if (T().view !== h[2]) {
        U.t = (S && viewOf(h[2])) || plain();
        U.fo = false;
      }
    } else if (T().view) {
      U.t = plain();
      U.fo = false;
    }
  }
  if (U.page === 'folder') {
    if (U.fid !== h[1]) {
      U.fe = null;
      U.fp = U.fdel = false;
      U.pq = '';
    }
    U.fid = h[1] || 'new';
    if (S && U.fid !== 'new' && !(S.folders || []).some((f) => f.id === U.fid)) U.page = 'pool';
  } else U.fe = null;
  if (U.page === 'co') {
    U.co = h[1];
    if (S?.co[U.co]) keep('recent', [U.co, ...(keep('recent') || []).filter((x) => x !== U.co)].slice(0, 8));
    U.tab = h[2] === 'verdict' ? 'verdict' : 'profile';
    if (S && !S.co[U.co]) U.page = 'pool';
  }
  if (U.page === 'thesis' && h[1]) U.ts = h[1];
  if (U.page === 'ai') {
    U.page = 'me';
    U.toai = 1;
  }
  if (U.page === 'me') U.mt = ['record', 'taste'].includes(h[1]) ? h[1] : 'about';
  if (U.page === 'find' && h[1]) U.dt = h[1];
};
/* each stop in the history remembers how far down it was, so Back lands on the same row */
history.scrollRestoration = 'manual';
let sc,
  land = null;
const mark = () => {
  clearTimeout(sc);
  history.replaceState({ y: Math.round(scrollY) }, '');
};
addEventListener(
  'scroll',
  () => {
    clearTimeout(sc);
    sc = setTimeout(mark, 140);
  },
  { passive: true },
);
const go = (...p) => {
  const h = '#' + p.map(encodeURIComponent).join('/');
  if (location.hash !== h) {
    mark();
    history.pushState(null, '', h);
  }
  route();
  scrollTo(0, 0);
};
addEventListener('popstate', (e) => {
  clearTimeout(sc);
  land = e.state?.y || 0;
  route();
  draw();
});
addEventListener('hashchange', () => {
  route();
  draw();
});

/* worked out once for each change to the pool, not on every draw */
let TIDY = null;
const tidied = () => {
  if (TIDY?.S !== S) TIDY = { S, ...O.tidy(S, pool()) };
  return TIDY;
};
const av = (s = '') =>
  `<i class="av ${s}">${/^data:image\//.test(S.who?.pic || '') ? `<img src="${esc(S.who.pic)}" alt="">` : who() ? esc([...who()][0].toUpperCase()) : G.you}</i>`;
function shell() {
  const fresh1 = U.page === 'co' && S.co[U.co]?.sorted,
    L = pool(),
    need = L.filter((c) => C.status(S, c).g === 'you').length,
    on = (k) => (U.page === k && !(k === 'pool' && U.pv === 'table' && T().view) ? 'aria-current=page' : '');
  const it = (a, i, t, n, cur) =>
    `<button class=si ${a} ${cur} aria-label="${t}" title="${t}">${i}<span>${t}</span>${n ? `<em>${n}</em>` : ''}</button>`;
  return `<main id=stage><div class="site ${U.rail ? 'slim' : ''}"><aside class="glass side"><div class=pnl>${brand()}<button class=sr data-a=find aria-label=Search>${G.find}<span>Search</span><kbd>⌘K</kbd></button><nav aria-label=Main>${it('data-a=nav data-k=pool', G.pool, 'Pool', need, on('pool'))}${it('data-a=nav data-k=find', G.compass, 'Discover', S.finds?.some((f) => f.kind === 'claude') ? leads(true).filter((x) => x.s === 'new').length : 0, on('find'))}${it('data-a=nav data-k=thesis', G.aim, 'Thesis', 0, on('thesis'))}</nav><div class=cl><h3>Folders</h3>${(S.folders || []).map((f) => `<button class="si sf ${fresh1 && Date.now() - Date.parse(fresh1.at) < 864e5 && fresh1.f.includes(f.id) ? 'got' : ''}" data-a=to data-p="folder/${f.id}" data-dropf="${f.id}" ${U.page === 'folder' && U.fid === f.id ? 'aria-current=page' : ''} title="${esc(f.name)}">${G.folder}<span>${esc(f.name)}</span><small>${L.filter((c) => O.inside(S, f, c)).length}</small></button>`).join('')}${tidied().ideas.length ? `<button class="si sf tdy" data-a=to data-p=tidy ${on('tidy')} title="Tidy Up">${G.folder}<span>Tidy Up</span><small>${tidied().ideas.length}</small></button>` : ''}<button class="si sf nf" data-a=to data-p="folder/new" title="New folder">${G.plus}<span>New Folder</span></button>${
    L.length
      ? `<h3>Views</h3>${views()
          .map(
            (v) =>
              `<button class="si sf sv" data-a=to data-p="pool/view/${v.id}" ${U.page === 'pool' && U.pv === 'table' && T().view === v.id ? 'aria-current=page' : ''} title="${esc(v.name)}"><span>${esc(v.name)}</span><small>${v.n}</small></button>`,
          )
          .join('')}<h3>Recent</h3>${recent()
          .map((c) => [c, C.status(S, c)])
          .map(
            ([c, s]) =>
              `<button class="si ci" data-a=go data-id="${c.id}" data-drag="${c.id}" draggable=true ${U.page === 'co' && U.co === c.id ? 'aria-current=page' : ''} title="${esc(c.name)}: ${esc(s.t)}"><i class=lg>${tile(c, 'xs')}<i class="dot ${s.g}"></i></i><span>${esc(c.name)}</span></button>`,
          )
          .join('')}`
      : ''
  }</div><button class="si meb" data-a=nav data-k=me ${on('me')} title="Your Profile" aria-label="Your Profile">${av()}<span>${esc(who() || 'Your Profile')}</span></button><button class="si aib" data-a=nav data-k=ai ${on('ai')} title="${S.ai.on ? C.providerName(S.ai.model) : 'Connect AI'}">${G.ai}<span>${S.ai.on ? C.providerName(S.ai.model) : 'Connect AI'}</span>${S.ai.on ? `<small>${C.modelName(S.ai.model)}</small>` : ''}</button></div><div class=strip><button class=new data-a=find aria-label="Add a company" title="Add a company">${G.plus}</button><button data-a=log aria-label=Activity title=Activity aria-pressed=${U.log}>${G.clock}</button><button class=end data-a=rail aria-label="${U.rail ? 'Expand' : 'Collapse'} sidebar" title="${U.rail ? 'Expand' : 'Collapse'}">${G.side}</button></div></aside>${brand('mtop')}<section class=view0 id=v>${TRY && U.page === 'pool' && self === top ? `<div class="glass tryit"><p>Real companies, made-up investor. Nothing here is saved.</p><a class="btn sm" href="${TRY}">Add Chrome Extension</a></div>` : ''}${{ pool: U.pv === 'over' ? home : table, folder, find: discover, thesis, co: company, tidy, me }[U.page]()}</section>${
    U.log
      ? `<aside class="glass log"><div class=rowy><h2>Activity</h2><button class=rd data-a=log aria-label=Close>${G.x}</button></div>${
          S.log
            .slice(0, 30)
            .map(
              (l) => `<button data-a=go data-id="${l.id}">${esc(l.t)}<small>${esc(S.co[l.id]?.name || '')}, ${ago(l.at)}</small></button>`,
            )
            .join('') || '<p class=soft>Nothing yet.</p>'
        }</aside>`
      : ''
  }</div><nav class="glass mob" aria-label=Main>${it('data-a=nav data-k=pool', G.pool, 'Pool', 0, on('pool'))}${it('data-a=nav data-k=find', G.compass, 'Discover', 0, on('find'))}${it('data-a=nav data-k=thesis', G.aim, 'Thesis', 0, on('thesis'))}${it('data-a=nav data-k=me', G.you, 'Profile', 0, on('me'))}${it('data-a=find', G.find, 'Search', 0, '')}</nav></main>`;
}
/* ---- pool ---- */
const FIL = {
  sig: ['New signals', (c) => !!c.sig],
  raise: ['Raising now', (c) => C.raising(c) === 'yes' && c.stage !== 'Passed'],
  meet: ['Worth a meeting', (c) => c.recs.length && c.stage !== 'Passed' && C.call(c, S.th)[1] === 'Meet'],
  clash: ['Facts disagree', (c) => C.clash(c).length],
  todo: ['Not screened', (c) => !c.built && c.stage !== 'Passed' && !S.jobs[c.id]],
};
function home() {
  const L = pool().map((c) => [c, C.status(S, c)]),
    by = (g) => L.filter((x) => x[1].g === g),
    Y = by('you'),
    n = Y.length,
    dec = L.filter((x) => x[0].calls.length).length,
    W = 'no,one,two,three,four,five,six,seven,eight,nine'.split(',');
  if (!L.length)
    return `<header class=hd><h1>Deal Pool</h1></header><section class="glass hero1" style="padding:34px"><div class=first><h2 style="margin:0">Add your first company</h2><p class=ph1>Open any company’s website and press Arc in the toolbar. Or paste a website here.</p><form data-f=addco><input name=u placeholder="company.com" aria-label="Company website" autocomplete=off required><button class="btn white">Add Company</button></form></div></section><div class=two1 style="margin-top:14px"><section class="glass pad lock"><h3>Your Thesis</h3><p class=soft>${S.th.sample ? 'A sample is loaded. Make it yours, or paste the one you have.' : 'Saved. Recommendations are judged against it.'}</p><button class="btn quiet sm" data-a=nav data-k=thesis>Open Thesis</button></section><section class="glass pad lock"><h3>Screening API</h3><p class=soft>${S.ai.on ? C.providerName(S.ai.model) + ' is connected.' : 'Connect AI to build profiles and get recommendations.'}</p>${S.ai.on ? '' : '<button class="btn quiet sm" data-a=ai>Connect AI</button>'}</section></div>`;
  const rim = L.slice(0, 14)
    .map(([c, s], i, A) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / A.length;
      return `<button class="orb ${s.g}" data-a=go data-id="${c.id}" title="${esc(c.name)}" aria-label="${esc(c.name)}" style="left:${50 + 46 * Math.cos(a)}%;top:${50 + 46 * Math.sin(a)}%">${face(c)}</button>`;
    })
    .join('');
  const F = U.filter && FIL[U.filter],
    LS = [...new Set(L.flatMap((x) => x[0].lists || []))],
    B = L.filter((x) => (!F || F[1](x[0])) && (!U.list || x[0].lists?.includes(U.list)));
  return `<header class=hd><h1>Deal Pool</h1>${both()}</header><div class=g12><section class="glass hero1 s8"><div><h2>${n ? C.cap(W[n] || String(n)) + (n > 1 ? ' companies need you' : ' company needs you') : 'Nothing needs you'}</h2>${
    Y.slice(0, 4)
      .map(
        ([c, s], i) =>
          `<div class="nd ${i ? 'nq' : ''}"><button data-a=go data-id="${c.id}" data-t="${s.tab || ''}" class=lrow>${tile(c, 'sm')}<span><b>${esc(c.name)}</b><span>${esc(s.a === 'verdict' && !c.recs.length ? c.line || c.url : s.t)}</span></span></button>${i && s.a === 'verdict' && !c.recs.length ? '<span class=ndr aria-hidden=true>Ready</span>' : ''}<button class="btn ${i ? 'quiet' : 'main'} sm" data-a=${s.a || 'go'} data-t="${s.tab || ''}" data-id="${c.id}">${s.b}</button></div>`,
      )
      .join('') || '<p>Every company is either running or decided.</p>'
  }${n > 4 ? `<p style="margin-top:8px">${plural(n - 4, 'more')}</p>`.replace('mores', 'more') : ''}</div><div class=orbit>${ring(dec / L.length, `${dec} of ${L.length}`, 'decided', 168)}${rim}</div></section>
  <div class="s4 stk"><section class="glass pad"><h3>Working</h3>${
    by('work')
      .map(([c, s]) => {
        const j = S.jobs[c.id];
        return `<button class=ln1 data-a=go data-id="${c.id}"><b>${esc(c.name)}</b>${busy(s.t)}<div class=prog data-pg="${c.id}"><i style="width:${pct(j)}%"></i></div></button>`;
      })
      .join('') || '<p class=soft>Nothing is running.</p>'
  }</section><section class="glass pad"><h3>Decided</h3>${
    by('done')
      .slice(0, 4)
      .map(([c, s]) => `<button class=ln1 data-a=go data-id="${c.id}"><b>${esc(c.name)}</b><span>${s.t}</span></button>`)
      .join('') || '<p class=soft>No decisions yet.</p>'
  }</section></div>
  ${Object.entries(FIL)
    .filter(([k, [t, f]]) => k !== 'sig' || L.some((x) => f(x[0])))
    .slice(0, 4)
    .map(
      ([k, [t, f]]) =>
        `<button class="glass st s3" data-a=filter data-k=${k} aria-pressed=${U.filter === k}><b data-n>${L.filter((x) => f(x[0])).length}</b><span>${t}</span></button>`,
    )
    .join('')}</div>
  <div class=rowy style="margin:22px 4px 12px"><h2>${U.list ? esc(U.list) : F ? F[0] : 'Every Company'}</h2>${F || U.list ? '<button class="btn quiet sm" data-a=filter data-k="">Show All</button>' : ''}</div>${LS.length ? `<div class=chips style="margin:0 4px 14px">${LS.map((l) => `<button data-a=plist data-k="${esc(l)}" aria-pressed=${U.list === l}>${esc(l)}</button>`).join('')}</div>` : ''}
  <div class=board>${C.STAGES.map((st) => {
    const R = B.filter((x) => x[0].stage === st);
    return `<section class="glass bc" data-drop=${st}><h3>${st}<span>${R.length}</span></h3>${R.map(([c]) => `<button class=kc draggable=true data-drag="${c.id}" data-a=go data-id="${c.id}"><b class=lrow>${tile(c, 'xs')}${esc(c.name)}</b><span>${esc(c.line || c.url)}</span>${C.raising(c) || c.facts['Last round']?.length ? `<span class="${C.raising(c) === 'yes' ? 'hot' : ''}">${esc(C.raising(c) ? C.raiseText(c) : c.facts['Last round'][0].v)}</span>` : ''}${c.recs.length ? `<span>${C.call(c, S.th)[0]}</span>` : ''}</button>`).join('')}</section>`;
  }).join('')}</div>`;
}
/* ---- the pool as one table: grouped, filtered, sorted, and saved as views ---- */
const keep = (k, v) => {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem(k));
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    return null;
  }
};
const plain = () => ({ by: keep('by') || 'Sector', f: {}, sort: ['touched', -1], view: '' });
const viewOf = (id) => {
  const v = O.VIEWS.find((x) => x.id === id);
  if (v) return { ...plain(), f: { is: id }, view: id, name: v.name };
  const s = (S.views || []).find((x) => x.id === id);
  return s && { by: s.by, f: { ...s.f }, sort: s.sort || ['touched', -1], view: id, name: s.name, mine: 1 };
};
const T = () => U.t || (U.t = plain()),
  used = (f) => Object.keys(f).filter((k) => f[k]).length,
  sig = (t) =>
    JSON.stringify([
      t.by,
      Object.entries(t.f)
        .filter((x) => x[1])
        .sort(),
      t.sort,
    ]);
const COLS = [
  ['name', 'Company'],
  ['stage', 'Stage'],
  ['rec', 'Recommendation'],
  ['raising', 'Raising'],
  ['touched', 'Last Touched'],
];
function trow(c, at, by) {
  const r = O.raise(c);
  return `<button class=tgr draggable=true data-drag="${c.id}" data-a=go data-id="${c.id}"><span class=tgn>${tile(c, 'sm')}<span><b>${esc(c.name)}</b><small>${esc(c.sig ? c.sig.t : c.line || c.url)}</small></span></span>${by === 'Stage' ? '' : `<span class=tgs>${c.stage}</span>`}<span class=tgv>${O.rec(S, c) || ''}</span><span class="tgm ${/\d/.test(r) ? 'hot' : ''}">${esc(r)}</span><span class=tgt>${O.stamp(at(c))}</span></button>`;
}
/* no recommendation in sight means no column for it */
const norec = (L) => (L.some((c) => c.recs.length) ? '' : 'norc');
/* one group. It opens and closes, and Arc remembers which */
function tgroup(k, L, by, at, open) {
  const id = `${by}|${k}`,
    o = (U.shut || (U.shut = keep('shut') || {}))[id] ?? open,
    n = U.more?.[id] || 25;
  const h = 56 + (o ? Math.min(n, L.length) * 62.4 + (L.length > n ? 46 : 0) : 0);
  return `<div class=tg style="contain-intrinsic-size:auto ${Math.round(h)}px" ${by === 'Stage' ? `data-drop="${k}"` : ''}><button class=tgh data-a=tgo data-k="${esc(id)}" data-o=${o ? 1 : ''} aria-expanded=${!!o}>${G.down}<b>${esc(by === 'Sector' ? O.title(k) : k)}</b><small>${L.length}</small></button>${
    o
      ? L.slice(0, n)
          .map((c) => trow(c, at, by))
          .join('') +
        (L.length > n ? `<button class=tgx data-a=tgmore data-k="${esc(id)}">Show ${Math.min(60, L.length - n)} More</button>` : '')
      : ''
  }</div>`;
}
const jump = () =>
  `<select class=jump data-jump aria-label="Folders and views"><option value="pool/table">All Companies</option>${(S.folders || []).length ? `<optgroup label=Folders>${S.folders.map((f) => `<option value="folder/${f.id}" ${U.page === 'folder' && U.fid === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</optgroup>` : ''}<optgroup label=Views>${views()
    .map((v) => `<option value="pool/view/${v.id}" ${U.page === 'pool' && T().view === v.id ? 'selected' : ''}>${esc(v.name)}</option>`)
    .join(
      '',
    )}</optgroup><option value="folder/new">New Folder</option>${tidied().ideas.length ? '<option value=tidy>Tidy Up</option>' : ''}</select>`;
const heads = (sort, by) =>
  `<div class="tgr tgc">${COLS.filter((x) => x[0] !== 'stage' || by !== 'Stage')
    .map(
      ([k, t]) =>
        `<button class="tg${{ name: 'n', stage: 's', rec: 'v', raising: 'm', touched: 't' }[k]}" data-a=tsort data-k=${k} title="Sort by ${t.toLowerCase()}">${t}${sort[0] === k ? `<i class="${sort[1] > 0 ? 'up' : ''}">${G.down}</i>` : ''}</button>`,
    )
    .join('')}</div>`;
const both = () =>
  `<div class="seg glass" role=tablist aria-label="Pool view">${[
    ['pool', 'Overview'],
    ['pool/table', 'Table'],
  ]
    .map(([p, t], i) => `<button role=tab data-a=to data-p=${p} aria-selected=${(U.pv === 'over') === !i}>${t}</button>`)
    .join('')}</div>`;
function views() {
  const L = pool();
  return [
    ...O.VIEWS.map((v) => ({ id: v.id, name: v.name, n: L.filter((c) => v.is(S, c)).length })).filter((v) => v.n || T().view === v.id),
    ...(S.views || []).map((v) => ({ id: v.id, name: v.name, n: O.filter(S, L, v.f).length, mine: 1 })),
  ];
}
function table() {
  const P = pool();
  if (!P.length) return home();
  const t = T(),
    L = O.order(S, O.filter(S, P, t.f), t.sort),
    g = O.group(S, L, t.by),
    at = O.touches(S),
    v = t.view && viewOf(t.view),
    n = used(t.f),
    changed = v ? sig(v) !== sig(t) : n > 0,
    open = U.fo;
  const pick = (k) => {
    const [lab, get] = O.FILTERS[k],
      V = [...new Set(k === 'source' ? P.flatMap((c) => (c.lists?.length ? c.lists : [O.source(c)])) : P.map((c) => get(S, c)))]
        .filter(Boolean)
        .sort();
    if (t.f[k] && !V.includes(t.f[k])) V.push(t.f[k]);
    return V.length
      ? `<label class=flb><span>${lab}</span><select data-tf=${k}><option value="">Any</option>${V.map((x) => `<option ${t.f[k] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`
      : '';
  };
  return `<header class=hd><h1>${esc(v ? v.name : 'Deal Pool')}</h1>${jump()}${both()}</header>
  <div class="rowy tbar"><div class=chips><span class=soft>Group by</span>${O.BY.map((b) => `<button data-a=tby data-k="${b}" aria-pressed=${t.by === b}>${b}</button>`).join('')}</div><div class=acts>${changed ? (v?.mine ? '<button class="btn sm" data-a=vupd>Update View</button>' : U.vn ? '' : '<button class="btn sm" data-a=vname>Save This View</button>') : ''}${v?.mine ? (U.vd === t.view ? `<button class="btn quiet sm" data-a=vdel>Yes, Delete View</button><button class="btn quiet sm" data-a=vd0>Keep</button>` : `<button class="btn quiet sm" data-a=vd0>Delete View</button>`) : ''}<div class=fwrap><button class="btn quiet sm" data-a=fopen aria-expanded=${open}>${n - (t.f.is ? 1 : 0) > 0 ? `Filter (${n - (t.f.is ? 1 : 0)})` : 'Filter'}</button>${open ? `<section class=fpop tabindex=-1 role=dialog aria-label=Filter><h3>Filter</h3>${Object.keys(O.FILTERS).map(pick).join('')}<div class=acts>${n ? '<button class="btn quiet sm" data-a=fclear>Clear All</button>' : ''}<button class="btn sm" data-a=fopen>Show ${L.length.toLocaleString()}</button></div></section>` : ''}</div></div></div>
  ${U.vn ? `<form class="glass pad addr vnf" data-f=vsave><input name=a placeholder="Name this view" aria-label="Name this view" maxlength=40 autocomplete=off required><button class="btn sm">Save</button><button type=button class="btn quiet sm" data-a=vname>Cancel</button></form>` : ''}
  ${L.length ? `<section class="glass tgw ${t.by === 'Stage' ? 'nost' : ''} ${norec(L)}">${heads(t.sort, t.by)}${g.map(([k, X], i) => tgroup(k, X, t.by, at, L.length <= 60 || i < 3)).join('')}</section>` : `<section class="glass pad lock"><h2>No companies match</h2><button class="btn quiet sm" data-a=fclear>Show All Companies</button></section>`}`;
}
/* ---- folders ---- */
const ROUNDS = [...OPT.stages, C.LATER];
function editor() {
  const e = U.fe,
    P = pool(),
    n = O.hasRule(e.rule) ? P.filter((c) => O.match(S, e.rule, c)).length : 0,
    src = [...new Set(P.flatMap((c) => (c.lists?.length ? c.lists : [O.source(c)])))].sort();
  const sel = (k, t, V) => {
      const all = [...new Set([...V, ...(e.rule[k] ? [e.rule[k]] : [])])];
      return `<label class=flb><span>${t}</span><select data-fe=${k}><option value="">Any</option>${all.map((x) => `<option ${e.rule[k] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
    },
    I = e.id ? [] : O.ideas(S, P);
  return `<form class="glass pad fed" data-f=fsave>${I.length ? `<div class=chips><span class=soft>Start from</span>${I.map((x, i) => `<button type=button data-a=fidea data-i=${i}>${esc(x.name)} (${x.n})</button>`).join('')}</div>` : ''}<label class=flb><span>Name</span><input name=name value="${esc(e.name)}" placeholder="Health Software" maxlength=40 autocomplete=off required></label>
  <div><h3>Fill It For Me</h3><p class=soft>Companies that match everything you set are added, now and later. Leave it alone to add companies yourself.</p></div>
  <div class=fls>${sel('sector', 'Sector', [...new Set([...O.sectors(S), ...P.map((c) => O.sector(S, c)).filter((x) => x && x !== 'Other')])])}${sel('region', 'Region', O.regions(S))}${sel('round', 'Round', ROUNDS)}${sel('source', 'Source', src)}<label class="flb wd"><span>Mentions</span><input name=words data-few value="${esc(e.rule.words || '')}" placeholder="clinic, dental" maxlength=120 autocomplete=off></label><label class="ck fck"><input type=checkbox name=raising data-fe=raising ${e.rule.raising ? 'checked' : ''}><span>Raising now</span></label></div>
  <p class=soft data-fen>${O.hasRule(e.rule) ? `${plural(n, 'company', 'companies')} in your pool ${n === 1 ? 'matches' : 'match'} now` : 'Nothing is added for you'}</p>
  <div class=acts><button class=btn>${e.id ? 'Save' : 'Create Folder'}</button><button type=button class="btn quiet" data-a=fecancel>Cancel</button>${e.id ? (U.fdel ? `<span class=soft>The companies stay in your pool</span><button type=button class="btn quiet" data-a=fdel data-f="${e.id}">Yes, Delete Folder</button>` : `<button type=button class="btn quiet" data-a=fdel0>Delete Folder</button>`) : ''}</div></form>`;
}
const pickRows = (f) => {
  const q = (U.pq || '').toLowerCase(),
    L = pool()
      .filter((c) => (c.name + ' ' + c.line + ' ' + c.url).toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  return (
    L.slice(0, 40)
      .map(
        (c) =>
          `<label class="ck pkr"><input type=checkbox data-infold="${f.id}" data-id="${c.id}" ${O.inside(S, f, c) ? 'checked' : ''}>${tile(c, 'xs')}<span><b>${esc(c.name)}</b><small>${esc(c.line || c.url)}</small></span></label>`,
      )
      .join('') + (L.length > 40 ? `<p class=soft>${L.length - 40} more. Search to find them.</p>` : '') ||
    '<p class=soft>No company by that name in your pool.</p>'
  );
};
function folder() {
  if (U.fid === 'new') {
    U.fe = U.fe && !U.fe.id ? U.fe : { id: '', name: '', rule: {} };
    return `<header class=hd><h1>New Folder</h1></header>${editor()}`;
  }
  const f = S.folders.find((x) => x.id === U.fid),
    L = O.order(
      S,
      pool().filter((c) => O.inside(S, f, c)),
      U.fs,
    ),
    at = O.touches(S),
    rt = O.ruleText(f.rule),
    ed = U.fe?.id === f.id;
  return `<header class=hd><h1>${esc(f.name)}</h1>${jump()}${ed ? '' : `<button class="btn quiet sm" data-a=fedit>Edit Folder</button><button class="btn sm" data-a=fpick aria-expanded=${!!U.fp}>${U.fp ? 'Done' : 'Add Companies'}</button>`}</header>
  ${ed ? editor() : `<p class="soft fru">${rt ? `Fills itself: ${esc(rt)}` : 'Only holds what you add. Drag a company here from the table, or use Add Companies.'}</p>`}
  ${U.fp && !ed ? `<section class="glass pad fpk"><input data-pq placeholder="Find a company" aria-label="Find a company" autocomplete=off value="${esc(U.pq || '')}"><div class=pkl>${pickRows(f)}</div></section>` : ''}
  ${
    L.length
      ? `<section class="glass tgw nost ${norec(L)}">${heads(U.fs || ['touched', -1], 'Stage')}${O.group(S, L, 'Stage')
          .map(([k, X]) => tgroup(k, X, 'Stage', at, k !== 'Passed'))
          .join('')}</section>`
      : `<section class="glass pad lock"><h2>Nothing in here yet</h2><p class=soft>${rt ? 'Companies appear as soon as one matches.' : 'Add the first company.'}</p></section>`
  }`;
}
/* ---- tidy up: folders worth having, from the companies that have none ---- */
const ticked = (i) => (U.tk || (U.tk = {}))[i.key] ?? !!i.on,
  SAME = { sector: 'Same sector', region: 'Based in the same region', source: 'Came from the same list' };
function tidy() {
  const { n, ideas: I } = tidied(),
    K = I.filter(ticked),
    got = new Set(K.flatMap((i) => i.ids)).size;
  if (!I.length)
    return `<header class=hd><h1>Tidy Up</h1></header><section class="glass pad lock"><h2>${n ? 'Nothing left to suggest' : 'Everything has a folder'}</h2>${n ? `<p class=soft>${plural(n, 'company', 'companies')} without a folder ${n === 1 ? 'has' : 'have'} too little in common</p>` : ''}<button class="btn quiet sm" data-a=nav data-k=pool>Open Pool</button></section>`;
  return `<header class=hd><h1>Tidy Up</h1></header><section class="glass hero1 tdh"><div><h2>${plural(n.toLocaleString(), 'company', 'companies').replace(/^1 companies/, '1 company')} ${n === 1 ? 'has' : 'have'} no folder</h2><p class=soft>${K.length ? `${K.length > 1 ? `These ${K.length} folders` : 'This folder'} would sort ${got.toLocaleString()} of them, and keep sorting new ones` : 'Pick the folders you want'}</p></div><button class="btn main" data-a=tidyup ${K.length ? '' : 'disabled'}>${K.length ? `Create ${plural(K.length, 'Folder')}` : 'Create Folders'}</button></section>
  <div class=tdg>${I.map(
    (i) =>
      `<button class="glass tdc" role=checkbox aria-checked=${ticked(i)} data-a=tick data-k="${esc(i.key)}"><span class=tdt><b>${esc(i.name)}</b><i class=bx>${G.tick}</i></span><span class=tdk>${i.ids
        .slice(0, 5)
        .map((id) => tile(S.co[id], 'sm'))
        .join('')}<em>${plural(i.ids.length, 'company', 'companies')}</em></span><small>${SAME[i.kind]}</small></button>`,
  ).join('')}</div><p class="soft tdf">Every folder can be renamed or deleted. Companies always stay in your pool.</p>`;
}
/* ---- you: how founders see you, what you decided, and what that says about your taste ---- */
const GOO =
  '<svg viewBox="0 0 48 48" width=17 height=17 aria-hidden=true><path fill="#EA4335" d="M24 9.5c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
const seg1 = (n, of) => `<div class=prog><i style="width:${(n / of) * 100}%"></i></div>`;
const wait = (h, n, w) =>
  `<h3>${h}</h3><p class=soft>Shows up after ${O.ENOUGH} ${w}. You have ${n || 'none yet'}${n ? ' so far' : ''}.</p>${seg1(n, O.ENOUGH)}`;
/* the ID comes with Arc, so signing in is one press */
const gid = () => GOOGLE_ID || S.who?.cid || '',
  back1 = () => chrome.identity.getRedirectURL('google'),
  gate = () => !!gid() && !S.who?.google && !keep('nogate');
async function google(cid) {
  const nonce = crypto.randomUUID(),
    u =
      'https://accounts.google.com/o/oauth2/v2/auth?' +
      new URLSearchParams({
        client_id: cid,
        response_type: 'id_token',
        redirect_uri: back1(),
        scope: 'openid email profile',
        nonce,
        prompt: 'select_account',
      });
  let r;
  try {
    r = await chrome.identity.launchWebAuthFlow({ url: u, interactive: true });
  } catch (e) {
    toast(/approve|cancel|closed/i.test(e.message) ? 'Sign-in was closed before it finished' : 'Google did not open. Try again');
    return 0;
  }
  let k;
  try {
    const t = new URLSearchParams(new URL(r).hash.slice(1)).get('id_token');
    k = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0))),
    );
  } catch {}
  if (!k || k.nonce !== nonce || k.aud !== cid || !/^(https:\/\/)?accounts\.google\.com$/.test(k.iss) || k.exp * 1000 < Date.now()) {
    toast('Google’s answer could not be checked. Try again');
    return 0;
  }
  /* fills what is blank and never replaces what you typed. A first name grows into the full one */
  const w = S.who || {},
    set = { google: k.email || 'Google' },
    n = who();
  if (k.name && (!n || k.name.toLowerCase().startsWith(n.toLowerCase() + ' '))) set.name = k.name;
  if (!w.email && k.email) set.email = k.email;
  if (!w.pic && /^https:\/\/[\w-]+\.googleusercontent\.com\//.test(k.picture || ''))
    try {
      const p = await fetch(k.picture.replace(/=s\d+(-c)?$/, '=s256-c'), { credentials: 'omit' });
      if (p.ok) set.pic = await square(await p.blob());
    } catch {}
  if (!(await act('who', { set }))) return 0;
  toast(`Signed in as ${set.google}`);
  return 1;
}
/* any picture becomes a small square. Tall ones keep more of the top, where faces are */
async function square(blob) {
  const m = await createImageBitmap(blob),
    s = Math.min(m.width, m.height),
    v = document.createElement('canvas');
  v.width = v.height = 256;
  const g = v.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 256, 256);
  g.drawImage(m, (m.width - s) / 2, (m.height - s) * 0.3, s, s, 0, 0, 256, 256);
  return v.toDataURL('image/webp', 0.88);
}
const photo = async (f) => {
  if (!f) return;
  if (f.size > 25e6) return toast('That picture is too big');
  let pic;
  try {
    pic = await square(f);
  } catch {
    return toast('That file is not a picture Arc can open');
  }
  if (await act('who', { set: { pic } })) toast('Photo saved');
  draw();
};
/* one row: what it is, what it says now, and a press to change it */
const isOpen = (k) => U.edit === 'me:' + k;
const prow = (k, t, v, body) =>
  `<div class="pro ${isOpen(k) ? 'on' : ''}"><button class=prw data-a=pe data-k=${k} aria-expanded=${isOpen(k)}><span>${t}</span><span>${v}</span>${G.down}</button>${isOpen(k) ? `<div class=prb>${body()}</div>` : ''}</div>`;
const ptext = (k, t, F, v) =>
  !isOpen(k)
    ? prow(k, t, v ? esc(v) : '<em>Add</em>')
    : `<form class="prw open" data-f=whosave data-k=${k}><span>${t}</span><div class=prf>${F.map(([n, l, ac, y = 'text']) => `<input name=${n} type=${y} value="${esc(n === 'name' ? who() : S.who?.[n] || '')}" placeholder="${l}" aria-label="${l}" maxlength=160 autocomplete=${ac}>`).join('')}</div><div class=acts><button class="btn sm">Save</button><button type=button class="btn quiet sm" data-a=pe data-k=${k}>Cancel</button></div></form>`;
const pgo = (p, t, v) =>
  `<div class=pro><button class="prw go" data-a=to data-p=${p}><span>${t}</span><span>${v}</span>${G.down}</button></div>`;
const pact = (t, v, b) => `<div class="prw flat"><span>${t}</span><span>${v}</span><div class=acts>${b}</div></div>`;
const ptog = (k, t, d) =>
  `<label class="prw ptg"><span>${t}</span><span>${d}</span><input type=checkbox role=switch data-sw=${k} ${(S.ai[k] ?? ['sort', 'early'].includes(k)) ? 'checked' : ''}></label>`;
const art = (x) => `--c:${x.leaf};--n:${x.num};--i:${x.ink}${x.art ? `;--a:url(assets/g/${x.id}-s.jpg)` : ''}`;
function looks() {
  const now = C.shade(S),
    A = C.SHADES.filter((x) => x.art || x.id === 'mono' || x === now);
  if (!isOpen('look'))
    return `<div class="prw flat plk"><span>${now.name}</span><div class=sws>${A.map((x) => `<button class="swq ${x.art ? 'ga1' : ''}" data-a=shade data-k=${x.id} aria-pressed=${now.id === x.id} aria-label="${x.name}" title="${x.name}" style="${art(x)}"></button>`).join('')}</div><button class=see data-a=pe data-k=look aria-expanded=false>See All${G.down}</button></div>`;
  return `<div class="prw flat plk on"><span>${now.name}</span><span></span><button class=see data-a=pe data-k=look aria-expanded=true>Show Less${G.down}</button></div>${[C.SHADES.filter((x) => x.art), C.SHADES.filter((x) => !x.art)].map((L, i) => `<div class="shg ${i ? '' : 'ga'}">${L.map((x) => `<button class=shd data-a=shade data-k=${x.id} aria-pressed=${now.id === x.id} style="${art(x)}"><i>${G.tick}</i>${x.name}</button>`).join('')}</div>`).join('')}`;
}
function claude() {
  const u = C.spent(S),
    pc = C.perCo(S),
    on = S.ai.on;
  const provider = on ? C.providerName(S.ai.model) : U.provider || C.providerName(S.ai.model);
  const selectedModel = provider === C.providerName(S.ai.model) ? S.ai.model : provider === 'OpenAI' ? C.OPENAI_LIGHT : C.LIGHT;
  const form = (
    who,
  ) => `<p>${who} bills API usage separately from ${who === 'OpenAI' ? 'ChatGPT' : 'Claude'} subscriptions. Arc keeps your key in this browser and sends it only to ${who}.</p>
    <form class=addr data-f=key><input type=hidden name=provider value="${who}"><input name=key type=password placeholder="${who === 'OpenAI' ? 'sk-proj-…' : 'sk-ant-…'}" aria-label="${who} API key" autocomplete=off required><button class=btn>Connect</button><a class="btn quiet" href="${who === 'OpenAI' ? 'https://platform.openai.com/api-keys' : 'https://platform.claude.com/settings/keys'}" target=_blank rel="noopener noreferrer">Get A Key</a></form>`;
  return `<section class="glass pad pcd" id=claude><h3>AI &amp; MCP</h3>${
    on
      ? ['Claude', 'OpenAI']
          .map((who) =>
            C.connected(S).includes(who)
              ? pact(
                  who,
                  'Connected with your own key',
                  `<button class="btn quiet sm" data-a=off data-k="${who}" aria-label="Disconnect ${who}">Disconnect</button>`,
                )
              : prow('key' + who, who, 'Add a key to use its models too', () => form(who)),
          )
          .join('')
      : `<div class="prw flat top"><span>Screening API</span><div>
    <div class=chips>${['Claude', 'OpenAI'].map((name) => `<button data-a=provider data-k="${name}" aria-pressed=${name === provider}>${name}</button>`).join('')}</div>
    ${form(provider)}</div></div>`
  }
    ${pact('Share With MCP', S.share ? 'Connected assistants can read your pool and suggest companies' : U.setup ? 'Run the setup once, then turn this on' : 'Use ChatGPT or Claude to review your pool and suggest companies', `<button class="btn quiet sm" data-a=share data-v="${S.share ? '' : 1}">Turn ${S.share ? 'Off' : 'On'}</button>`)}${U.setup && !S.share ? `<div class="prw flat top"><span></span><div><p>Open Terminal, type node and a space, drag in mcp/install.js from your Arc folder, and press Return. It needs Node from nodejs.org.</p></div></div>` : ''}
    ${
      !on
        ? pact('Default Model', C.modelName(selectedModel), '')
        : prow(
            'model',
            'Model',
            C.modelName(S.ai.model),
            () =>
              `<div class=pch>${C.modelsFor(S)
                .map(
                  (m) =>
                    `<button class=ch data-a=model data-k="${m.id}" aria-pressed=${S.ai.model === m.id}><b>${m.n}</b><span>${m.d}</span></button>`,
                )
                .join('')}</div>`,
          )
    }
    ${prow('cap', 'Weekly Limit', `$${S.ai.usd}, about ${plural(C.cos(S, S.ai.usd), 'company', 'companies')}`, () => `<div class=fld><label data-capt>${capText(S.ai.usd)}</label><input type=range min=1 max=100 step=1 value=${S.ai.usd} data-cap aria-label="Weekly limit"><p class="soft small">${pc.real ? `Your last ${plural(pc.real, 'company', 'companies')} cost about ${usd(pc.usd)} each, from profile to recommendation` : 'Estimated at 1 cent a company until you have looked some up'}</p></div>`)}
    ${prow(
      'used',
      'Used This Week',
      u
        ? `${C.cap(usd(u))}. Room for about ${plural(C.cos(S, Math.max(0, S.ai.usd - u)), 'more company', 'more companies')}`
        : 'Nothing yet',
      () =>
        S.use
          .slice(0, 10)
          .map(
            (x) =>
              `<p class=kv><span>${C.JOBS[x.k]?.[2] || 'Thesis'}${S.co[x.id] ? ` for ${esc(S.co[x.id].name)}` : ''}</span><span>${C.modelName(x.model)}, ${x.searches && x.model === 'search' ? plural(x.searches, 'search', 'searches') : C.tok(Math.max(1, Math.round((x.in + x.out) / 1000)))}, ${usd(x.usd)}</span></p>`,
          )
          .join('') || '<p class=soft>Nothing has run yet.</p>',
    )}
    ${ptog('lite', 'Lighter Lookups', `Looks things up with ${C.modelName(C.lightModel(selectedModel))}. Your model is kept for recommendations`)}${ptog('web', 'Search The Web', 'Finds founders, funding and news')}${!S.ai.web ? '' : S.ai.fire ? pact('Search Key', `Connected to ${S.ai.fire === 'Parallel' ? 'Parallel. A tenth of a cent a search' : 'Firecrawl. Under half a cent a search'}`, '<button class="btn quiet sm" data-a=nofire>Remove</button>') : prow('fire', 'Search Key', 'Free for about 10 companies a day. Add a key for more', () => `<p>Parallel costs the least and finds the most. A Firecrawl key works too.</p><form class=addr data-f=fire><input name=key type=password placeholder="Paste your key" aria-label="Search key" autocomplete=off required><button class=btn>Connect</button><a class="btn quiet" href="https://platform.parallel.ai" target=_blank rel="noopener noreferrer">Get A Key</a></form>`)}${ptog('early', 'Stop When It Is Clear', 'Skips the rest once a company is acquired, public or past your stages')}${ptog('sort', 'Sort New Companies', 'Into folders. Free when a rule matches, one short question if none does')}</section>`;
}
function me() {
  const P = pool(),
    R = O.record(S, P);
  const V = {
    record: () =>
      !R.n
        ? `<section class="glass pad lock"><h2>No decisions yet</h2><p class=soft>Choose Meet, Watch or Pass on a company and it is counted here.</p><button class="btn quiet sm" data-a=nav data-k=pool>Open Pool</button></section>`
        : `<div class=g12>${[
            [R.seen, 'Companies reviewed'],
            [R.n, R.n === 1 ? 'Decision' : 'Decisions'],
            [R.met, R.met === 1 ? 'Meeting' : 'Meetings'],
            [R.agree === null ? '–' : R.agree + '%', 'Agreed with Arc'],
          ]
            .map(
              ([n, t]) =>
                `<section class="glass st s3"><b data-n>${typeof n === 'number' ? n.toLocaleString() : n}</b><span>${t}</span></section>`,
            )
            .join('')}
      <section class="glass pad s7"><h3>What You Say Yes To</h3>${R.by.map((x) => `<div class=br><span>${esc(O.title(x.name))}</span><i><u style="width:${(x.yes / x.n) * 100}%"></u></i><span>${x.yes} of ${x.n}</span></div>`).join('') || '<p class=soft>No sectors known yet.</p>'}</section>
      <section class="glass pad s5"><h3>Latest Calls</h3>${R.last.map((c) => `<button class=cl2 data-a=go data-id="${c.id}" data-t=verdict>${tile(c, 'sm')}<span><b>${esc(c.name)}</b><small>${{ Meet: 'Meet', Watch: 'Watch', Pass: 'Pass' }[c.calls[0].call]}${c.calls[0].text ? `, ${esc(c.calls[0].text[0].toLowerCase() + c.calls[0].text.slice(1))}` : ''}</small></span><em>${day(c.calls[0].at)}</em></button>`).join('') || '<p class=soft>None yet.</p>'}</section></div>`,
    taste: () => {
      const t = O.taste(S, P),
        g = t.gap;
      return `<div class=g12><section class="glass pad s7 hero1 lean">${t.yes < O.ENOUGH ? wait('You Lean Toward', t.yes, 'meetings') : `<h3>You Lean Toward</h3>${t.lean.map((x, i) => `<div class=tr1><div><b>${esc(x.name)}</b><small>${x.n} of your ${x.of} meetings</small></div>${x.in ? '<span class=soft>In Thesis</span>' : `<button class="btn quiet sm" data-a=learn data-i=${i}>Add To Thesis</button>`}</div>`).join('') || '<p class=soft>No clear pattern yet. Your meetings are spread across sectors and places.</p>'}`}</section>
      <section class="glass pad s5">${t.no < O.ENOUGH ? wait('You Pass On', t.no, 'passes') : `<h3>You Pass On</h3>${t.pass.map((x) => `<p class="kv po"><span>${esc(x.name)}</span><span>${x.n}</span></p>`).join('') || '<p class=soft>No shared reason yet. Get a recommendation before you pass and Arc can see why.</p>'}`}</section>
      ${g ? `<section class="glass pad s12 rowy"><div><h3>Your Thesis Says ${esc(O.title(join(g.says).replace(/ or /, ' Or ')))}, Your Meetings Don’t</h3><p class=soft>${g.n} of the ${g.of} with a known ${{ regions: 'region', sectors: 'sector', stages: 'stage' }[g.k]} were outside it</p></div><button class=btn data-a=ts data-k=Focus>Review Thesis</button></section>` : ''}</div>`;
    },
  };
  if (U.mt !== 'about') {
    const since = R.since && new Date(R.since),
      sub1 =
        U.mt === 'record'
          ? since
            ? `Sourcing since ${since.toLocaleDateString('en-US', { month: 'long', ...(since.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })}`
            : 'Your calls, counted'
          : `What Arc has learned from ${plural(R.n, 'decision')}`;
    return `<header class="hd mes"><button class="rd bk" data-a=to data-p=me aria-label="Back to your profile" title="Your Profile">${G.down}</button><h1>${U.mt === 'record' ? 'Track Record' : 'Your Taste'}</h1><span class=soft>${sub1}</span></header>${V[U.mt]()}`;
  }
  const w = S.who || {},
    pic = !!w.pic,
    job = [w.role, w.firm].filter(Boolean).join(', '),
    T = O.taste(S, P),
    L = Object.values(S.co);
  return `<header class=meh><label class=avl data-pdrop title="${pic ? 'Change' : 'Add'} photo">${av('lg')}<input type=file accept="image/*" data-photo aria-label="${pic ? 'Change' : 'Add'} photo"></label><div><h1>${esc(who() || 'Your Profile')}</h1>${job ? `<span class=soft>${esc(job)}</span>` : ''}</div><div class=acts>${pic ? '<button class="btn quiet sm" data-a=nopic>Remove Photo</button>' : ''}<label class="btn quiet sm up">${pic ? 'Change' : 'Add'} Photo<input type=file accept="image/*" data-photo aria-label="${pic ? 'Change' : 'Add'} photo" tabindex=-1></label></div></header>
  <section class="glass pad pcd"><h3>Personal Info</h3>${ptext('name', 'Name', [['name', 'Name', 'name']], who())}${ptext(
    'work',
    'Work',
    [
      ['role', 'Role', 'organization-title'],
      ['firm', 'Firm', 'organization'],
    ],
    job,
  )}${ptext('email', 'Email', [['email', 'Email', 'email', 'email']], w.email)}${w.google ? pact('Google', esc(w.google), '<button class="btn quiet sm" data-a=gout>Sign Out</button>') : gid() ? pact('Google', 'Fills in your name and photo', `<button class="btn quiet sm" data-a=google>${GOO}Sign In With Google</button>`) : ''}</section>
  <section class="glass pad pcd"><h3>Appearance</h3>${looks()}</section>
  ${claude()}
  <section class="glass pad pcd"><h3>Your Decisions</h3>${pgo('me/record', 'Track Record', R.n ? `${plural(R.n, 'decision')}, ${plural(R.met, 'meeting')}` : 'None yet')}${pgo('me/taste', 'Your Taste', T.yes < O.ENOUGH ? `After ${O.ENOUGH} meetings` : T.lean[0] ? `You lean toward ${esc(T.lean[0].name.replace(/^Rounds/, 'rounds'))}` : 'No clear pattern yet')}</section>
  <section class="glass pad pcd"><h3>Your Data</h3>${pact('Back Up', `${plural(L.length, 'company', 'companies')}${S.th.past.length ? ` and ${plural(S.th.past.length, 'past deal')}` : ''}, kept in this browser only. Removing Arc from Chrome deletes them`, '<button class="btn quiet sm" data-a=backup>Back Up</button>')}${pact('Restore', 'Replaces what is here with a backup', '<label class="btn quiet sm up">Choose File<input type=file accept=".json,application/json" data-restore aria-label="Restore a backup"></label>')}</section><p class="soft small whon">SEC filings through Dec 4, 2026, from weio-ops/sec-form-d, CC BY 4.0</p>`;
}
const recent = () => {
  const R = (keep('recent') || []).filter((id) => S.co[id]?.saved),
    J = Object.keys(S.jobs).filter((id) => S.co[id]?.saved),
    A = O.order(S, pool()).map((c) => c.id);
  return [...new Set([...J, ...R, ...A])].slice(0, 6).map((id) => S.co[id]);
};
/* ---- one company ---- */
function stat(c, k) {
  const L = c.facts[k] || [];
  if (U.edit === k) return `<section class="glass st s3 ed">${form(c, k)}</section>`;
  if (L.length > 1) return `<section class="glass st s3 ed"><h3>${k}</h3>${two(c, k)}</section>`;
  if (!L.length) return '';
  const m = /^((?:about |over |from )?[$\d][\d.,]*\s?(?:[KMBx%+]|million|billion)?\+?)(?=[\s,]|$)[ ,]*(.*)$/i.exec(L[0].v);
  return `<button class="glass st s3" data-a=edit data-k="${k}" title="See the source or add a new value"><b ${m ? 'data-n' : 'style="font-size:1.2rem"'}>${esc(m ? C.cap(m[1].trim()) : L[0].v)}</b><span>${k}${m && m[2] ? `, ${esc(m[2])}` : ''}</span>${srcLine(L[0])}</button>`;
}
/* the traction numbers still missing share one tile that fills the row */
const traction = (c) => {
  const n = M.Traction.filter((k) => c.facts[k]?.length || U.edit === k).length,
    left = adds(c, M.Traction);
  return left
    ? `<section class="glass st tr0 s${12 - n * 3 || 12}">${n ? '' : `<h3>Traction</h3><p class=soft>${c.built ? 'Nothing found' : 'Nothing yet'}</p>`}${left}</section>`
    : '';
};
const LINKS = [
  ['LinkedIn', /linkedin\.com/, (n) => 'https://www.linkedin.com/search/results/companies/?keywords=' + n],
  ['Crunchbase', /crunchbase\.com/, (n) => 'https://www.crunchbase.com/textsearch?q=' + n],
  ['PitchBook', /pitchbook\.com/, (n) => 'https://www.google.com/search?q=site:pitchbook.com+' + n],
  ['Tracxn', /tracxn\.com/, (n) => 'https://www.google.com/search?q=site:tracxn.com+' + n],
];
/* does an AI name this company when a buyer asks what to use */
function seenByAI(c) {
  const v = C.visibility(c),
    again = S.share ? `<button class="btn quiet sm" data-a=askvis data-id="${c.id}">${v ? 'Check Again' : 'Copy Request'}</button>` : '';
  if (!v)
    return c.built && S.share
      ? `<section class="glass pad s12 rowy"><div><h3>AI Visibility</h3><p class=soft>See whether AI names ${esc(c.name)} when a buyer asks what to use. Paste the request into Claude or ChatGPT.</p></div>${again}</section>`
      : '';
  const R = v.rivals.slice(0, 6);
  return `<section class="glass pad s12 vis"><div><h3>AI Visibility</h3><b class=visn>Named in ${v.hit} of ${v.of} answers</b><p class="soft small">${esc(c.vis.provider)}, ${day(c.vis.at)}. A hint, since answers change and new companies are often missing. It never affects the recommendation.</p>${again}</div>
  <div><p class=soft>${v.hit ? 'Also Named' : 'Named Instead'}</p>${R.map((r) => `<p class=kv><span>${esc(r.n)}</span><span class=soft>${r.x} of ${v.of}</span></p>`).join('') || '<p class=soft>No products named</p>'}${R.length && !c.facts.Alternatives?.length ? `<button class="btn quiet sm" data-a=visalt data-id="${c.id}">Add To Alternatives</button>` : ''}</div>
  <div><p class=soft>What Was Asked</p>${c.vis.asked.map((x) => `<p>${esc(x.q)}</p>`).join('')}</div></section>`;
}
function company() {
  const c = S.co[U.co];
  if (!c) return home();
  const j = S.jobs[c.id],
    r = C.raising(c),
    R = c.facts['Raising now'],
    box = (s, K) => `<section class="glass pad s4"><h3>${s}</h3>${facts(c, K)}</section>`,
    urls = [...(c.ext || []), ...c.notes.map((n) => n.url)];
  const link = (u, t) =>
      `<a href="${esc(u)}" target=_blank rel="noopener noreferrer" style="font-weight:600;text-decoration:none">${t}</a>`,
    lnks = `<div class=lnks>${c.url ? link('https://' + c.url, 'Website') : ''}${LINKS.map(([t, re, f]) => link(urls.find((u) => re.test(u || '')) || f(encodeURIComponent(c.name)), t)).join('')}</div>`;
  const build = `${!S.ai.on ? '<button class=btn data-a=ai>Connect AI</button>' : `<button class="btn ${c.built ? 'quiet' : ''}" data-a=build data-id="${c.id}">${c.built ? 'Look Again' : 'Screen This Company'}</button>${runs('both')}`}`;
  hooks.screen = () => build;
  let b;
  if (U.reading === c.id || j?.k === 'profile') b = `<div class="glass pad">${steps(c, j || { k: 'profile', step: 0 })}</div>`;
  else if (U.tab === 'verdict') b = asks(c) + verdict(c);
  else
    b = `${asks(c)}${hero(c)}${
      start(c)
        ? `<div class="glass pad lock"><h2>Not screened yet</h2><p class=soft>${C.NAME} pulls the facts and tells you if it fits your thesis. Chrome asks before the website is read.</p>${build}</div><div class=g12 style="margin-top:14px"><section class="glass pad s7">${know(c, [], 9)}${folders(c)}</section><section class="glass pad s5"><h3>Personal Notes</h3>${composer(c)}</section></div>`
        : `${c.built ? '' : `<div class="glass pad lock one"><h2>Not screened yet</h2>${build}</div>`}${tried(c)}<div class=g12><section class="glass pad s7 abt"><div><h3>Overview</h3>${about(c)}${lnks}</div><div>${ring(C.known(c) / ALL.length, `${C.known(c)}/${ALL.length}`, 'facts', 112)}</div></section>
  <section class="glass pad s5 fund ${r === 'yes' ? 'hot1' : ''}"><h3>Funding</h3>${U.edit === 'Raising now' ? form(c, 'Raising now') : R?.length > 1 ? `<span class=soft>Raising now</span>${two(c, 'Raising now')}` : `<button class=big data-a=edit data-k="Raising now"><b>${{ yes: 'Raising now', no: 'Not raising', '?': 'Raise unclear', '': 'Are they raising?' }[r]}</b>${r ? `<span>${esc(C.bare(R[0].v))}${srcLine(R[0])}</span>` : ''}</button>${r ? '' : `<div class=acts style="margin-bottom:10px"><button class="btn sm" data-a=raise data-id="${c.id}" data-v=Yes>They Are</button><button class="btn quiet sm" data-a=raise data-id="${c.id}" data-v=No>They Aren’t</button></div>`}`}${M.Funding.slice(
    1,
  )
    .map((k) => factRow(c, k))
    .join('')}${adds(c, M.Funding)}</section>
  ${M.Traction.map((k) => stat(c, k)).join('')}${traction(c)}${box('Team', M.Team)}${box('Market', M.Market)}${box('Company', M.Company)}
  ${seenByAI(c)}${
    c.changes.length
      ? `<section class="glass pad s12"><h3>What Changed</h3>${c.changes
          .slice(0, 8)
          .map(
            (x) =>
              `<p class=kv><span>${x.k}: ${esc(x.from)} to <b>${esc(x.to)}</b></span><span class=soft>${esc(x.src)}, ${day(x.at)}</span></p>`,
          )
          .join('')}</section>`
      : ''
  }
  <section class="glass pad ${c.built ? 's8' : 's12'}"><h3>Personal Notes</h3>${composer(c)}</section>${c.built ? `<section class="glass pad lock s4" style="align-content:start"><h3>Screened ${day(c.built)}</h3><p class=soft>${c.read?.length ? `Read ${plural(c.read.length, 'page')} of the website.` : 'Used web search only.'}${c.dropped ? ` Left out ${plural(c.dropped, 'fact')} that could not be matched to the page.` : ''} A new look keeps the old values.</p>${searched(c)}${build}</section>` : ''}</div>`
    }`;
  return `<header class="hd coh">${tile(c, 'lg')}<div><h1>${esc(c.name)}</h1><span>${esc(c.line || c.url)}</span></div>${S.ai.on && S.ai.web ? `<button class="btn quiet sm" data-a=similar data-id="${c.id}">${G.spark}Find Similar</button>` : ''}<button class=rd data-a=memo data-id="${c.id}" title="Copy everything for a memo" aria-label="Copy everything for a memo">${G.copy}</button>${c.stage === 'Passed' ? `<button class="btn quiet sm" data-a=back data-id="${c.id}">Bring Back</button>` : `<button class="btn quiet sm" data-a=remove data-id="${c.id}" title="${C.worth(S, c) ? 'Moves it to Passed. Nothing is deleted' : 'Nothing was looked up, so this takes it off your list'}">${C.worth(S, c) ? 'Pass' : 'Remove'}</button>`}<select data-st="${c.id}" aria-label=Stage>${C.STAGES.map((x) => `<option ${x === c.stage ? 'selected' : ''}>${x}</option>`).join('')}</select><div class="seg glass" role=tablist aria-label="Company page">${[
    ['profile', 'Profile', 'card'],
    ['verdict', 'Thesis Fit', 'aim'],
  ]
    .map(([k, t, i]) => `<button role=tab data-a=ct data-k=${k} aria-selected=${U.tab === k}>${G[i]}${t}</button>`)
    .join('')}</div></header>${b}`;
}
/* ---- discover: new raises from SEC filings, and companies like the ones you know ---- */
let RAISES = null;
const raises = () =>
  RAISES ||
  (RAISES = fetch(chrome.runtime.getURL('filings/raises.json.gz'))
    .then((r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json())
    .then((d) => {
      RAISES = d;
      draw();
      return d;
    })
    .catch(() => {
      RAISES = { rows: [], through: '', since: '', bad: 1 };
      draw();
    }));
const inPool = (n) => pool().find((c) => c.name.toLowerCase() === C.nameCase(n).toLowerCase());
const FITC = { strong: 'yes', maybe: 'mid', no: 'no' },
  FITW = { strong: 'Strong fit', maybe: 'Maybe', no: 'Not a fit' };
function discover() {
  const tabs = `<div class="seg glass wide" role=tablist aria-label=Discover>${[
    ['raises', 'New Raises'],
    ['claude', 'MCP Suggestions'],
    ['lists', 'Similar Companies'],
  ]
    .map(([k, t]) => `<button role=tab data-a=dt data-k=${k} aria-selected=${U.dt === k}>${t}</button>`)
    .join('')}</div>`;
  return `<header class=hd><h1>Discover</h1></header>${tabs}${U.dt === 'raises' ? newRaises() : lists()}`;
}
let FITS = null;
const fits = (d) => {
  const k = JSON.stringify([S.th.stages, S.th.sectors, S.th.regions, S.th.max]);
  if (FITS?.k !== k || FITS.d !== d) FITS = { k, d, L: d.rows.map((r, i) => [r, C.raiseFit(r, S.th), i]) };
  return FITS.L;
};
function newRaises() {
  const d = RAISES;
  if (!d || d.then) {
    raises();
    return `<section class="glass pad"><div class=skel style="width:40%"></div><div class=skel style="width:70%"></div></section>`;
  }
  if (d.bad) return `<section class="glass pad"><p class=soft>The filings could not be opened.</p></section>`;
  const q = U.rq.toLowerCase().trim(),
    hid = new Set(S.skip || []),
    all = fits(d).filter((x) => !hid.has(x[0].u)),
    real = all.filter((x) => x[0].w),
    fit = real.filter((x) => x[1].ok),
    v = U.rall || 0,
    L = (v === 2 ? all : v === 1 ? real : fit).filter(
      ([r]) =>
        (!U.rfirst || r.f) &&
        (!q || `${r.n} ${r.l || ''} ${r.w || ''} ${r.c} ${r.s} ${r.i} ${r.p.map((p) => p[0]).join(' ')}`.toLowerCase().includes(q)),
    ),
    shown = L.slice(0, U.rmore),
    have = new Map(pool().flatMap((c) => [[c.name.toLowerCase(), c], ...(c.url ? [[c.url, c]] : [])]));
  const row = ([r, f, i]) => {
    const c = have.get(C.nameCase(r.n).toLowerCase()) || (r.w && have.get(r.w)),
      who = C.people(r)
        .slice(0, 2)
        .map((p) => p[0])
        .join(' and ');
    return `<div class="glass lead"><span class="tile sm">${r.g ? `<img src="data:image/webp;base64,${r.g}" alt="">` : esc(C.nameCase(r.n)[0])}</span><div class=lb><b>${esc(C.nameCase(r.n))}</b>${r.l ? `<p>${esc(r.l)}</p>` : ''}<small>${[r.w ? `<a href="https://${esc(r.w)}" target=_blank rel="noopener noreferrer">${esc(r.w)}</a>${r.k ? '' : ' (matched by name only)'}` : '', esc([r.c, r.s].filter(Boolean).join(', ')), r.y ? `since ${r.y}` : '', esc(who)].filter(Boolean).join(' · ')}</small></div><div class=lm><b>${esc(C.raiseLine(r))}</b><span>${r.f ? 'First raise, ' : ''}${day(r.d)}</span>${f.why.length ? `<small class=soft>${esc(f.why[0])}</small>` : ''}</div>${c ? `<button class="btn quiet sm" data-a=go data-id="${c.id}">Open</button>` : `<button class="btn quiet sm" data-a=addraise data-i=${i}>Add To Pool</button><button class=rd data-a=skipr data-u="${esc(r.u)}" title="Not for me" aria-label="Not for me">${G.x}</button>`}</div>`;
  };
  return `<section class="glass pad rh"><div><h2>${fit.length.toLocaleString()} new private raises fit your thesis</h2><p class=soft>Private companies that reported a raise in the year to ${day(d.through)}</p></div><div class=chips><button data-a=rall aria-pressed=${!v}>Fit Your Thesis</button><button data-a=rall data-k=1 aria-pressed=${v === 1}>All Companies (${real.length.toLocaleString()})</button><button data-a=rall data-k=2 aria-pressed=${v === 2}>Every Filing (${all.length.toLocaleString()})</button><button data-a=rfirst aria-pressed=${!!U.rfirst}>First Raise Only</button></div><input class=rq data-rq placeholder="Search what they do, names, places, people" aria-label="Search raises" value="${esc(U.rq)}" autocomplete=off></section>
  <div class=leads>${shown.map(row).join('') || '<section class="glass pad"><p class=soft>Nothing matches. Widen your thesis or show all.</p></section>'}</div>${L.length > shown.length ? `<div class=acts style="justify-content:center;margin-top:12px"><button class="btn quiet" data-a=rmore>Show More (${(L.length - shown.length).toLocaleString()} left)</button></div>` : ''}`;
}
/* every company from every list, once, waiting for a yes or a no */
const nk = (y) => y.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
const ofTab = (f, k = U.dt === 'claude') => (f.kind === 'claude') === k;
function leads(k) {
  const M = new Map(),
    P = pool();
  for (const f of S.finds || [])
    if (!f.hid && ofTab(f, k))
      f.items.forEach((y, i) => {
        const k = nk(y),
          x = M.get(k),
          c = (y.id && S.co[y.id]) || P.find((c) => (y.url && c.url === y.url) || nk(c) === k);
        if (x) {
          x.at.push([f.id, i]);
          x.from.push(f);
          x.c = x.c || c;
          x.no = x.no || y.no;
          if (!x.y.url && y.url) x.y = { ...x.y, url: y.url };
          if (['strong', 'maybe', 'no'].indexOf(y.fit) < ['strong', 'maybe', 'no'].indexOf(x.y.fit)) x.y = { ...y, url: y.url || x.y.url };
        } else M.set(k, { y, c, no: y.no, at: [[f.id, i]], from: [f] });
      });
  return [...M.values()]
    .map((x) => ({
      ...x,
      s: x.c
        ? x.c.stage === 'Passed'
          ? 'passed'
          : 'pool'
        : x.no
          ? 'passed'
          : x.y.fit === 'no' && x.from.every((f) => f.kind === 'claude')
            ? 'poor'
            : 'new',
    }))
    .sort(
      (a, b) => ['strong', 'maybe', 'no'].indexOf(a.y.fit) - ['strong', 'maybe', 'no'].indexOf(b.y.fit) || b.from.length - a.from.length,
    );
}
function lists() {
  const J = Object.entries(S.jobs).filter(([k, j]) => C.JOBS[j.k] && j.k === 'similar' && U.dt === 'lists'),
    F = (S.finds || []).filter((f) => !f.hid && ofTab(f)),
    H = (S.finds || []).filter((f) => f.hid && ofTab(f)),
    A = leads(),
    in0 = U.lin && F.some((f) => f.id === U.lin) ? U.lin : '',
    B = in0 ? A.filter((x) => x.from.some((f) => f.id === in0)) : A,
    by = (s) => B.filter((x) => x.s === s),
    v = U.lv || 'new',
    strong = by('new').filter((x) => x.y.fit === 'strong'),
    R = by(v),
    shown = R.slice(0, U.lmore || 40);
  const best = pool()
    .filter((c) => c.built && c.stage !== 'Passed')
    .slice(0, 4);
  const row = (x) =>
    `<div class="glass lead">${x.c ? tile(x.c, 'sm') : `<span class="tile sm">${/^data:image\//.test(x.y.icon || '') ? `<img src="${esc(x.y.icon)}" alt="">` : esc(x.y.name[0])}</span>`}<div class=lb><b>${esc(x.y.name)}</b>${x.y.line ? `<p>${esc(x.y.line.replace(/[.\s]+$/, ''))}</p>` : ''}<small>${[x.y.url ? `<a href="https://${esc(x.y.url)}" target=_blank rel="noopener noreferrer">${esc(x.y.url)}</a>` : foundOn(x.y), `From ${esc([...new Set(x.from.map((f) => (f.kind === 'claude' ? (f.provider || 'Claude') + ' · ' + f.title : f.title)))].slice(0, 2).join(' and '))}`].filter(Boolean).join(' · ')}</small></div><div class="lm lw"><b class="${x.y.fit}">${x.y.fit === 'no' && U.dt !== 'claude' ? 'Outside Your Thesis' : FITW[x.y.fit]}</b>${x.y.why ? `<span>${esc(x.y.why)}</span>` : ''}</div>${x.c ? `<button class="btn quiet sm" data-a=go data-id="${x.c.id}">Open</button>` : x.no ? `<button class="btn quiet sm" data-a=leadback data-l='${JSON.stringify(x.at)}'>Bring Back</button>` : `<button class="btn quiet sm" data-a=addlead data-f="${x.at[0][0]}" data-i=${x.at[0][1]}>Add To Pool</button><button class=rd data-a=leadpass data-l='${JSON.stringify(x.at)}' title="Pass" aria-label="Pass on ${esc(x.y.name)}">${G.x}</button>`}</div>`;
  const src = (f) => {
    const st = (B) => A.filter((x) => x.from.some((y) => y.id === f.id) && B(x)).length,
      ns = st((x) => x.s === 'new'),
      np = st((x) => x.s === 'pool');
    return `<div class="ln src1 ${in0 === f.id ? 'on' : ''}"><button data-a=lin data-f="${f.id}"><b>${esc(f.title)}</b><small>${[day(f.at), f.items.length ? plural(f.items.length, 'company', 'companies') : 'Nothing found', ns ? `${ns} to review` : f.items.length ? 'all reviewed' : '', np ? `${np} in your pool` : ''].filter(Boolean).join(', ')}</small></button><button class="btn quiet sm" data-a=unfindl data-f="${f.id}">Archive</button></div>`;
  };
  return `${S.findErr && U.dt === 'lists' ? `<div class="err glassy" style="margin-bottom:12px"><span>${esc(S.findErr.t)}</span></div>` : ''}
  ${U.dt === 'claude' ? `<section class="glass pad rh"><div><h2>Source with ChatGPT or Claude</h2><p class=soft>${S.share ? 'It searches recent raises and the web, skips what you have seen, and leaves the good ones here. Have a post, article or list? Paste it and Arc takes the companies from it.' : 'Enable Share With MCP in Your Profile, then connect ChatGPT or Claude.'}</p></div>${S.share ? `<textarea class="rq rfrom" data-from rows=2 aria-label="A post, article or list to source from" placeholder="Paste a post, article, list or link. Leave empty to search widely">${esc(U.from || '')}</textarea><div class=acts><button class=btn data-a=askc>Copy Request</button></div>` : '<div class=acts><button class=btn data-a=nav data-k=me>Your Profile</button></div>'}</section>` : `<section class="glass pad rh"><div><h2>Find more like the ones you know</h2>${!S.ai.on || !S.ai.web ? '<p class=soft>Needs an AI key connected and web search on, both in Your Profile.</p>' : best.length ? '' : '<p class=soft>Screen a company first, then find others like it.</p>'}</div>${S.ai.on && S.ai.web && best.length ? `<div class=chips>${best.map((c) => `<button data-a=similar data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div>` : ''}</section>`}
  <div class=stk style="margin-top:14px">${J.map(([k, j]) => `<section class="glass pad">${steps({ id: k }, j)}</section>`).join('')}</div>
  ${
    in0 && !F.find((f) => f.id === in0).items.length
      ? `<section class="glass pad"><p class=soft>${NONE}</p></section>`
      : A.length
        ? `<div class="rowy lbar"><div class=chips>${[['new', 'To Review'], ['pool', 'In Your Pool'], ['passed', 'Passed'], ...(U.dt === 'claude' ? [['poor', 'Not A Fit']] : [])].map(([k, t]) => `<button data-a=lv data-k=${k} aria-pressed=${v === k}>${t} (${by(k).length})</button>`).join('')}</div>${v === 'new' && strong.length > 1 ? `<button class="btn sm" data-a=addstrong>Add ${strong.length} Strong Fits</button>` : ''}</div>
  <div class=leads>${shown.map(row).join('') || `<section class="glass pad"><p class=soft>${{ new: 'Nothing left to review.', pool: 'None of these are in your pool yet.', passed: 'You have not passed on any.', poor: 'No poor fits.' }[v]}</p></section>`}</div>${R.length > shown.length ? `<div class=acts style="justify-content:center;margin-top:12px"><button class="btn quiet" data-a=lmore>Show More (${R.length - shown.length} left)</button></div>` : ''}`
        : ''
  }
  ${F.length || H.length ? `<section class="glass pad" style="margin-top:14px"><div class=rowy><h3>Your Searches</h3>${in0 ? '<button class="btn quiet sm" data-a=lin data-f="">Show All</button>' : ''}</div>${F.map(src).join('') || '<p class=soft>Every search is archived.</p>'}${H.length ? `<details style="margin:10px 0 0"><summary><span>Archived (${H.length})</span>${G.down}</summary>${H.map((f) => `<div class="ln src1" style="padding:8px 13px"><div><b>${esc(f.title)}</b><small>${day(f.at)}, ${plural(f.items.length, 'company', 'companies')}</small></div><button class="btn quiet sm" data-a=unarch data-f="${f.id}">Bring Back</button></div>`).join('')}</details>` : ''}</section>` : ''}`;
}

/* ---- your AI ---- */
const usd = C.usd;
const capText = (n) => `Stop at <b>$${n}</b> a week, about <b>${plural(C.cos(S, n), 'company', 'companies')}</b>`;
/* ---- thesis ---- */
const D = () => U.draft || (U.draft = JSON.parse(JSON.stringify(S.th))),
  dirty = () => U.draft && JSON.stringify({ ...U.draft, past: 0, hist: 0 }) !== JSON.stringify({ ...S.th, past: 0, hist: 0 }),
  join = (a) => (a.length < 2 ? a[0] || 'any' : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]);
const TABS = ['Focus', 'Returns', 'Rules', 'Priorities', 'Founders', 'Beliefs', 'Past Deals', 'History'];
function thesis() {
  const t = U.draft || S.th,
    opts = (k) => [...new Set([...OPT[k], ...(t.extra?.[k] || []), ...t[k]])];
  const chips = (k) =>
      `<div class=chips>${k === 'stages' ? '' : `<button data-a=any data-k=${k} aria-pressed=${!t[k].length}>${k === 'sectors' ? 'Any sector' : 'Any region'}</button>`}${opts(
        k,
      )
        .map((o) => `<button data-a=chip data-k=${k} data-v="${esc(o)}" aria-pressed=${t[k].includes(o)}>${esc(o)}</button>`)
        .join('')}</div>`,
    more = (k, p) =>
      `<form class=addr data-f=topt data-k=${k}><input name=a placeholder="${p}" aria-label="${p}" maxlength=40 required><button class="btn sm quiet">Add</button></form>`,
    sel = (k) =>
      `<select data-t=${k} aria-label=${k}>${OPT[k].map((o) => `<option ${t[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`,
    fld = (l, h) => `<div class=fld><label>${l}</label>${h}</div>`,
    del = (k, i) => `<button class=dl data-a=tdel data-k=${k} data-i=${i} aria-label=Remove>${G.x}</button>`,
    add = (k, p, p2) =>
      `<form class=addr data-f=tadd data-k=${k}><input name=a placeholder="${p}" aria-label="${p}" required>${p2 ? `<input name=b placeholder="${p2}" aria-label="${p2}">` : ''}<button class="btn sm quiet">Add</button></form>`;
  const V = {
    Focus: () =>
      `<p class=mad>We back <b>${esc(join(t.stages).toLowerCase())}</b> companies in <b>${t.sectors.length ? esc(join(t.sectors).toLowerCase()) : 'any sector'}</b>, based in <b>${t.regions.length ? (t.regions.some((r) => OPT.regions.includes(r)) ? 'the ' : '') + esc(join(t.regions)) : 'any region'}</b>. We write <b>${t.check}</b>.</p>${fld('Stage', chips('stages'))}${fld('Sector', chips('sectors') + more('sectors', 'Another sector'))}${fld('Region', chips('regions') + more('regions', 'Another region'))}<div class=f3>${fld('Check size', sel('check'))}${fld('Ownership target', sel('own'))}${fld('Our role', sel('role'))}</div>${fld(`Largest round we join: $${t.max}M`, `<input type=range min=1 max=${Math.max(20, t.max)} step=.5 value=${t.max} data-t=max aria-label="Largest round">`)}`,
    Returns: () => {
      const ck = { '$50K to $250K': 0.15, '$250K to $1M': 0.625, '$1M to $3M': 2 }[t.check],
        ow = { 'Under 5%': 0.03, '5% to 10%': 0.075, '10% to 20%': 0.15 }[t.own],
        ex = (t.mult * ck) / (ow * (1 - t.dil / 100)),
        m = (n) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}B` : `$${Math.round(n)}M`);
      return `<p class=mad>A company must sell for about <b>${m(ex)}</b> to return <b>${t.mult} times</b> our money.</p>${fld(`Return we need: ${t.mult}x`, `<input type=range min=3 max=30 value=${t.mult} data-t=mult aria-label="Return we need">`)}${fld(`Ownership lost to later rounds: ${t.dil}%`, `<input type=range min=0 max=80 step=5 value=${t.dil} data-t=dil aria-label="Ownership lost to later rounds">`)}<p class="soft small">Uses the middle of your check size ($${Math.round(ck * 1000).toLocaleString()}K) and ownership target (${+(ow * 100).toFixed(1)}%). Before fees and investor preferences.</p>`;
    },
    Rules: () =>
      `<p class=soft>A deal breaker ends in a pass. A preference only counts against.</p>${t.rules.map((r, i) => `<div class=ln><div>${esc(r.t)}</div><div class=seg aria-label="Rule ${i}"><button data-a=hard data-i=${i} data-v=1 aria-selected=${!!r.hard}>Deal Breaker</button><button data-a=hard data-i=${i} data-v=0 aria-selected=${!r.hard}>Preference</button></div>${del('rules', i)}</div>`).join('')}${add('rules', 'Add a rule, such as: sells to businesses')}`,
    Priorities: () =>
      `<p class=soft>What should weigh most in a recommendation?</p>${AREAS.map((k) => `<div class=ln><div>${k}</div><div class=seg aria-label="Weight ${k}">${['Low', 'Medium', 'High'].map((x, i) => `<button data-a=w data-k=${k} data-v=${i + 1} aria-selected=${t.w[k] === i + 1}>${x}</button>`).join('')}</div></div>`).join('')}`,
    Founders: () =>
      `<p class=soft>What you look for, and what counts as proof. Never age, background or school name.</p>${t.traits.map((r, i) => `<div class=ln><label class=ck><input type=checkbox data-tr=${i} ${r.on ? 'checked' : ''}><span>${esc(r.t)}<small>Proof: ${esc(r.e || 'you decide')}</small></span></label>${del('traits', i)}</div>`).join('')}${add('traits', 'Add a trait', 'What proves it?')}`,
    Beliefs: () =>
      `<p class=soft>Your view of where things are going. Each needs a sign to watch for.</p>${t.beliefs.map((r, i) => `<div class=ln><div><b>${esc(r.t)}</b><small>Watch for: ${esc(r.s || 'not set')}</small></div>${del('beliefs', i)}</div>`).join('')}${add('beliefs', 'We believe…', 'What would show it?')}`,
    'Past Deals': past,
    History: () =>
      S.th.hist
        .map((h) => `<div class=ln><div><b>Version ${h[0]}</b><small>${esc(h[1])}</small></div><span class=soft>${day(h[2])}</span></div>`)
        .join(''),
  };
  const im = pool()
      .filter((c) => c.recs.length)
      .map((c) => [c.name, C.call(c, S.th)[0], C.call(c, t)[0]]),
    ch = im.filter((x) => x[1] !== x[2]).length;
  const start =
    (S.th.sample && !dirty()) || U.paste
      ? `<section class="glass pad" style="margin-bottom:14px">${U.paste ? `<form data-f=paste class=lock style="justify-items:stretch"><h3>Paste Your Thesis</h3><textarea name=t class=big1 aria-label="Your thesis" placeholder="Any form works: a memo, a web page, a few lines" required></textarea><div class=acts><button class=btn>${U.reading === 'th' ? 'Reading…' : 'Read It'}</button><button type=button class="btn quiet" data-a=paste>Cancel</button></div></form>` : `<div class=rowy><p>This is a sample thesis. Change it below, or paste the one you have.</p><button class="btn white sm" data-a=paste>Paste Yours</button></div>`}</section>`
      : '';
  return `<header class=hd><h1>Thesis</h1>${dirty() ? `<div class=acts><button class="btn quiet" data-a=tundo>Discard</button><button class=btn data-a=tsave>Save Version ${S.th.v + 1}</button></div>` : S.th.sample || U.paste ? '' : '<button class="btn quiet" data-a=paste>Paste A New One</button>'}</header>${start}<div class="seg glass wide" role=tablist aria-label=Thesis>${TABS.map((k) => `<button role=tab data-a=ts data-k="${k}" aria-selected=${U.ts === k}>${k}</button>`).join('')}</div><div class=th><section class="glass pad tb">${V[U.ts]()}</section><aside class="glass pad"><h3>${dirty() ? (ch ? `${plural(ch, 'recommendation')} would change` : 'Nothing would change') : 'Effect On Your Pool'}</h3>${im.map((x) => `<p class=kv><span>${esc(x[0])}</span><span>${x[1] !== x[2] ? `<s>${x[1]}</s>` : ''}<b>${x[2]}</b></span></p>`).join('') || '<p class=soft>No recommendations yet.</p>'}</aside></div>`;
}
function past() {
  const g = C.agreement(S),
    L = S.th.past,
    i = U.imp;
  return `${g.n ? `<p class=mad>You agreed with ${C.NAME} on <b>${g.yes} of ${g.n}</b> calls.</p>` : ''}<p class=soft>Deals you made, passed on or missed. ${C.NAME} brings up the ones that look alike when you weigh a new company.</p>${S.ai.on && S.ai.web && L.some((p) => /invest/i.test(p.o)) ? `<button class="btn quiet sm" data-a=simpast style="margin-top:10px">${G.spark}Find More Like The Ones You Invested In</button>` : ''}
  ${
    i
      ? `<div class=box><b>${plural(i.deals.length, 'deal')} found${i.skipped ? `, ${plural(i.skipped, 'row')} skipped for having no clear outcome` : ''}</b>${i.deals
          .slice(0, 5)
          .map((p) => `<span>${esc(p.n)}, ${p.o.toLowerCase()}<small>${esc(p.w)}</small></span>`)
          .join(
            '',
          )}${i.deals.length > 5 ? `<span class=soft>and ${i.deals.length - 5} more</span>` : ''}<div class=acts>${i.deals.length ? `<button class="btn sm" data-a=impok>Add ${plural(i.deals.length, 'Deal')}</button>` : ''}<button class="btn quiet sm" data-a=impno>Cancel</button></div></div>`
      : `<details data-d=impo ${U.impo || !L.length ? 'open' : ''} style="margin-top:12px"><summary><span>Import A List</span>${G.down}</summary><form data-f=imp style="padding:0 13px 13px;display:grid;gap:10px"><textarea name=t class=big1 aria-label="Past deals" placeholder="Paste from a spreadsheet: company, outcome, why, sector, date"></textarea><div class=acts><button class="btn sm">Check The List</button><label class="btn quiet sm up">Choose A File<input type=file accept=".csv,.tsv,.txt,text/csv" data-csv aria-label="Choose a CSV file"></label></div></form></details>`
  }
  ${L.map((r, i) => `<div class=ln><div><b>${esc(r.n)}</b><small>${esc([r.w, r.s, r.d && day(r.d)].filter(Boolean).join(', '))}</small></div><span>${r.o}</span><button class=dl data-a=unpast data-i=${i} aria-label="Remove ${esc(r.n)}">${G.x}</button></div>`).join('')}
  <form class=addr data-f=onepast><input name=a placeholder=Company aria-label=Company required><select name=o aria-label=Outcome><option>Invested<option>Passed<option>Missed</select><input name=b placeholder="Why?" aria-label="Why"><button class="btn sm quiet">Add</button></form>
  ${
    g.n
      ? `<h3 style="margin:22px 0 6px">Your Calls</h3>${g.all
          .slice(0, 20)
          .map(
            (x) =>
              `<div class=ln><button data-a=go data-id="${x.id}" data-t=verdict><b>${esc(x.n)}</b><small>${esc(x.text || 'No reason given')}</small></button><span style="text-align:right">You: ${x.call}<small>${C.NAME}: ${x.said}, ${day(x.at)}</small></span></div>`,
          )
          .join('')}`
      : ''
  }`;
}
/* ---- search ---- */
function hits(q) {
  const s = q.toLowerCase().trim(),
    R = [];
  for (const c of pool()) {
    if (!s || (c.name + ' ' + c.line + ' ' + c.url).toLowerCase().includes(s)) R.push({ t: c.name, d: C.status(S, c).t, go: ['co', c.id] });
    if (s) {
      for (const k of ALL)
        for (const x of c.facts[k] || [])
          if ((k + ' ' + x.v).toLowerCase().includes(s)) R.push({ t: x.v, d: `${c.name}, ${k.toLowerCase()}`, go: ['co', c.id] });
      for (const n of c.notes) if (n.t.toLowerCase().includes(s)) R.push({ t: n.t, d: `${c.name}, notes`, go: ['co', c.id] });
      for (const x of c.calls)
        if (x.text.toLowerCase().includes(s)) R.push({ t: x.text, d: `${c.name}, your reason`, go: ['co', c.id, 'verdict'] });
    }
  }
  if (s) {
    if (
      ('profile settings track record taste claude openai chatgpt ai model usage limit back up restore appearance color ' + who())
        .toLowerCase()
        .includes(s)
    )
      R.push({ t: 'Your Profile', d: 'Your AI and your data', go: ['me', 'about'] });
    if ('tidy up folders'.includes(s) && tidied().ideas.length) R.push({ t: 'Tidy Up', d: 'Folder suggestions', go: ['tidy'] });
    for (const f of S.folders || []) if (f.name.toLowerCase().includes(s)) R.unshift({ t: f.name, d: 'Folder', go: ['folder', f.id] });
    for (const v of views()) if (v.name.toLowerCase().includes(s)) R.push({ t: v.name, d: 'View', go: ['pool', 'view', v.id] });
    for (const p of S.th.past)
      if ((p.n + ' ' + p.w).toLowerCase().includes(s))
        R.push({ t: p.n, d: `Past deal, ${p.o.toLowerCase()}`, go: ['thesis', 'Past Deals'] });
    for (const k of TABS) if (('thesis ' + k).toLowerCase().includes(s)) R.push({ t: k, d: 'Thesis', go: ['thesis', k] });
  }
  const u = s.replace(/^https?:\/\//, '');
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u)) R.unshift({ t: 'Add ' + C.domain(u), d: 'New company', add: { url: u } });
  else if (s && !pool().some((c) => c.name.toLowerCase() === s))
    R.push({ t: `Add “${q.trim()}”`, d: 'New company', add: { name: q.trim() } });
  return R.slice(0, 8);
}
function finder() {
  const o = $('#over');
  if (U.find === null) {
    o.innerHTML = '';
    return;
  }
  const H = hits(U.find);
  U.at = Math.max(0, Math.min(U.at, H.length - 1));
  if (!$('.fb', o)) {
    o.innerHTML = `<div class=sc data-a=unfind></div><div class="glass fb" role=dialog aria-label=Search><label>${G.find}<input id=fq placeholder="Search, or paste a company website" autocomplete=off></label><div id=fr></div></div>`;
    $('#fq').focus();
  }
  $('#fr').innerHTML =
    H.map((h, i) => `<button data-a=hit data-i=${i} aria-selected=${i === U.at}><b>${esc(h.t)}</b><span>${esc(h.d)}</span></button>`).join(
      '',
    ) || '<p class=soft>Paste a website to add a company.</p>';
}
async function choose(i) {
  const h = hits(U.find)[i];
  if (!h) return;
  U.find = null;
  if (h.add) return addCo(h.add);
  go(...h.go);
}
async function addCo(x) {
  const r = await act('add', x);
  if (r) {
    go('co', r.r);
  }
}
onDraw(() => {
  if (U.page === 'co' && !S.co[U.co]) U.page = 'pool';
  document.body.dataset.page = U.page;
  if (U.page !== 'pool' && U.hi !== 'in') U.hi = false;
  M0.prepare();
  welcome();
  const l = $('.cl')?.scrollTop || 0,
    r = $('.log')?.scrollTop || 0;
  $('#stage').outerHTML = shell();
  $('.cl').scrollTop = l;
  if (land) U.toai = 0;
  if (land !== null) {
    scrollTo(0, land);
    land = null;
  }
  if (U.toai) {
    U.toai = 0;
    $('#claude')?.scrollIntoView();
  }
  if ($('.log')) $('.log').scrollTop = r;
  finder();
  document.title = U.page === 'co' ? `${S.co[U.co].name}, Arc` : 'Arc';
  M0.turn([U.page, U.page === 'co' ? U.co : '', U.page === 'folder' ? U.fid : ''].join());
  if (U.hi) return 'hi';
  const c = U.page === 'co' && S.co[U.co];
  return [
    U.page,
    c ? c.id : '',
    c ? U.tab : '',
    c && U.tab === 'profile' ? `${c.built || ''}${S.jobs[c.id]?.k === 'profile' || U.reading === c.id ? 'busy' : ''}` : '',
    U.page === 'thesis' ? U.ts : '',
    U.page === 'folder' ? U.fid : '',
    U.page === 'me' ? U.mt : '',
    U.page === 'pool' ? U.pv + (U.pv === 'table' ? T().view : '') : '',
  ].join();
});
/* ---- welcome: the first look at the pool each day is one line and one button ---- */
const today = () => new Date().toDateString(),
  who = () => S?.who?.name ?? keep('who') ?? '';
const brand = (c = '') =>
  `<a class="firm ${c}" href="${HOME}" aria-label="Arc home page"><svg viewBox="0 0 100 100" aria-hidden=true><path fill=currentColor d="M7.54 67.69A46 46 0 1 1 92.46 67.69A82 82 0 0 0 7.54 67.69ZM11.25 74.79A74 74 0 0 1 88.75 74.79A46 46 0 0 1 11.25 74.79Z"/></svg><b>${C.NAME}</b></a>`;
const greet = () => {
  if (gate() && U.page === 'pool') {
    U.hi = 'in';
    return;
  }
  if (U.page !== 'pool' || !pool().length || keep('hello') === today()) return;
  keep('hello', today());
  U.hi = true;
};
function welcome() {
  let e = $('#hi');
  document.body.classList.toggle('hi', !!U.hi);
  if (!U.hi) {
    if (e && !e.dataset.bye) {
      e.dataset.bye = 1;
      e.inert = true;
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) e.remove();
      else e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => e.remove());
    }
    return;
  }
  const h = new Date().getHours();
  const html =
    brand('hil') +
    (U.hi === 'in'
      ? `<span class=him>${LOGO(1)}</span><h1>Welcome To Arc</h1><p>Every company you find, and how you decide</p><button class=btn data-a=google>${GOO}Continue With Google</button><button class=hi2 data-a=notnow>Not Now</button>`
      : `<h1>Good ${h < 5 || h > 17 ? 'evening' : h < 12 ? 'morning' : 'afternoon'}${who() ? `, ${esc(who().split(' ')[0])}` : ''}</h1><button class=btn data-a=hello>Continue</button>`);
  if (!e || e.dataset.bye) {
    e?.remove();
    e = Object.assign(document.createElement('div'), { id: 'hi' });
    e.setAttribute('role', 'dialog');
    e.setAttribute('aria-modal', 'true');
    e.setAttribute('aria-label', 'Welcome');
    e.tabIndex = -1;
    document.body.append(e);
    e.focus({ preventScroll: true });
  }
  if (e.dataset.h !== html) {
    e.dataset.h = html;
    e.innerHTML = html;
  }
}
/* back from a chat with Claude or ChatGPT: bring in what it left */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && S?.share) send('state').catch(() => {});
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !S || U.page !== 'pool' || U.fo || U.vn || U.find !== null) return;
  greet();
  if (U.hi) draw();
});

/* ---- actions ---- */
const save = (name, text) => {
  const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })),
    a = Object.assign(document.createElement('a'), { href: u, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
};
Object.assign(ACT, {
  hello: () => {
    U.hi = false;
  },
  nav: (d) => go(d.k),
  go: (d, b) => {
    M0.leave(d.id, b);
    if (S.co[d.id]?.sig) send('seen', { id: d.id }).catch(() => {});
    go('co', d.id, d.t || 'profile');
  },
  shade: (d) => act('shade', { k: d.k }),
  to: (d) => go(...d.p.split('/')),
  tby: (d) => {
    T().by = d.k;
    if (!T().view) keep('by', d.k);
  },
  tsort: (d) => {
    const t = U.page === 'folder' ? { sort: U.fs } : T(),
      n = [d.k, t.sort[0] === d.k ? -t.sort[1] : /name|stage/.test(d.k) ? 1 : -1];
    if (U.page === 'folder') U.fs = n;
    else t.sort = n;
  },
  tgo: (d) => {
    U.shut = { ...U.shut, [d.k]: d.o ? 0 : 1 };
    keep('shut', U.shut);
  },
  tgmore: (d) => {
    U.more[d.k] = (U.more[d.k] || 25) + 60;
  },
  fopen: async () => {
    if (U.fo) await M0.fold();
    U.fo = !U.fo;
    if (!U.fo) setTimeout(() => $('[data-a=fopen]')?.focus({ preventScroll: true }));
  },
  fclear: async () => {
    if (U.fo) await M0.fold();
    U.fo = false;
    if (T().view) go('pool', 'table');
    U.t = plain();
  },
  vname: () => {
    U.vn = !U.vn;
    if (U.vn) setTimeout(() => $('.vnf input')?.focus());
  },
  vupd: async () => {
    const t = T();
    if (await act('view', { v: t.view, by: t.by, f: t.f, sort: t.sort })) toast('View updated');
  },
  vd0: () => {
    U.vd = U.vd ? '' : T().view;
  },
  vdel: async () => {
    const v = T().view,
      n = T().name;
    go('pool', 'table');
    if (await act('unview', { v })) toast(`${n} deleted. Your companies are untouched`);
  },
  fedit: () => {
    const f = S.folders.find((x) => x.id === U.fid);
    U.fe = { id: f.id, name: f.name, rule: { ...f.rule } };
    U.fp = U.fdel = false;
  },
  fecancel: () => {
    const n = U.fid === 'new';
    U.fe = null;
    if (n) go('pool');
  },
  fidea: (d) => {
    const x = O.ideas(S, pool())[+d.i];
    if (!x) return;
    U.fe = { id: '', name: x.name, rule: x.rule };
    const i = $('.fed [name=name]');
    if (i) i.value = i.defaultValue;
  },
  fpick: () => {
    U.fp = !U.fp;
    U.pq = '';
    if (U.fp) setTimeout(() => $('[data-pq]')?.focus());
  },
  google: async () => {
    if (await google(gid())) U.hi = false;
  },
  notnow: () => {
    keep('nogate', 1);
    U.hi = false;
  },
  gout: async () => {
    if (await act('who', { set: { google: '' } })) {
      keep('nogate', 0);
      U.hi = 'in';
    }
  },
  nopic: () => act('who', { set: { pic: '' } }),
  tick: (d) => {
    const i = tidied().ideas.find((x) => x.key === d.k);
    if (i) U.tk[d.k] = !ticked(i);
  },
  tidyup: async () => {
    const L = tidied().ideas.filter(ticked);
    if (await act('foldersAdd', { L: L.map((i) => ({ name: i.name, rule: i.rule })) })) {
      U.tk = {};
      toast(`${plural(L.length, 'folder')} created`);
    }
  },
  /* goes into the thesis as an unsaved change, so you see what it does before you keep it */
  learn: (d) => {
    const x = O.taste(S, pool()).lean[+d.i]?.set;
    if (!x) return;
    const t = D();
    if (x.k === 'max') t.max = x.v;
    else if (x.k === 'w') t.w[x.v] = 3;
    else if (!t[x.k].includes(x.v)) t[x.k].push(x.v);
    go('thesis', x.k === 'w' ? 'Priorities' : 'Focus');
    toast('Added. Check it, then save');
  },
  fdel0: () => {
    U.fdel = true;
  },
  fdel: async (d) => {
    const n = S.folders.find((x) => x.id === d.f)?.name;
    U.fe = null;
    go('pool');
    if (await act('unfolder', { f: d.f })) toast(`${n} deleted. Its companies are still in your pool`);
  },
  askvis: async (d) => {
    await navigator.clipboard.writeText(`Check the AI visibility of ${S.co[d.id].name} with Arc.`);
    toast('Copied. Paste it into Claude or ChatGPT');
  },
  visalt: async (d) => {
    const v = C.visibility(S.co[d.id]);
    await act('fact', {
      id: d.id,
      k: 'Alternatives',
      v: v.rivals
        .slice(0, 3)
        .map((r) => r.n)
        .join(', '),
      from: 'the AI visibility check',
    });
  },
  askc: async () => {
    const what = (U.from || '').trim();
    await navigator.clipboard.writeText(what ? briefFrom(what.slice(0, 40000)) : 'Source 20 companies for me with Arc.');
    toast('Copied. Paste it into ChatGPT or Claude');
  },
  dt: (d) => {
    U.lv = '';
    go('find', d.k);
  },
  rall: (d) => {
    U.rall = +d.k || 0;
    U.rmore = 40;
  },
  rfirst: () => {
    U.rfirst = +!U.rfirst;
    U.rmore = 40;
  },
  rmore: () => {
    U.rmore += 60;
  },
  lopen: (d) => {
    U.lopen = U.lopen === d.f ? '' : d.f;
  },
  plist: (d) => {
    U.list = U.list === d.k ? '' : d.k;
    U.filter = '';
  },
  addraise: async (d) => {
    const r = RAISES.rows[+d.i],
      x = C.fromRaise(r, RAISES.through),
      res = await act('add', {
        name: x.name,
        url: x.url,
        line: x.line,
        icon: r.g ? 'data:image/webp;base64,' + r.g : '',
        about: x.about,
        facts: x.facts,
        list: 'New raises',
      });
    if (res) toast(`${x.name} added to your pool`);
  },
  unfindl: async (d) => {
    await act('unfind', { f: d.f });
    toast('Archived. It stays at the bottom of this page');
  },
  unarch: (d) => act('unfind', { f: d.f, off: 1 }),
  lin: (d) => {
    U.lin = U.lin === d.f ? '' : d.f;
    U.lmore = 40;
    scrollTo(0, 0);
  },
  lv: (d) => {
    U.lv = d.k;
    U.lmore = 40;
  },
  lmore: () => {
    U.lmore = (U.lmore || 40) + 60;
  },
  leadpass: async (d) => {
    await act('leadPass', { L: JSON.parse(d.l) });
    toast('Passed. Find it under Passed');
  },
  leadback: (d) => act('leadPass', { L: JSON.parse(d.l), off: 1 }),
  skipr: async (d) => {
    await act('skip', { u: d.u });
    toast('Hidden from New Raises');
  },
  addstrong: async () => {
    const L = leads().filter((x) => x.s === 'new' && x.y.fit === 'strong' && (!U.lin || x.from.some((f) => f.id === U.lin)));
    for (const x of L) {
      const res = await act('add', { url: x.y.url, name: x.y.name, line: x.y.line, list: x.from[0].title, facts: x.y.facts });
      if (res) await act('findAdd', { f: x.at[0][0], i: x.at[0][1], id: res.r });
    }
    toast(`${plural(L.length, 'company', 'companies')} added to your pool`);
  },
  similar: async (d) => {
    U.menu = false;
    const r = await act('similar', { id: d.id });
    if (r) {
      U.lin = r.r;
      U.lv = 'new';
      go('find', 'lists');
    }
  },
  simpast: async () => {
    const r = await act('similar', {
      seeds: S.th.past.filter((p) => /invest/i.test(p.o)).map((p) => ({ n: p.n, line: [p.s, p.w].filter(Boolean).join(', ') })),
    });
    if (r) go('find', 'lists');
  },
  ct: (d) => go('co', U.co, d.k),
  rail: () => {
    U.rail = !U.rail;
  },
  log: () => {
    U.log = !U.log;
  },
  filter: (d) => {
    U.filter = U.filter === d.k ? '' : d.k;
    U.list = '';
  },
  miss: (d) => {
    if (U.tab !== 'profile') go('co', U.co, 'profile');
    U.menu = false;
    U.edit = d.k;
    setTimeout(() => {
      $('.ff')?.scrollIntoView({ block: 'center' });
      $('.ff input')?.focus();
    }, 30);
  },
  verdict: (d) => {
    go('co', d.id, 'verdict');
    return act('verdict', { id: d.id });
  },
  find: () => {
    U.find = '';
    U.at = 0;
  },
  unfind: () => {
    U.find = null;
  },
  hit: (d) => choose(+d.i),
  /* Chrome asks first, the pages are read here, and the permission is handed straight back */
  build: (d) => {
    const c = S.co[d.id],
      local = /^(localhost|127\.)/.test(c.url),
      o = local ? [`http://${c.url}/*`] : c.url ? [`*://${c.url}/*`, `*://*.${c.url}/*`] : [];
    if (!o.length && !S.ai.web) return toast('Turn on web search to look this up by name');
    const ok = o.length ? chrome.permissions.request({ origins: o }) : Promise.resolve(true);
    return ok.then(async (yes) => {
      if (!yes) return toast('Arc needs your OK to read that website');
      U.reading = c.id;
      if (U.page !== 'co') go('co', c.id);
      draw();
      let got = null;
      try {
        if (c.url) got = await globalThis.arcRead.collect([`https://${c.url}/`, `https://www.${c.url}/`, `http://${c.url}/`]);
      } finally {
        if (o.length) chrome.permissions.remove({ origins: o }).catch(() => {});
      }
      await act('build', { id: c.id, got });
      U.reading = '';
    });
  },
  memo: async (d, b) => {
    await navigator.clipboard.writeText(C.memo(S, S.co[d.id]));
    toast('Copied with sources, ready to paste');
  },
  remove: async (d) => {
    const c = S.co[d.id];
    go('pool');
    await act('remove', { id: d.id }, C.worth(S, c) ? `${c.name} moved to Passed` : `${c.name} removed`);
  },
  back: async (d) => {
    await act('back', { id: d.id });
    toast(`${S.co[d.id].name} is back in ${S.co[d.id].stage}`);
  },
  pe: async (d) => {
    const f = $('form[data-f=whosave]');
    if (f && f.dataset.k !== d.k && $$('input', f).some((i) => i.value !== i.defaultValue))
      await act('who', { set: Object.fromEntries(new FormData(f)) });
    const shut = isOpen(d.k);
    U.edit = shut ? '' : 'me:' + d.k;
    setTimeout(() => (shut ? $(`[data-a=pe][data-k=${d.k}]`) : $('form[data-f=whosave] input'))?.focus({ preventScroll: true }));
  },
  provider: (d) => {
    U.provider = d.k;
  },
  model: async (d) => {
    await act('ai', { set: { model: d.k } });
    U.edit = '';
  },
  off: async (d) => {
    if (await act('disconnect', { provider: d.k })) toast(`${d.k} key deleted from this browser`);
  },
  nofire: async () => {
    await act('fire', { key: '' });
    toast('Key deleted from this browser');
  },
  /* Chrome asks first. Sharing writes the pool to one file on this computer, for the Arc connection in Claude to read */
  share: async (d) => {
    if (d.v && !(await chrome.permissions.request({ permissions: ['nativeMessaging'] })))
      return toast('Chrome needs your OK for MCP sharing');
    let r;
    try {
      r = await send('share', { on: !!d.v });
      U.setup = false;
      toast(d.v ? 'MCP sharing is on' : 'Sharing is off, and the shared copy is deleted');
    } catch (e) {
      U.setup = /setup/.test(e.message);
      toast(e.message);
    }
    return r;
  },
  backup: async () => {
    save(`arc-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await send('backup')));
    toast('Saved to your downloads');
  },
  ts: (d) => go('thesis', d.k),
  chip: (d) => {
    const a = D()[d.k],
      i = a.indexOf(d.v);
    i < 0 ? a.push(d.v) : (a.length > 1 || d.k !== 'stages') && a.splice(i, 1);
  },
  any: (d) => {
    D()[d.k] = [];
  },
  hard: (d) => {
    D().rules[d.i].hard = +d.v;
  },
  w: (d) => {
    D().w[d.k] = +d.v;
  },
  tdel: (d) => {
    D()[d.k].splice(d.i, 1);
  },
  tundo: () => {
    U.draft = null;
  },
  paste: () => {
    U.paste = !U.paste;
    if (U.paste && !S.ai.on) {
      U.paste = false;
      toast('Connect AI first, then paste your thesis');
      hooks.connect();
    }
  },
  tsave: async () => {
    const t = D(),
      w = [
        ['stages', 'stage'],
        ['sectors', 'sector'],
        ['regions', 'region'],
        ['check', 'check size'],
        ['own', 'ownership'],
        ['role', 'role'],
        ['max', 'round size'],
        ['mult', 'return target'],
        ['dil', 'dilution'],
        ['rules', 'rules'],
        ['w', 'priorities'],
        ['traits', 'founder traits'],
        ['beliefs', 'beliefs'],
      ]
        .filter(([k]) => JSON.stringify(t[k]) !== JSON.stringify(S.th[k]))
        .map((x) => x[1]);
    if (await act('thesis', { th: t, what: 'Changed ' + w.join(', ') })) {
      U.draft = null;
      toast(`Version ${S.th.v} saved`);
    }
  },
  impok: async () => {
    const r = await act('past', { deals: U.imp.deals });
    if (r) {
      toast(`${plural(r.r, 'deal')} added${r.r < U.imp.deals.length ? ', the rest were already here' : ''}`);
      U.imp = null;
      U.impo = false;
    }
  },
  impno: () => {
    U.imp = null;
  },
  unpast: (d) => act('unpast', { i: +d.i }),
});
Object.assign(FORM, {
  who: () => 0,
  fsave: async (d, v) => {
    const e = U.fe;
    if (!e) return 0;
    const r = await act('folder', { f: e.id, name: v.name, rule: { ...e.rule, words: v.words } });
    if (!r) return 0;
    U.fe = null;
    go('folder', r.r);
    toast(e.id ? 'Folder saved' : 'Folder created');
  },
  vsave: async (d, v) => {
    const t = T(),
      r = await act('view', { name: v.a, by: t.by, f: t.f, sort: t.sort });
    if (!r) return 0;
    U.vn = false;
    go('pool', 'view', r.r);
    toast('View saved');
  },
  addco: (d, v) => (/\./.test(v.u) ? addCo({ url: v.u }) : addCo({ name: v.u.trim() })),
  whosave: async (d, v) => {
    if (!(await act('who', { set: v }))) return 0;
    U.edit = '';
    toast('Saved');
    setTimeout(() => $(`[data-a=pe][data-k=${d.k}]`)?.focus({ preventScroll: true }));
  },
  key: async (d, v) => {
    const r = await act('connect', { key: v.key, provider: v.provider });
    if (r) {
      U.edit = '';
      toast(v.provider + ' is connected');
    }
    return r ? 1 : 0;
  },
  fire: async (d, v) => {
    const r = await act('fire', { key: v.key });
    if (r) {
      U.edit = '';
      toast('Search is connected');
    }
    return r ? 1 : 0;
  },
  tadd: (d, v) => {
    const t = D(),
      a = v.a.trim();
    if (!a) return 0;
    ({
      rules: () => t.rules.some((r) => r.t === a) || t.rules.push({ t: a, hard: 0 }),
      traits: () => t.traits.push({ t: a, e: v.b, on: 1 }),
      beliefs: () => t.beliefs.push({ t: a, s: v.b }),
    })[d.k]();
  },
  topt: (d, v) => {
    const t = D(),
      a = C.cap(v.a.trim());
    if (!a) return 0;
    t.extra[d.k] = [...new Set([...(t.extra[d.k] || []), a])];
    if (!t[d.k].includes(a)) t[d.k].push(a);
  },
  onepast: (d, v) => act('past', { deals: [{ n: v.a.trim(), o: v.o, w: v.b.trim() || 'No reason given', s: '', d: '' }] }),
  imp: (d, v) => {
    if (!v.t.trim()) return 0;
    U.imp = C.parsePast(v.t);
  },
  paste: async (d, v) => {
    U.reading = 'th';
    draw();
    const r = await act('readThesis', { text: v.t });
    U.reading = '';
    if (!r) return 0;
    U.draft = { ...r.r, sample: false };
    U.paste = false;
    U.ts = 'Focus';
    toast('Check each tab, then save');
  },
});
const move = async (id, v) => {
  await act('stage', { id, v }, `${S.co[id].name} moved to ${v}`);
  draw();
};
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.photo !== undefined) {
    await photo(t.files[0]);
  } else if (t.dataset.sw) {
    await act('ai', { set: { [t.dataset.sw]: t.checked } });
    draw();
  } else if (t.dataset.cap !== undefined) {
    await act('ai', { set: { usd: +t.value } });
    draw();
  } else if (t.dataset.st) move(t.dataset.st, t.value);
  else if (t.dataset.tf) {
    T().f = { ...T().f, [t.dataset.tf]: t.value };
    if (!t.value) delete T().f[t.dataset.tf];
    U.fo = true;
    draw();
    $(`[data-tf=${t.dataset.tf}]`)?.focus({ preventScroll: true });
  } else if (t.dataset.jump !== undefined) {
    go(...t.value.split('/'));
    draw();
  } else if (t.dataset.fe && U.fe) {
    U.fe.rule = { ...U.fe.rule, [t.dataset.fe]: t.type === 'checkbox' ? (t.checked ? 'yes' : '') : t.value };
    draw();
  } else if (t.dataset.tr) {
    D().traits[t.dataset.tr].on = +t.checked;
    draw();
  } else if (t.dataset.t) {
    D()[t.dataset.t] = t.type === 'range' ? +t.value : t.value;
    draw();
  } else if (t.dataset.csv !== undefined) {
    const f = t.files[0];
    if (f) {
      if (f.size > 3e6) toast('That file is too big');
      else U.imp = C.parsePast(await f.text());
      draw();
    }
  } else if (t.dataset.restore !== undefined) {
    const f = t.files[0];
    if (!f) return;
    let data;
    try {
      data = JSON.parse(await f.text());
    } catch {}
    if (data?.app !== 'Arc') return toast('That is not an Arc backup');
    if (Object.keys(S.co).length && !confirm(`Replace what is here now with this backup from ${day(data.at)}?`)) return;
    const r = await act('restoreAll', { data });
    if (r) {
      U.draft = null;
      toast(`Restored ${plural(r.r, 'company', 'companies')}`);
    }
    draw();
  }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.from !== undefined) {
    U.from = e.target.value;
    return;
  }
  if (e.target.dataset.cap !== undefined) {
    $('[data-capt]').innerHTML = capText(+e.target.value);
    return;
  }
  if (e.target.dataset.few !== undefined && U.fe) {
    U.fe.rule.words = e.target.value;
    clearTimeout(U.rt);
    U.rt = setTimeout(draw, 300);
  } else if (e.target.dataset.pq !== undefined) {
    U.pq = e.target.value;
    $('.pkl').innerHTML = pickRows(S.folders.find((f) => f.id === U.fid));
  } else if (e.target.id === 'fq') {
    U.find = e.target.value;
    U.at = 0;
    finder();
  } else if (e.target.dataset.rq !== undefined) {
    U.rq = e.target.value;
    U.rmore = 40;
    clearTimeout(U.rt);
    U.rt = setTimeout(() => {
      draw();
      const q = $('[data-rq]');
      if (q) {
        q.focus();
        q.setSelectionRange(q.value.length, q.value.length);
      }
    }, 250);
  }
});
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (U.hi) {
      U.hi = false;
      draw();
    }
    U.find = U.find === null ? '' : null;
    U.at = 0;
    finder();
  } else if (U.hi && e.key === 'Enter' && e.target.id === 'hi') $('#hi .btn').click();
  else if (e.key === 'Escape') {
    if (U.hi) {
      U.hi = false;
      draw();
    } else if (U.fo && U.page === 'pool' && U.find === null)
      M0.fold().then(() => {
        U.fo = false;
        draw();
        $('[data-a=fopen]')?.focus({ preventScroll: true });
      });
    else if (U.find !== null) {
      U.find = null;
      finder();
    } else if (U.ask || U.menu || U.edit) {
      clean();
      draw();
    } else if (U.log) {
      U.log = false;
      draw();
    }
  } else if (U.find !== null && /^Arrow(Up|Down)$/.test(e.key)) {
    e.preventDefault();
    U.at += e.key === 'ArrowDown' ? 1 : -1;
    finder();
  } else if (U.find !== null && e.key === 'Enter') {
    e.preventDefault();
    Promise.resolve(choose(U.at)).then(() => draw());
  }
});
let drag = '';
document.addEventListener('dragstart', (e) => {
  drag = e.target.dataset?.drag || '';
  e.dataTransfer?.setData('text/plain', drag);
});
document.addEventListener('dragover', (e) => {
  const z = e.target.closest?.('[data-drop],[data-dropf]');
  if (z && drag) {
    e.preventDefault();
    $$('.over').forEach((x) => x !== z && x.classList.remove('over'));
    z.classList.add('over');
  }
});
document.addEventListener('drop', (e) => {
  const z = e.target.closest?.('[data-drop],[data-dropf]');
  if (z && drag) {
    e.preventDefault();
    const id = drag,
      f = z.dataset.dropf;
    if (f) act('infold', { id, f, on: true }, `${S.co[id].name} added to ${S.folders.find((x) => x.id === f).name}`).then(() => draw());
    else if (S.co[id].stage !== z.dataset.drop) move(id, z.dataset.drop);
  }
});
document.addEventListener('dragend', () => {
  drag = '';
  $$('.over').forEach((x) => x.classList.remove('over'));
});
addEventListener('beforeunload', (e) => {
  if (dirty()) e.preventDefault();
});
document.addEventListener('dragover', (e) => {
  if (e.target.closest?.('[data-pdrop]') && e.dataTransfer?.types.includes('Files')) e.preventDefault();
});
document.addEventListener('drop', (e) => {
  if (!drag && e.target.closest?.('[data-pdrop]')) {
    e.preventDefault();
    photo(e.dataTransfer.files[0]);
  }
});
/* a press anywhere else folds the filter away */
document.addEventListener(
  'click',
  (e) => {
    if (!U.fo || U.page !== 'pool' || e.target.closest('.fwrap') || !e.target.isConnected) return;
    if (e.target.closest('[data-a]')) U.fo = false;
    else
      M0.fold().then(() => {
        U.fo = false;
        draw();
      });
  },
  true,
);
load()
  .then(() => {
    if (!S.who) send('who', { set: { name: who() } }).catch(() => {});
    route();
    greet();
    land = history.state?.y || null;
    draw();
    send('watch').catch(() => {});
  })
  .catch((e) => {
    $('#stage').innerHTML = `<p>${esc(e.message)}</p>`;
  });

/* companies suggested over MCP since you last looked */
const pickUp = () => {
  if (!document.hidden && S?.share) send('leads').catch(() => {});
};
document.addEventListener('visibilitychange', pickUp);
addEventListener('hashchange', () => /^#find/.test(location.hash) && pickUp());
setInterval(pickUp, 3e4);
