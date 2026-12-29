/* Sourcing: new raises from SEC filings, finding look-alikes, signals, first-call questions.
   node test/extension_sourcing_test.mjs */
import { open } from './browser.mjs';
import { calls, looked, set } from './mock_world.mjs';
const SH = process.env.SHOTS || '';
let n = 0;
const fails = [],
  ok = (v, t) => {
    n++;
    if (!v) {
      fails.push(t);
      console.log('  FAIL', t);
    }
  };
const part = async (t, f) => {
  try {
    await f();
    console.log('done', t);
  } catch (e) {
    n++;
    fails.push(`${t}: ${e.message.split('\n')[0]}`);
    console.log('  BROKE', t, e.message.split('\n').slice(0, 3).join(' | '));
  }
};
const until = async (f, t = 9000) => {
  const s = Date.now();
  for (;;) {
    const v = await Promise.resolve()
      .then(f)
      .catch(() => 0);
    if (v) return v;
    if (Date.now() - s > t) return 0;
    await new Promise((r) => setTimeout(r, 80));
  }
};
const shot = (p, name) => SH && p.waitForTimeout(700).then(() => p.screenshot({ path: `${SH}/${name}.png` }));
const b = await open({}),
  { ctx, press, frame, state, url, errs } = b,
  txt = (f) => f.innerText('body'),
  has = (f, s) => until(async () => (await txt(f)).includes(s)),
  co = async (n) => Object.values((await state()).co).find((c) => c.name === n);
const site = await ctx.newPage();
await site.goto(url('site.html'));
const S = (op, args) => site.evaluate(([op, args]) => chrome.runtime.sendMessage({ op, args }), [op, args]);
await S('connect', { key: 'sk-ant-good' });

await part('new raises', async () => {
  await site.goto(url('site.html#find'));
  ok(await has(site, 'new private raises fit your thesis'), 'discover page opens on new raises');
  const head = await site.textContent('.rh h2'),
    fit = +head.replace(/[^\d]/g, '').slice(0, 6);
  ok(fit > 10, 'raises that fit the sample thesis: ' + fit);
  ok((await site.$$eval('.lead', (L) => L.length)) === Math.min(40, fit), 'shows up to 40 at a time');
  ok(await site.$$eval('.lead', (L) => L.every((l) => l.querySelector('a[href^="https://"]'))), 'every company shown has a website');
  await shot(site, 'p1-raises');
  const name = await site.textContent('.lead .lb b');
  await site.click('.lead [data-a=addraise]');
  const c = await until(() => co(name));
  ok(c, 'added to the pool: ' + name);
  ok(c?.lists?.[0] === 'New raises', 'put on the New raises list');
  ok(c?.facts['Latest filing']?.[0].s[0].src === 'SEC filing', 'every fact sourced to the filing');
  ok(c?.facts['Based in']?.length, 'place from the filing');
  ok(await until(async () => (await site.textContent('.lead')).includes('Open')), 'row now opens the company');
  await site.click('[data-a=rall][data-k="2"]');
  await site.fill('[data-rq]', 'treseder');
  ok(await has(site, 'Treseder'), 'search finds a raise outside the thesis');
  await site.fill('[data-rq]', '');
  await site.click('[data-a=rall]:not([data-k])');
});

await part('find similar', async () => {
  const r = await S('add', { url: 'ostrelle.test', name: 'Ostrelle', line: 'Production planning for small bakeries' });
  const id = r.r;
  await S('ai', { set: { web: true } });
  await site.goto(url(`site.html#co/${id}/profile`));
  await until(() => site.$('[data-a=similar]'));
  await site.click('[data-a=similar]');
  ok(await until(async () => (await state()).finds?.some((f) => f.kind === 'similar')), 'look-alikes land in Discover');
  const f = (await state()).finds.find((f) => f.kind === 'similar'),
    N = f.items.map((y) => y.name);
  ok(N.includes('Loafly'), 'one named in a real result is kept');
  ok(!N.includes('Ghost Bakery Tools'), 'one no result names is dropped');
  ok(!N.includes('Doughbot'), 'one from a page never searched is dropped');
  ok(!N.includes('Ostrelle'), 'the company itself is left out');
  ok(looked.length > 0 && !calls.at(-1).tools, 'searches in code, then asks Claude once');
  await site.goto(url('site.html#find/lists'));
  ok(await has(site, 'From Like Ostrelle'), 'look-alikes shown');
  ok(!/Screen a list/i.test(await txt(site)), 'no list screening');
  await shot(site, 'p2-lists');
  {
    const n = looked.length;
    set.fire = 429;
    await site.evaluate(() => chrome.runtime.sendMessage({ op: 'similar', args: { seeds: [{ n: 'Crumbly', line: 'Bakery software' }] } }));
    ok(
      await until(async () => looked.length > n && calls.at(-1).tools?.[0]?.max_uses === 2),
      'when the allowance runs out Claude searches, twice at most',
    );
    await until(async () => !Object.keys((await state()).jobs).length);
    set.fire = 0;
    ok(/refused/.test((await S('fire', { key: 'fc-bad' })).e || ''), 'a wrong Firecrawl key is refused');
    await S('fire', { key: 'fc-good' });
    ok((await state()).ai.fire, 'your own key connects');
    const m = looked.length,
      was = Object.values((await state()).days)[0];
    await S('similar', { seeds: [{ n: 'Crumbly', line: 'Bakery software' }] });
    ok(await until(() => looked.length > m && /fc-good/.test(looked.at(-1).key)), 'and is used right away');
    ok(await until(async () => (await state()).use.some((u) => u.model === 'search' && u.usd > 0)), 'its cost is counted');
    ok(!JSON.stringify(await state()).includes('fc-good'), 'the key is never kept with your pool');
    await until(async () => !Object.keys((await state()).jobs).length);
    ok(/refused/.test((await S('fire', { key: 'par-wrong' })).e || ''), 'a wrong Parallel key is refused');
    await S('fire', { key: 'par-good' });
    ok((await state()).ai.fire === 'Parallel', 'a Parallel key is recognised');
    const k = looked.length;
    await S('similar', { seeds: [{ n: 'Crumbly', line: 'Bakery software' }] });
    ok(await until(() => looked.length > k && looked.at(-1).par), 'and takes over the searches');
    ok(
      await until(
        async () =>
          (await state()).use[0].model !== 'search' && Math.abs((await state()).use.find((u) => u.model === 'search').usd - 0.001) < 1e-9,
      ),
      'at a tenth of a cent',
    );
    await until(async () => !Object.keys((await state()).jobs).length);
  }
  {
    set.simfit = 'no';
    for (const x of (await state()).finds) await S('unfind', { f: x.id });
    const idle = () => until(async () => !Object.keys((await state()).jobs).length);
    await site.goto(url(`site.html#co/${id}/profile`));
    await site.click('[data-a=similar]');
    await until(async () => (await state()).finds[0].of === id);
    await idle();
    ok((await has(site, 'Outside Your Thesis')) && (await has(site, 'Loafly')), 'a similar company outside your thesis is still shown');
    await shot(site, 'p2-outside');
    const p = await ctx.newPage();
    await p.goto('http://ostrelle.test/');
    await press(p);
    const f = await frame(p);
    await until(() => f.$('[data-a=menu]'));
    await f.click('[data-a=menu]');
    await f.click('[data-a=similar]');
    ok(await until(() => f.$('.sim')), 'the pop-up shows them where you asked');
    await idle();
    ok((await f.innerText('.ps.o')).includes('Loafly'), 'by name');
    await shot(p, 'p2-popup');
    await f.click('[data-a=addlead]');
    ok(await until(async () => (await co('Loafly'))?.saved), 'and adds one to your pool');
    ok(await until(() => f.$('.sim [data-a=go]')), 'then offers to open it');
    await f.click('[data-a=menu]');
    await f.click('[data-a=similar]');
    ok(await has(f, 'No new similar companies found'), 'says so when there are none');
    await idle();
    await shot(p, 'p2-none');
    await site.goto(url('site.html#pool'));
    await site.goto(url(`site.html#co/${id}/profile`));
    await site.click('[data-a=similar]');
    ok(await has(site, 'No new similar companies found'), 'in the full app too');
    await idle();
    set.fail = 401;
    await f.click('[data-a=menu]');
    await f.click('[data-a=similar]');
    ok(await has(f, 'refused the key'), 'and says why when it fails');
    await shot(p, 'p2-fail');
    set.fail = 0;
    await idle();
    await p.close();
    set.simfit = '';
  }
});

await part('signals', async () => {
  const r = await S('add', {
    name: 'Accufix Holdings',
    facts: [
      { k: 'Latest filing', v: '$50K sold, filed Jan 1, 2020', src: 'SEC filing' },
      { k: 'Based in', v: 'West Haven, CT', src: 'SEC filing' },
    ],
  });
  ok((await S('watch')).r === 1, 'a newer filing is found');
  const c = (await state()).co[r.r];
  ok(c.sig?.t.includes('New SEC filing'), 'flagged as a signal');
  ok(c.changes[0]?.k === 'Latest filing', 'the change is kept');
  ok((await S('watch')).r === 0, 'found once, not again');
  await site.goto(url('site.html#pool/overview'));
  ok(await has(site, 'New signals'), 'pool shows signals');
  await shot(site, 'p4-pool');
  await site.click(`.nd [data-id="${r.r}"]`).catch(() => site.click(`[data-a=go][data-id="${r.r}"]`));
  ok(await until(async () => !(await state()).co[r.r].sig), 'opening it clears the signal');
});

await part('first-call questions and private check', async () => {
  const c = await co('Ostrelle');
  for (const [k, v] of [
    ['Customers', '42 bakeries'],
    ['CEO', 'Ines Dufort'],
    ['Price', '$99 a month'],
    ['Buyers', 'Small bakeries'],
  ])
    await S('fact', { id: c.id, k, v });
  await S('note', { id: c.id, t: 'Met the founder at demo day' });
  await S('verdict', { id: c.id });
  const x = await until(async () => (await co('Ostrelle')).recs[0]);
  ok(x?.ask?.length === 3, 'three questions for the first call');
  ok((await co('Ostrelle')).a.owner === 'Venture-backed', 'ownership judged');
  await site.goto(url(`site.html#co/${c.id}/verdict`));
  ok(await has(site, 'Ask In The First Call'), 'questions shown');
  ok(await has(site, 'Private company'), 'private check shown');
  await shot(site, 'p5-verdict');
  await site.goto(url(`site.html#co/${c.id}/profile`));
  ok(await has(site, 'Last touch: Note'), 'last touch shown');
  await shot(site, 'p6-profile');
});

await part('paid work is never deleted', async () => {
  const c = await co('Ostrelle'),
    recs = c.recs.length;
  await site.goto(url(`site.html#co/${c.id}/profile`));
  await until(() => site.$('[data-a=remove]'));
  ok((await site.textContent('[data-a=remove]')) === 'Pass', 'button says Pass');
  await site.click('[data-a=remove]');
  const x = await until(async () => {
    const y = await co('Ostrelle');
    return y?.stage === 'Passed' && y;
  });
  ok(x, 'kept and moved to Passed');
  ok(recs && x?.recs.length === recs, 'recommendation kept');
  await site.goto(url('site.html#pool/overview'));
  ok(await has(site, 'You passed'), 'pool lists it as passed');
  await shot(site, 'p7-passed');
  await site.goto(url(`site.html#co/${c.id}/profile`));
  await until(() => site.$('[data-a=back]'));
  ok(!(await txt(site)).includes('Draft Outreach'), 'no outreach offered on a passed company');
  await shot(site, 'p8-passed-company');
  await site.click('[data-a=back]');
  ok(await until(async () => (await co('Ostrelle')).stage !== 'Passed'), 'brought back');
});

await part('logos', async () => {
  const id = (await S('add', { url: 'palelogo.test', name: 'Palelogo', icon: 'http://palelogo.test/icon.svg' })).r,
    p = await ctx.newPage();
  await p.goto('http://palelogo.test/');
  await press(p);
  const f = await frame(p);
  ok(await until(() => f.$('.tile img.pale')), 'a white logo gets a dark tile in the pop-up');
  ok(
    await until(async () => (await state()).co[id].icon.startsWith('data:image/svg')),
    'the logo itself is saved, on a company added before',
  );
  await shot(p, 'p11-pale');
  await p.close();
  const q = await ctx.newPage();
  await q.goto('http://ostrelle.test/');
  await press(q);
  const g = await frame(q);
  await until(() => g.$('.tile img'));
  await q.waitForTimeout(500);
  ok(!(await g.$('.tile img.pale')), 'a dark logo keeps the white tile');
  await q.close();
  await site.goto(url('site.html#pool/table'));
  ok(await until(() => site.$('.pale')), 'and in the full app');
  await shot(site, 'p12-pale-pool');
  ok(
    Object.values((await state()).co).some((c) => c.lists?.[0] === 'New raises' && !c.icon),
    'a company added from Discover starts without a logo, since none are shipped',
  );
});

await part('looks hard at a quiet company', async () => {
  await S('ai', { set: { web: true } });
  const p = await ctx.newPage();
  await p.goto('http://palelogo.test/');
  await press(p);
  const f = await frame(p),
    n = calls.length;
  await until(() => f.$('text=Screen This Company'));
  await f.click('text=Screen This Company');
  const c = await until(async () => {
    const c = (await co('Ostrelle')) && Object.values((await state()).co).find((c) => c.url === 'palelogo.test');
    return c?.built && c;
  }, 20000);
  ok(c, 'profile built');
  ok(
    c?.read.some((u) => u.endsWith('/careers')),
    'opens a careers page nobody links to',
  );
  ok(
    c?.read.some((u) => u.endsWith('/blog/launch')),
    'opens the newest post',
  );
  ok(c?.tried.length, 'keeps what it searched');
  ok(await has(f, 'web search'), 'says what it read and searched');
  ok(!/Not found|Not known/.test(await txt(f)), 'no Not found beside found facts');
  ok(await f.$('.adds [data-k="Last round"]'), 'missing facts can still be added');
  await f.click('[data-a=sec][data-k=Team]');
  ok((await txt(f)).includes('Nothing found'), 'an empty section says so once');
  await f.click('[data-a=sec][data-k=Funding]');
  ok(await has(f, 'Look Again'), 'offers another look');
  await shot(p, 'p13-quiet');
  {
    const reads = () => calls.filter((x) => /company profiles/.test(JSON.stringify(x.system))).length,
      m = reads(),
      w = looked.length,
      was = c.built;
    await f.click('text=Look Again');
    ok(await until(async () => (await state()).co[c.id].built !== was && !(await state()).jobs[c.id], 20000), 'looks again');
    ok(reads() === m, 'a website that has not changed is not paid for twice');
    ok(looked.length > w, 'but the web is searched again');
  }
  await site.goto(url(`site.html#co/${c.id}/profile`));
  await shot(site, 'p14-quiet-site');
  await p.close();
});

await part('a refused format', async () => {
  const r = await S('add', { url: 'podium.test', name: 'Podium' }),
    idle = () => until(async () => !Object.keys((await state()).jobs).length),
    pages = [
      {
        url: 'http://podium.test/',
        title: 'Podium',
        text: 'Podium helps local shops answer customers by text message. We are based in Lehi, Utah. Shops use it to collect reviews, take payments and answer questions from the people who walk in every day. It takes a few minutes to set up and works on any phone the shop already has.',
      },
    ],
    got = { pages, info: {}, ext: [] },
    c = async () => (await state()).co[r.r];
  set.odd = 1;
  await S('build', { id: r.r, got });
  await idle();
  ok(/could not finish this: .*something odd/.test((await c()).err?.t || ''), 'an unknown error gives its reason');
  set.odd = 0;
  set.noformat = 1;
  const n = calls.length;
  await S('build', { id: r.r, got });
  await idle();
  const d = await c(),
    last = calls.slice(n);
  set.noformat = 0;
  ok(!d.err && d.facts['Based in']?.length, 'the screening still finishes when the format is refused');
  ok(
    last.some((x) => !x.output_config.format && /JSON schema/.test(x.system.at(-1).text)),
    'by asking for it in words',
  );
});

await part('stops once one fact settles it', async () => {
  await S('ai', { set: { web: true } });
  const p = await ctx.newPage();
  await p.goto('http://bigco.test/');
  await press(p);
  const f = await frame(p),
    n = calls.length,
    w = looked.length;
  await until(() => f.$('text=Screen This Company'));
  await f.click('text=Screen This Company');
  const c = await until(async () => {
    const c = Object.values((await state()).co).find((c) => c.url === 'bigco.test');
    return c?.recs.length && !(await state()).jobs[c.id] && c;
  }, 20000);
  ok(c, 'it still gets an answer');
  ok(c?.recs[0].said === 'Pass for now', 'the answer is pass');
  ok(calls.length === n + 1, 'one request to Claude, not three: ' + (calls.length - n));
  ok(looked.length === w, 'and no web search');
  ok(await has(f, 'It has raised a Series B, past the stages you back'), 'says why');
  await f.click('[role=tab]:has-text("Thesis Fit")');
  ok(await until(() => f.$('[data-a=deeper]')), 'offers to look deeper');
  ok(!/How Each Area Rates|thesis rules/.test(await txt(f)), 'shows no empty ratings');
  await shot(p, 'p20-stop');
  await site.goto(url(`site.html#co/${c.id}/verdict`));
  await until(() => site.$('[data-a=deeper]'));
  await shot(site, 'p21-stop-site');
  await site.click('[data-a=deeper]');
  const d = await until(async () => {
    const S = await state(),
      d = S.co[c.id];
    return !S.jobs[c.id] && !d.recs[0].stop && d;
  }, 20000);
  ok(d, 'looking deeper gets the full recommendation');
  ok(d?.recs.length === 1, 'which takes its place');
  ok(looked.length > w, 'after a web search');
  ok(
    calls.filter((x) => /company profiles/.test(JSON.stringify(x.system)) && /Bigco/.test(JSON.stringify(x.messages))).length === 1,
    'without reading the website again',
  );
  await p.close();
});

const bad = errs.filter((x) => /extension/.test(x) && !/Access to image at .* blocked by CORS|Failed to load resource/.test(x));
ok(!bad.length, 'no script errors: ' + bad.slice(0, 2).join(' | '));
console.log(`\n${n - fails.length} of ${n} passed`);
fails.forEach((f) => console.log(' -', f));
await b.close();
process.exit(fails.length ? 1 : 0);
