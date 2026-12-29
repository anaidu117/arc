/* Arc's engine room. The only place that changes saved data, and the only place that runs work. */
import {
  OPS,
  OPT,
  JOBS,
  ALL,
  LIGHT,
  OPENAI_LIGHT,
  lightModel,
  providerName,
  connected,
  newState,
  newCompany,
  put,
  note,
  call,
  known,
  fresh,
  settled,
  AREAS,
  over,
  renew,
  sweep,
  tally,
  domain,
  isResearchSite,
  cap,
  modelName,
} from './core.js';
import * as O from './org.js';
import * as ai from './ai.js';
import * as web$ from './web.js';
import * as filings from './filings.js';
import { HOME } from './config.js';

chrome.storage.local.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' });
const now = () => new Date().toISOString(),
  live = new Map();
let S,
  line = Promise.resolve();
/* one key for each provider, kept out of S so it never reaches a page, a backup or the shared copy */
const KEYS = ['Claude', 'OpenAI'],
  myKeys = async () => (await chrome.storage.local.get('keys')).keys || {},
  myKey = async () => (await myKeys())[providerName(S.ai.model)];
/* a model can only be in use while its provider's key is here */
const hold = (S, keys) => {
  const has = KEYS.filter((k) => keys[k]);
  S.ai.has = has;
  S.ai.on = !!has.length;
  if (has.length && !has.includes(providerName(S.ai.model))) S.ai.model = has[0] === 'OpenAI' ? OPENAI_LIGHT : LIGHT;
};
const ready = chrome.storage.local.get(['S', 'key', 'keys']).then(async (r) => {
  S = r.S?.v ? sweep(renew(r.S)) : newState();
  S.finds = S.finds || [];
  for (const id in S.jobs) {
    if (S.co[id]) S.co[id].err = { t: 'Stopped before it finished', k: 'stop', job: S.jobs[id].k };
    delete S.jobs[id];
  }
  const keys = { ...(r.key ? { [/^sk-ant-/.test(r.key) ? 'Claude' : 'OpenAI']: r.key } : {}), ...r.keys };
  hold(S, keys);
  await chrome.storage.local.set({ S, keys });
  if ('key' in r) await chrome.storage.local.remove('key');
});
ready.then(() => watch()).catch(() => {});
/* one change at a time, saved before the next begins */
const change = (f, credentials = {}) =>
  (line = line
    .catch(() => {})
    .then(() => ready)
    .then(async () => {
      const was = JSON.stringify(S);
      try {
        const r = await f(S);
        await chrome.storage.local.set({ S, ...credentials });
        if (S.share) later();
        return r;
      } catch (e) {
        S = JSON.parse(was);
        throw e;
      }
    }));
/* what connected assistants can read when you turn on Share With MCP: companies, thesis and folders. Never the key, your name or email, or what you spent */
const shared = () => ({
  co: Object.fromEntries(
    Object.entries(S.co)
      .filter(([, c]) => c.saved)
      .map(([id, c]) => [id, { ...c, icon: '' }]),
  ),
  th: S.th,
  folders: S.folders || [],
  views: [],
  skip: S.skip || [],
  seen: (S.finds || []).flatMap((f) => f.items.map((y) => ({ n: y.name, u: y.url || '', no: y.no ? 1 : 0 }))),
});
let turn = Promise.resolve();
const hand = (m) => (turn = turn.catch(() => {}).then(() => hand1(m)));
async function hand1(m) {
  if (!chrome.runtime.sendNativeMessage) throw Error('Reload Arc in Chrome, then turn this on again');
  let r;
  try {
    r = await chrome.runtime.sendNativeMessage('com.arc.pool', m);
  } catch (e) {
    console.warn('Arc share', e.message);
    throw Error(/forbidden/.test(e.message) ? 'The Arc folder has moved. Run the setup again' : 'Run the setup once, then turn this on');
  }
  if (!r?.ok) throw Error('The shared copy could not be saved');
  return r;
}
/* companies suggested over MCP. They wait on this computer until Arc has saved them, then go to Discover for you to accept or pass on */
let taking = 0;
async function take() {
  if (!S.share || Date.now() - taking < 4000) return 0;
  taking = Date.now();
  const { leads = [] } = await hand({ take: 1 }),
    cut = (s, n) =>
      String(s ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, n);
  if (!leads.length) return 0;
  let n = 0;
  await change((S) => {
    for (const b of leads) {
      const provider = b.provider === 'ChatGPT' ? 'ChatGPT' : 'Claude';
      if (b.kind === 'visibility') {
        const c = Object.values(S.co).find((c) => c.saved && c.url === domain(String(b.url || '')) && c.name === b.name),
          asked = (Array.isArray(b.asked) ? b.asked : [])
            .slice(0, 6)
            .map((q) => ({
              q: cut(q?.q, 200),
              named: (Array.isArray(q?.named) ? q.named : [])
                .slice(0, 10)
                .map((x) => cut(x, 60))
                .filter(Boolean),
            }))
            .filter((q) => q.q);
        if (c && asked.length) {
          c.vis = { at: now(), provider, asked };
          note(S, c, 'AI visibility checked');
        }
        continue;
      }
      const id = 'M' + cut(b.id, 60);
      if (S.finds.some((f) => f.id === id)) continue;
      const items = (Array.isArray(b.items) ? b.items : [])
        .slice(0, 25)
        .map((y) => ({
          name: cut(y.name, 80),
          url: domain(String(y.url || '')),
          line: cut(y.line, 110),
          fit: y.fit === 'strong' ? 'strong' : 'maybe',
          why: cut(y.why, 160),
          facts: (Array.isArray(y.facts) ? y.facts : [])
            .slice(0, 10)
            .filter((f) => ALL.includes(f.k) && f.v && /^https?:\/\//.test(f.url))
            .map((f) => ({
              k: f.k,
              v: cut(f.v, 160),
              url: String(f.url).slice(0, 500),
              q: cut(f.q, 240),
              src: `Found by ${provider}, ${domain(f.url)}`,
            })),
        }))
        .filter((y) => y.name && y.url && !isResearchSite(y.url));
      if (items.length) {
        S.finds = [{ id, kind: 'claude', provider, title: cut(b.title, 60) || 'Search', url: '', at: now(), items }, ...S.finds].slice(
          0,
          300,
        );
        n += items.length;
      }
    }
  });
  await hand({ got: leads.map((b) => b.id) });
  return n;
}
let soon = 0;
const later = () => {
  clearTimeout(soon);
  soon = setTimeout(() => S.share && hand({ pool: shared() }).catch(() => {}), 1200);
};

/* ---- opening ---- */
const PDF = /\.pdf($|[?#])/i,
  web = (u) => /^https?:\/\//.test(u || '') && !/^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/.test(u);
chrome.action.onClicked.addListener((tab) => {
  if (!web(tab.url) || PDF.test(tab.url)) {
    chrome.sidePanel.setOptions({ tabId: tab.id, path: `panel.html?tab=${tab.id}&side=1`, enabled: true });
    chrome.sidePanel.open({ tabId: tab.id });
    return;
  }
  chrome.scripting
    .executeScript({ target: { tabId: tab.id }, func: overlay, args: [chrome.runtime.getURL(`panel.html?tab=${tab.id}`)] })
    .then(([r]) => {
      if (r?.result === 'pdf') alone(tab.id);
    })
    .catch(() => alone(tab.id));
});
const alone = (id) => chrome.windows.create({ url: `panel.html?tab=${id}&side=1`, type: 'popup', width: 420, height: 760 });
/* The floating window. It lives in the page only as a frame, so the page cannot read it. */
function overlay(src) {
  if (document.contentType === 'application/pdf') return 'pdf';
  const old = document.getElementById('arc-host');
  if (old) {
    old.arcClose();
    return 'closed';
  }
  const host = document.createElement('div');
  host.id = 'arc-host';
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;right:16px;top:16px;width:384px;max-width:calc(100vw - 32px)';
  const box = document.createElement('div'),
    still = matchMedia('(prefers-reduced-motion:reduce)').matches,
    f = document.createElement('iframe');
  box.style.cssText =
    'border-radius:26px;overflow:hidden;position:relative;background:rgba(250,251,251,.84);backdrop-filter:blur(30px) saturate(1.5);-webkit-backdrop-filter:blur(30px) saturate(1.5);box-shadow:0 0 0 .5px rgba(0,0,0,.14),0 24px 60px -18px rgba(0,0,0,.5);height:170px;transition:height .35s cubic-bezier(.2,.8,.2,1)';
  f.style.cssText = 'all:initial;display:block;width:100%;height:100%;border:0;color-scheme:light';
  f.src = src;
  f.title = 'Arc';
  f.allow = 'clipboard-write';
  /* light catching the edge of the glass */
  const rim = document.createElement('i');
  rim.style.cssText =
    'position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 1.4px 1.6px .8px -.4px #fff,inset -1.4px -1.6px .8px -.4px rgba(255,255,255,.9),inset 0 0 16px rgba(255,255,255,.5)';
  /* over a dark page the glass needs more white in it, or it turns grey */
  const under = document
    .elementsFromPoint(innerWidth - 200, 140)
    .map((e) => getComputedStyle(e).backgroundColor.match(/[\d.]+/g))
    .find((c) => c && (c[3] ?? 1) > 0.5);
  if (under && under[0] * 0.3 + under[1] * 0.59 + under[2] * 0.11 < 110) box.style.background = 'rgba(248,250,250,.92)';
  const fit = (h) => {
    box.style.height = Math.min(h, innerHeight - 32) + 'px';
  };
  let want = 170,
    up = 0;
  const msg = (e) => {
      if (e.source !== f.contentWindow || !e.data?.arc) return;
      up = 1;
      if (e.data.close) host.arcClose();
      else if (e.data.h > 60) fit((want = e.data.h));
    },
    size = () => fit(want);
  let last = '';
  const sel = () =>
    setTimeout(() => {
      const s = getSelection(),
        t = String(s).replace(/\s+/g, ' ').trim();
      if (t.length < 2 || t === last || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
      last = t;
      try {
        chrome.runtime.sendMessage({ grab: t.slice(0, 600), url: location.href, title: document.title });
      } catch {}
    }, 10);
  host.arcClose = () => {
    removeEventListener('message', msg);
    removeEventListener('resize', size);
    document.removeEventListener('mouseup', sel);
    host.remove();
  };
  addEventListener('message', msg);
  addEventListener('resize', size);
  document.addEventListener('mouseup', sel);
  host.attachShadow({ mode: 'closed' }).append(box);
  box.append(f, rim);
  document.documentElement.append(host);
  /* some sites stop any frame from loading, so Arc opens in its own window instead */
  setTimeout(() => {
    if (!up && host.isConnected) {
      host.arcClose();
      try {
        chrome.runtime.sendMessage({ blank: 1 });
      } catch {}
    }
  }, 4000);
  if (!still)
    box.animate(
      [
        { opacity: 0, transform: 'translateY(-14px) scale(.96)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
}
const inTab = async (tabId, func, args = []) => {
  await chrome.scripting.executeScript({ target: { tabId }, files: ['reader.js'] });
  return (await chrome.scripting.executeScript({ target: { tabId }, func, args }))[0].result;
};
async function pageInfo(tabId) {
  const t = await chrome.tabs.get(tabId).catch(() => null);
  if (!t?.url) return { url: '', title: t?.title || '' };
  const base = { url: t.url, title: t.title || '', pdf: PDF.test(t.url) || t.url.startsWith('file:'), icon: t.favIconUrl || '' };
  if (!web(t.url) || base.pdf) return base;
  try {
    const i = await inTab(tabId, () => globalThis.arcRead.info());
    return { ...base, ...i, pdf: i.type === 'application/pdf', research: isResearchSite(domain(t.url)) };
  } catch {
    return { ...base, gone: true };
  }
}

/* ---- work ---- */
const awake = () => setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 20e3);
async function run(id, kind, work, more = {}) {
  await ready;
  const c = S.co[id];
  if (!c) throw Error('That company is gone');
  if (live.has(id)) return;
  const { fire } = await chrome.storage.local.get('fire'),
    key = await myKey();
  if (!key) throw Error('connect');
  if (over(S)) throw Error('You reached your weekly limit. Change it in Your Profile');
  const stop = new AbortController(),
    beat = awake();
  stop.by = providerName(S.ai.model);
  live.set(id, stop);
  await change((S) => {
    const c = S.co[id];
    delete c.err;
    if (kind !== 'ask') delete c.ans;
    c.saved = true;
    S.jobs[id] = { k: kind, step: 0, at: now(), ...more };
  });
  const x = {
    key,
    fire,
    signal: stop.signal,
    opt: OPT,
    light: S.ai.lite ? lightModel(S.ai.model) : S.ai.model,
    model: S.ai.model,
    step: (n) =>
      change((S) => {
        if (S.jobs[id]) S.jobs[id].step = n;
      }),
    spend: (u) =>
      change((S) => {
        tally(S, { k: kind, ...u, id, at: now() });
      }),
    alive: () => {
      if (stop.signal.aborted) throw new DOMException('abort', 'AbortError');
    },
  };
  work(x, () => S.co[id])
    .then(
      (done) =>
        change((S) => {
          const c = S.co[id];
          if (c && done) done(c, S);
        }),
      (e) => {
        console.warn('Arc', kind, e);
        const why = ai.explain(e);
        return change((S) => {
          const c = S.co[id];
          if (c && why.k !== 'stop') c.err = { ...why, job: kind };
        });
      },
    )
    .finally(() => {
      clearInterval(beat);
      live.delete(id);
      return change((S) => {
        delete S.jobs[id];
      });
    });
}
/* a new company goes into the folders whose rules it matches, and says so once */
const file = (S, c, had, asked) => {
  if (S.ai.sort === false) return;
  const r = O.sorted(S, c, had) || asked;
  if (!r) return;
  if (r === asked) {
    if (!(S.folders || []).some((f) => f.id === r.f[0]) || O.foldersOf(S, c).length) return;
    c.fold = [...(c.fold || []), ...r.f];
  }
  c.sorted = { ...r, at: now() };
  note(S, c, `Sorted into ${r.f.map((id) => S.folders.find((f) => f.id === id).name).join(' and ')}`);
};
const store = (c, facts, src) => facts.forEach((f) => put(c, f.k, f.v, { src: src(f), url: f.url, q: f.q }));
/* goes up when pages are read in a new way, so older profiles are read again */
const READ = 2;
const WORK = {
  profile: (pages, got, deep) => async (x, co) => {
    const id = co().id,
      had = O.foldersOf(S, co()).map((f) => f.id),
      first = !co().built;
    let P = pages,
      read = 0,
      r = null,
      done = 0;
    const old = (await chrome.storage.local.get('pages:' + id))['pages:' + id],
      same =
        P?.length &&
        old?.v === READ &&
        co().built &&
        known(co()) > 2 &&
        JSON.stringify(old.P.map((p) => [p.url, p.text])) === JSON.stringify(P.map((p) => [p.url, p.text]));
    if (P?.length) await chrome.storage.local.set({ ['pages:' + id]: { at: now(), P } });
    P = P || [];
    const thin = P.reduce((n, p) => n + p.text.length, 0) < 200;
    if (thin && !S.ai.web) throw new ai.Problem(P.length ? 'This website has almost no text to read' : 'The website did not open');
    /* a website that has not changed since it was read is not paid for twice */
    if (!thin && same) {
      read = known(co());
      await x.step(1);
      if (got?.ext)
        await change((S) => {
          if (S.co[id]) S.co[id].ext = got.ext;
        });
    } else if (!thin) {
      await x.step(1);
      r = await ai.profile(x, P);
      read = r.ok.length;
      await change((S) => {
        const c = S.co[id];
        if (!c) return;
        if (!c.named && r.name) c.name = r.name.slice(0, 60);
        if (r.line) c.line = r.line.replace(/\.$/, '').slice(0, 120);
        c.about = [r.company, r.product].filter(Boolean);
        store(c, r.ok, () => 'Website');
        done = 1;
        c.dropped = r.bad.length;
        if (r.people.length) c.people = r.people;
        if (got?.icon && !(/^data:/.test(c.icon) && !/^data:/.test(got.icon))) c.icon = got.icon;
        if (got?.ext) c.ext = got.ext;
      });
    } else if (got?.ext)
      await change((S) => {
        if (S.co[id]) S.co[id].ext = got.ext;
      });
    /* marked as read only once the facts are saved, so a stopped run starts over */
    if (done || same) await chrome.storage.local.set({ ['pages:' + id]: { at: now(), P, v: READ } });
    x.alive();
    const c = co();
    if (!c) return;
    let f = null;
    const look = async () => {
      const c = co();
      if (c && !f && !c.notFiling)
        try {
          f = await filings.find(c.name, c.facts['Based in']?.[0]?.v || '', filings.openFile);
        } catch (e) {
          console.warn('Arc filings', e);
        }
    };
    await look();
    /* authoritative SEC facts go in before the web search, so it skips them and spends only on what is still unknown */
    if (f?.sure)
      await change((S) => {
        const c = S.co[id];
        if (!c) return;
        put(c, 'Latest filing', f.v, { src: 'SEC filing', url: f.url });
        if (f.where && !c.facts['Based in']?.length) put(c, 'Based in', f.where, { src: 'SEC filing', url: f.url });
      });
    /* one plain fact can settle it, so the web search and the recommendation are not paid for. Asking to look deeper runs both */
    const out = () => !deep && S.ai.early !== false && !co().recs.some((r) => !r.stop) && settled(co(), S.th);
    let stop = out();
    let failed = '',
      tried = [];
    if (S.ai.web && !stop) {
      x.alive();
      await x.step(2);
      const miss = ALL.filter((k) => !co().facts[k]?.length);
      try {
        const w = await ai.search(x, co(), miss);
        tried = w.tried;
        await change((S) => {
          const c = S.co[id];
          if (c && w.about && !c.about?.length) c.about = [w.about];
          if (c) store(c, w.facts, (f) => `Web, ${domain(f.url)}`);
        });
      } catch (e) {
        if (stopped(e) || thin) throw e;
        failed = ai.explain(e).t;
      }
      if (f && !f.sure) f = null;
      await look();
    }
    /* no rule matched, so ask. If that fails the profile is still saved */
    stop = stop || out();
    let asked = null;
    const z = co(),
      F = z && !stop && first && S.ai.sort !== false && known(z) && !O.foldersOf(S, z).length ? O.topics(S, z) : [];
    if (F.length)
      try {
        asked = await ai.sort(x, S, z, F);
      } catch (e) {
        console.warn('Arc sort', e);
      }
    x.alive();
    await change((S) => {
      const c = S.co[id];
      if (!c) return;
      c.built = now();
      c.read = P.map((p) => p.url);
      c.tried = tried;
      c.noweb = !S.ai.web;
      c.soft = failed ? `Web search did not finish. ${failed}` : '';
      if (f?.sure) put(c, 'Latest filing', f.v, { src: 'SEC filing', url: f.url });
      else if (f) c.maybe = f;
      note(S, c, known(c) ? `Profile built, ${known(c)} facts` : 'Lookup found nothing');
      if (first) file(S, c, had, asked);
      if (stop) {
        const at = now(),
          none = { r: 'unknown', why: 'Not weighed', refs: [] };
        c.a = {
          sector: 'Unknown',
          region: 'Unknown',
          stage: 'Unknown',
          owner: 'Unknown',
          round: null,
          areas: Object.fromEntries(AREAS.map((k) => [k, none])),
          rules: {},
          ...(stop.stage && { stage: stop.stage }),
          ...(stop.owner && { owner: stop.owner }),
        };
        delete c.turned;
        c.recs = [
          {
            id: at,
            at,
            model: '',
            th: S.th.v,
            stop: 1,
            pro: [],
            con: [{ t: stop.t, ids: [], refs: [stop.k] }],
            turn: null,
            like: [],
            ask: [],
            said: call(c, S.th)[0],
          },
        ];
        note(S, c, `Recommendation: ${c.recs[0].said}`);
      }
    });
    if (stop) return;
    /* then straight on to the recommendation. The profile above is already saved, so nothing paid for is lost if this part fails or is stopped */
    const p = co();
    if (!p || known(p) < 3 || (p.recs[0] && !p.recs[0].stop && !p.turned && !fresh(p))) return;
    try {
      return await WORK.verdict(3)({ ...x, spend: (u) => x.spend({ ...u, k: 'verdict' }) }, co);
    } catch (e) {
      if (!stopped(e)) {
        console.warn('Arc verdict', e);
        const why = ai.explain(e);
        await change((S) => {
          if (S.co[id]) S.co[id].err = { ...why, job: 'verdict' };
        });
      }
    }
  },
  verdict:
    (at0 = 1) =>
    async (x, co) => {
      if (known(co()) < 3) throw new ai.Problem('A recommendation needs at least three facts');
      await x.step(at0);
      const at = now(),
        model = x.model,
        v = await ai.verdict(x, S, co());
      return (c, S) => {
        c.a = v.a;
        delete c.turned;
        c.recs = c.recs.filter((r) => !r.stop);
        c.recs.unshift({ id: at, at, model, th: S.th.v, pro: v.pro, con: v.con, turn: v.turn, like: v.like, ask: v.ask, said: '' });
        c.recs[0].said = call(c, S.th)[0];
        c.recs.length = Math.min(c.recs.length, 20);
        note(S, c, `Recommendation: ${c.recs[0].said}`);
      };
    },
  outreach: () => async (x, co) => {
    if (known(co()) < 3) throw new ai.Problem('A draft needs at least three facts to work from');
    const at = now(),
      d = await ai.outreach(x, S, co());
    return (c, S) => {
      c.draft = { ...d, at, edited: false };
      note(S, c, 'Outreach drafted');
    };
  },
  deck: (name, data) => async (x, co) => {
    await x.step(1);
    const d = await ai.deck(x, co(), data);
    if (!d.facts.length && !d.finds.length) throw new ai.Problem('No facts found in that file');
    return (c, S) => {
      c.deck = { name, company: d.company, facts: d.facts, finds: d.finds, at: now() };
      note(S, c, 'Deck read');
    };
  },
  ask: (q) => async (x, co) => {
    const id = co().id,
      { ['pages:' + id]: p } = await chrome.storage.local.get('pages:' + id),
      a = await ai.question(x, S, co(), q, p?.P);
    return (c) => {
      c.ans = { ...a, at: now() };
    };
  },
};
/* ---- sourcing work that is not about one company: look-alikes ---- */
async function finding(kind, title, url, work, of = '') {
  const on = of && Object.entries(S.jobs).find(([, j]) => j.k === kind && j.of === of);
  if (on) return on[0];
  await ready;
  const { fire } = await chrome.storage.local.get('fire'),
    key = await myKey();
  if (!key) throw Error('connect');
  if (over(S)) throw Error('You reached your weekly limit. Change it in Your Profile');
  const id = 'F' + Date.now().toString(36),
    stop = new AbortController(),
    beat = awake();
  stop.by = providerName(S.ai.model);
  live.set(id, stop);
  await change((S) => {
    delete S.findErr;
    S.jobs[id] = { k: kind, step: 0, at: now(), title, of };
  });
  const x = {
    key,
    fire,
    signal: stop.signal,
    opt: OPT,
    light: S.ai.lite ? lightModel(S.ai.model) : S.ai.model,
    model: S.ai.model,
    step: (n) =>
      change((S) => {
        if (S.jobs[id]) S.jobs[id].step = n;
      }),
    spend: (u) =>
      change((S) => {
        tally(S, { ...u, k: kind, id: '', at: now() });
      }),
    alive: () => {},
  };
  work(x)
    .then(
      (items) =>
        change((S) => {
          S.finds = [{ id, kind, of, title: String(title).slice(0, 80), url, at: now(), items }, ...(S.finds || [])].slice(0, 300);
        }),
      (e) => {
        console.warn('Arc', kind, e);
        const why = ai.explain(e);
        return change((S) => {
          if (why.k !== 'stop') S.findErr = { t: why.t, of, at: now() };
        });
      },
    )
    .finally(() => {
      clearInterval(beat);
      live.delete(id);
      return change((S) => {
        delete S.jobs[id];
      });
    });
  return id;
}
/* new SEC filings for saved companies. No AI and no network: the filings ship with Arc */
async function watch() {
  await ready;
  const L = Object.values(S.co).filter((c) => c.saved && c.facts['Latest filing']?.length && !c.notFiling),
    hits = [];
  for (const c of L) {
    try {
      const f = await filings.find(c.name, c.facts['Based in']?.[0]?.v || '', filings.openFile);
      const was = c.facts['Latest filing'][0].v;
      if (
        f?.sure &&
        f.v !== was &&
        /filed (.*)$/.exec(f.v) &&
        Date.parse(/filed (.*)$/.exec(f.v)[1]) > Date.parse((/filed (.*)$/.exec(was) || [])[1] || 0)
      )
        hits.push([c.id, f]);
    } catch {}
  }
  if (hits.length)
    await change((S) => {
      for (const [id, f] of hits) {
        const c = S.co[id];
        if (!c) continue;
        put(c, 'Latest filing', f.v, { src: 'SEC filing', url: f.url });
        c.sig = { t: 'New SEC filing, likely a new raise', at: now() };
        note(S, c, 'New SEC filing found');
      }
    });
  return hits.length;
}

const stopped = (e) => ai.explain(e).k === 'stop';
const b64 = (buf) => {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(s);
};

/* logos are kept at 96px so they take almost no room. Drawings (SVG) stay as they are */
async function small(u) {
  if (!/^data:image\//.test(u || '') || /^data:image\/svg/.test(u)) return u || '';
  try {
    const m = await createImageBitmap(await (await fetch(u)).blob()),
      k = Math.min(1, 96 / Math.max(m.width, m.height)),
      w = Math.max(1, Math.round(m.width * k)),
      h = Math.max(1, Math.round(m.height * k)),
      v = new OffscreenCanvas(w, h);
    const g = v.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(m, 0, 0, w, h);
    return 'data:image/webp;base64,' + b64(await (await v.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer());
  } catch {
    return u.length < 3e4 ? u : '';
  }
}

const DO = {
  async leads() {
    await ready;
    return take().catch(() => 0);
  },
  async state() {
    await ready;
    take().catch(() => {});
    return { S, on: !!(await myKey()) };
  },
  info: ({ tab }) => pageInfo(tab),
  /* what the open page already says, read with plain rules */
  async hints({ tab }) {
    try {
      return (await inTab(tab, () => globalThis.arcRead.hints())) || [];
    } catch {
      return [];
    }
  },
  async logo({ tab, id }) {
    await ready;
    const c = S.co[id],
      t = await chrome.tabs.get(tab);
    if (!web(t.url) || (c && (c.url !== domain(t.url) || /^data:/.test(c.icon)))) return '';
    const icon = await small(await inTab(tab, () => globalThis.arcRead.logo()));
    if (icon && S.co[id])
      await change((S) => {
        if (S.co[id]) S.co[id].icon = icon;
      });
    return icon;
  },
  async build({ id, tab, got }) {
    await ready;
    if (!(await myKey())) throw Error('connect');
    if (tab) {
      const t = await chrome.tabs.get(tab);
      if (domain(t.url) !== S.co[id].url) throw Error('Open the company’s own website first');
      got = await inTab(tab, () => globalThis.arcRead.collect());
    }
    await run(id, 'profile', WORK.profile(got?.pages, got && { icon: await small(got.info.icon), ext: got.ext }));
  },
  async deeper({ id }) {
    const p = (await chrome.storage.local.get('pages:' + id))['pages:' + id];
    await run(id, 'profile', WORK.profile(p?.P, null, true));
  },
  /* a company that comes with facts or a list can be sorted right away */
  add: (a) =>
    change((S) => {
      const have = new Set(Object.keys(S.co)),
        id = OPS.add(S, a),
        c = S.co[id];
      if (!have.has(id) && c.saved) file(S, c, []);
      return id;
    }),
  verdict: ({ id }) => run(id, 'verdict', WORK.verdict()),
  outreach: ({ id }) => run(id, 'outreach', WORK.outreach()),
  ask: ({ id, q }) => run(id, 'ask', WORK.ask(String(q).slice(0, 600)), { q }),
  async deck({ id, name, data, tab }) {
    await ready;
    if (!(await myKey())) throw Error('connect');
    if (tab) {
      const t = await chrome.tabs.get(tab);
      let r;
      try {
        r = await fetch(t.url);
      } catch {}
      if (!r?.ok) throw Error('Chrome would not share this file. Upload it instead');
      const buf = await r.arrayBuffer();
      if (buf.byteLength > 22e6) throw Error('That file is too big. Keep it under 22 MB');
      data = b64(buf);
      name = decodeURIComponent(t.url.split(/[?#]/)[0].split('/').pop());
    }
    if (!/^JVBER/.test(data)) throw Error('That is not a PDF');
    await run(id, 'deck', WORK.deck(name, data));
  },
  async share({ on }) {
    await ready;
    if (on) {
      await hand({ pool: shared() });
      await change((S) => {
        S.share = 1;
      });
    } else {
      await change((S) => {
        delete S.share;
      });
      clearTimeout(soon);
      await hand({ off: 1 }).catch(() => {
        throw Error('Sharing is off, but the shared copy could not be deleted. It is the .arc-pool folder in your home folder');
      });
      chrome.permissions.remove({ permissions: ['nativeMessaging'] }).catch(() => {});
    }
  },
  async stop({ id }) {
    live.get(id)?.abort();
  },
  /* sourcing: find look-alikes, and watch saved companies for new filings */
  similar({ id, seeds }) {
    const c = id && S.co[id],
      L = c ? [{ n: c.name, line: c.line, url: c.url }] : (seeds || []).slice(0, 5);
    if (!L.length) throw Error('Nothing to compare with');
    return finding('similar', c ? `Like ${c.name}` : 'Like your past deals', '', (x) => ai.similar(x, S, L), c ? c.id : '');
  },
  watch: () => watch(),
  async readThesis({ text }) {
    await ready;
    const key = await myKey();
    if (!key) throw Error('connect');
    if (over(S)) throw Error('You reached your weekly limit. Change it in Your Profile');
    const beat = awake();
    try {
      return await ai.readThesis(
        {
          key,
          opt: OPT,
          light: S.ai.lite ? lightModel(S.ai.model) : S.ai.model,
          spend: (u) =>
            change((S) => {
              S.use.unshift({ ...u, k: 'thesis', id: '', at: now() });
            }),
        },
        S,
        text,
      );
    } catch (e) {
      throw Error(ai.explain(e).t);
    } finally {
      clearInterval(beat);
    }
  },
  async connect({ key, provider = 'Claude' }) {
    key = String(key).trim();
    const openai = provider === 'OpenAI';
    if (openai && !/^sk-(?!ant-|admin-)\S+$/.test(key)) throw Error('Enter an OpenAI project API key starting with sk-');
    if (!openai && !/^sk-ant-\S+$/.test(key)) throw Error('A Claude key starts with sk-ant-');
    try {
      await ai.checkKey(key);
    } catch (e) {
      throw Error(ai.explain(e).t);
    }
    const save = {};
    await change(async (S) => {
      save.keys = { ...(await myKeys()), [openai ? 'OpenAI' : 'Claude']: key };
      hold(S, save.keys);
      if ((providerName(S.ai.model) === 'OpenAI') !== openai) S.ai.model = openai ? OPENAI_LIGHT : LIGHT;
    }, save);
  },
  /* one provider's key, or all of them */
  async disconnect({ provider } = {}) {
    const gone = provider ? [provider] : KEYS,
      save = {};
    for (const c of live.values()) if (gone.includes(c.by)) c.abort();
    await change(async (S) => {
      save.keys = Object.fromEntries(Object.entries(await myKeys()).filter(([k]) => !gone.includes(k)));
      hold(S, save.keys);
    }, save);
  },
  /* your own Parallel or Firecrawl key, for more searches than the free allowance. Kept beside the Claude key and sent only to that service */
  async fire({ key }) {
    key = String(key || '').trim();
    if (key) {
      if (/^sk-/.test(key)) throw Error('That is an AI key. This one comes from Parallel or Firecrawl');
      if (key.length < 6 || /\s/.test(key)) throw Error('That does not look like a key');
      await web$.left(key);
      await chrome.storage.local.set({ fire: key });
    } else await chrome.storage.local.remove('fire');
    web$.wake();
    await change((S) => {
      S.ai.fire = key ? (web$.isFire(key) ? 'Firecrawl' : 'Parallel') : '';
    });
  },
  async backup() {
    await ready;
    return { app: 'Arc', at: now(), S: { ...S, jobs: {} } };
  },
  restoreAll: ({ data }) =>
    change((T) => {
      if (data?.app !== 'Arc' || data.S?.v !== 1 || !data.S.co || !data.S.th?.w) throw Error('That is not an Arc backup');
      if (live.size) throw Error('Wait for the work to finish first');
      S = {
        ...newState(),
        ...data.S,
        jobs: {},
        share: T.share,
        ai: {
          ...data.S.ai,
          model: !data.S.ai?.model || (T.ai.on && !connected(T).includes(providerName(data.S.ai.model))) ? T.ai.model : data.S.ai.model,
          on: T.ai.on,
          has: T.ai.has,
          fire: T.ai.fire,
        },
      };
      renew(S);
      return Object.keys(S.co).length;
    }),
  remove: async (a) => {
    const r = await change((S) => {
      if (!S.co[a.id]) throw Error('That company is gone');
      return OPS.remove(S, a);
    });
    if (r === 'removed') {
      live.get(a.id)?.abort();
      await chrome.storage.local.remove('pages:' + a.id);
    }
    return r;
  },
  async site({ hash = '' }) {
    const u = chrome.runtime.getURL('site.html'),
      [t] = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).filter((c) => c.documentUrl?.startsWith(u) && c.tabId > 0);
    if (t) {
      await chrome.tabs.update(t.tabId, { active: true, url: u + hash });
      await chrome.windows.update(t.windowId, { focused: true });
    } else await chrome.tabs.create({ url: u + hash });
  },
};
chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (m.blank && from.id === chrome.runtime.id && from.tab) {
    alone(from.tab.id);
    return;
  }
  /* Arc's website may open the dashboard, and fill in a name or email you have not set. Nothing else, and it learns nothing back */
  if (m.hi && from.id === chrome.runtime.id && from.tab && from.url?.startsWith(HOME)) {
    change((S) => {
      const set = {};
      for (const k of ['name', 'email']) if (m[k] && !S.who?.[k]) set[k] = String(m[k]);
      if (Object.keys(set).length) OPS.who(S, { set });
    })
      .then(() => DO.site({}))
      .catch(() => {});
    return;
  }
  if (from.id !== chrome.runtime.id || !m.op || !from.url?.startsWith(location.origin)) return;
  const f = DO[m.op],
    a = m.args || {};
  (f
    ? Promise.resolve().then(() => f(a))
    : OPS[m.op]
      ? change((S) => {
          if (a.id && !S.co[a.id] && m.op !== 'restore') throw Error('That company is gone');
          return OPS[m.op](S, a);
        })
      : Promise.reject(Error('Unknown'))
  ).then(
    (r) => reply({ ok: 1, r }),
    (e) => reply({ e: e.message || 'Something went wrong' }),
  );
  return true;
});
