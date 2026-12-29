/* The pop-up that sits on any page. */
import * as C from './core.js';
import {
  S,
  U,
  G,
  $,
  $$,
  esc,
  tile,
  load,
  send,
  act,
  fresh,
  toast,
  hooks,
  onDraw,
  draw,
  steps,
  runs,
  know,
  start,
  folders,
  asks,
  tried,
  lookedLine,
  facts,
  factRow,
  about,
  alike,
  composer,
  verdict,
  hero,
  clean,
  ACT,
  FORM,
  plural,
} from './ui.js';
const Q = new URLSearchParams(location.search),
  tab = +Q.get('tab'),
  side = Q.has('side'),
  NEW = '',
  P = { id: NEW, info: { url: '', title: '' }, cand: null, choose: false, q: '' };
if (side) document.documentElement.classList.add('s');
const out = (m) => {
  if (!side) parent.postMessage({ arc: 1, ...m }, '*');
};
const pool = () =>
  Object.values(S.co)
    .filter((c) => c.saved)
    .sort((a, b) => b.at.localeCompare(a.at));
const co = () => S.co[P.id] || P.cand;

/* which company is this page about? */
function nameOf(i, root) {
  const n = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''),
    r = n(root),
    parts = [i.site, ...(i.title || '').split(/\s+[|\-–—:·•]\s+|:\s|\s\|\s/)]
      .map((s) => (s || '').trim())
      .filter((s) => s && s.length < 40);
  return (
    parts.find((s) => n(s) === r) ||
    parts.find((s) => n(s).length > 2 && (r.includes(n(s)) || n(s).includes(r)) && s.split(' ').length < 5) ||
    (i.site && i.site.length < 30 && i.site) ||
    C.cap(root)
  );
}
async function look() {
  P.info = await send('info', { tab }).catch(() => P.info);
  const i = P.info,
    d = C.domain(i.url),
    L = Object.values(S.co),
    word = (n) => n.length > 3 && new RegExp(`(^|[^\\w])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\w])`, 'i').test(i.title || '');
  const hit =
    L.find((c) => c.url && c.url === d) || L.filter((c) => c.saved && word(c.name)).sort((a, b) => b.name.length - a.name.length)[0];
  P.cand = null;
  if (hit) P.id = hit.id;
  else if (
    (d && /^https?:/.test(i.url) && !i.pdf && !i.research && d.includes('.')) ||
    (/^https?:\/\/(localhost|127)/.test(i.url) && !i.pdf)
  ) {
    P.id = NEW;
    P.cand = C.newCompany({ id: NEW, name: nameOf(i, d.split('.').at(-2) || d), url: d, icon: i.icon, line: (i.desc || '').slice(0, 110) });
  } else {
    P.id = NEW;
    P.choose = true;
  }
  /* the logo follows a moment later, so the pop-up opens at once */
  if (co() && !P.choose && co().url === d && !/^data:/.test(co().icon)) {
    const w = P.cand;
    send('logo', { tab, id: P.id })
      .then((u) => {
        if (u && w && P.cand === w) {
          w.icon = u;
          draw();
        }
      })
      .catch(() => {});
  }
}
/* facts this page states outright, offered under Add What You Know. A saved company can pick them up from a news page too */
const sniff = () => {
  if (/^https?:/.test(P.info.url) && !P.info.pdf && !P.choose && co())
    send('hints', { tab })
      .then((L) => {
        P.hints = L || [];
        if (P.hints.length) draw();
      })
      .catch(() => {});
};
hooks.ensure = async (id) => {
  if (id) return id;
  const c = P.cand;
  if (!c) throw Error('Choose a company first');
  const r = await act('add', { url: c.url, name: c.name, icon: c.icon });
  if (!r) throw Error('That could not be saved');
  P.id = r.r;
  P.cand = null;
  return P.id;
};
hooks.here = async () => {
  const i = await send('info', { tab }).catch(() => null);
  if (i?.url) P.info = { ...P.info, ...i };
  return /^https?:/.test(P.info.url) ? P.info : { url: '', title: '' };
};
hooks.connect = () => send('site', { hash: '#ai' });
chrome.runtime.onMessage.addListener((m, from) => {
  if (!m.grab || from.tab?.id !== tab || !S) return;
  U.pick = { t: m.grab, url: m.url, title: m.title };
  U.menu = U.ask = false;
  const t = m.grab;
  U.capSec =
    t.length > 160
      ? ''
      : /rais(e|ed|ing)|round|seed|series/i.test(t)
        ? /raising|looking to raise/i.test(t)
          ? 'Raising now'
          : 'Last round'
        : /revenue|\barr\b/i.test(t)
          ? 'Yearly revenue'
          : /employees|\bpeople\b|team of/i.test(t)
            ? 'Team size'
            : /customers|clients/i.test(t)
              ? 'Customers'
              : /founded in|since \d{4}/i.test(t)
                ? 'Founded'
                : /per month|\/mo|a month/i.test(t)
                  ? 'Price'
                  : '';
  draw();
});

const one = (c, k) => (c.facts[k]?.length === 1 ? c.facts[k][0].v : '');
const brief = {
  Funding: (c) => (C.raising(c) ? C.raiseText(c) : ''),
  Traction: (c) =>
    one(c, 'Yearly revenue')
      ? one(c, 'Yearly revenue').split(',')[0] + (/arr|revenue/i.test(one(c, 'Yearly revenue')) ? '' : ' revenue')
      : one(c, 'Customers'),
  Team: (c) =>
    (one(c, 'CEO') || one(c, 'Founders')).split(',')[0] || (!c.facts.CEO?.length && !c.facts.Founders?.length && c.people?.[0]) || '',
  Market: (c) => one(c, 'Buyers') || one(c, 'Alternatives'),
  Company: (c) => one(c, 'Based in'),
};
/* the section's first found fact stands in when its usual one is missing */
const headline = (c, s, K) => {
  if (brief[s](c)) return brief[s](c);
  const k = K.find((k) => c.facts[k]?.length);
  return k
    ? `${k === 'Open roles' ? 'Hiring ' : k === 'Latest filing' ? 'Filed, ' : ''}${c.facts[k][0].v}`
    : c.built
      ? 'Nothing found'
      : 'Nothing yet';
};
function chooser() {
  const L = pool()
      .filter((c) => !P.q || (c.name + c.url).toLowerCase().includes(P.q.toLowerCase()))
      .slice(0, 30),
    d = C.domain(P.info.url);
  return `<form class=find1 data-f=newco><input name=u id=pq placeholder="Company name or website" aria-label="Company name or website" autocomplete=off value="${esc(P.q)}"><button class="btn sm">Add</button></form>${P.cand && P.id !== NEW ? '' : P.cand ? `<button class=ci2 data-a=pickco data-id="">${tile(P.cand, 'sm')}<div><b>${esc(P.cand.name)}</b><span>This page</span></div></button>` : ''}${L.map((c) => `<button class=ci2 data-a=pickco data-id="${c.id}">${tile(c, 'sm')}<div><b>${esc(c.name)}</b><span>${esc(c.line || c.url)}</span></div></button>`).join('') || (P.cand ? '' : '<p class="soft" style="padding:4px 10px 8px">Your pool is empty. Add a company, or open one’s website.</p>')}`;
}
const own = (c) => c.url && C.domain(P.info.url) === c.url;
const buildBtn = (c) =>
  !S.ai.on
    ? '<button class=btn data-a=ai>Connect AI</button><p class="soft small">Use your Claude or OpenAI API key to screen companies.</p>'
    : own(c) || (!c.url && S.ai.web)
      ? `<button class=btn data-a=build data-id="${c.id}">Screen This Company</button>${runs('both')}`
      : c.url
        ? `<button class=btn data-a=visit data-u="${esc(c.url)}">Open Website</button><p class="soft small">Then press Arc there to screen it.</p>`
        : '<p class="soft small">Turn on web search in Your AI to look this company up by name.</p>';
hooks.screen = buildBtn;
/* only when the page is theirs, or names them */
const said = (c) => (own(c) || (P.info.title || '').toLowerCase().includes(c.name.toLowerCase()) ? P.hints || [] : []);
function body(c) {
  const j = S.jobs[c.id];
  if (P.reading || j?.k === 'profile') return [steps(c, j || { k: 'profile', step: 0 }), ''];
  if (start(c))
    return [
      `${asks(c, P.info.pdf)}${alike(c)}<div class=lock><p>Pulls the facts and tells you if it fits your thesis.</p>${buildBtn(c)}${c.saved ? '' : `<button class="btn quiet" data-a=keep>Save For Later</button>`}</div>${know(c, said(c))}${folders(c)}`,
      composer(c),
    ];
  if (U.tab === 'verdict') return [asks(c, false) + verdict(c), composer(c)];
  const ch = c.changes.slice(0, 4);
  return [
    asks(c, P.info.pdf) +
      alike(c) +
      (c.built ? '' : `<div class=lock>${buildBtn(c)}</div>`) +
      hero(c) +
      `<div class=ab><h3>Overview</h3>${about(c)}</div>` +
      (own(c) || !c.url ? tried(c) : '') +
      (c.recs.length ? know(c, said(c), 4) : '') +
      C.SEC.map(([s, K]) => {
        const o = U.sec === s,
          bad = K.some((k) => c.facts[k]?.length > 1);
        return `<section class="ps ${o ? 'o' : ''}"><button class=ph data-a=sec data-k="${s}" aria-expanded=${o}><b>${s}</b><span class="${bad ? 'red' : ''}">${o ? '' : bad ? 'Sources disagree' : esc(headline(c, s, K))}</span>${G.down}</button>${o ? `<div class=pb>${facts(c, K)}</div>` : ''}</section>`;
      }).join('') +
      (ch.length
        ? `<div class=box><b>What Changed</b>${ch.map((x) => `<span>${x.k}: ${esc(x.from)} to ${esc(x.to)}<small>${esc(x.src)}, ${new Date(x.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></span>`).join('')}</div>`
        : '') +
      (own(c) || !c.url ? lookedLine(c) : ''),
    composer(c),
  ];
}
function paint() {
  const c = co(),
    top0 = $('.pbody')?.scrollTop || 0,
    list = P.choose || !c,
    [b, foot] = list ? [chooser(), ''] : body(c),
    full = !list && !start(c);
  $('#stage').outerHTML =
    `<main id=stage style="padding:0"><aside class="glass pop ${full ? 'tall' : ''}" aria-label=${C.NAME}><div class=top>${list ? `<div><b>Which company?</b><span>${esc(P.info.title || C.domain(P.info.url) || '')}</span></div>` : `<button class=who data-a=choose title="Switch company">${tile(c)}<div><b>${esc(c.name)}</b><span>${esc(c.line || c.url)}</span></div>${G.down}</button>`}${c?.saved && !list ? `<button class=rd data-a=full aria-label="Open full profile" title="Open full profile">${G.full}</button>` : list ? `<button class=rd data-a=pool aria-label="Open your pool" title="Open your pool">${G.pool}</button>` : ''}${side ? '' : `<button class=rd data-a=close aria-label=Close>${G.x}</button>`}</div>${
      full
        ? `<div class=seg role=tablist aria-label="Company view">${[
            ['profile', 'Profile', 'card'],
            ['verdict', 'Thesis Fit', 'aim'],
          ]
            .map(([k, t, i]) => `<button role=tab data-a=tab data-k=${k} aria-selected=${U.tab === k}>${G[i]}${t}</button>`)
            .join('')}</div>`
        : ''
    }<div class=pbody>${b}</div>${foot}</aside></main>`;
  $('.pbody').scrollTop = top0;
  if (!side) {
    const p = $('.pop');
    if (full) out({ h: 860 });
    else {
      p.style.height = 'auto';
      const h = p.offsetHeight;
      p.style.height = '';
      out({ h: Math.max(h, U.menu ? 420 : 0) });
    }
  }
  return [P.id, U.tab, list].join();
}
onDraw(paint);
Object.assign(ACT, {
  close: () => {
    out({ close: 1 });
    return 1;
  },
  choose: () => {
    P.choose = !P.choose;
    P.q = '';
    clean();
    setTimeout(() => $('#pq')?.focus());
  },
  pickco: (d) => {
    P.id = d.id;
    P.choose = false;
    clean();
    if (!P.hints) sniff();
  },
  full: () => {
    send('site', { hash: `#co/${P.id}/${U.tab}` });
    return 1;
  },
  pool: () => {
    send('site', { hash: '#pool' });
    return 1;
  },
  go: (d) => {
    P.id = d.id;
    U.tab = 'profile';
    clean();
  },
  keep: async () => {
    await hooks.ensure(P.id);
    toast('Saved to your pool');
  },
  visit: (d) => {
    chrome.tabs.create({ url: 'https://' + d.u });
    return 1;
  },
  build: async (d) => {
    const id = await hooks.ensure(d.id),
      c = S.co[id];
    P.reading = true;
    draw();
    const r = await act('build', { id, tab: own(c) ? tab : 0 });
    P.reading = false;
    return r;
  },
  page: async (d) => {
    U.menu = false;
    const id = await hooks.ensure(d.id),
      h = await hooks.here();
    if (!h.url) return toast('This page has no link to save');
    const r = await act('note', { id, kind: 'page', t: h.title || C.domain(h.url), url: h.url, title: h.title });
    if (r) toast(r.r === 'same' ? 'Already saved' : 'Page saved');
  },
  deckhere: async (d) => {
    const id = await hooks.ensure(d.id);
    await act('deck', { id, tab });
  },
  similar: async (d) => {
    U.menu = false;
    const id = await hooks.ensure(d.id),
      r = await act('similar', { id });
    if (r) {
      U.tab = 'profile';
      U.sec = 'Similar Companies';
      draw();
      $('.pbody')?.scrollTo(0, 0);
    }
  },
});
FORM.newco = async (d, v) => {
  const t = v.u.trim();
  if (!t) return 0;
  const u = /^\S+\.\S+$/.test(t) ? t : '';
  const ex = pool().find((c) => c.name.toLowerCase() === t.toLowerCase()),
    r = ex ? { r: ex.id } : await act('add', u ? { url: u } : { name: t });
  if (r) {
    P.id = r.r;
    P.choose = false;
    P.q = '';
  }
};
document.addEventListener('input', (e) => {
  if (e.target.id === 'pq') {
    P.q = e.target.value;
    draw();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (U.menu || U.ask || U.edit || U.pick) {
    clean();
    draw();
  } else if (P.choose && co()) {
    P.choose = false;
    draw();
  } else out({ close: 1 });
});
(async () => {
  $('#stage').innerHTML =
    '<aside class="glass pop"><div class=skel style="width:55%"></div><div class=skel style="width:80%"></div></aside>';
  await load();
  await look();
  sniff();
  const h = location.hash.slice(1);
  if (h) U.tab = h;
  draw();
})().catch((e) => {
  $('#stage').innerHTML = `<aside class="glass pop"><p>${esc(e.message)}</p></aside>`;
});
