/* One press does it all, and your own information goes in first. */
import { open } from './browser.mjs';
import { set, calls } from './mock_world.mjs';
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
const b = await open({}),
  { ctx, press, frame, state, url, errs } = b;
ctx.setDefaultTimeout(6000);
const shot = (p, name) => SH && p.waitForTimeout(700).then(() => p.screenshot({ path: `${SH}/${name}.png` })),
  txt = (f) => f.innerText('body'),
  one = async () => Object.values((await state()).co)[0],
  idle = () => until(async () => !Object.keys((await state()).jobs).length, 20000);
try {
  const s = await ctx.newPage();
  await s.goto(url('site.html'));
  await s.evaluate(() => chrome.runtime.sendMessage({ op: 'connect', args: { key: 'sk-ant-good' } }));
  const p = await ctx.newPage();
  await p.goto('http://ostrelle.test/');
  await press(p);
  const f = await frame(p);
  ok(await until(() => f.$('text=Screen This Company')), 'one button');
  ok(!/SEC/.test(await txt(f)), 'filings are not mentioned up front');
  ok(await until(() => f.$('.hint')), 'the page itself suggests facts');
  ok(await f.$('.know .mf button'), 'and what else is worth adding');
  ok(!/Screen A List/.test(await txt(f)), 'only one thing to press');
  ok(calls.length === 0, 'without any Claude call');
  ok(!Object.keys((await state()).co).length, 'and nothing is saved');
  await shot(p, 's1-start');
  const k = await f.$eval('.hint', (x) => [x.dataset.k, x.dataset.v]);
  await f.click('.hint');
  ok(await until(async () => (await one())?.facts[k[0]]?.[0].v === k[1]), 'one tap adds it');
  ok(
    (await one()).facts[k[0]][0].s[0].src === 'You, from ostrelle.test' && (await one()).facts[k[0]][0].s[0].q,
    'with the line it came from',
  );
  await f.click('.know .mf button:text-is("Growth")');
  await f.fill('.ff input', '12% a month');
  await f.press('.ff input', 'Enter');
  ok(await until(async () => (await one()).facts.Growth?.[0].v === '12% a month'), 'your own fact goes in before screening');
  ok(await f.$('text=Screen This Company'), 'and the button is still there');
  await shot(p, 's2-added');
  await f.click('text=Screen This Company');
  ok(await until(async () => (await one()).recs.length === 1, 20000), 'one press ends in a recommendation');
  await idle();
  ok(JSON.stringify(calls.at(-1).messages).includes('12% a month'), 'which weighed what you typed');
  ok(!(await f.$('text=Get Recommendation')), 'no second button');
  ok(await f.$('.qv b'), 'the answer sits at the top');
  await shot(p, 's3-done');
  /* the profile is kept when the last step fails, and only that step is tried again */
  set.slow = 0;
  const q = await ctx.newPage();
  await q.goto('http://palelogo.test/');
  await press(q);
  const g = await frame(q);
  await g.waitForSelector('text=Screen This Company');
  await shot(q, 's4-quiet');
  await s.bringToFront();
  const id = (await one()).id;
  await s.goto(url(`site.html#co/${id}/profile`));
  await shot(s, 's5-site');
  await s.evaluate(() => chrome.runtime.sendMessage({ op: 'add', args: { name: 'Podium', url: 'podium.test' } }));
  const id2 = Object.values((await state()).co).find((c) => c.name === 'Podium').id;
  await s.goto(url(`site.html#co/${id2}/profile`));
  ok(await until(() => s.$('.know')), 'the full site asks for your information too');
  await shot(s, 's6-site-start');
  /* the logo leads home, and Arc's own website can open the dashboard. Another website cannot */
  const HOME = 'https://anaidu117.github.io/arc-site/',
    page = '<!doctype html><p>Stand-in</p>';
  await ctx.route(
    (u) => /github\.io$/.test(u.host),
    (r) => r.fulfill({ contentType: 'text/html', body: page }),
  );
  ok(
    (await s.getAttribute('.side .firm', 'href')) === HOME && /Arc/.test(await s.innerText('.side .firm')),
    'the logo leads to the home page',
  );
  await s.evaluate(() => chrome.runtime.sendMessage({ op: 'who', args: { set: { name: '' } } }));
  await s.close();
  const w = await ctx.newPage(),
    ask = (name) => w.evaluate((name) => postMessage({ arc: 'open', name, email: 'sam@vale.test' }, location.origin), name),
    dash = () => ctx.pages().filter((p) => /site\.html/.test(p.url()));
  await w.goto('https://anaidu117.github.io/other/');
  ok(!(await w.evaluate(() => document.documentElement.dataset.arc)), 'other pages are not told Arc is here');
  await ask('Eve');
  await w.waitForTimeout(500);
  ok(!dash().length && !(await state()).who?.name, 'and cannot open it');
  await w.goto(HOME + 'start.html');
  ok((await w.evaluate(() => document.documentElement.dataset.arc)) === '1', 'the website knows Arc is installed');
  await ask('Sam Vale');
  ok(await until(() => dash().length === 1), 'Get Started opens the dashboard');
  ok(await until(async () => (await state()).who?.name === 'Sam Vale'), 'with the name from the account');
  await w.bringToFront();
  await ask('Someone Else');
  await w.waitForTimeout(500);
  ok((await state()).who.name === 'Sam Vale' && dash().length === 1, 'which never replaces one you have');
  ok(!errs.length, 'no script errors ' + errs[0]);
} catch (e) {
  n++;
  fails.push(e.message.split('\n')[0]);
  console.log('  BROKE', e.message.split('\n').slice(0, 4).join(' | '));
}
await b.close();
console.log(`${n - fails.length} of ${n} passed`, fails.length ? fails : '');
process.exit(fails.length ? 1 : 0);
