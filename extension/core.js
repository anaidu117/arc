/* Arc's records and rules. No browser or network code here, so it can be tested on its own. */
export const NAME = 'Arc';
export const SEC = [
  ['Funding', ['Raising now', 'Raised so far', 'Last round', 'Investors', 'Latest filing']],
  ['Traction', ['Yearly revenue', 'Growth', 'Customers', 'Price']],
  ['Team', ['Founders', 'CEO', 'CTO', 'Open roles']],
  ['Market', ['Buyers', 'Alternatives', 'Why now']],
  ['Company', ['Founded', 'Based in', 'Team size', 'Sector', 'Business model', 'Ownership']],
];
export const ALL = SEC.flatMap((s) => s[1]);
export const secOf = (k) => SEC.find((s) => s[1].includes(k))[0];
const LISTS = ['Investors', 'Open roles', 'Alternatives', 'Buyers', 'Why now'];
export const AREAS = ['Team', 'Market', 'Problem', 'Traction', 'Efficiency', 'Exit'];
export const LATER = 'Series B or later';
export const OWNERS = ['Founder-owned', 'Venture-backed', 'PE-backed', 'Public', 'Acquired'];
export const STAGES = ['Researching', 'Meeting', 'Deciding', 'Passed'];
export const OPT = {
  stages: ['Pre-seed', 'Seed', 'Series A'],
  sectors: ['Vertical software', 'Health software', 'Climate', 'Fintech', 'Consumer'],
  regions: ['Southeast', 'Midwest', 'Northeast', 'West'],
  check: ['$50K to $250K', '$250K to $1M', '$1M to $3M'],
  own: ['Under 5%', '5% to 10%', '10% to 20%'],
  role: ['Follow only', 'Follow, or lead small rounds', 'Lead'],
};
export const OPENAI_LIGHT = 'gpt-6-luna';
export const MODELS = [
  { id: 'claude-fable-5-2', n: 'Fable 5.2', d: 'Most capable, uses the most', p: [8, 40] },
  { id: 'claude-opus-5-5', n: 'Opus 5.5', d: 'Strong judgment', p: [4, 20] },
  { id: 'claude-sonnet-5-5', n: 'Sonnet 5.5', d: 'Faster and lighter', p: [2, 10] },
  { id: 'claude-haiku-5-5', n: 'Haiku 5.5', d: 'Costs the least', p: [0.1, 0.5] },
  { id: OPENAI_LIGHT, n: 'GPT-6 Luna', d: 'Lower cost for screening', p: [0.1, 0.5] },
  { id: 'gpt-6.1-terra', n: 'GPT-6.1 Terra', d: 'For deeper reviews', p: [1, 5] },
];
export const LIGHT = 'claude-haiku-5-5';
export const isOpenAI = (model) => model?.startsWith('gpt-') || false;
export const providerName = (model) => (isOpenAI(model) ? 'OpenAI' : 'Claude');
export const lightModel = (model) => (isOpenAI(model) ? OPENAI_LIGHT : LIGHT);
/* whose keys are saved. An older copy of Arc held only one, for the model in use */
/* AI visibility: which products an AI names when a buyer asks. Arc does the counting, from the names in each answer. It is context, and never part of a recommendation */
const plain = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(inc|llc|corp|ltd|co)\b\.?/g, '')
    .replace(/[^a-z0-9]+/g, '');
/* people say Rainforest for Rainforest Pay. Only endings that say nothing about what it does are dropped, so Clear is not Clear Health */
const short = (s) =>
  plain(String(s || '').replace(/[\s.]+(pay|payments|ai|io|app|labs?|hq|software|technolog(y|ies)|systems|group)\.?$/i, ''));
export const isNamed = (c, n) => {
  const x = plain(n),
    d = String(c.url || '').toLowerCase();
  return !!x && (x === plain(c.name) || short(n) === short(c.name) || (!!d && (x === plain(d) || x === plain(d.split('.')[0]))));
};
export function visibility(c) {
  if (!c.vis?.asked?.length) return null;
  const M = new Map();
  let hit = 0;
  for (const { named } of c.vis.asked) {
    if (named.some((n) => isNamed(c, n))) hit++;
    const got = new Set();
    for (const n of named) {
      const k = plain(n);
      if (
        !k ||
        got.has(k) ||
        isNamed(c, n) ||
        String(n)
          .toLowerCase()
          .startsWith(c.name.toLowerCase() + ' ')
      )
        continue;
      /* "Acme Studio" may be Acme's own product, or a stranger with a similar name, so it counts as neither */ got.add(k);
      const e = M.get(k) || { n, x: 0 };
      e.x++;
      M.set(k, e);
    }
  }
  return { hit, of: c.vis.asked.length, rivals: [...M.values()].sort((a, b) => b.x - a.x) };
}
export const connected = (S) => (S.ai.has?.length ? S.ai.has : [providerName(S.ai.model)]);
export const modelsFor = (S) => MODELS.filter((m) => connected(S).includes(providerName(m.id)));
export const modelName = (id) => (id === 'search' ? 'Web search' : MODELS.find((m) => m.id === id)?.n || id);
/* Sites where people research companies. Arc never reads these: you save the link, a highlight or a note yourself. */
const OTHER =
  /(^|\.)(linkedin|crunchbase|pitchbook|tracxn|google|bing|duckduckgo|youtube|twitter|x|facebook|instagram|tiktok|reddit|medium|substack|github|techcrunch|bloomberg|reuters|wsj|nytimes|forbes|ft|axios|theinformation|businesswire|prnewswire|producthunt|ycombinator|wikipedia|notion|docsend|dropbox|docs\.google|angellist|wellfound|glassdoor|indeed|g2|capterra)\.(com|so|org|site|co|net)$/i;
export const isResearchSite = (host) => OTHER.test(host);
export const domain = (u) => {
  try {
    return new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
};
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => new Date().toISOString();

export function newState() {
  const t = now();
  return {
    v: 1,
    me: 'me',
    co: {},
    jobs: {},
    use: [],
    log: [],
    folders: [],
    views: [],
    ai: { on: false, model: LIGHT, lite: true, web: true, usd: 5, v: 2 },
    th: {
      v: 1,
      sample: true,
      stages: ['Pre-seed', 'Seed'],
      sectors: ['Vertical software', 'Health software', 'Fintech'],
      regions: [],
      extra: { sectors: [], regions: [] },
      check: '$250K to $1M',
      own: '5% to 10%',
      role: 'Lead',
      max: 4,
      mult: 10,
      dil: 50,
      rules: [
        { t: 'Sells to businesses, not consumers', hard: 1 },
        { t: 'Software with revenue that repeats each year', hard: 1 },
        { t: 'Has at least one paying customer', hard: 0 },
      ],
      w: { Team: 3, Market: 2, Problem: 3, Traction: 2, Efficiency: 1, Exit: 1 },
      traits: [
        { t: 'Worked in the industry they sell to', e: 'CV, references', on: 1 },
        { t: 'Has sold to this buyer before', e: 'Customer calls', on: 1 },
        { t: 'Coachable first-time founder', e: 'Founder calls', on: 1 },
      ],
      beliefs: [
        { t: 'Capital-efficient B2B software reaches strong margins early', s: 'Low burn, revenue that repeats' },
        { t: 'Strong founders outside the big hubs are underbacked', s: 'Good founder, thin local capital' },
      ],
      past: [],
      hist: [[1, 'Example thesis', t]],
    },
  };
}
/* a value that only says nothing was found is not a fact, and would stop the search for the real one */
export const blank = (v) =>
  /^(not |no (data|information|mention|figure|number|price|details)|un(known|named|disclosed|clear)|none|n\/a)/i.test(String(v).trim()) ||
  (/\bnot (listed|stated|found|disclosed|given|named|shown|specified|mentioned|available|provided|known)\b[^,;.]*$/i.test(
    String(v).trim(),
  ) &&
    !/[$€£\d]/.test(v));
/* clears out any such values Arc saved itself. Yours are left alone */
export const sweep = (S) => {
  for (const c of Object.values(S.co))
    for (const k of Object.keys(c.facts)) {
      const L = c.facts[k].filter((x) => !blank(x.v) || !x.s?.every((s) => /^(Website|Web, )/.test(s.src)));
      if (!L.length) delete c.facts[k];
      else if (L.length < c.facts[k].length) c.facts[k] = L;
    }
  return S;
};
export const newCompany = (o) => ({
  id: uid(),
  name: '',
  line: '',
  url: '',
  icon: '',
  about: [],
  saved: false,
  stage: 'Researching',
  facts: {},
  changes: [],
  notes: [],
  built: '',
  recs: [],
  calls: [],
  draft: null,
  followUp: '',
  a: null,
  at: now(),
  by: 'me',
  ...o,
});

/* ---- facts: every value keeps its source, and an old value is kept when a new one replaces it ---- */
const MULT = { k: 1e3, m: 1e6, b: 1e9, thousand: 1e3, million: 1e6, billion: 1e9 };
export const numbers = (s) =>
  [
    ...String(s)
      .toLowerCase()
      .matchAll(/(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|[kmb]\b)?/g),
  ].map((m) => +(parseFloat(m[1].replace(/,/g, '')) * (MULT[m[2]] || 1)).toPrecision(8));
const STOP = new Set('the a an and or of to in at for on with about around over more than paying people company inc llc'.split(' '));
export const words = (s) =>
  new Set(
    (
      String(s)
        .toLowerCase()
        .match(/[a-z][a-z'-]+/g) || []
    ).filter((w) => !STOP.has(w)),
  );
const yn = (s) => /^\s*(yes|no)\b/i.exec(s)?.[1].toLowerCase();
export function same(k, a, b) {
  const A = numbers(a),
    B = numbers(b);
  if (k === 'Raising now' && yn(a) !== yn(b)) return false;
  if (A.length && B.length) {
    const [s, l] = A.length <= B.length ? [A, B] : [B, A];
    return s.every((n) => l.includes(n));
  }
  const x = words(a),
    y = words(b),
    m = Math.min(x.size, y.size);
  if (k === 'Raising now') return true;
  return m ? [...x].filter((w) => y.has(w)).length / m >= 0.6 : String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}
const kind = (s) => s.split(',')[0];
export function put(c, k, v, s) {
  v = String(v || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
  if (!v || !ALL.includes(k)) return '';
  const t = s.at || now(),
    L = (c.facts[k] = c.facts[k] || []),
    S = { src: s.src, url: s.url || '', q: s.q || '', at: t };
  const hit = L.find((x) => same(k, x.v, v));
  if (hit) {
    const i = hit.s.findIndex((x) => kind(x.src) === kind(S.src));
    i < 0 ? hit.s.push(S) : (hit.s[i] = S);
    if (v.length > hit.v.length && v.length < 70) hit.v = v;
    return 'same';
  }
  if (LISTS.includes(k) && L.length) {
    const x = L[0],
      alone = x.s.every((y) => kind(y.src) === kind(S.src));
    if (alone) {
      x.v = v;
      x.s = [S];
    } else {
      x.v = [...new Set([...x.v.split(/,\s*/), ...v.split(/,\s*/)])].slice(0, 6).join(', ');
      x.s.push(S);
    }
    x.at = t;
    return 'new';
  }
  touched(c, k, t);
  const old = L.find((x) => x.s.every((y) => kind(y.src) === kind(S.src)));
  if (old) {
    c.changes.unshift({ k, from: old.v, to: v, src: kind(S.src), at: t, was: old.at });
    Object.assign(old, { was: old.v, v, s: [S], at: t });
    return 'changed';
  }
  L.push({ v, s: [S], at: t });
  return L.length > 1 ? 'clash' : 'new';
}
/* the thing that would change the recommendation has news */
function touched(c, k, t) {
  if (c.recs[0]?.turn?.key === k) c.turned = { k, at: t };
}

export const known = (c) => ALL.filter((k) => c.facts[k]?.length).length;
export const clash = (c) => ALL.filter((k) => c.facts[k]?.length > 1);
export const srcText = (x) => x.s.map((s) => s.src).join(', ');
export const fresh = (c) => {
  const r = c.recs[0];
  return r
    ? ALL.reduce((n, k) => n + (c.facts[k] || []).filter((x) => x.at > r.at).length, 0) + c.notes.filter((x) => x.at > r.at).length
    : 0;
};
export const raising = (c) => {
  const L = c.facts['Raising now'];
  return !L?.length ? '' : L.length > 1 ? '?' : yn(L[0].v) || '?';
};
export const bare = (v) => cap(v.replace(/^(yes|no)\b[,.\s]*/i, ''));
export const raiseText = (c) =>
  ({
    yes: () => {
      const b = bare(c.facts['Raising now'][0].v).split(' at ')[0];
      return /^\$/.test(b) && b.length < 24 ? 'Raising ' + b : 'Raising now';
    },
    no: () => 'Not raising',
    '?': () => 'Raise unclear',
    '': () => 'Raise not known',
  })[raising(c)]();

/* ---- the recommendation: Claude rates the evidence, these fixed rules make the call ---- */
/* an empty list means the firm is open to any */
const has = (list, v) => (!list.length ? true : !v || v === 'Unknown' ? null : list.includes(v));
export function fit(c, t) {
  const a = c.a && { ...c.a, round: c.a.round >= 1000 ? +(c.a.round / 1e6).toFixed(2) : c.a.round };
  if (!a) return [];
  return [
    [
      'Private company',
      a.owner && a.owner !== 'Unknown' ? a.owner : '',
      !a.owner || a.owner === 'Unknown' ? null : !/Public|Acquired/.test(a.owner),
      1,
    ],
    ['Stage', a.stage, has(t.stages, a.stage), +(a.stage === LATER)],
    ['Sector', a.sector, has(t.sectors, a.sector), 0],
    ['Region', a.region, has(t.regions, a.region), 0],
    ['Round size', a.round ? `$${a.round}M` : 'Unknown', a.round ? a.round <= t.max : null, 0],
    ...t.rules.map((r) => {
      const x = a.rules?.[r.t];
      return [
        r.t,
        x?.why || (x ? '' : 'Judged with the next recommendation'),
        x?.r === 'yes' ? true : x?.r === 'no' ? false : null,
        r.hard,
      ];
    }),
  ];
}
/* what is already settled by a plain fact, so nobody pays to be told. Only for what decides alone in call(): a company that was bought or is public, or one past every stage you back. When sources disagree or the words are not plain, it is null and Claude judges as usual */
const SOLD =
    /^(yes, )?(acquired|public\b(?! benefit)|publicly (traded|listed))|\b(was|been|now) acquired by\b|\bmajority[- ]stake\b|\bsubsidiary of\b|\bwholly[- ]owned by\b|\b([5-9]\d(\.\d+)?|100)% (stake |owned |held )?(was |is )?(acquired|owned|held|bought) by\b/i,
  LATE = /\bseries (?:[b-h]\b|[b-h][- ]?\d)|\bpre-?ipo\b/i,
  NEXT = /\b(plan|target|expect|aim|next|before|ahead of|toward|raising|upcoming|future|former)/i;
export function settled(c, t) {
  const all = (k, f) => {
      const L = c.facts[k] || [];
      return L.length && L.every((x) => f(x.v)) ? k : '';
    },
    plain = (R) => (v) => R.test(v) && !NEXT.test(v);
  const own = all('Ownership', plain(SOLD));
  if (own)
    return {
      k: own,
      owner: /public/i.test(c.facts[own][0].v) ? 'Public' : 'Acquired',
      t: /public/i.test(c.facts[own][0].v) ? 'It is a public company' : 'It has already been acquired',
    };
  if (!t.stages.length || t.stages.includes(LATER)) return null;
  const big = (v) => /\$|usd/i.test(v) && !NEXT.test(v) && Math.max(0, ...numbers(v)) >= 5e7 && /\d\s*(m|b|million|billion)\b/i.test(v);
  const at =
    all('Last round', plain(LATE)) ||
    (!(c.facts['Last round'] || []).some((x) => /\b(pre-?seed|seed|series a)\b/i.test(x.v)) &&
      (all('Raised so far', plain(LATE)) || all('Raised so far', big)));
  if (!at) return null;
  const x = c.facts[at][0].v,
    s = LATE.exec(x)?.[0];
  return {
    k: at,
    stage: LATER,
    t: s
      ? `It has raised a ${s.replace(/^series ([a-h]).*/i, (_, l) => 'Series ' + l.toUpperCase())}, past the stages you back`
      : `It has raised ${/(?:US)?\$\s?[\d.,]+\s*(?:m|b|million|billion)?/i.exec(x)?.[0].trim() || 'over $50M'}, past the stages you back`,
  };
}
const SCORE = { strong: 1, mixed: 0.5, weak: 0 };
/* Before a company has had time to build a record, who they are and what they fix says more than revenue or burn */
const YOUNG = ['Pre-seed', 'Seed'],
  CORE = ['Team', 'Market', 'Problem'];
export function call(c, t) {
  const F = fit(c, t),
    off = F.filter((x) => x[2] === false),
    wants = t.rules.map((r) => r.t),
    bad = off.filter((x) => !wants.includes(x[0])),
    miss = off.length - bad.length;
  if (off.some((x) => x[3]) || bad.length > 1) return ['Pass for now', 'Pass'];
  const a = c.a?.areas || {},
    young = YOUNG.includes(c.a?.stage),
    r = (k) => a[k]?.r;
  let n = 0,
    d = 0,
    all = 0;
  for (const k of AREAS) {
    const s = SCORE[r(k)],
      w = t.w[k] * (young && !CORE.includes(k) ? 0.5 : 1);
    all += w;
    if (s !== undefined) {
      n += s * w;
      d += w;
    }
  }
  if (d < all / 2) return ['Too early to tell', 'Watch'];
  /* a preference that is not met counts against the company, but only a deal breaker decides alone */
  const at = n / d - miss * 0.1;
  if (at < 1 / 3) return ['Pass for now', 'Pass'];
  /* a first call costs half an hour, so a young company earns one with a real strength and nothing broken underneath */
  const spark = young && at >= 0.5 && (r('Team') === 'strong' || r('Problem') === 'strong') && !CORE.some((k) => r(k) === 'weak');
  return !bad.length && (at >= 0.6 || spark) ? ['Take the call', 'Meet'] : ['Keep watching', 'Watch'];
}
export const lastCall = (c) => c.calls[0]?.call || '';
export const JOBS = {
  similar: ['Finding similar companies', ['Searching the web', 'Checking each one'], 'Similar'],
  profile: [
    'Screening the company',
    ['Reading the website', 'Finding the facts', 'Searching the web', 'Weighing it against your thesis'],
    'Profile',
  ],
  verdict: ['Writing the recommendation', ['Gathering the evidence', 'Comparing with your thesis'], 'Recommendation'],
  outreach: ['Drafting the email', ['Writing a first note to the founder'], 'Outreach'],
  deck: ['Reading the deck', ['Opening the pages', 'Pulling out the facts'], 'Deck'],
  ask: ['Looking through the research', ['Reading what you saved'], 'Question'],
};
export function status(S, c) {
  const j = S.jobs[c.id];
  if (j) return { g: 'work', t: JOBS[j.k][1][j.step] || JOBS[j.k][0] };
  if (c.stage === 'Passed' && !c.turned && !c.sig && !(c.followUp && Date.parse(c.followUp) <= Date.now()))
    return { g: 'done', t: 'You passed' };
  if (c.err) return { g: 'you', t: c.err.t, b: 'Open' };
  if (c.followUp && Date.parse(c.followUp) <= Date.now()) return { g: 'you', t: 'Follow-up due', b: 'Open', tab: 'verdict' };
  if (c.sig) return { g: 'you', t: c.sig.t, b: 'Open' };
  if (c.deck) return { g: 'you', t: 'Deck read, facts to approve', b: 'Review' };
  if (c.turned) return { g: 'you', t: `News on ${c.turned.k.toLowerCase()}, which would change it`, b: 'Update', a: 'verdict' };
  if (lastCall(c) === 'Pass' || c.stage === 'Passed') return { g: 'done', t: 'You passed' };
  if (!c.built && known(c) < 3) return { g: 'you', t: 'Saved, not screened yet', b: 'Open' };
  const x = clash(c);
  if (x.length)
    return { g: 'you', t: x.length > 1 ? `${x.length} facts disagree` : `Two sources disagree on ${x[0].toLowerCase()}`, b: 'Review' };
  if (!c.recs.length && !c.built) return { g: 'you', t: 'Not screened yet', b: 'Open' };
  if (!c.recs.length)
    return known(c) < 3
      ? { g: 'you', t: 'Too few facts found', b: 'Add Facts' }
      : { g: 'you', t: 'Profile ready, no recommendation yet', b: 'Get Recommendation', a: 'verdict' };
  const n = fresh(c);
  if (n && !lastCall(c)) return { g: 'you', t: `${n} new since the recommendation`, b: 'Update', a: 'verdict' };
  if (!lastCall(c)) return { g: 'you', t: 'Waiting for your call', b: 'Decide', tab: 'verdict' };
  return { g: 'done', t: `You chose ${lastCall(c).toLowerCase()}` };
}

/* ---- memory: earlier decisions that look like this company ---- */
export function memory(S, c, n = 12) {
  const text = [c.line, c.about?.join(' '), ...['Sector', 'Business model', 'Buyers', 'Customers'].map((k) => c.facts[k]?.[0]?.v)].join(
      ' ',
    ),
    W = words(text),
    sector = c.a?.sector || c.facts.Sector?.[0]?.v || '';
  const P = [
    ...S.th.past.map((p) => ({ n: p.n, o: p.o, w: p.w, sector: p.s || '', at: p.d || '' })),
    ...Object.values(S.co)
      .filter((x) => x.id !== c.id && x.calls.length && x.calls[0].text)
      .map((x) => ({
        n: x.name,
        o: { Meet: 'Took the call', Watch: 'Kept watching', Pass: 'Passed' }[x.calls[0].call],
        w: x.calls[0].text,
        sector: x.a?.sector || x.facts.Sector?.[0]?.v || '',
        at: x.calls[0].at,
        id: x.id,
      })),
  ];
  return P.map((p) => {
    const q = words(p.w + ' ' + p.sector);
    return { ...p, score: (sector && p.sector && same('Sector', sector, p.sector) ? 3 : 0) + [...q].filter((w) => W.has(w)).length };
  })
    .sort((a, b) => b.score - a.score || String(b.at).localeCompare(String(a.at)))
    .slice(0, n);
}
export function agreement(S) {
  const L = Object.values(S.co)
    .flatMap((c) => c.calls.filter((x) => x.said).map((x) => ({ n: c.name, id: c.id, ...x })))
    .sort((a, b) => b.at.localeCompare(a.at));
  return { all: L, n: L.length, yes: L.filter((x) => x.said === x.call).length };
}

/* ---- past deals from a spreadsheet ---- */
export function rows(text) {
  const first = text.split('\n')[0] || '',
    d = ['\t', ',', ';'].map((x) => [x, first.split(x).length]).sort((a, b) => b[1] - a[1])[0][0],
    R = [[]];
  let f = '',
    q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          f += '"';
          i++;
        } else q = false;
      } else f += ch;
    } else if (ch === '"' && !f.trim()) {
      q = true;
      f = '';
    } else if (ch === d) {
      R.at(-1).push(f.trim());
      f = '';
    } else if (ch === '\n') {
      R.at(-1).push(f.trim());
      f = '';
      R.push([]);
    } else if (ch !== '\r') f += ch;
  }
  R.at(-1).push(f.trim());
  return R.filter((r) => r.some(Boolean));
}
const outcome = (s) =>
  /\b(pass|passed|no|not|declin\w*|reject\w*|turned down)\b/i.test(s)
    ? 'Passed'
    : /\b(miss\w*|regret\w*|lost)\b/i.test(s)
      ? 'Missed'
      : /\b(invest\w*|yes|portfolio|funded|closed|won|backed)\b/i.test(s)
        ? 'Invested'
        : '';
export function parsePast(text) {
  const R = rows(text.trim());
  if (!R.length) return { deals: [], skipped: 0 };
  const H = [
    /^(company|name|deal|startup)/i,
    /^(outcome|decision|status|result|call)/i,
    /^(why|reason|note|comment|rationale)/i,
    /^(sector|industry|category)/i,
    /^(date|year|when)/i,
  ];
  let m = H.map((h) => R[0].findIndex((x) => h.test(x)));
  const head = m[0] >= 0 && m[1] >= 0;
  if (!head) m = [0, 1, 2, 3, 4];
  const deals = [],
    g = (r, i) => (i < 0 ? '' : (r[i] || '').slice(0, 300));
  let skipped = 0;
  for (const r of head ? R.slice(1) : R) {
    const n = g(r, m[0]),
      o = outcome(g(r, m[1]));
    n && o ? deals.push({ n, o, w: g(r, m[2]) || 'No reason given', s: g(r, m[3]), d: g(r, m[4]) }) : skipped++;
  }
  return { deals, skipped };
}

/* ---- saving usage ---- */
const WEEK = 7 * 864e5;
export const week = (S) => S.use.filter((u) => Date.now() - Date.parse(u.at) < WEEK);
/* every charge is added to its day, so a busy week is counted in full even after old entries are cleared */
export function tally(S, u) {
  S.use.unshift(u);
  S.use.length = Math.min(S.use.length, 400);
  const d = u.at.slice(0, 10),
    D = (S.days = S.days || {});
  D[d] = +((D[d] || 0) + (u.usd || 0)).toFixed(6);
  for (const k of Object.keys(D).sort().slice(0, -30)) delete D[k];
}
/* older copies ran recommendations on Opus and counted tokens. This moves them over once, and keeps the limit worth about the same */
export function renew(S) {
  const a = S.ai;
  if (!a || a.v >= 2) return S;
  if (a.model === 'claude-opus-5-5') a.model = LIGHT;
  a.usd = Math.min(100, Math.max(1, Math.round((a.cap || 500) * 0.0037)));
  delete a.cap;
  a.v = 2;
  a.from = now();
  S.days = {};
  for (const u of week(S)) {
    const d = u.at.slice(0, 10);
    S.days[d] = +((S.days[d] || 0) + (u.usd || 0)).toFixed(6);
  }
  return S;
}
/* 1200K reads as 1.2M */
export const tok = (k) => (k >= 1000 ? `${+(k / 1000).toFixed(k >= 1e4 ? 0 : 1)}M` : `${k}K`);
export const usd = (n) =>
  n < 0.0095 ? 'under 1 cent' : n < 1 ? `${Math.round(n * 100)} ${Math.round(n * 100) === 1 ? 'cent' : 'cents'}` : `$${n.toFixed(2)}`;
/* what one company costs from website to recommendation, from your own last ten. About 0.6 of a cent until there is history */
export function perCo(S) {
  const T = {};
  for (const u of S.use)
    if (u.id && !(u.at <= S.ai.from) && (u.k === 'profile' || u.k === 'verdict')) {
      const t = (T[u.id] = T[u.id] || { p: 0, usd: 0 });
      t.usd += u.usd || 0;
      if (u.k === 'profile') t.p = 1;
    }
  const L = Object.values(T)
    .filter((t) => t.p)
    .slice(0, 10);
  return L.length ? { usd: L.reduce((n, t) => n + t.usd, 0) / L.length, real: L.length } : { usd: 0.006, real: 0 };
}
export const cos = (S, usd) => Math.max(0, Math.floor(usd / Math.max(0.001, perCo(S).usd) + 1e-6));
export const spent = (S) => {
  const from = new Date(Date.now() - WEEK).toISOString().slice(0, 10);
  return Object.entries(S.days || {}).reduce((n, [d, v]) => (d > from ? n + v : n), 0);
};
export const over = (S) => spent(S) >= S.ai.usd;
export function cost(model, u, searches = 0) {
  const big = model === LIGHT && u.in > 1e5 ? 5 : 1,
    p = MODELS.find((m) => m.id === model)?.p || [4, 20];
  if (isOpenAI(model)) {
    const long = u.in + (u.cache || 0) + (u.write || 0) > 272000;
    const cachedRate = model === OPENAI_LIGHT ? 0.01 : 0.05;
    const input = (u.in + (u.write || 0) * 1.25) * p[0] + (u.cache || 0) * cachedRate;
    return (input * (long ? 2 : 1) + u.out * p[1] * (long ? 1.5 : 1)) / 1e6 + searches * 0.01;
  }
  /* cache writes cost ~1.25x input, cache reads ~0.1x */
  return ((u.in * p[0] + (u.write || 0) * p[0] * 1.25 + (u.cache || 0) * p[0] * 0.1 + u.out * p[1]) * big) / 1e6 + searches * 0.01;
}

/* the facts worth asking for first, most useful for a decision at the top */
export const GAPS = ['Raising now', 'Yearly revenue', 'Growth', 'Customers', 'Price', 'Founders', 'Team size', 'Investors', 'Alternatives'];
export const gaps = (c) => {
  const t = c.recs[0]?.turn?.key;
  return [...new Set([...(t && t !== 'Latest filing' ? [t] : []), ...GAPS])].filter((k) => !c.facts[k]?.length);
};

/* ---- every change goes through here, one at a time ---- */
export const note = (S, c, t) => {
  S.log.unshift({ t, id: c.id, at: now() });
  S.log.length = Math.min(S.log.length, 200);
};
/* who you are. Email drafts are signed with it on this computer, so Claude never sees it */
/* looks: what Arc is lit in. leaf to `to` = fills, ink = words on them, dk = marks on the light pop-up, num = numbers, pop to pto = fills on the light pop-up, base = the page behind everything.
   art = it has a picture, assets/g/<id>.jpg, drawn by build/render_gradients.py. The first is the default (its id is older than its name). A look changes colour only: the design is the same in all of them */
export const SHADES = [
  {
    id: 'corona',
    name: 'Arc Default',
    art: 1,
    leaf: '#fdc75c',
    to: '#f5804d',
    ink: '#130720',
    dk: '#9d2a69',
    num: '#f9bd4e',
    pop: '#fbcb6c',
    pto: '#f58f62',
    base: '#0e0b13',
  },
  {
    id: 'undertow',
    name: 'Undertow',
    art: 1,
    leaf: '#d8f5f3',
    to: '#86cdf3',
    ink: '#06182b',
    dk: '#1a5cac',
    num: '#7cc8f2',
    pop: '#c3e9f1',
    pto: '#8ccdf2',
  },
  {
    id: 'bloom',
    name: 'Solar Bloom',
    art: 1,
    leaf: '#fbcfdd',
    to: '#cfa6f2',
    ink: '#231248',
    dk: '#6a3cc4',
    num: '#f6a2c2',
    pop: '#fac9d9',
    pto: '#cda9ee',
  },
  {
    id: 'nightside',
    name: 'Night Side',
    art: 1,
    leaf: '#d7ecf4',
    to: '#93b4f1',
    ink: '#0a1338',
    dk: '#1a42ac',
    num: '#8fb2f5',
    pop: '#cbe4ef',
    pto: '#9bb9f0',
  },
  {
    id: 'kiln',
    name: 'Kiln',
    art: 1,
    leaf: '#fbcf98',
    to: '#f28f78',
    ink: '#2c0616',
    dk: '#a61446',
    num: '#f6af56',
    pop: '#f9cb95',
    pto: '#f19a85',
  },
  {
    id: 'luna',
    name: 'Luna',
    art: 1,
    leaf: '#e2f8c9',
    to: '#7cec9c',
    ink: '#04200f',
    dk: '#0d6236',
    num: '#5bee79',
    pop: '#d5f2bd',
    pto: '#83e59f',
  },
  {
    id: 'ridge',
    name: 'Far Ridge',
    art: 1,
    leaf: '#b8ddfb',
    to: '#ecb3e2',
    ink: '#0f1f4b',
    dk: '#1a4fc4',
    num: '#a3bcfb',
    pop: '#b3d9f8',
    pto: '#eab6e1',
  },
  {
    id: 'borealis',
    name: 'Borealis',
    art: 1,
    leaf: '#b4f7a9',
    to: '#84d6dc',
    ink: '#0d2438',
    dk: '#0b6047',
    num: '#a8f69b',
    pop: '#adeea2',
    pto: '#88d3d8',
  },
  {
    id: 'petals',
    name: 'Night Petals',
    art: 1,
    leaf: '#d6c6ff',
    to: '#f2a3cf',
    ink: '#1b0a5c',
    dk: '#4b1ad3',
    num: '#c5a3f8',
    pop: '#d2c3fa',
    pto: '#efa8d0',
  },
  {
    id: 'flare',
    name: 'Corona',
    art: 1,
    leaf: '#f8d283',
    to: '#f0937f',
    ink: '#1c0b3c',
    dk: '#9d2a69',
    num: '#f2bd55',
    pop: '#f5cf84',
    pto: '#ee9c8a',
  },
  {
    id: 'rosewood',
    name: 'Rosewood',
    art: 1,
    leaf: '#f9b4c2',
    to: '#e7a081',
    ink: '#3b1017',
    dk: '#a01e59',
    num: '#f39ab4',
    pop: '#f6b3c1',
    pto: '#e6a488',
  },
  { id: 'mono', name: 'Black And White', leaf: '#f4f4f4', ink: '#0b0b0b', dk: '#1b1b1b', num: '#ffffff', pop: '#d9dadb' },
  { id: 'ice', name: 'Ice', leaf: '#d0e9f3', ink: '#0a1f28', dk: '#205a70', num: '#a9dcef', pop: '#bfe1ee' },
  { id: 'aurora', name: 'Aurora', leaf: '#cbeedb', ink: '#0a2419', dk: '#1d6446', num: '#98e2bd', pop: '#b7e6cc' },
  { id: 'ember', name: 'Ember', leaf: '#f7cfcd', ink: '#2e0e0f', dk: '#8f2d31', num: '#f6a5a4', pop: '#f3c0bf' },
  { id: 'nebula', name: 'Nebula', leaf: '#ded7f7', ink: '#1a1434', dk: '#54439c', num: '#c3b4f6', pop: '#d2c8f3' },
  { id: 'abyss', name: 'Abyss', leaf: '#c8d9fc', ink: '#0b1a39', dk: '#274f9e', num: '#9cbbfa', pop: '#b8cdf9' },
  { id: 'titanium', name: 'Titanium', leaf: '#e3e6e9', ink: '#15191c', dk: '#4b555c', num: '#c2ccd3', pop: '#d3d9dd' },
];
export const shade = (S) => SHADES.find((x) => x.id === S?.look) || SHADES[0];
export const WHO = ['name', 'role', 'firm', 'email', 'cid', 'google'];
export const sign = (w) => (w?.name ? [w.name, [w.role, w.firm].filter(Boolean).join(', '), w.email].filter(Boolean).join('\n') : '');
/* drafts written before there was a profile end in a placeholder */
export const signed = (S, t) => {
  const s = sign(S.who);
  return s ? String(t).replace(/\[Your name\](,? *(\n *)?(your firm|\[Your firm\]))?/i, () => s) : t;
};
const DAY = 864e5;
export const worth = (S, c) =>
  !!(
    c.built ||
    c.recs.length ||
    c.notes.length ||
    c.calls.length ||
    c.draft ||
    c.deck ||
    c.changes.length ||
    c.fold?.length ||
    S.use.some((u) => u.id === c.id)
  );
export const OPS = {
  add(S, { url, name, saved = true, icon = '', list = '', line = '', about = null, facts = [] }) {
    const u = domain(url || ''),
      ex =
        (u && Object.values(S.co).find((c) => c.url === u)) ||
        (!u && name && Object.values(S.co).find((c) => c.name.toLowerCase() === String(name).toLowerCase()));
    if (ex) {
      if (saved) ex.saved = true;
      if (icon && !ex.icon) ex.icon = icon;
      if (list && !ex.lists?.includes(list)) ex.lists = [...(ex.lists || []), list];
      return ex.id;
    }
    if (!u && !name) throw Error('Add a website or a name');
    const c = newCompany({
      name: String(name || cap(u.split('.')[0])).slice(0, 80),
      url: u,
      icon,
      saved,
      line: String(line).slice(0, 120),
      lists: list ? [list] : [],
      ...(about && { about: about.map(String).slice(0, 2) }),
    });
    for (const f of facts.slice(0, 12))
      if (ALL.includes(f.k) && f.v) put(c, f.k, String(f.v).slice(0, 160), { src: f.src || 'You', url: f.url || '', q: f.q || '' });
    S.co[c.id] = c;
    if (saved) note(S, c, list ? `Added from ${list}` : 'Added to the pool');
    return c.id;
  },
  keep(S, { id }) {
    const c = S.co[id];
    if (!c.saved) {
      c.saved = true;
      note(S, c, 'Saved to the pool');
    }
  },
  fact(S, { id, k, v, url, from, q }) {
    const c = S.co[id];
    c.saved = true;
    const r = put(c, k, v, { src: from ? `You, from ${from}` : 'You', url, q });
    note(S, c, `You added ${k.toLowerCase()}`);
    return r;
  },
  use(S, { id, k, i }) {
    const c = S.co[id],
      L = c.facts[k],
      x = L[i];
    if (!x) return;
    for (const o of L) if (o !== x) c.changes.unshift({ k, from: o.v, to: x.v, src: 'You settled it', at: now(), was: o.at });
    x.was = L.filter((o) => o !== x)
      .map((o) => o.v)
      .join(', ');
    c.facts[k] = [x];
    note(S, c, `You settled ${k.toLowerCase()}`);
  },
  note(S, { id, kind: kd = 'note', t, url = '', title = '' }) {
    const c = S.co[id];
    c.saved = true;
    t = String(t).trim().slice(0, 4000);
    if (!t) return;
    if (kd === 'page' && c.notes.some((n) => n.kind === 'page' && n.url === url)) return 'same';
    c.notes.unshift({ id: uid(), kind: kd, t, url, title, at: now(), by: S.me });
  },
  unnote(S, { id, n }) {
    const c = S.co[id];
    c.notes = c.notes.filter((x) => x.id !== n);
  },
  stage(S, { id, v }) {
    const c = S.co[id];
    if (STAGES.includes(v)) {
      c.stage = v;
      note(S, c, `Moved to ${v.toLowerCase()}`);
    }
  },
  call(S, { id, v }) {
    const c = S.co[id],
      r = c.recs[0],
      last = c.calls[0],
      said = r ? call(c, S.th)[1] : '';
    delete c.turned;
    const x = {
      id: uid(),
      at: now(),
      by: S.me,
      call: v,
      text: '',
      said,
      saidText: r ? call(c, S.th)[0] : '',
      rec: r?.id || '',
      th: S.th.v,
    };
    if (last && Date.now() - Date.parse(last.at) < DAY) {
      x.text = last.text;
      c.calls[0] = x;
    } else c.calls.unshift(x);
    c.saved = true;
    c.stage = { Meet: 'Meeting', Watch: 'Researching', Pass: 'Passed' }[v];
    note(S, c, `You chose ${v.toLowerCase()}`);
  },
  why(S, { id, v }) {
    const x = S.co[id].calls[0];
    if (x) x.text = String(v).slice(0, 2000);
  },
  draftEdit(S, { id, subject, body }) {
    const c = S.co[id];
    if (!c?.draft) return;
    if (subject !== undefined) c.draft.subject = String(subject).slice(0, 160);
    if (body !== undefined) c.draft.body = String(body).slice(0, 1600);
    c.draft.edited = true;
  },
  nodraft(S, { id }) {
    const c = S.co[id];
    if (c) delete c.draft;
  },
  remind(S, { id, days }) {
    const c = S.co[id];
    if (!c) return;
    if (!days) {
      delete c.followUp;
      note(S, c, 'Reminder cleared');
      return;
    }
    const dt = new Date(Date.now() + days * DAY);
    c.followUp = dt.toISOString();
    c.saved = true;
    note(S, c, `Reminder set for ${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`);
  },
  rename(S, { id, name, line }) {
    const c = S.co[id];
    if (name?.trim()) {
      c.name = name.trim().slice(0, 80);
      c.named = true;
    }
    if (line !== undefined) c.line = line.trim().slice(0, 120);
  },
  filing(S, { id, yes }) {
    const c = S.co[id],
      m = c.maybe;
    delete c.maybe;
    if (yes && m) put(c, 'Latest filing', m.v, { src: 'SEC filing', url: m.url });
    else c.notFiling = true;
  },
  take(S, { id, take, finds = [] }) {
    const c = S.co[id],
      d = c.deck;
    if (!d) return;
    let n = 0;
    for (const i of take) {
      const f = d.facts[i];
      if (f) {
        put(c, f.k, f.v, { src: `Deck, p${f.p}`, q: f.q });
        n++;
      }
    }
    for (const i of [...finds].reverse()) {
      const f = d.finds?.[i];
      if (f) {
        c.notes.unshift({ id: uid(), kind: 'deck', t: f.t, q: f.q, url: '', title: `${d.name}, p${f.p}`, at: now(), by: S.me });
        n++;
      }
    }
    delete c.deck;
    c.saved = true;
    if (n) note(S, c, `${n} ${n > 1 ? 'facts' : 'fact'} added from ${d.name}`);
    return n;
  },
  clear(S, { id }) {
    delete S.co[id].err;
  },
  seen(S, { id }) {
    delete S.co[id].sig;
  },
  lists(S, { id, name, on }) {
    const c = S.co[id];
    name = String(name).trim().slice(0, 40);
    if (!name) return;
    c.lists = (c.lists || []).filter((x) => x !== name);
    if (on) c.lists.push(name);
  },
  /* folders and saved views. A folder never owns a company, so removing one leaves its companies alone */
  folder(S, { f, name, rule = {} }) {
    name = String(name || '')
      .trim()
      .slice(0, 40);
    if (!name) throw Error('Give the folder a name');
    S.folders = S.folders || [];
    if (S.folders.some((x) => x.id !== f && x.name.toLowerCase() === name.toLowerCase()))
      throw Error('You already have a folder with that name');
    const r = {};
    for (const k of ['sector', 'region', 'round', 'source', 'words', 'raising']) if (rule[k]) r[k] = String(rule[k]).trim().slice(0, 120);
    const x = S.folders.find((x) => x.id === f);
    if (f && !x) throw Error('That folder is gone');
    if (x) {
      Object.assign(x, { name, rule: r });
      return x.id;
    }
    const n = { id: uid(), name, rule: r, at: now() };
    S.folders.push(n);
    return n.id;
  },
  /* several folders at once: all of them or none */
  foldersAdd(S, { L }) {
    return (L || []).slice(0, 12).map((x) => OPS.folder(S, { name: x.name, rule: x.rule }));
  },
  /* undo what Arc sorted. It will not put the company back there */
  unsort(S, { id }) {
    const c = S.co[id],
      F = c.sorted?.f || [];
    c.fold = (c.fold || []).filter((f) => !F.includes(f));
    c.nofold = [...new Set([...(c.nofold || []), ...F])];
    delete c.sorted;
    note(S, c, 'Sorting undone');
  },
  shade(S, { k }) {
    if (!SHADES.some((x) => x.id === k)) throw Error('That shade is gone');
    S.look = k;
  },
  who(S, { set }) {
    S.who = { ...S.who };
    for (const k of WHO)
      if (k in set)
        S.who[k] = String(set[k] ?? '')
          .trim()
          .slice(0, 160);
    /* a photo is kept as a small picture, never a link */ if ('pic' in set) {
      const p = String(set.pic || '');
      if ((p && !/^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(p)) || p.length > 15e4) throw Error('That picture could not be used');
      S.who.pic = p;
    }
  },
  unfolder(S, { f }) {
    S.folders = (S.folders || []).filter((x) => x.id !== f);
    for (const c of Object.values(S.co)) {
      if (c.sorted) {
        c.sorted.f = c.sorted.f.filter((x) => x !== f);
        if (!c.sorted.f.length) delete c.sorted;
      }
      for (const k of ['fold', 'nofold']) if (c[k]?.includes(f)) c[k] = c[k].filter((x) => x !== f);
    }
  },
  infold(S, { id, f, on }) {
    const c = S.co[id],
      x = (S.folders || []).find((x) => x.id === f);
    if (!x) throw Error('That folder is gone');
    delete c.sorted;
    c.fold = (c.fold || []).filter((y) => y !== f);
    c.nofold = (c.nofold || []).filter((y) => y !== f);
    if (on) {
      c.saved = true;
      c.fold.push(f);
    } else if (Object.keys(x.rule || {}).length) c.nofold.push(f);
    note(S, c, `${on ? 'Added to' : 'Taken out of'} ${x.name}`);
  },
  view(S, { v, name, by, f = {}, sort }) {
    S.views = S.views || [];
    const x = S.views.find((x) => x.id === v);
    name = String(name || x?.name || '')
      .trim()
      .slice(0, 40);
    if (!name) throw Error('Give the view a name');
    const set = { name, by: String(by), f: { ...f }, sort };
    if (x) {
      Object.assign(x, set);
      return x.id;
    }
    const n = { id: uid(), ...set };
    S.views.push(n);
    return n.id;
  },
  unview(S, { v }) {
    S.views = (S.views || []).filter((x) => x.id !== v);
  },
  unfind(S, { f, off }) {
    const x = (S.finds || []).find((x) => x.id === f);
    if (x) off ? delete x.hid : (x.hid = 1);
  },
  findAdd(S, { f, i, id }) {
    const x = (S.finds || []).find((y) => y.id === f)?.items[i];
    if (x) x.id = id;
  },
  noans(S, { id }) {
    delete S.co[id].ans;
  },
  /* anything you paid for or wrote is never deleted: it moves to Passed */
  remove(S, { id }) {
    const c = S.co[id];
    if (worth(S, c)) {
      c.was = c.stage === 'Passed' ? 'Researching' : c.stage;
      c.stage = 'Passed';
      c.saved = true;
      delete c.err;
      delete c.sig;
      note(S, c, 'Moved to Passed');
      return 'passed';
    }
    delete S.co[id];
    delete S.jobs[id];
    S.log = S.log.filter((l) => l.id !== id);
    return 'removed';
  },
  back(S, { id }) {
    const c = S.co[id];
    c.stage = c.was && c.was !== 'Passed' ? c.was : 'Researching';
    delete c.was;
    note(S, c, 'Brought back from Passed');
  },
  skip(S, { u, off }) {
    S.skip = (S.skip || []).filter((x) => x !== u);
    if (!off) S.skip.unshift(u);
  },
  leadPass(S, { L, off }) {
    for (const [f, i] of L) {
      const y = (S.finds || []).find((x) => x.id === f)?.items[i];
      if (y) off ? delete y.no : (y.no = 1);
    }
  },
  restore(S, { was }) {
    const c = JSON.parse(was);
    S.co[c.id] = c;
  },
  thesis(S, { th, what }) {
    const v = S.th.v + 1;
    S.th = { ...th, past: S.th.past, v, sample: false, hist: [[v, what || 'Edited', now()], ...S.th.hist] };
  },
  past(S, { deals }) {
    const K = (p) => (p.n + p.o).toLowerCase(),
      have = new Set(S.th.past.map(K)),
      add = deals.filter((p) => !have.has(K(p)) && have.add(K(p)));
    S.th.past = [...add, ...S.th.past];
    return add.length;
  },
  unpast(S, { i }) {
    S.th.past.splice(i, 1);
  },
  ai(S, { set }) {
    if ('model' in set && !modelsFor(S).some((m) => m.id === set.model)) throw Error('Connect the matching API key first');
    for (const k of ['model', 'lite', 'web', 'usd', 'sort', 'early']) if (k in set) S.ai[k] = set[k];
  },
};

/* ---- sourcing: new raises from SEC filings, judged against the thesis without any AI ---- */
export const REG = {
  Southeast: 'AL AR FL GA KY LA MS NC SC TN VA WV',
  Northeast: 'CT DE MA MD ME NH NJ NY PA RI VT DC',
  Midwest: 'IA IL IN KS MI MN MO ND NE OH SD WI',
  West: 'AK AZ CA CO HI ID MT NM NV OR UT WA WY',
  Southwest: 'AZ NM OK TX',
};
const IND = [
  [
    /soft|tech|saas|\bai\b|data|cyber|cloud|vertical|enterprise|b2b/i,
    ['Other Technology', 'Computers', 'Telecommunications', 'Business Services'],
  ],
  [
    /health|bio|med|pharm|care|life sci/i,
    ['Biotechnology', 'Pharmaceuticals', 'Other Health Care', 'Hospitals and Physicians', 'Health Insurance'],
  ],
  [/climate|energy|clean|carbon|sustain|power/i, ['Other Energy', 'Energy Conservation', 'Environmental Services', 'Electric Utilities']],
  [/fin|pay|bank|insur|lend|money/i, ['Other Banking and Financial Services']],
  [
    /consumer|retail|food|restaurant|brand|travel|hospitality/i,
    ['Retailing', 'Restaurants', 'Other Travel', 'Tourism and Travel Services', 'Lodging and Conventions'],
  ],
  [/manufactur|industrial|hardware|robot|deep tech/i, ['Manufacturing']],
  [/agri|farm/i, ['Agriculture']],
];
export const stateNames =
  'AL Alabama;AK Alaska;AZ Arizona;AR Arkansas;CA California;CO Colorado;CT Connecticut;DE Delaware;DC Washington DC;FL Florida;GA Georgia;HI Hawaii;ID Idaho;IL Illinois;IN Indiana;IA Iowa;KS Kansas;KY Kentucky;LA Louisiana;ME Maine;MD Maryland;MA Massachusetts;MI Michigan;MN Minnesota;MS Mississippi;MO Missouri;MT Montana;NE Nebraska;NV Nevada;NH New Hampshire;NJ New Jersey;NM New Mexico;NY New York;NC North Carolina;ND North Dakota;OH Ohio;OK Oklahoma;OR Oregon;PA Pennsylvania;RI Rhode Island;SC South Carolina;SD South Dakota;TN Tennessee;TX Texas;UT Utah;VT Vermont;VA Virginia;WA Washington;WV West Virginia;WI Wisconsin;WY Wyoming'
    .split(';')
    .map((x) => [x.slice(0, 2), x.slice(3)]);
/* which states a region means; a region Arc cannot place gives null, so it is not used to filter */
export const statesOf = (r) =>
  REG[r]
    ? REG[r].split(' ')
    : ((x) => (x ? [x[0]] : null))(stateNames.find((x) => x[0] === r.toUpperCase() || x[1].toLowerCase() === r.toLowerCase()));
export function raiseFit(r, t) {
  const P = t.regions.map(statesOf),
    I = t.sectors.map((s) => IND.find((x) => x[0].test(s))?.[1]),
    age = r.y ? new Date(r.d).getFullYear() - r.y : null,
    why = [];
  const place = !t.regions.length || P.some((x) => !x) ? null : P.some((x) => x.includes(r.s)),
    kind = !t.sectors.length || I.some((x) => !x) || r.i === 'Other' ? null : I.some((x) => x.includes(r.i)),
    size = r.o ? r.o <= t.max * 1e6 : null,
    young = age === null ? null : age <= 10;
  if (place === false) why.push('Outside your regions');
  if (kind === false) why.push('Outside your sectors');
  if (size === false) why.push(`Round over $${t.max}M`);
  if (young === false) why.push('Over 10 years old');
  return { ok: !why.length, why };
}
const money = (n) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3)}K`);
export const raiseLine = (r) => (r.o ? `${r.v ? money(r.v) + ' of ' : ''}${money(r.o)}` : r.v ? `${money(r.v)} sold` : 'Amount not given');
export const nameCase = (n) =>
  n === n.toUpperCase()
    ? n
        .toLowerCase()
        .replace(/\b([a-z])/g, (m) => m.toUpperCase())
        .replace(/\b(Llc|Ai|Usa|Pbc)\b/g, (m) => m.toUpperCase())
    : n;
export const indName = (i) =>
  ({
    'Other Technology': 'Technology',
    'Other Health Care': 'Health care',
    'Other Energy': 'Energy',
    'Other Banking and Financial Services': 'Financial services',
    'Other Travel': 'Travel',
  })[i] || i;
export const people = (r) => r.p.filter((p) => p[0] && !/\b(llc|l\.?p\.?|inc|gp|corp|ltd|fund|partners|capital|management)\b/i.test(p[0]));
export const role = (r) =>
  r
    .split(';')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .join(' and ')
    .replace(/^./, (m) => m.toUpperCase());
/* a raise turned into a company, every fact sourced to the filing */
export function fromRaise(r, end) {
  const src = { src: 'SEC filing', url: `https://www.sec.gov/Archives/edgar/data/${r.u}/` },
    open = r.o && r.v < r.o && (Date.parse(end) - Date.parse(r.d)) / 864e5 < 180,
    F = [];
  F.push([
    'Latest filing',
    `${raiseLine(r)}${r.v && r.o ? ' sold' : ''}, filed ${new Date(r.d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
  ]);
  if (open) F.push(['Raising now', `Yes, ${money(r.v)} of ${money(r.o)} sold so far`]);
  if (r.c || r.s) F.push(['Based in', [r.c, r.s].filter(Boolean).join(', ')]);
  if (r.y) F.push(['Founded', String(r.y)]);
  if (r.r && r.r !== 'No revenue') F.push(['Yearly revenue', r.r + ', the range filed']);
  if (r.i && r.i !== 'Other') F.push(['Sector', indName(r.i)]);
  const lead = people(r)
    .filter((p) => /executive/i.test(p[1]))
    .map((p) => p[0]);
  if (lead.length)
    F.push([
      'Founders',
      lead.join(', ') + (lead.length > 1 ? ', named as executives in the filing' : ', named as an executive in the filing'),
    ]);
  return {
    name: nameCase(r.n),
    url: r.w || '',
    line: r.l || '',
    about: [
      ...(r.l ? [r.l] : []),
      `${r.f ? 'First' : 'A new'} SEC filing for a private raise, on ${new Date(r.d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.${
        people(r).length
          ? ' It names ' +
            people(r)
              .map((p) => `${p[0]} (${role(p[1]).toLowerCase()})`)
              .join(', ') +
            '.'
          : ''
      }`,
    ],
    facts: F.map(([k, v]) => ({ k, v, ...src })),
  };
}
export const lastTouch = (c) => {
  const L = [
    ...c.notes.map((n) => [n.at, n.kind === 'deck' ? 'File read' : n.kind === 'page' || n.kind === 'link' ? 'Link saved' : 'Note']),
    ...c.calls.map((x) => [x.at, `Your call: ${x.call}`]),
  ].sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  return L[0] ? { at: L[0][0], t: L[0][1] } : null;
};

/* ---- your research as plain text, with its sources, ready for your own memo ---- */
export function memo(S, c) {
  const d = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    L = [c.name, c.line, c.url, ''],
    r = c.recs[0],
    say = c.calls[0];
  if (c.about.length) L.push(...c.about, '');
  if (say) L.push(`Your call: ${say.call} (${d(say.at)})`, say.text, '');
  if (r) {
    L.push(`${NAME} recommendation: ${call(c, S.th)[0]} (${d(r.at)}, ${modelName(r.model)})`);
    for (const x of [...r.pro.map((x) => ['For', x]), ...r.con.map((x) => ['Against', x])])
      L.push(`- ${x[0]}: ${x[1].t} [${x[1].refs.join(', ')}]`);
    if (r.turn) L.push(`- Would change it: ${r.turn.t}`);
    L.push('');
  }
  for (const [s, K] of SEC) {
    const F = K.flatMap((k) =>
      (c.facts[k] || []).map((x) => `- ${k}: ${x.v} (${x.s.map((y) => y.src + (y.url ? ' ' + y.url : '')).join('; ')})`),
    );
    if (F.length) L.push(s, ...F, '');
  }
  if (c.changes.length) L.push('What changed', ...c.changes.map((x) => `- ${x.k}: ${x.from} to ${x.to} (${x.src}, ${d(x.at)})`), '');
  if (c.notes.length) L.push('Notes', ...c.notes.map((n) => `- ${n.t}${n.url ? ' (' + n.url + ')' : ''}, ${d(n.at)}`));
  return L.filter((x, i) => x || L[i - 1])
    .join('\n')
    .trim();
}
