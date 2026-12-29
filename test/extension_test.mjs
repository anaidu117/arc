/* Uses the real extension in a separate test browser, against a stand-in Claude and made-up websites.
   node test/extension_test.mjs */
import fs from 'node:fs';
import { open } from './browser.mjs';
import { set, calls, bad, pdf } from './mock_world.mjs';
const SH = process.env.SHOTS || '';
let n = 0,
  fails = [];
const ok = (v, t) => {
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
    console.log('  BROKE', t, e.message.split('\n').slice(0, 4).join(' | '));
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
  { ctx, press, frame, state, url, errs } = b;
const txt = (f) => f.innerText('body'),
  has = (f, s) => until(async () => (await txt(f)).includes(s)),
  co = async (n) => Object.values((await state()).co).find((c) => c.name === n),
  idle = () => until(async () => !Object.keys((await state()).jobs).length, 15000);
ctx.setDefaultTimeout(6000);
let p, f, site;
await part('opens on a company page, nothing runs', async () => {
  p = await ctx.newPage();
  await p.goto('http://ostrelle.test/');
  await press(p);
  f = await frame(p);
  ok(f, 'pop-up opens');
  ok(await has(f, 'Ostrelle'), 'names the company');
  ok(await has(f, 'Connect AI'), 'asks for Claude');
  ok(calls.length === 0, 'no Claude calls');
  ok(Object.keys((await state()).co).length === 0, 'nothing saved by looking');
  ok(!(await p.evaluate(() => document.getElementById('arc-host').shadowRoot)), 'page cannot look inside');
  await shot(p, '01-open');
});
await part('connect', async () => {
  const [s] = await Promise.all([ctx.waitForEvent('page'), f.click('text=Connect AI')]);
  site = s;
  await s.waitForSelector('[name=key]');
  await shot(s, '02-connect');
  await s.fill('[name=key]', 'hello');
  await s.click('button:text-is("Connect")');
  ok(await has(s, 'starts with sk-ant-'), 'wrong shape refused');
  await s.fill('[name=key]', 'sk-ant-bad');
  await s.click('button:text-is("Connect")');
  ok(await has(s, 'Claude refused the key'), 'bad key refused');
  ok(!(await state()).ai.on, 'still off');
  await s.fill('[name=key]', 'sk-ant-good-1');
  await s.click('button:text-is("Connect")');
  ok(await has(s, 'Connected with your own key'), 'good key accepted');
  ok(!(await s.content()).includes('sk-ant-good'), 'key is not shown again');
  ok(!JSON.stringify(await state()).includes('sk-ant'), 'key is not in the saved data');
  ok(await has(f, 'Screen This Company'), 'pop-up notices');
});
await part('build a profile', async () => {
  set.slow = 500;
  await p.bringToFront();
  await f.click('text=Screen This Company');
  ok(await has(f, 'Finding the facts'), 'shows progress');
  await shot(p, '03-working');
  await idle();
  set.slow = 0;
  ok(await has(f, 'Overview'), 'profile shows');
  const c = await co('Ostrelle');
  ok(c.saved && c.built, 'saved');
  ok(c.facts.Customers.length === 1 && c.facts.Customers[0].v === '42 bakeries', 'made-up 420 dropped');
  ok(!c.facts['Business model'], 'quote not on the page dropped');
  ok(c.facts.Customers[0].s[0].q && c.facts.Customers[0].s[0].url.includes('ostrelle.test'), 'fact keeps its quote and page');
  ok(c.facts['Yearly revenue'][0].s[0].src === 'Web, news.test', 'web fact has its source');
  ok(!c.facts.Growth, 'web fact with an invented link dropped');
  ok(/\/team$/.test(c.facts.CEO[0].s[0].url), 'CEO came from the team page');
  ok(
    c.ext.some((x) => /linkedin.com\/company/.test(x)),
    'LinkedIn link kept',
  );
  const u = JSON.stringify(calls[0].messages);
  ok(!/hidden words|var secret/.test(u), 'hidden text and scripts not sent');
  ok(!/\/login/.test(u.replace(/Log in/g, '')), 'login page not read');
  ok(calls[0].model === 'claude-haiku-5-5', 'lookups use the light model');
  await shot(p, '04-profile');
});
await part('facts in the pop-up', async () => {
  await f.click('.ph:has-text("Traction")');
  await f.click('.fr:has-text("Customers")');
  ok(await has(f, '42 bakeries already plan with us'), 'shows the quote behind a fact');
  await f.fill('.ff input', '50 bakeries');
  await f.click('.ff .btn:text-is("Add")');
  ok(await has(f, 'Sources disagree'), 'disagreement shown');
  await shot(p, '05-disagree');
  await f.click('text=Use This >> nth=0');
  ok(await until(async () => (await co('Ostrelle')).facts.Customers.length === 1), 'settled');
  await f.click('text=Undo');
  ok(await until(async () => (await co('Ostrelle')).facts.Customers.length === 2), 'undo works');
  await f.click('text=Use This >> nth=0');
  await until(async () => (await co('Ostrelle')).facts.Customers.length === 1);
  await f.click('.ph:has-text("Company")');
  await f.click('[data-a=edit][data-k="Team size"]');
  await f.fill('.ff input', '5 people');
  await f.press('.ff input', 'Enter');
  ok(
    await until(async () => (await co('Ostrelle')).facts['Team size']?.[0].s[0].src === 'You, from ostrelle.test'),
    'own fact says where from',
  );
});
await part('notes and highlights', async () => {
  await f.fill('.cap [name=t]', 'Met Ines at a bakery fair');
  await f.press('.cap [name=t]', 'Enter');
  ok(await until(async () => (await co('Ostrelle')).notes.length === 1), 'note saved');
  await f.fill('.cap [name=t]', 'crunchbase.com/organization/ostrelle');
  await f.press('.cap [name=t]', 'Enter');
  ok(await until(async () => (await co('Ostrelle')).notes[0].kind === 'link'), 'link recognised');
  await f.fill('.cap [name=t]', 'half typed');
  await b.sw().evaluate(() =>
    chrome.storage.local.get('S').then(({ S }) => {
      S.th.hist[0][1] = 'poke';
      return chrome.storage.local.set({ S });
    }),
  );
  await p.waitForTimeout(300);
  ok((await f.inputValue('.cap [name=t]')) === 'half typed', 'half-typed text survives an update');
  await f.fill('.cap [name=t]', '');
  const q = await ctx.newPage();
  await q.goto('http://triangle.test/ostrelle');
  await press(q);
  const g = await frame(q);
  ok(await has(g, 'Overview'), 'news about a saved company opens that company');
  await q.click('#q', { clickCount: 3 });
  ok(await has(g, 'up from three this summer'), 'highlight arrives');
  ok((await g.$eval('.cap select', (s) => s.value)) === 'Team size', 'guesses where it goes');
  await shot(q, '06-highlight');
  await g.click('.cap .btn');
  ok(
    await until(async () => (await co('Ostrelle')).facts['Team size'][0].s.length >= 1 && /added/.test(await txt(g))),
    'highlight saved as a fact',
  );
  await q.close();
  const l = await ctx.newPage();
  await l.goto('http://www.linkedin.com/in/ines');
  await press(l);
  const k = await frame(l);
  ok(await has(k, 'Which company?'), 'LinkedIn asks which company');
  ok(!(await txt(k)).includes('Screen This Company'), 'LinkedIn is never read');
  await shot(l, '07-linkedin');
  await k.click('.ci2:has-text("Ostrelle")');
  ok(await has(k, 'Overview'), 'company picked');
  await l.click('#q', { clickCount: 3 });
  await has(k, '30 bakeries before');
  await k.selectOption('.cap select', '');
  await k.click('.cap .btn');
  ok(await until(async () => (await co('Ostrelle')).notes[0].kind === 'quote'), 'LinkedIn highlight saved as a quote');
  await k.click('[data-a=menu]');
  await k.click('text=Save This Page');
  ok(await until(async () => (await co('Ostrelle')).notes[0].kind === 'page'), 'page saved');
  await l.close();
});
await part('past deals', async () => {
  await site.bringToFront();
  await site.click('.side .si:has-text("Thesis")');
  await site.click('.seg.wide button:has-text("Past Deals")');
  await site.fill(
    '[data-f=imp] textarea',
    'Company,Outcome,Why,Sector,Date\nCrumbly,Passed,"Bakeries churned after one season",Bakery software,2024-03-02\nVaultly,Invested,Strong repeat founder,Fintech,2023-01-01\nHmm,maybe,,,',
  );
  await site.click('text=Check The List');
  ok(await has(site, '2 deals found, 1 row skipped'), 'preview before adding');
  await shot(site, '08-import');
  await site.click('text=Add 2 Deals');
  ok(await until(async () => (await state()).th.past.length === 2), 'deals added');
});
await part('recommendation', async () => {
  await p.bringToFront();
  {
    const c = await co('Ostrelle');
    ok(
      c.recs.length === 1 && calls.filter((x) => /sharpest partner/.test(JSON.stringify(x.system))).length === 1,
      'one press also wrote the recommendation',
    );
    ok(
      (await state()).use.some((u) => u.k === 'verdict'),
      'and its cost is counted on its own',
    );
  }
  await f.click('.seg button:has-text("Thesis Fit")');
  const m = calls.length;
  await f.click('.stale .btn:has-text("Update")');
  await idle();
  ok(await has(f, 'Take the call'), 'makes a call');
  ok(
    calls.length === m + 1 && calls.at(-1).model === 'claude-haiku-5-5' && calls.at(-1).output_config.effort === 'low',
    'judged by the light model',
  );
  const c = await co('Ostrelle');
  ok(c.recs[0].con.length === 1, 'unsupported reason dropped');
  ok(c.a.areas.Exit.r === 'unknown' || c.a.areas.Exit.refs.length, 'area needs evidence');
  ok((await has(f, 'Calls Like This')) && (await has(f, 'Crumbly')), 'brings up the past pass');
  ok(await has(f, 'Bakeries churned after one season'), 'with your reason');
  ok(await has(f, 'Would change it'), 'says what would change it');
  ok((await txt(f)).includes('sample thesis'), 'the example thesis is called a sample until you change it');
  await shot(p, '09-fit');
  await f.click('.rec .rf button:text-is("CEO")');
  ok(await has(f, 'Nine years as a production manager'), 'a reason leads to its proof');
  await f.click('.seg button:has-text("Thesis Fit")');
});
await part('your call', async () => {
  await f.click('[data-a=call][data-k=Pass]');
  ok(await has(f, 'You disagree'), 'disagreement noted');
  await f.fill('[data-why]', 'They do not know their growth');
  ok(await until(async () => (await co('Ostrelle')).calls[0]?.text === 'They do not know their growth'), 'reason saved');
  ok((await co('Ostrelle')).stage === 'Passed', 'stage follows');
  await shot(p, '10-pass');
  await f.click('.seg button:has-text("Profile")');
  await f.click('.ph:has-text("Traction")').catch(() => {});
  if (!(await f.$('[data-a=edit][data-k="Growth"]'))) await f.click('.ph:has-text("Traction")');
  await f.click('[data-a=edit][data-k="Growth"]');
  await f.fill('.ff input', '15% a month');
  await f.press('.ff input', 'Enter');
  await site.bringToFront();
  await site.click('.side .si:has-text("Pool")');
  await site.click('.seg button:has-text("Overview")');
  ok(await has(site, 'News on growth, which would change it'), 'a pass comes back when the missing fact arrives');
  await shot(site, '11-pool');
  await site.click('.nd .btn:has-text("Update")');
  await idle();
  ok((await co('Ostrelle')).recs.length === 3, 'old recommendation kept');
  await shot(site, '12-fit-wide');
});
await part('company page', async () => {
  await site.click('[data-a=ct][data-k=profile]');
  ok(await has(site, 'Personal Notes'), 'profile opens');
  await shot(site, '13-company');
  await site.click('[data-a=memo]');
  const m = await site.evaluate(() => navigator.clipboard.readText());
  ok(
    /Arc recommendation/.test(m) && /http:\/\/ostrelle.test/.test(m) && /They do not know/.test(m),
    'memo copy has sources and your reason',
  );
  await site.click('[data-a=menu]');
  await site.click('text=Ask About Ostrelle');
  await site.fill('.cap [name=t]', 'What does it cost?');
  await site.press('.cap [name=t]', 'Enter');
  await idle();
  ok(await has(site, 'One plan at $99 a month'), 'answers from the research');
  await shot(site, '14-ask');
  await site.click('[data-a=noans]');
  ok(await until(async () => !(await co('Ostrelle')).ans), 'answer closes');
  await site.selectOption('[data-st]', 'Deciding');
  ok(await until(async () => (await co('Ostrelle')).stage === 'Deciding'), 'stage changes');
});
await part('looking again keeps the old price', async () => {
  set.price = '$129 a month';
  await p.bringToFront();
  await p.reload();
  await press(p);
  f = await frame(p);
  await has(f, 'Overview');
  const id = (await co('Ostrelle')).id;
  await site.bringToFront();
  await p.bringToFront();
  await f.evaluate(async (id) => {
    const t = +new URLSearchParams(location.search).get('tab');
    await chrome.runtime.sendMessage({ op: 'build', args: { id, tab: t } });
  }, id);
  await idle();
  const c = await co('Ostrelle');
  ok(c.facts.Price[0].v === '$129 a month' && c.facts.Price[0].was === '$99 a month', 'new price, old one kept');
  ok(await has(f, 'What Changed'), 'change is shown');
  ok(await has(f, '$99 a month to $129 a month'), 'both prices');
  await shot(p, '15-changed');
});
await part('deck', async () => {
  await f.click('[data-a=menu]');
  await f.setInputFiles('[data-deck]', { name: 'Ostrelle seed deck.pdf', mimeType: 'application/pdf', buffer: pdf });
  await idle();
  ok(await has(f, 'Found in Ostrelle seed deck.pdf'), 'deck read');
  let c = await co('Ostrelle');
  ok(c.facts['Yearly revenue'].length === 1, 'nothing added before you agree');
  ok(c.deck.facts.length === 2, 'deck number without words dropped');
  ok(c.deck.finds.length === 1, 'a finding without its words is dropped');
  ok(await has(f, 'Worth Knowing'), 'findings shown before they are kept');
  ok(calls.at(-1).messages[0].content[0].source.media_type === 'application/pdf', 'sent as a PDF');
  await shot(p, '16-deck');
  await f.click('text=Add To Profile');
  ok(await until(async () => (await co('Ostrelle')).facts['Yearly revenue'].length === 2), 'deck and web disagree, both kept');
  {
    const n = (await co('Ostrelle')).notes.find((n) => n.kind === 'deck');
    ok(n?.title === 'Ostrelle seed deck.pdf, p1', 'finding kept with its file and page');
  }
  if (!(await co('Ostrelle')).facts['Yearly revenue'][1])
    console.log(JSON.stringify((await co('Ostrelle')).facts['Yearly revenue']), (await txt(f)).slice(0, 700));
  const d = await ctx.newPage();
  await d.goto('http://ostrelle.test/deck.pdf').catch(() => {});
  const before = ctx.pages().length;
  await press(d);
  await d.waitForTimeout(1200);
  const side = (await b.sw().evaluate(() => chrome.runtime.getContexts({}))).filter((x) => /side=1/.test(x.documentUrl));
  ok(side.length, 'a PDF opens in the side panel');
  if (side.length) {
    const r = await b.sw().evaluate(async () => {
      const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      try {
        const r = await fetch(t.url);
        return r.status + ' ' + (await r.arrayBuffer()).byteLength;
      } catch (e) {
        return 'blocked';
      }
    });
    console.log('   reading the open PDF:', r, side[0].contextType);
  }
  await d.close();
});
await part('errors in plain words', async () => {
  const id = (await co('Ostrelle')).id,
    had = (await co('Ostrelle')).recs.length,
    go = () => f.evaluate((id) => chrome.runtime.sendMessage({ op: 'verdict', args: { id } }), id);
  await p.bringToFront();
  for (const [k, v, t] of [
    ['fail', 400, 'out of credit'],
    ['fail', 401, 'refused the key'],
    ['refuse', 1, 'declined this one'],
  ]) {
    set[k] = v;
    await go();
    await idle();
    ok(await has(f, t), t);
    set[k] = 0;
  }
  const c = await co('Ostrelle');
  ok(had && c.recs.length === had, 'a failure loses nothing');
  set.stall = 1;
  await go();
  await until(async () => (await state()).jobs[id]);
  await p.waitForTimeout(500);
  await f.evaluate((id) => chrome.runtime.sendMessage({ op: 'stop', args: { id } }), id);
  ok(await idle(), 'stop works');
  set.stall = 0;
  await f.evaluate(() => chrome.runtime.sendMessage({ op: 'ai', args: { set: { usd: 0 } } }));
  ok(/weekly limit/.test((await go()).e), 'weekly limit holds');
  await f.evaluate(() => chrome.runtime.sendMessage({ op: 'ai', args: { set: { usd: 5 } } }));
});
await part('sealed pages', async () => {
  const q = await ctx.newPage();
  await q.goto(`http://localhost:${b.port}/`);
  await press(q);
  const g = await until(async () => ctx.pages().find((x) => /panel\.html\?tab=\d+&side=1/.test(x.url())), 9000);
  ok(g, 'opens its own window where the page blocks frames');
  ok(!(await q.$('#arc-host')), 'no blank box is left behind');
  if (g) {
    await g.waitForSelector('.pop .top b, .top b', { timeout: 5000 }).catch(() => {});
    {
      const t = await until(async () => /Localhost[^]*Screen This Company/.test(await g.textContent('body')), 5000);
      ok(t, 'knows the company there too');
      if (!t) console.log((await g.textContent('body')).slice(0, 300));
    }
    await g.close();
  }
  await q.close();
});
await part('strict pages', async () => {
  const q = await ctx.newPage();
  await q.goto('http://strict.test/');
  await press(q);
  const g = await frame(q);
  ok(g && (await has(g, 'Strict Labs')), 'opens where the page blocks frames');
  await g.click('text=Save For Later');
  ok(await until(() => co('Strict Labs')), 'saved for later');
  await g.click('[data-a=close]');
  ok(await until(() => q.evaluate(() => !document.getElementById('arc-host'))), 'closes');
  await press(q);
  ok(await until(() => q.evaluate(() => !!document.getElementById('arc-host'))), 'opens again');
  await press(q);
  ok(await until(() => q.evaluate(() => !document.getElementById('arc-host'))), 'the button closes it too');
  await q.close();
});
await part('thesis', async () => {
  await site.bringToFront();
  await site.click('.side .si:has-text("Thesis")');
  await site.click('.seg.wide button:has-text("Focus")');
  await shot(site, '17-thesis');
  await site.click('[data-a=chip][data-v="Vertical software"]');
  await site.click('[data-a=chip][data-v="Pre-seed"]');
  ok(await has(site, 'Save Version 2'), 'draft first');
  await site.click('.seg.wide button:has-text("Rules")');
  await site.click('[data-a=tdel][data-i="0"]');
  await site.fill('[data-f=tadd] input', 'Sells to businesses');
  await site.press('[data-f=tadd] input', 'Enter');
  await site.click('text=Save Version 2');
  ok(await until(async () => (await state()).th.v === 2 && !(await state()).th.sample), 'saved as version 2');
  ok((await state()).th.past.length === 2, 'past deals untouched');
  await site.click('text=Paste A New One');
  await site.fill('[data-f=paste] textarea', 'We back robotics and climate companies in the Midwest.');
  await site.click('text=Read It');
  ok(await has(site, 'robotics or climate'), 'pasted thesis becomes a draft');
  ok((await state()).th.v === 2, 'not saved on its own');
  await shot(site, '18-pasted');
  await site.click('text=Save Version 3');
  ok(await until(async () => (await state()).th.v === 3), 'saved');
  for (const t of ['Returns', 'Rules', 'Priorities', 'Founders', 'Beliefs', 'Past Deals', 'History']) {
    await site.click(`.seg.wide button:has-text("${t}")`);
    await shot(site, '19-' + t.replace(' ', ''));
  }
  ok(await has(site, 'Version 2'), 'history');
});
await part('search, add, remove, back up', async () => {
  await site.keyboard.press('Meta+k');
  await site.fill('#fq', 'growth');
  ok(await has(site, '15% a month'), 'search finds facts');
  await site.fill('#fq', 'newco.test');
  await site.keyboard.press('Enter');
  ok(await until(() => co('Newco')), 'added by website');
  await site.click('[data-a=remove]');
  ok(await until(async () => !(await co('Newco'))), 'removed');
  await site.click('text=Undo');
  ok(await until(() => co('Newco')), 'and brought back');
  await site.click('.side .si.aib');
  ok(
    await until(() =>
      site.evaluate(() => {
        const c = document.querySelector('#claude');
        return c && c.getBoundingClientRect().top < innerHeight * 0.6;
      }),
    ),
    'the sidebar goes straight to Claude',
  );
  await site.click('[data-k=model]');
  await site.click('.ch:has-text("Sonnet 5.5")');
  ok(
    (await until(async () => (await state()).ai.model === 'claude-sonnet-5-5')) && (await until(async () => !(await site.$('.ch')))),
    'model changed from its row',
  );
  await site.click('[data-k=model]');
  await site.click('.ch:has-text("Opus 5.5")');
  await until(async () => (await state()).ai.model === 'claude-opus-5-5');
  await site.click('[data-k=used]');
  ok(await until(() => site.$('.prb .kv')), 'usage listed');
  await shot(site, '20-ai');
  const [dl] = await Promise.all([site.waitForEvent('download'), site.click('button:text-is("Back Up")')]);
  const file = await dl.path(),
    raw = fs.readFileSync(file, 'utf8');
  ok(!raw.includes('sk-ant'), 'backup has no key');
  await site.evaluate((id) => chrome.runtime.sendMessage({ op: 'remove', args: { id } }), (await co('Ostrelle')).id);
  site.once('dialog', (d) => d.accept());
  await site.setInputFiles('[data-restore]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(raw) });
  ok(await until(() => co('Ostrelle')), 'restored');
  ok((await state()).ai.on, 'still connected');
  ok(await has(site, 'Restored '), 'says what was restored');
  await site.waitForTimeout(300);
  await site.setInputFiles('[data-restore]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  ok(await has(site, 'not an Arc backup'), 'wrong file refused');
  await site.click('text=Disconnect');
  ok(await until(async () => !(await state()).ai.on), 'disconnects');
  ok(
    await b.sw().evaluate(() => chrome.storage.local.get(['key', 'keys']).then((r) => !r.key && !Object.keys(r.keys).length)),
    'key deleted',
  );
  await site.reload();
  ok(await has(site, 'Connect AI'), 'survives a reload');
});
await part('no script sent by a website is run', async () => {
  await site.evaluate(() =>
    chrome.runtime.sendMessage({ op: 'add', args: { name: '<img src=x onerror=window.pwned=1>', url: 'evil.test' } }),
  );
  await site.goto(url('site.html#pool/table'));
  await has(site, 'onerror');
  ok(!(await site.evaluate(() => window.pwned)), 'names are shown as text');
});
await part('other screen sizes', async () => {
  for (const w of [1100, 390]) {
    await site.setViewportSize({ width: w, height: 844 });
    await site.waitForTimeout(250);
    ok(await site.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${w}`);
    await shot(site, 'w' + w);
  }
});
ok(!bad.length, 'requests follow Claude’s rules: ' + [...new Set(bad)].join(', '));
ok(!errs.length, 'no script errors: ' + errs.slice(0, 4).join(' || '));
console.log(`\n${n - fails.length} of ${n} passed`);
if (fails.length) console.log(fails.map((x) => ' - ' + x).join('\n'));
await b.close();
process.exit(fails.length ? 1 : 0);
