/* Staged opening, live lookup, quieter screens and the turning sun.   node test/extension_motion_test.mjs */
import { open } from './browser.mjs';
import { set, calls } from './mock_world.mjs';
let n = 0;
const f = [],
  ok = (v, t) => {
    n++;
    if (!v) {
      f.push(t);
      console.log('  FAIL', t);
    }
  },
  shots = process.env.SHOTS;
const until = async (g, t = 9000) => {
  for (const s = Date.now(); Date.now() - s < t;) {
    const v = await Promise.resolve()
      .then(g)
      .catch(() => 0);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 25));
  }
  return 0;
};
const b = await open({ grant: true }),
  s = await b.ctx.newPage(),
  shot = async (m) => shots && s.screenshot({ path: `${shots}/m-${m}.png` });
b.ctx.setDefaultTimeout(6000);
/* what is moving right now */
const moving = () =>
  s.evaluate(() => {
    const A = document
        .getAnimations()
        .filter((a) => a.playState === 'running' && !(a instanceof CSSTransition) && a.animationName !== 'slide'),
      E = A.map((a) => a.effect.target).filter(Boolean),
      has = (q) => E.filter((e) => e.matches(q)).length;
    return {
      sun: has('.sun'),
      tiles: has('#v>*,#v .g12>*,#v .stk>*'),
      rows: has('.nd,.tgr,.ln1,.fr'),
      side: has('.side .si'),
      arc: has('.arc'),
      shim: has('.shim'),
    };
  });
const hash = (h) =>
    s.evaluate(async (h) => {
      location.hash = h;
      await new Promise((r) => setTimeout(r, 90));
    }, h),
  rest = () => s.waitForTimeout(1100);
try {
  await s.goto(b.url('site.html'));
  await until(() => s.$('[data-f=addco]'));
  await s.evaluate(() => chrome.runtime.sendMessage({ op: 'connect', args: { key: 'sk-ant-good' } }));
  for (const [u, x] of [
    ['ostrelle.test', 'Ostrelle'],
    ['podium.test', 'Podium'],
    ['strict.test', 'Strict Labs'],
  ])
    await s.evaluate((a) => chrome.runtime.sendMessage({ op: 'add', args: a }), { url: u, name: x, line: 'Software for ' + x });
  const id = Object.values((await b.state()).co).find((c) => c.name === 'Ostrelle').id;
  await hash('#pool/table');
  await rest();
  await s.reload();
  await until(() => s.$('.side .si'));
  let m = await moving();
  ok(m.side && m.tiles, 'first opening brings in the sidebar and tiles');
  await rest();
  await hash('#pool/overview');
  m = await moving();
  ok(m.rows && m.tiles && !m.side, 'a page seen first opens in stages, sidebar stays put');
  ok(!m.sun, 'switching a tab leaves the sun alone');
  await s.evaluate(() => dispatchEvent(new HashChangeEvent('hashchange')));
  m = await moving();
  ok(m.rows, 'a redraw halfway keeps going');
  await rest();
  await hash('#thesis');
  m = await moving();
  ok(m.sun === 1, 'the sun turns on a new page');
  await rest();
  m = await moving();
  ok(!m.sun && !m.tiles && !m.rows, 'everything comes to rest');
  await hash('#pool/overview');
  m = await moving();
  ok(m.tiles && !m.rows, 'the second visit is one quick fade');
  await rest();
  ok(!(await moving()).tiles, 'and is over');
  ok(
    await s.evaluate(() => {
      const e = document.querySelector('.sun').getBoundingClientRect(),
        v = Math.max(innerWidth, innerHeight);
      return (
        Math.abs(e.left + e.width / 2 - innerWidth * 0.84) < 1 &&
        Math.abs(e.top + e.height / 2 - innerHeight * 0.755) < 1 &&
        Math.abs(e.width - v * 0.8) < 1
      );
    }),
    'the sun sits where it did',
  );
  ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  /* quieter */
  ok(
    await s.$$eval('.hero1 .nd .btn', (L) => L.length === 3 && L.filter((x) => getComputedStyle(x).opacity === '1').length === 1),
    'one main button',
  );
  await s.hover('.nd.nq');
  ok(await until(() => s.$eval('.nd.nq .btn', (x) => getComputedStyle(x).opacity === '1')), 'the others appear under the pointer');
  await hash('#pool/table');
  await rest();
  ok(!/None yet/.test(await s.innerText('#v')) && !/Recommendation/.test(await s.innerText('.tgc')), 'no empty recommendation column');
  ok(await s.$$eval('.tgr,.tgh', (L) => L.every((x) => getComputedStyle(x).borderTopWidth === '0px')), 'no lines between rows');
  /* live lookup */
  set.slow = 1500;
  await hash(`#co/${id}`);
  await rest();
  await s.click('button:has-text("Screen This Company")');
  ok(await until(() => s.$('.steps .shim')), 'the current step shimmers');
  ok((await s.$eval('.steps .prog i', (e) => parseFloat(e.style.width))) >= 15, 'the bar starts partly full');
  ok(!(await s.$('.fnd')), 'no facts claimed before one is found');
  ok(await until(() => s.$('.fnd .fdr')), 'facts show while it still works');
  const early = (await b.state()).jobs[id];
  ok(early, 'before the lookup ends');
  await s.waitForTimeout(700);
  await shot('lookup');
  ok(/42 bakeries/.test(await s.innerText('.fnd')) && !/420/.test(await s.innerText('.fnd')), 'only facts that were checked');
  ok(await s.$eval('.shim', (e) => /text/.test(getComputedStyle(e).webkitBackgroundClip)), 'shimmer is inside the letters');
  ok(await until(async () => (await b.state()).co[id].recs.length && !(await b.state()).jobs[id], 20000), 'finishes');
  await until(() => s.$('.abt'));
  m = await moving();
  ok(m.tiles && m.arc, 'the finished profile opens in stages');
  await s.waitForTimeout(250);
  await shot('mid');
  await rest();
  await shot('done');
  ok(
    (await s.$$eval('#v .btn', (L) =>
      L.filter((x) => {
        const h = getComputedStyle(document.documentElement).getPropertyValue('--leaf').trim();
        return getComputedStyle(x).backgroundColor === `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
      })
        .map((x) => x.textContent)
        .join(),
    )) === 'Draft Outreach' && !(await s.$('text=Get Recommendation')),
    'the recommendation is already there',
  );
  /* the recommendation column comes back when there is one */
  set.slow = 0;
  await until(async () => (await b.state()).co[id].recs.length);
  await hash('#pool/table');
  await rest();
  ok(/Recommendation/.test(await s.innerText('.tgc')), 'the column is back once one exists');
  await shot('table');
  /* people who ask for less movement get none */
  await s.emulateMedia({ reducedMotion: 'reduce' });
  await s.reload();
  await until(() => s.$('.side .si'));
  await hash('#thesis');
  ok(
    await s.evaluate(() => !document.getAnimations().some((a) => a.playState === 'running')),
    'still for people who ask for less movement',
  );
  ok(!b.errs.length, 'no script errors ' + b.errs[0]);
} catch (e) {
  f.push(e.message.slice(0, 400));
}
console.log(`${n - f.length} of ${n} passed`, f);
await b.close();
process.exit(f.length ? 1 : 0);
