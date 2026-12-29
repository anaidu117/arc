/* Building from the full site, where Chrome has already been told yes, and matching a real SEC filing.
   node test/extension_site_test.mjs */
import { open } from './browser.mjs';
let n = 0;
const f = [],
  ok = (v, t) => {
    n++;
    if (!v) {
      f.push(t);
      console.log('  FAIL', t);
    }
  };
const b = await open({ grant: true }),
  shots = process.env.SHOTS;
const until = async (g, t = 9000) => {
  for (const s = Date.now(); Date.now() - s < t;) {
    const v = await Promise.resolve()
      .then(g)
      .catch(() => 0);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 80));
  }
  return 0;
};
b.ctx.setDefaultTimeout(6000);
const s = await b.ctx.newPage(),
  one = async () => Object.values((await b.state()).co)[0];
try {
  await s.goto(b.url('site.html'));
  ok(await until(async () => /Add your first company/.test(await s.innerText('body'))), 'empty pool explains itself');
  if (shots) {
    await s.waitForTimeout(600);
    await s.screenshot({ path: shots + '/21-empty.png' });
  }
  await s.evaluate(() => chrome.runtime.sendMessage({ op: 'connect', args: { key: 'sk-ant-good' } }));
  await s.fill('[data-f=addco] input', 'https://podium.test/pricing');
  await s.click('text=Add Company');
  ok(await until(async () => (await one())?.url === 'podium.test'), 'added from a pasted link');
  await s.click('button:has-text("Screen This Company")');
  ok(await until(async () => (await one()).built, 15000), 'built from the full site');
  const c = await one();
  ok(c.facts['Latest filing']?.[0].s[0].url.includes('/1615087/'), 'real SEC filing matched on name and city');
  ok(c.facts['Based in']?.[0].s[0].url.startsWith('http://podium.test'), 'fact links to the page');
  if (shots) {
    await s.waitForTimeout(900);
    await s.screenshot({ path: shots + '/22-podium.png' });
  }
  ok(!b.errs.length, 'no script errors ' + b.errs[0]);
} catch (e) {
  f.push(e.message);
}
console.log(`${n - f.length} of ${n} passed`, f);
await b.close();
process.exit(f.length ? 1 : 0);
