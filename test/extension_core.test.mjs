/* Arc's rules, checked without a browser: node --test test/extension_core.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as C from '../extension/core.js';
import * as F from '../extension/filings.js';
import * as A from '../extension/ai.js';
const eq = assert.deepEqual,
  ok = assert.ok,
  open = async (l) => zlib.gunzipSync(fs.readFileSync(new URL(`../extension/filings/${l}.gz`, import.meta.url))).toString();
const co = (o) => C.newCompany({ id: 'a', name: 'Acme', saved: true, ...o }),
  P = (c, k, v, src, at) => C.put(c, k, v, { src, at });
test('facts keep sources, old values and disagreements', () => {
  const c = co();
  eq(P(c, 'Customers', '42 bakeries', 'Website', '2026-01-01'), 'new');
  eq(P(c, 'Customers', '42 paying bakeries', 'Web, news.com'), 'same');
  eq(c.facts.Customers[0].s.length, 2);
  eq(P(c, 'Customers', '58 bakeries', 'Deck, p3'), 'clash');
  eq(C.clash(c), ['Customers']);
  eq(P(c, 'Price', '$99 a month', 'Website', '2026-01-01'), 'new');
  eq(P(c, 'Price', '$129 a month', 'Website', '2026-03-01'), 'changed');
  eq(c.facts.Price.length, 1);
  eq(c.changes[0].from, '$99 a month');
  eq(c.facts.Price[0].was, '$99 a month');
  eq(P(c, 'Yearly revenue', '$504K', 'Website'), 'new');
  eq(P(c, 'Yearly revenue', '$504,000 ARR', 'Deck, p3'), 'same');
  eq(P(c, 'Yearly revenue', '$1.2M', 'Deck, p3'), 'clash');
  eq(P(c, 'Raising now', 'No', 'Website'), 'new');
  eq(P(c, 'Raising now', 'Yes, $2M', 'You'), 'clash');
  eq(C.raising(c), '?');
  eq(P(c, 'Investors', 'Alpha, Beta', 'Website'), 'new');
  eq(P(c, 'Investors', 'Gamma Fund', 'Web, x.com'), 'new');
  eq(c.facts.Investors[0].v, 'Alpha, Beta, Gamma Fund');
  eq(P(c, 'Nonsense', 'x', 'You'), '');
  eq(P(c, 'CEO', '  ', 'You'), '');
});
test('settling a disagreement keeps both in the history', () => {
  const S = C.newState(),
    c = co();
  S.co.a = c;
  P(c, 'Customers', '42', 'Website');
  P(c, 'Customers', '58', 'Deck, p3');
  C.OPS.use(S, { id: 'a', k: 'Customers', i: 1 });
  eq(c.facts.Customers.length, 1);
  eq(c.facts.Customers[0].v, '58');
  eq(c.facts.Customers[0].was, '42');
  eq(c.changes.length, 1);
});
const areas = (r) => Object.fromEntries(C.AREAS.map((k) => [k, { r, why: '', refs: ['CEO'] }])),
  yes = { r: 'yes', why: '' };
test('the fixed formula makes the call', () => {
  const S = C.newState(),
    t = S.th,
    R = { [t.rules[0].t]: yes, [t.rules[1].t]: yes, [t.rules[2].t]: yes },
    A = { stage: 'Seed', sector: 'Climate', region: 'Southeast', round: 2, areas: areas('strong'), rules: R };
  const c = co({ a: { ...A, sector: 'Health software' } });
  eq(C.call(c, t)[1], 'Meet');
  c.a = { ...A, sector: 'Climate' };
  eq(C.call(c, t), ['Keep watching', 'Watch']);
  c.a.stage = 'Series A';
  eq(C.call(c, t)[1], 'Pass');
  c.a = { ...A, sector: 'Health software', rules: { ...R, [t.rules[0].t]: { r: 'no', why: '' } } };
  eq(C.call(c, t)[0], 'Pass for now');
  c.a = { ...A, sector: 'Health software', areas: { ...areas('unknown'), Team: { r: 'strong' } } };
  eq(C.call(c, t)[0], 'Too early to tell');
  c.a = { ...A, sector: 'Unknown', round: null, areas: areas('mixed') };
  eq(C.call(c, t)[0], 'Keep watching');
  c.a.areas = areas('weak');
  eq(C.call(c, t)[0], 'Pass for now');
  t.sectors = [];
  t.regions = [];
  c.a = { ...A, sector: 'Other', region: 'Unknown' };
  eq(C.call(c, t)[1], 'Meet');
});
test('a saved call keeps the reason, the day and what was said', () => {
  const S = C.newState(),
    c = co();
  S.co.a = c;
  C.OPS.call(S, { id: 'a', v: 'Pass' });
  C.OPS.why(S, { id: 'a', v: 'One customer is most of revenue' });
  eq(c.stage, 'Passed');
  eq(c.calls.length, 1);
  C.OPS.call(S, { id: 'a', v: 'Watch' });
  eq(c.calls.length, 1);
  eq(c.calls[0].text, 'One customer is most of revenue');
  c.calls[0].at = '2026-01-01T00:00:00Z';
  C.OPS.call(S, { id: 'a', v: 'Meet' });
  eq(c.calls.length, 2);
  eq(c.calls[1].call, 'Watch');
});
test('news on the thing that would change it is flagged, even after a pass', () => {
  const S = C.newState(),
    c = co({ built: 'x' });
  S.co.a = c;
  ['CEO', 'Price', 'Founded'].forEach((k) => P(c, k, 'Something ' + k, 'Website', '2026-01-01'));
  c.a = { areas: areas('mixed'), rules: {} };
  c.recs = [{ id: 'r', at: '2026-01-02', pro: [], con: [], turn: { t: 'x', key: 'Growth' } }];
  C.OPS.call(S, { id: 'a', v: 'Pass' });
  eq(C.status(S, c).t, 'You passed');
  P(c, 'Growth', '15% a month', 'You');
  ok(/News on growth/.test(C.status(S, c).t));
  C.OPS.call(S, { id: 'a', v: 'Pass' });
  eq(C.status(S, c).t, 'You passed');
});
test('earlier decisions that look alike come first', () => {
  const S = C.newState(),
    c = co({ line: 'Scheduling software for dental clinics', about: [] });
  S.co.a = c;
  P(c, 'Sector', 'Health software', 'Website');
  S.th.past = [
    { n: 'Roof', o: 'Passed', w: 'Roofing crews churned', s: 'Construction' },
    { n: 'Dentra', o: 'Passed', w: 'Dental clinics would not switch software', s: 'Health software' },
  ];
  S.co.b = co({ id: 'b', name: 'Other', calls: [{ id: 1, at: '2026-01-01', call: 'Watch', text: 'Clinics were slow to buy' }] });
  const m = C.memory(S, c);
  eq(m[0].n, 'Dentra');
  eq(m[1].n, 'Other');
});
test('past deals from a spreadsheet', () => {
  let r = C.parsePast(
    'Company,Decision,Reason,Sector,Date\n"Acme, Inc",Passed,"Said ""no"" to pilots",Fintech,2024\nBolt,Invested,Great team,,\nMaybe Co,thinking,,,\n',
  );
  eq(r.deals.length, 2);
  eq(r.skipped, 1);
  eq(r.deals[0], { n: 'Acme, Inc', o: 'Passed', w: 'Said "no" to pilots', s: 'Fintech', d: '2024' });
  eq(r.deals[1].w, 'Great team');
  r = C.parsePast('Acme\tno\tToo early\nBolt\tyes\t');
  eq(
    r.deals.map((d) => d.o),
    ['Passed', 'Invested'],
  );
  eq(C.parsePast('').deals, []);
  eq(C.parsePast('X, did not invest, a').deals[0].o, 'Passed');
  eq(C.parsePast('X, Closed lost, a').deals[0].o, 'Missed');
  const S = C.newState();
  eq(C.OPS.past(S, { deals: r.deals }), 2);
  eq(C.OPS.past(S, { deals: r.deals }), 0);
});
test('the same website is never added twice', () => {
  const S = C.newState(),
    a = C.OPS.add(S, { url: 'https://www.acme.com/about' }),
    b = C.OPS.add(S, { url: 'ACME.com' });
  eq(a, b);
  assert.throws(() => C.OPS.add(S, {}));
});
test('research sites are never treated as a company', () => {
  for (const h of ['linkedin.com', 'app.tracxn.com', 'crunchbase.com', 'x.com', 'pitchbook.com']) ok(C.isResearchSite(h), h);
  for (const h of ['acme.com', 'netflix.com', 'forxbes.com']) ok(!C.isResearchSite(h), h);
});
test('filings match on name and place, and ask when unsure', async () => {
  const p = await F.find('Podium', 'Lehi, Utah', open);
  ok(p.sure);
  ok(p.url.includes('/1615087/'));
  ok(/sold/.test(p.v));
  const q = await F.find('Podium', '', open);
  ok(q && !q.sure);
  eq(await F.find('Podium', 'Boston, MA', open), null);
  eq(await F.find('Zzqx Nothing', 'Lehi, UT', open), null);
  eq(await F.find('A', '', open), null);
  eq(F.place({ city: 'Lehi', state: 'UT' }, 'Lehi, UT'), 2);
  eq(F.place({ city: 'Portland', state: 'OR' }, 'Portland, Maine'), -1);
  eq(F.place({ city: 'Austin', state: 'TX' }, 'Dallas, Texas'), 1);
  eq(F.place({ city: 'Charleston', state: 'WV' }, 'Charleston, West Virginia'), 2);
});
test('a fact without its words on the page is dropped', () => {
  const pages = [
    { url: 'u1', text: 'Daily planning for bakeries. 42 bakeries already plan with us.' },
    { url: 'u2', text: 'We are a team of five people in Raleigh.' },
  ];
  const Z = A.pieces(pages.map((p) => p.text)),
    F = (k, v, ...n) => ({ k, v, n }),
    r = A.found(
      [
        F('Customers', '42 bakeries', 1),
        F('Customers', '420 bakeries', 1),
        F('Team size', '5 people', 2),
        F('Growth', '20%', 1),
        F('CEO', 'Ann', 99),
      ],
      Z.N,
      pages,
    );
  eq(
    r.ok.map((f) => f.v),
    ['42 bakeries', '5 people'],
  );
  eq(r.ok[1].url, 'u2');
  ok(r.ok[1].q.includes('team of five'));
  eq(r.bad.length, 3);
});
test('only the proven part of a fact is kept', () => {
  const T = [
      'Ines Dufort\nChief Executive\nBacked by Oak Fund and Pine Capital, with $2M raised.',
      'We have raised $150M from Oak Fund. Users saw sales rise 40%. ' + 'x '.repeat(150) + '\nWe are raising $3M now.',
    ],
    pages = T.map((text, i) => ({ url: 'u' + i, text })),
    Z = A.pieces(T),
    get = (k, v, ...n) => A.found([{ k, v, n }], Z.N, pages).ok[0]?.v,
    last = Z.N.length;
  eq(get('CEO', 'Ines Dufort', 1), 'Ines Dufort');
  eq(get('Investors', 'Oak Fund, Pine Capital, Birch Partners', 1), 'Oak Fund, Pine Capital');
  eq(get('Raised so far', '$2M, over 7 rounds', 1), '$2M');
  eq(get('Raising now', 'Yes, equity raise', 2), undefined);
  eq(get('Raising now', 'Yes, $3M', last), 'Yes, $3M');
  eq(get('Growth', '40% for users', 2), undefined);
  eq(Z.show(0).split('\n')[0].slice(0, 3), '1> ');
});
test('a title or a raise is never inferred', () => {
  ok(!A.proves('CEO', 'Bailey is a developer who joined early'));
  ok(A.proves('CEO', 'Ines Dufort, CEO'));
  ok(!A.proves('Raising now', 'We are self-funded and profitable'));
  ok(A.proves('Raising now', 'We are not raising'));
  ok(A.proves('Price', 'anything'));
});
test('a reason that points at nothing is dropped', () => {
  const S = C.newState(),
    c = co();
  P(c, 'CEO', 'Ann, 9 years in bakeries', 'Website');
  const e = A.evidence(S, c);
  ok(e.text.includes('F1 CEO: Ann'));
  const a = { r: 'strong', why: 'x', refs: ['F1'] };
  const v = A.checkVerdict(
    {
      stage: 'Seed',
      sector: 'Other',
      region: 'Unknown',
      round: null,
      areas: {
        Team: a,
        Market: { r: 'strong', why: 'guess', refs: ['F9'] },
        Problem: { ...a, refs: ['?Growth'] },
        Traction: a,
        Efficiency: a,
        Exit: a,
      },
      rules: [
        { n: 1, r: 'yes', why: 'y', refs: ['?Customers'] },
        { n: 2, r: 'yes', why: 'y', refs: ['F1'] },
        { n: 9, r: 'no', why: '', refs: [] },
      ],
      pro: [
        { t: 'real', refs: ['F1'] },
        { t: 'made up', refs: ['F7'] },
      ],
      con: [{ t: 'gap', refs: ['?Yearly revenue'] }],
      turn: { t: 'x', key: null },
      like: [{ d: 'D4', t: 'ghost' }],
    },
    S,
    e.ids,
    e.past,
  );
  eq(
    v.pro.map((x) => x.t),
    ['real'],
  );
  eq(v.con[0].refs, ['Yearly revenue is not known']);
  eq(v.a.areas.Market.r, 'unknown');
  eq(v.a.areas.Problem.r, 'unknown');
  eq(v.a.areas.Team.r, 'strong');
  eq(v.a.rules[S.th.rules[0].t].r, 'unknown');
  eq(v.a.rules[S.th.rules[1].t].r, 'yes');
  eq(v.like, []);
});
test('usage and memo', () => {
  const S = C.newState(),
    c = co({ about: ['Makes things.'] });
  S.co.a = c;
  P(c, 'CEO', 'Ann', 'Website');
  C.OPS.note(S, { id: 'a', t: 'Call went well' });
  C.OPS.call(S, { id: 'a', v: 'Meet' });
  const m = C.memo(S, c);
  ok(m.includes('CEO: Ann (Website)'));
  ok(m.includes('Your call: Meet'));
  ok(m.includes('Call went well'));
  ok(Math.abs(C.cost('claude-haiku-5-5', { in: 1e5, out: 1e4 }, 2) - 0.035) < 1e-9);
  C.tally(S, { at: '2020-01-01T00:00:00Z', in: 9e6, out: 0, usd: 9 });
  for (let i = 0; i < 900; i++) C.tally(S, { at: new Date().toISOString(), in: 1, out: 1, usd: 0.005 });
  eq(S.use.length, 400);
  ok(Math.abs(C.spent(S) - 4.5) < 1e-6, 'a busy week is counted in full');
  ok(!C.over(S));
  C.tally(S, { at: new Date().toISOString(), in: 1, out: 1, usd: 0.6 });
  ok(C.over(S));
});
test('a number must be in the quoted words, but names and article dates are not numbers', () => {
  const T = [
    [1, '$252M total, $77M equity and $175M debt, after the 2024 round', 'total funding to $252M ($77M in equity and $175M in debt)'],
    [1, 'Series B, $150M, December 2024', 'Raises $150 Million Series B'],
    [1, 'Climeworks, 1PointFive, Svante', 'Climeworks vs'],
    [1, 'Fintech, B2B payments', 'lending platform'],
    [1, 'K-12 education technology', 'tools for teachers'],
    [1, 'Over 5 million sign-ups, per a February 2026 review', 'over 5 million educator sign-ups'],
    [1, '$65M, July 17, 2024', 'Secures $65 Million'],
    [0, '$66M, July 17, 2024', 'Secures $65 Million'],
    [0, '2000 customers', 'many customers'],
    [0, '2025 schools use it', 'schools use it'],
    [0, '420 bakeries', '42 bakeries'],
    [0, '$2.0M', 'Raising'],
    [0, '17x growth', 'grew'],
    [1, '17x growth', 'up 17x'],
  ];
  for (const [w, v, q] of T) eq(A.supported(v, q, true), !!w, v);
  eq(A.supported('2024', 'four years old'), false);
  eq(A.supported('Grew in 2024', 'grew'), false);
});

test('work you paid for is never deleted', () => {
  const S = C.newState(),
    id = C.OPS.add(S, { url: 'rain.test', name: 'Rain' });
  S.use.push({ k: 'verdict', id, in: 1, out: 1, usd: 0.1, at: new Date().toISOString() });
  eq(C.OPS.remove(S, { id }), 'passed');
  eq(S.co[id].stage, 'Passed');
  eq(C.status(S, S.co[id]).g, 'done');
  C.OPS.back(S, { id });
  eq(S.co[id].stage, 'Researching');
  const b = C.OPS.add(S, { url: 'typo.test' });
  eq(C.OPS.remove(S, { id: b }), 'removed');
  ok(!S.co[b]);
  for (const x of [{ built: 'x' }, { recs: [{}] }, { notes: [{}] }, { calls: [{}] }, { draft: {} }])
    ok(C.worth(S, { ...C.newCompany({}), ...x }));
  S.finds = [{ id: 'F1', items: [{ name: 'A' }] }];
  C.OPS.unfind(S, { f: 'F1' });
  eq(S.finds[0].hid, 1);
  C.OPS.unfind(S, { f: 'F1', off: 1 });
  ok(!S.finds[0].hid);
});
test('tokens read as millions, and as companies', () => {
  eq([500, 999, 1000, 1200, 2000, 5000].map(C.tok), ['500K', '999K', '1M', '1.2M', '2M', '5M']);
  const S = C.newState(),
    at = new Date().toISOString();
  eq(C.cos(S, 1), 166);
  eq(C.perCo(S).real, 0);
  S.use = [
    { k: 'verdict', id: 'a', in: 20000, out: 4000, usd: 0.1, at },
    { k: 'profile', id: 'a', in: 10000, out: 1000, cache: 3000, write: 2000, usd: 0.02, at },
    { k: 'ask', id: 'a', in: 9e5, out: 0, usd: 1, at },
  ];
  ok(Math.abs(C.perCo(S).usd - 0.12) < 1e-9);
  eq(C.cos(S, 12), 100);
  const old = {
    ...C.newState(),
    ai: { on: true, model: 'claude-opus-5-5', lite: true, web: true, cap: 500 },
    use: [{ k: 'profile', id: 'a', in: 1, out: 1, usd: 0.13, at }],
  };
  C.renew(old);
  eq([old.ai.model, old.ai.usd, old.ai.cap], ['claude-haiku-5-5', 2, undefined]);
  ok(Math.abs(C.spent(old) - 0.13) < 1e-9, 'what was spent still counts');
  eq(C.perCo(old).real, 0);
  old.ai.model = 'claude-opus-5-5';
  C.renew(old);
  eq(old.ai.model, 'claude-opus-5-5', 'a later choice is kept');
});
test('every look can be read, and the default is Arc Default', () => {
  const L = (h) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    },
    con = (a, b) => {
      const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
  eq(C.shade({}).id, 'corona');
  eq(C.shade({ shade: 'ice' }).id, 'corona');
  eq(C.shade({}).name, 'Arc Default');
  eq(C.shade({ look: 'undertow' }).id, 'undertow');
  eq(C.shade({ look: 'mono' }).name, 'Black And White');
  eq(new Set(C.SHADES.map((x) => x.name)).size, C.SHADES.length);
  for (const x of C.SHADES) {
    for (const f of [x.leaf, x.to || x.leaf]) ok(con(x.ink, f) >= 7, `${x.id} words on fills ${f}`);
    for (const f of [x.pop, x.pto || x.pop]) ok(con('#0e1416', f) >= 7, `${x.id} pop-up fills ${f}`);
    ok(con(x.num, '#1b1f22') >= 4.5, `${x.id} numbers`);
    ok(con(x.dk, '#fbfcfb') >= 4.5, `${x.id} marks`);
  }
});

test('a young company is judged as a young company', () => {
  const S = C.newState();
  S.th.regions = ['Southeast'];
  S.th.rules.push({ t: 'Based in the Southeast', hard: 0 });
  const t = S.th,
    R = { [t.rules[0].t]: yes, [t.rules[1].t]: { r: 'unknown' }, [t.rules[2].t]: { r: 'unknown' }, [t.rules[3].t]: yes };
  const a = (x, stage = 'Seed') => ({
      stage,
      sector: 'Health software',
      region: 'Southeast',
      round: null,
      rules: R,
      areas: { ...areas('unknown'), ...Object.fromEntries(Object.entries(x).map(([k, r]) => [k, { r }])) },
    }),
    says = (x, o = {}) => C.call(co({ a: { ...a(x), ...o } }), t)[0];
  /* as rated for a real company: a sharp problem, insiders, a free pilot, no published revenue */
  const pw = { Team: 'mixed', Market: 'mixed', Problem: 'strong', Traction: 'weak' };
  eq(says(pw), 'Take the call');
  eq(says(pw, { stage: 'Series A' }), 'Keep watching');
  eq(says({ ...pw, Team: 'weak' }), 'Keep watching');
  eq(says({ ...pw, Problem: 'mixed' }), 'Keep watching');
  eq(says({ Team: 'weak', Market: 'mixed', Problem: 'mixed', Traction: 'weak' }), 'Pass for now');
  eq(says({ Market: 'mixed' }), 'Too early to tell');
  /* a preference counts against, a deal breaker decides */
  eq(says({ Team: 'strong', Market: 'mixed', Problem: 'strong' }, { rules: { ...R, [t.rules[2].t]: { r: 'no' } } }), 'Take the call');
  eq(says({ Team: 'strong', Market: 'strong', Problem: 'strong' }, { rules: { ...R, [t.rules[1].t]: { r: 'no' } } }), 'Pass for now');
  /* being outside the region is one fault, not two */
  eq(
    says({ Team: 'strong', Market: 'strong', Problem: 'strong' }, { region: 'West', rules: { ...R, [t.rules[3].t]: { r: 'no' } } }),
    'Keep watching',
  );
});
test('a round is read in millions, however it was written', () => {
  eq([1850000, 2.5, 0, null].map(A.millions), [1.85, 2.5, null, null]);
  const S = C.newState(),
    c = co({ a: { stage: 'Seed', round: 1850000, rules: {}, areas: {} } }),
    r = () => C.fit(c, S.th).find((x) => x[0] === 'Round size');
  eq(r().slice(1, 3), ['$1.85M', true]);
  c.a.round = 9e6;
  eq(r()[2], false);
});

test('saying nothing was found is not a fact', () => {
  for (const v of ['Not stated', 'Titles not listed on the careers page', 'Unknown', 'Not disclosed']) ok(C.blank(v), v);
  for (const v of [
    'No',
    'No, self-funded',
    '$2M, terms not disclosed',
    'Notion, Airtable',
    'Northern Ireland',
    'Nonprofits',
    'None Such Records'.slice(5),
  ])
    ok(!C.blank(v), v);
  eq(
    A.found([{ k: 'Yearly revenue', v: 'Not stated', n: [1] }], A.pieces(['our revenue story']).N, [
      { url: 'x', text: 'our revenue story' },
    ]).ok,
    [],
  );
  const S = C.newState(),
    c = co();
  S.co.a = c;
  P(c, 'Yearly revenue', 'Not stated', 'Website');
  P(c, 'Price', 'Not stated', 'You');
  P(c, 'CEO', 'Ann', 'Website');
  C.sweep(S);
  ok(!c.facts['Yearly revenue']);
  ok(c.facts.Price);
  ok(c.facts.CEO);
});

test('only a plain fact settles it', () => {
  const t = { ...C.newState().th, stages: ['Pre-seed', 'Seed'] },
    is = (o, th = t) => {
      const c = co();
      for (const [k, v] of Object.entries(o)) for (const y of [].concat(v)) c.facts[k] = [...(c.facts[k] || []), { v: y, s: [], at: '' }];
      return !!C.settled(c, th);
    };
  for (const o of [
    { 'Last round': 'Series B, $29M, September 2025' },
    { 'Last round': 'Series C extension, $10M' },
    { 'Raised so far': '$91M total' },
    { 'Raised so far': 'Over $50M, Series B' },
    { Ownership: 'Acquired by Oracle in 2025' },
    { Ownership: '62.5% stake acquired by Allwyn' },
    { Ownership: 'Publicly traded on Nasdaq' },
  ])
    ok(is(o), JSON.stringify(o));
  for (const o of [
    {},
    { 'Last round': 'Seed, $3M' },
    { 'Last round': 'Series A, $12M' },
    { 'Last round': 'Seed, ahead of a planned Series B' },
    { 'Raised so far': '$4.1M over 3 rounds' },
    { 'Raised so far': '50 investors' },
    { 'Raised so far': '$60M', 'Last round': 'Seed, $3M' },
    { 'Last round': ['Series B, $20M', 'Seed, $2M'] },
    { Ownership: 'Founder-owned' },
    { Ownership: 'Founder-owned, acquired two rivals' },
    { Ownership: 'Venture-backed' },
    { Ownership: 'Public benefit corporation, founder-owned' },
    { Ownership: 'Privately held' },
    { Investors: 'Series B Capital' },
  ])
    ok(!is(o), JSON.stringify(o));
  ok(!is({ 'Last round': 'Series B, $29M' }, { ...t, stages: ['Seed', C.LATER] }));
  ok(!is({ 'Last round': 'Series B, $29M' }, { ...t, stages: [] }));
});

test('a long website is trimmed to the lines that state facts, in order', () => {
  const pad = (i) => `Our story continues here with nothing much to say in line ${i}, only pleasant words.`,
    home = Array.from({ length: 300 }, (_, i) => pad(i)).join('\n'),
    T = [home, 'Meet the team\n' + pad(1) + '\nAna Ruiz, co-founder and CEO\nWe raised $4M in seed funding.'];
  const out = A.core(T, 14000),
    n = out.join('').length;
  ok(n <= 14300 && n > 10000, 'size ' + n);
  ok(out[0].startsWith(pad(0)), 'the opening stays');
  ok(/Ana Ruiz, co-founder and CEO\nWe raised \$4M/.test(out[1]), 'facts stay in order');
  eq(A.core(['a\nb', 'c'], 14000).join('|'), 'a\nb|c');
});
test('AI visibility counts a company once an answer, and never as its own rival', () => {
  const v = C.visibility({
    name: 'Acme',
    url: 'acme.test',
    vis: {
      asked: [
        { q: 'a', named: ['Acme, Inc.', 'Acme Studio', 'Zed'] },
        { q: 'b', named: ['Zed', 'zed inc', 'Bolt'] },
        { q: 'c', named: ['acme.test'] },
      ],
    },
  });
  eq(
    [v.hit, v.of, v.rivals.map((r) => [r.n, r.x])],
    [
      2,
      3,
      [
        ['Zed', 2],
        ['Bolt', 1],
      ],
    ],
  );
  eq(C.visibility({ name: 'Acme', url: '' }), null);
  eq(
    [
      ['Rainforest Pay', 'Rainforest'],
      ['Phaidra', 'Phaidra AI'],
      ['Clear Health', 'Clear'],
      ['Volume', 'Volume Booster'],
    ].map(([name, n]) => C.isNamed({ name, url: '' }, n)),
    [true, true, false, false],
  );
});
