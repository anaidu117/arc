/* How the pool is organized, without a browser. node --test test/extension_org.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../extension/core.js';
import * as O from '../extension/org.js';
const S = C.newState(),
  eq = assert.deepEqual,
  mk = (name, facts = {}, o = {}) => {
    const id = C.OPS.add(S, { name, ...o });
    for (const [k, v] of Object.entries(facts)) C.put(S.co[id], k, v, { src: 'Website' });
    return S.co[id];
  };
const clinic = mk(
  'Oakdesk',
  {
    Sector: 'Healthcare software',
    'Based in': 'Raleigh, North Carolina',
    'Raising now': 'Yes, $3M at $12M pre-money',
    'Last round': 'Seed, $1.5M',
  },
  { line: 'Front desk software for clinics', list: 'Spring Demo Day' },
);
const pay = mk('Tallybank', { Sector: 'Payments', 'Based in': 'San Francisco, from job posts' }),
  blank = mk('Quiet'),
  bio = mk('Cellworks', { Sector: 'Biotechnology', 'Based in': 'London, UK' });
test('sector, region and round come from facts, and nothing known stays blank', () => {
  eq(
    [clinic, pay, blank, bio].map((c) => O.sector(S, c)),
    ['Health software', 'Fintech', '', 'Health'],
  );
  eq([clinic, pay, blank, bio].map(O.region), ['Southeast', 'West', '', 'Other places']);
  eq([clinic, pay].map(O.round), ['Seed', '']);
  eq(O.raise(clinic), '$3M');
  eq(O.amount(clinic), 3e6);
  const R = (v) => O.region({ facts: { 'Based in': [{ v }] } });
  eq(['Little Rock, Arkansas', 'Washington, DC', 'New York, NY', 'Charleston, West Virginia', 'Austin', 'Vancouver, BC'].map(R), [
    'Southeast',
    'Northeast',
    'Northeast',
    'Southeast',
    'Southwest',
    'Other places',
  ]);
});
test('a folder fills itself, and your own changes win over its rule', () => {
  const f = C.OPS.folder(S, { name: 'Clinics', rule: { sector: 'Health software', region: 'Southeast' } }),
    F = () => S.folders.find((x) => x.id === f),
    has = (c) => O.inside(S, F(), c);
  eq([clinic, pay, blank].map(has), [true, false, false]);
  C.OPS.infold(S, { id: pay.id, f, on: true });
  C.OPS.infold(S, { id: clinic.id, f, on: false });
  eq([clinic, pay].map(has), [false, true]);
  C.OPS.infold(S, { id: clinic.id, f, on: true });
  eq(has(clinic), true);
  assert.throws(() => C.OPS.folder(S, { name: 'clinics' }), /already have/);
  assert.throws(() => C.OPS.folder(S, { name: ' ' }), /name/);
  eq(C.OPS.folder(S, { f, name: 'Clinics', rule: { words: 'clinic, dental' } }), f);
  eq(O.match(S, F().rule, clinic), true);
  eq(O.match(S, F().rule, blank), false);
  eq(O.match(S, { words: 'linic' }, clinic), false);
  eq(O.match(S, {}, clinic), false);
  const n = Object.keys(S.co).length;
  C.OPS.unfolder(S, { f });
  eq(Object.keys(S.co).length, n);
  eq([clinic.fold, clinic.nofold], [[], []]);
  eq(S.folders, []);
});
test('older saved data without folders still works', () => {
  const o = C.newState();
  delete o.folders;
  delete o.views;
  const c = o.co[C.OPS.add(o, { name: 'Old' })];
  eq(O.foldersOf(o, c), []);
  C.OPS.folder(o, { name: 'New' });
  C.OPS.view(o, { name: 'V', by: 'Stage', f: {} });
  eq([o.folders.length, o.views.length], [1, 1]);
});
test('groups, filters and order', () => {
  const L = Object.values(S.co);
  eq(O.group(S, L, 'Sector').at(-1)[0], 'No sector yet');
  for (const by of O.BY)
    eq(
      O.group(S, L, by).reduce((n, g) => n + g[1].length, 0),
      L.length,
    );
  eq(
    O.filter(S, L, { is: 'raising' }).map((c) => c.name),
    ['Oakdesk'],
  );
  eq(O.filter(S, L, { source: 'Spring Demo Day' }).length, 1);
  eq(
    O.filter(S, L, { sector: 'Fintech', region: 'West' }).map((c) => c.name),
    ['Tallybank'],
  );
  eq(O.order(S, L, ['name', 1])[0].name, 'Cellworks');
  eq(O.order(S, L, ['raising', -1])[0].name, 'Oakdesk');
  C.OPS.stage(S, { id: clinic.id, v: 'Passed' });
  eq(O.filter(S, L, { is: 'again' }).length, 1);
  eq(O.filter(S, L, { is: 'raising' }).length, 0);
});

test('tidy up suggests folders only for companies without one', () => {
  const S = C.newState(),
    add = (name, sector, place, list) => {
      const c = S.co[C.OPS.add(S, { name, list })];
      if (sector) C.put(c, 'Sector', sector, { src: 'Website' });
      if (place) C.put(c, 'Based in', place, { src: 'Website' });
      return c;
    };
  add('A', 'Payments', 'Chicago, IL', 'demo day');
  add('B', 'Payments', 'Chicago, IL', 'demo day');
  add('C', 'Climate software', 'Austin, TX', 'demo day');
  add('D', 'Climate software', 'Dallas, TX');
  add('E');
  const L = () => Object.values(S.co);
  let t = O.tidy(S, L());
  eq(t.n, 5);
  eq(
    t.ideas.map((i) => [i.name, i.ids.length]).find((x) => x[0] === 'Demo Day'),
    ['Demo Day', 3],
  );
  assert.ok(t.ideas.filter((i) => i.on).length < t.ideas.length, 'overlaps start unticked');
  C.OPS.foldersAdd(S, {
    L: [
      { name: 'Demo Day', rule: { source: 'demo day' } },
      { name: 'Climate', rule: {} },
    ],
  });
  t = O.tidy(S, L());
  eq(t.n, 2);
  eq(t.ideas, []);
  assert.throws(() => C.OPS.foldersAdd(S, { L: [{ name: 'climate', rule: {} }] }), /already have/);
});
test('a new company is sorted by rule, and undo sticks', () => {
  const S = C.newState(),
    f = C.OPS.folder(S, { name: 'Clinics', rule: { sector: 'Health software', region: 'Southeast' } }),
    g = C.OPS.folder(S, { name: 'Ideas' }),
    w = C.OPS.folder(S, { name: 'West', rule: { region: 'West' } }),
    c = S.co[C.OPS.add(S, { name: 'Oak' })];
  eq(O.sorted(S, c), null);
  eq(
    O.topics(S, c).map((x) => x.id),
    [g],
  );
  C.put(c, 'Sector', 'Health software', { src: 'Website' });
  C.put(c, 'Based in', 'Raleigh, NC', { src: 'Website' });
  eq(O.sorted(S, c), { f: [f], why: 'Health software, based in the Southeast' });
  eq(O.sorted(S, c, [f]), null);
  c.sorted = O.sorted(S, c);
  C.OPS.unsort(S, { id: c.id });
  eq(O.foldersOf(S, c), []);
  eq(c.sorted, undefined);
  eq(O.sorted(S, c), null);
  C.OPS.infold(S, { id: c.id, f, on: true });
  eq(O.foldersOf(S, c).length, 1);
  c.sorted = { f: [f], why: '', at: '' };
  C.OPS.unfolder(S, { f });
  eq(c.sorted, undefined);
  eq(c.fold, []);
});
test('the signature leaves out what is blank, and old placeholders are filled', () => {
  eq(C.sign({}), '');
  eq(C.sign({ name: 'Sam' }), 'Sam');
  eq(C.sign({ name: 'Sam', firm: 'Oak Capital', email: 's@oak.test' }), 'Sam\nOak Capital\ns@oak.test');
  const S = C.newState();
  eq(C.signed(S, 'Hi\n[Your name], your firm'), 'Hi\n[Your name], your firm');
  C.OPS.who(S, { set: { name: ' Sam$& ', role: 'Partner', nope: 1 } });
  eq(S.who.nope, undefined);
  eq(C.signed(S, 'Hi\n[Your name], your firm'), 'Hi\nSam$&\nPartner');
});
test('record and taste count real calls, and say nothing until there are enough', () => {
  const S = C.newState();
  S.th.regions = ['Southeast'];
  const L = () => Object.values(S.co),
    add = (n, sector, place, v, a = {}) => {
      const c = S.co[C.OPS.add(S, { name: n })];
      C.put(c, 'Sector', sector, { src: 'Website' });
      C.put(c, 'Based in', place, { src: 'Website' });
      if (Object.keys(a).length) c.a = { rules: {}, areas: {}, ...a };
      if (v) C.OPS.call(S, { id: c.id, v });
      return c;
    };
  eq(O.record(S, L()).n, 0);
  eq(O.taste(S, L()).lean, []);
  for (let i = 0; i < 4; i++) add('Y' + i, 'Payments', 'Chicago, IL', 'Meet');
  eq(O.taste(S, L()).lean, []);
  eq(O.taste(S, L()).gap, null);
  add('Y4', 'Payments', 'Chicago, IL', 'Meet');
  for (let i = 0; i < 5; i++) add('N' + i, 'Consumer', 'Chicago, IL', 'Pass', { sector: 'Consumer', region: 'Midwest' });
  add('Q', 'Payments', 'Chicago, IL');
  const r = O.record(S, L()),
    t = O.taste(S, L());
  eq([r.n, r.met, r.agree], [10, 5, null]);
  eq(
    r.by.map((x) => [x.name, x.yes, x.n]),
    [
      ['Fintech', 5, 5],
      ['Consumer', 0, 5],
    ],
  );
  eq(r.last.length, 5);
  eq(
    t.lean.map((x) => [x.name, x.n, x.of, x.in]),
    [['Fintech', 5, 5, true]],
  );
  eq([t.gap.k, t.gap.n, t.gap.of], ['regions', 5, 5]);
  eq(t.pass, [
    { name: 'Outside your sectors', n: 5 },
    { name: 'Outside your regions', n: 5 },
  ]);
  S.th.sectors = [];
  S.th.regions = [];
  const u = O.taste(S, L());
  eq(u.lean[0].in, true);
  eq(u.gap, null);
});
