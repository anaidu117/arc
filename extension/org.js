/* How the pool is organized: what a company is grouped under, what a folder holds, and the views. No browser code, so it can be tested on its own. */
import { OPT, REG, LATER, STAGES, raising, bare, clash, call, statesOf, stateNames, words, cap, fit, agreement, AREAS } from './core.js';

const fact = (c, k) => c.facts[k]?.[0]?.v || '',
  known = (v) => (v && v !== 'Unknown' ? v : '');
export const sectors = (S) => [...new Set([...OPT.sectors, ...(S.th.extra?.sectors || []), ...S.th.sectors])];
export const regions = (S) => [...new Set([...Object.keys(REG), ...(S.th.extra?.regions || []), ...S.th.regions])];
/* the recommendation's own reading comes first, then the Sector fact. Nothing known stays blank, never a guess */
export function sector(S, c) {
  if (known(c.a?.sector)) return c.a.sector;
  const v = fact(c, 'Sector');
  if (!v) return '';
  const w = words(v),
    hit = sectors(S)
      .filter((o) => {
        const x = [...words(o)];
        return x.length && x.every((y) => w.has(y));
      })
      .sort((a, b) => b.length - a.length)[0];
  if (hit) return hit;
  const soft = /software|saas|\btech\b|\btechnology|\bapps?\b|platform|digital|\bai\b|\bdata\b|cyber|cloud/i.test(v);
  return /health|medic|clinic|patient|pharm|biotech|dental|hospital/i.test(v)
    ? soft
      ? 'Health software'
      : 'Health'
    : /climate|energy|carbon|solar|clean ?tech/i.test(v)
      ? 'Climate'
      : /fintech|financ|payment|bank|insur|lending/i.test(v)
        ? 'Fintech'
        : /consumer/i.test(v)
          ? 'Consumer'
          : soft
            ? 'Software'
            : 'Other';
}
const CITY = {
  'san francisco': 'CA',
  'los angeles': 'CA',
  'san diego': 'CA',
  'san jose': 'CA',
  'palo alto': 'CA',
  'silicon valley': 'CA',
  'bay area': 'CA',
  boston: 'MA',
  chicago: 'IL',
  seattle: 'WA',
  austin: 'TX',
  dallas: 'TX',
  houston: 'TX',
  denver: 'CO',
  atlanta: 'GA',
  miami: 'FL',
  raleigh: 'NC',
  durham: 'NC',
  charlotte: 'NC',
  nashville: 'TN',
  philadelphia: 'PA',
  detroit: 'MI',
  phoenix: 'AZ',
  'salt lake city': 'UT',
  brooklyn: 'NY',
};
const NAMED = [...stateNames].sort((a, b) => b[1].length - a[1].length).map((s) => [s[0], new RegExp(`\\b${s[1]}\\b`, 'i')]),
  TOWN = Object.entries(CITY).map(([k, s]) => [s, new RegExp(`\\b${k}\\b`, 'i')]),
  SEEN = new Map();
export function state(c) {
  const v = fact(c, 'Based in');
  if (!v) return '';
  if (!SEEN.has(v)) SEEN.set(v, place(v));
  return SEEN.get(v);
}
function place(v) {
  if (/washington,? d\.?c\b/i.test(v)) return 'DC';
  const m = /,\s*([A-Z]{2})\b/.exec(v);
  if (m && stateNames.some((s) => s[0] === m[1])) return m[1];
  return [...NAMED, ...TOWN].find((x) => x[1].test(v))?.[0] || '';
}
export function region(c) {
  const s = state(c);
  if (s) return Object.keys(REG).find((r) => REG[r].split(' ').includes(s)) || 'Other places';
  return known(c.a?.region) || (fact(c, 'Based in') ? 'Other places' : '');
}
export function round(c) {
  if (known(c.a?.stage)) return c.a.stage;
  const v = fact(c, 'Last round') + ' ' + fact(c, 'Raising now');
  return /pre-?seed/i.test(v)
    ? 'Pre-seed'
    : /\bseed\b/i.test(v)
      ? 'Seed'
      : /series a\b/i.test(v)
        ? 'Series A'
        : /series [b-z]\b/i.test(v)
          ? LATER
          : '';
}
export const source = (c) => c.lists?.[0] || 'Added by you';
const FM = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }),
  ym = (t) => {
    const d = new Date(t);
    return d.getFullYear() * 12 + d.getMonth();
  };
const month = (t) => {
  const d = new Date(t);
  return isNaN(d) ? '' : FM.format(d);
};
export const rec = (S, c) => (c.recs.length ? call(c, S.th)[0] : '');
export function raise(c) {
  const r = raising(c);
  if (r !== 'yes') return { no: 'No', '?': 'Unclear', '': '' }[r];
  const b = bare(fact(c, 'Raising now')).split(/ at |, | \(/)[0];
  return b && b.length < 20 ? b : 'Yes';
}
export const amount = (c) => {
  const m = raising(c) === 'yes' && /\$\s?([\d.,]+)\s*([kmb])?/i.exec(fact(c, 'Raising now'));
  return m
    ? parseFloat(m[1].replace(/,/g, '')) * ({ k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1)
    : raising(c) === 'yes'
      ? 1
      : 0;
};
/* the last time you or Arc did anything with it */
export function touches(S) {
  const M = new Map();
  for (const l of S.log) if (!M.has(l.id)) M.set(l.id, l.at);
  return (c) =>
    [c.at, c.built, M.get(c.id), c.notes[0]?.at, c.calls[0]?.at, c.recs[0]?.at, c.changes[0]?.at].filter(Boolean).sort().pop() || '';
}

/* ---- folders: what you put in, plus what the rule matches, minus what you took out ---- */
export const RULE = ['sector', 'region', 'round', 'source', 'words', 'raising'];
export const hasRule = (r) => !!r && RULE.some((k) => r[k]);
export function match(S, r, c) {
  if (!hasRule(r)) return false;
  if (r.sector && sector(S, c) !== r.sector) return false;
  if (r.region) {
    const s = state(c),
      L = statesOf(r.region);
    if (s && L ? !L.includes(s) : region(c) !== r.region && c.a?.region !== r.region) return false;
  }
  if (r.round && round(c) !== r.round) return false;
  if (r.source && !(c.lists?.length ? c.lists.includes(r.source) : r.source === 'Added by you')) return false;
  if (r.raising && raising(c) !== 'yes') return false;
  if (r.words) {
    const t = [c.name, c.line, ...(c.about || []), fact(c, 'Sector'), fact(c, 'Buyers'), fact(c, 'Business model')].join(' ').toLowerCase(),
      W = r.words
        .toLowerCase()
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
    if (W.length && !W.some((w) => (' ' + t.replace(/[^a-z0-9]+/g, ' ')).includes(' ' + w.replace(/[^a-z0-9]+/g, ' ').trim())))
      return false;
  }
  return true;
}
export const inside = (S, f, c) => !!c.fold?.includes(f.id) || (!c.nofold?.includes(f.id) && match(S, f.rule, c));
export const foldersOf = (S, c) => (S.folders || []).filter((f) => inside(S, f, c));
const low = (s) => s && s[0].toLowerCase() + s.slice(1);
export function ruleText(r) {
  if (!hasRule(r)) return '';
  return [
    r.sector && low(r.sector),
    r.round && low(r.round),
    r.region && `based in ${REG[r.region] ? 'the ' : ''}${r.region}`,
    r.source && (r.source === 'Added by you' ? 'added by you' : `from ${r.source}`),
    r.raising && 'raising now',
    r.words &&
      `mentions ${r.words
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .join(' or ')}`,
  ]
    .filter(Boolean)
    .join(', ');
}
export const title = (s) => s.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase());
/* folders worth starting with, from what the pool already holds */
export function ideas(S, L) {
  const have = new Set((S.folders || []).map((f) => JSON.stringify(RULE.map((k) => f.rule?.[k] || '')))),
    names = new Set((S.folders || []).map((f) => f.name.toLowerCase())),
    out = [],
    n = (k, g) => {
      const M = new Map();
      for (const c of L) {
        const v = g(c);
        if (v) M.set(v, (M.get(v) || 0) + 1);
      }
      for (const [v, x] of M)
        if (x > 1 && !/^(Other|Other places|Added by you)$/.test(v)) {
          const rule = { [k]: v };
          const name = title(v).slice(0, 40);
          if (!have.has(JSON.stringify(RULE.map((y) => rule[y] || ''))) && !names.has(name.toLowerCase())) out.push({ name, rule, n: x });
        }
    };
  n('sector', (c) => sector(S, c));
  n('region', region);
  n('source', source);
  return out.sort((a, b) => b.n - a.n).slice(0, 6);
}

/* ---- the table: groups, filters, order ---- */
export const BY = ['Sector', 'Stage', 'Region', 'Source', 'Month Added'];
const NONE = { Sector: 'No sector yet', Region: 'No location yet' },
  ORDER = ['Deciding', 'Meeting', 'Researching', 'Passed'];
export function group(S, L, by) {
  const g =
      { Sector: (c) => sector(S, c), Stage: (c) => c.stage, Region: region, Source: source, 'Month Added': (c) => month(c.at) }[by] ||
      (() => 'Every company'),
    M = new Map();
  for (const c of L) {
    const k = g(c) || NONE[by] || 'Unknown';
    M.has(k) ? M.get(k).push(c) : M.set(k, [c]);
  }
  const R = [...M],
    last = (k) => +(k === NONE[by] || /^Other( places)?$/.test(k));
  return by === 'Stage'
    ? R.sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]))
    : by === 'Month Added'
      ? R.sort((a, b) => b[1][0].at.localeCompare(a[1][0].at))
      : R.sort((a, b) => last(a[0]) - last(b[0]) || b[1].length - a[1].length || a[0].localeCompare(b[0]));
}
export const VIEWS = [
  { id: 'signals', name: 'New Signals', is: (S, c) => !!c.sig },
  { id: 'raising', name: 'Raising Now', is: (S, c) => raising(c) === 'yes' && c.stage !== 'Passed' },
  { id: 'meet', name: 'Worth A Meeting', is: (S, c) => c.recs.length > 0 && c.stage !== 'Passed' && call(c, S.th)[1] === 'Meet' },
  { id: 'month', name: 'Added This Month', is: (S, c) => ym(c.at) === ym(Date.now()) },
  { id: 'again', name: 'Passed But Raising', is: (S, c) => c.stage === 'Passed' && raising(c) === 'yes' },
  { id: 'clash', name: 'Facts Disagree', is: (S, c) => clash(c).length > 0 },
  { id: 'todo', name: 'Not Screened', is: (S, c) => !c.built && c.stage !== 'Passed' && !S.jobs[c.id] },
];
/* what each filter reads. The menus only offer what the pool holds */
export const FILTERS = {
  stage: ['Stage', (S, c) => c.stage],
  sector: ['Sector', sector],
  region: ['Region', (S, c) => region(c)],
  round: ['Round', (S, c) => round(c)],
  rec: ['Recommendation', rec],
  raising: ['Raising', (S, c) => ({ yes: 'Yes', no: 'No' })[raising(c)] || ''],
  source: ['Source', (S, c) => source(c)],
};
export function filter(S, L, f = {}) {
  const v = f.is && VIEWS.find((x) => x.id === f.is),
    K = Object.keys(FILTERS).filter((k) => f[k]);
  return L.filter(
    (c) =>
      (!v || v.is(S, c)) && K.every((k) => (k === 'source' && c.lists?.length ? c.lists.includes(f[k]) : FILTERS[k][1](S, c) === f[k])),
  );
}
const RK = ['Take the call', 'Keep watching', 'Too early to tell', 'Pass for now', ''];
export function order(S, L, [k, d] = ['touched', -1]) {
  const t = touches(S),
    g =
      {
        name: (c) => c.name.toLowerCase(),
        stage: (c) => STAGES.indexOf(c.stage),
        rec: (c) => -RK.indexOf(rec(S, c)),
        raising: amount,
        touched: t,
      }[k] || t;
  return L.map((c) => [g(c), t(c), c])
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0) * d || b[1].localeCompare(a[1]))
    .map((x) => x[2]);
}
export const stamp = (t) => {
  const a = new Date(t),
    b = new Date(),
    n = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  return isNaN(n)
    ? ''
    : n < 1
      ? 'Today'
      : n < 2
        ? 'Yesterday'
        : n < 7
          ? `${n} days ago`
          : n < 14
            ? 'Last week'
            : a.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                ...(a.getFullYear() !== b.getFullYear() && { year: 'numeric' }),
              });
};

/* ---- tidy up: companies in no folder, and the few folders that would hold most of them ---- */
export const loose = (S, L) => ((S.folders || []).length ? L.filter((c) => !S.folders.some((f) => inside(S, f, c))) : L);
export function tidy(S, L) {
  const out = loose(S, L),
    I = ideas(S, out).map((i) => ({
      ...i,
      key: JSON.stringify(i.rule),
      kind: Object.keys(i.rule)[0],
      ids: out.filter((c) => match(S, i.rule, c)).map((c) => c.id),
    })),
    got = new Set();
  let on = 0;
  /* ticked to begin with: up to four, each bringing in at least two companies the others do not */
  for (const i of I) {
    const more = i.ids.filter((x) => !got.has(x));
    if (on < 4 && more.length > 1) {
      i.on = 1;
      on++;
      more.forEach((x) => got.add(x));
    }
  }
  return { n: out.length, ideas: I };
}
/* ---- sorting a new company. had: the folders it was in before. Only what a rule clearly matches; the rest is asked elsewhere ---- */
export function sorted(S, c, had = []) {
  const F = foldersOf(S, c).filter((f) => !had.includes(f.id) && !c.fold?.includes(f.id));
  if (!F.length) return null;
  return { f: F.map((f) => f.id), why: cap([...new Set(F.map((f) => ruleText(f.rule)))].join(', ')) };
}
/* folders about a subject. Region, round and source are facts, so a rule on those is never second-guessed */
export const topics = (S, c) =>
  (S.folders || []).filter((f) => !c.nofold?.includes(f.id) && !['region', 'round', 'source', 'raising'].some((k) => f.rule?.[k]));

/* ---- your record and your taste, from the calls you made ---- */
const MEETING = ['Meeting', 'Deciding'];
export const met = (c) => MEETING.includes(c.stage) || c.calls.some((x) => x.call === 'Meet');
export const decided = (c) => c.calls.length > 0 || c.stage === 'Passed' || MEETING.includes(c.stage);
const passed = (c) => c.stage === 'Passed' || c.calls[0]?.call === 'Pass';
export function record(S, L) {
  const D = L.filter(decided),
    M = new Map(),
    g = agreement(S);
  for (const c of D) {
    const k = sector(S, c);
    if (!k || k === 'Other') continue;
    const x = M.get(k) || { name: k, n: 0, yes: 0 };
    x.n++;
    if (met(c)) x.yes++;
    M.set(k, x);
  }
  return {
    since:
      L.map((c) => c.at)
        .filter(Boolean)
        .sort()[0] || '',
    seen: L.filter((c) => c.built || c.recs.length || decided(c)).length,
    n: D.length,
    met: D.filter(met).length,
    agree: g.n ? Math.round((g.yes / g.n) * 100) : null,
    by: [...M.values()].sort((a, b) => b.yes - a.yes || b.n - a.n).slice(0, 6),
    last: D.filter((c) => c.calls.length)
      .sort((a, b) => b.calls[0].at.localeCompare(a.calls[0].at))
      .slice(0, 5),
  };
}
export const ENOUGH = 5;
const SIZES = [1, 2, 3, 5, 10];
export function taste(S, L) {
  const t = S.th,
    Y = L.filter(met),
    N = L.filter((c) => passed(c) && !met(c)),
    out = { n: L.filter(decided).length, yes: Y.length, no: N.length, lean: [], pass: [], gap: null };
  if (Y.length >= ENOUGH) {
    const P = [],
      share = (A, f) => (A.length ? A.filter(f).length / A.length : 0);
    /* a pattern holds in at least half of your meetings, and more often there than in what you passed on */
    const add = (name, f, inn, set) => {
      const n = Y.filter(f).length,
        s = n / Y.length;
      if (s >= 0.5 && s > share(N, f)) P.push({ name, n, of: Y.length, in: inn, set });
    };
    const vals = (g) => [...new Set(Y.map(g).filter((v) => v && v !== 'Unknown' && !/^Other/.test(v)))],
      open = (k, v) => !t[k].length || t[k].includes(v);
    for (const v of vals((c) => sector(S, c))) add(title(v), (c) => sector(S, c) === v, open('sectors', v), { k: 'sectors', v });
    for (const v of vals(region))
      add(`Based in ${REG[v] ? 'the ' : ''}${v}`, (c) => region(c) === v, open('regions', v), { k: 'regions', v });
    for (const v of vals(round)) if (v !== LATER) add(`${v} rounds`, (c) => round(c) === v, open('stages', v), { k: 'stages', v });
    const sizes = Y.map((c) => c.a?.round).filter(Boolean);
    if (sizes.length * 2 >= Y.length) {
      const m = SIZES.find((m) => sizes.filter((x) => x <= m).length >= sizes.length * 0.75);
      if (m) add(`Rounds of $${m}M or less`, (c) => c.a?.round && c.a.round <= m, t.max <= m, { k: 'max', v: m });
    }
    for (const [k, name] of [
      ['Team', 'Strong teams'],
      ['Market', 'Large markets'],
      ['Traction', 'Strong traction'],
      ['Efficiency', 'Capital-efficient companies'],
    ])
      add(name, (c) => c.a?.areas?.[k]?.r === 'strong', t.w[k] === 3, { k: 'w', v: k });
    out.lean = P.sort((a, b) => b.n - a.n).slice(0, 5);
    /* where the thesis and the meetings part ways, only when most of the known ones are outside it */
    for (const [k, g, w] of [
      ['regions', region, 'based'],
      ['sectors', (c) => sector(S, c), 'in'],
      ['stages', round, 'at'],
    ]) {
      const K = Y.filter((c) => g(c));
      if (!t[k].length || K.length < ENOUGH) continue;
      const o = K.filter(
        (c) => !(k === 'regions' ? t[k].includes(g(c)) || t[k].some((r) => match(S, { region: r }, c)) : t[k].includes(g(c))),
      ).length;
      if (o * 2 > K.length && (!out.gap || o / K.length > out.gap.n / out.gap.of)) out.gap = { k, n: o, of: K.length, says: t[k] };
    }
  }
  if (N.length >= ENOUGH) {
    const M = new Map(),
      bump = (k) => M.set(k, (M.get(k) || 0) + 1),
      NAME = {
        'Private company': 'Already public or acquired',
        Stage: 'Outside your stages',
        Sector: 'Outside your sectors',
        Region: 'Outside your regions',
        'Round size': 'Round too large',
      };
    for (const c of N) {
      fit(c, t).forEach((x) => {
        if (x[2] === false) bump(NAME[x[0]] || `Fails “${x[0]}”`);
      });
      for (const k of AREAS) if (c.a?.areas?.[k]?.r === 'weak') bump(`Weak ${k.toLowerCase()}`);
    }
    out.pass = [...M]
      .filter((x) => x[1] > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, n]) => ({ name, n }));
  }
  return out;
}
