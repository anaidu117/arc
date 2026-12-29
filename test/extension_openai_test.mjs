import assert from 'node:assert/strict';
import { open } from './browser.mjs';
import { calls } from './mock_world.mjs';

const browser = await open({ grant: true });
try {
  const page = await browser.ctx.newPage();
  page.setDefaultTimeout(6000);
  await page.goto(browser.url('site.html#me'));
  const send = (op, args) => page.evaluate(([op, args]) => chrome.runtime.sendMessage({ op, args }), [op, args]);
  await page.click('[data-a=provider][data-k=OpenAI]');
  const key = page.getByLabel('OpenAI API key');
  await key.fill('sk-proj-bad');
  await page.click('form[data-f=key] button');
  await page.getByText('OpenAI refused the key').waitFor();
  assert.equal((await browser.state()).ai.on, false);
  await key.fill('sk-proj-test');
  await page.click('form[data-f=key] button');
  await page.getByText('Connected with your own key').waitFor();
  assert.equal((await browser.state()).ai.model, 'gpt-6-luna');
  assert.ok(!JSON.stringify(await browser.state()).includes('sk-proj'));
  if (process.env.SHOTS) await page.locator('#claude').screenshot({ path: process.env.SHOTS + '/openai.png' });
  assert.ok((await send('ai', { set: { model: 'claude-haiku-5-5' } })).e);
  await send('ai', { set: { model: 'gpt-6.1-terra', web: false, sort: false } });
  const { r: id } = await send('add', { name: 'Ostrelle', url: 'ostrelle.test' });
  const text =
    '42 bakeries already plan with us. Ostrelle was founded in 2024 in Raleigh, North Carolina. We serve independent bakeries with under 50 staff. ' +
    'Production planning software for small bakeries. '.repeat(6);
  const job = await send('build', { id, got: { info: {}, pages: [{ url: 'https://ostrelle.test/', title: 'Ostrelle', text }] } });
  assert.ok(job.ok, job.e);
  for (let i = 0; i < 100; i++) {
    const current = await browser.state();
    if (!current.jobs[id] && (current.co[id].built || current.co[id].err)) break;
    await page.waitForTimeout(100);
  }
  const state = await browser.state();
  assert.ifError(state.co[id].err);
  assert.ok(state.co[id].recs.length, JSON.stringify(Object.keys(state.co[id].facts)));
  assert.equal(state.co[id].recs[0].model, 'gpt-6.1-terra');
  assert.deepEqual(
    calls.map((c) => c.model),
    ['gpt-6-luna', 'gpt-6.1-terra'],
  );
  assert.ok(calls.every((c) => !c.store && c.text.format.strict && c.text.format.type === 'json_schema'));
  assert.deepEqual(
    state.use.map((u) => u.usd.toFixed(6)),
    ['0.001405', '0.000141'],
  );
  /* both keys at once: each model uses its own provider's key, and either can go without the other */
  const saved = () => browser.sw().evaluate(() => chrome.storage.local.get(['key', 'keys']));
  await page.reload();
  await page.click('[data-a=pe][data-k=keyClaude]');
  await page.getByLabel('Claude API key').fill('sk-ant-good');
  await page.click('form[data-f=key] button');
  await page.getByLabel('Disconnect Claude').waitFor();
  assert.deepEqual((await browser.state()).ai.has, ['Claude', 'OpenAI']);
  assert.equal((await browser.state()).ai.model, 'claude-haiku-5-5');
  await page.click('[data-a=pe][data-k=model]');
  assert.equal(await page.locator('[data-a=model]').count(), 6);
  if (process.env.SHOTS) await page.locator('#claude').screenshot({ path: process.env.SHOTS + '/both.png' });
  await page.click('[data-a=model][data-k="gpt-6-luna"]');
  for (let i = 0; i < 40 && (await browser.state()).ai.model !== 'gpt-6-luna'; i++) await page.waitForTimeout(50);
  const before = calls.length;
  await send('verdict', { id });
  for (let i = 0; i < 100 && (calls.length === before || (await browser.state()).jobs[id]); i++) await page.waitForTimeout(100);
  assert.equal(calls.at(-1).model, 'gpt-6-luna');
  assert.ifError((await browser.state()).co[id].err);
  assert.ok(!/sk-/.test(JSON.stringify([await browser.state(), (await send('backup')).r])));
  await page.getByLabel('Disconnect OpenAI').click();
  for (let i = 0; i < 40 && (await browser.state()).ai.has.length > 1; i++) await page.waitForTimeout(50);
  assert.deepEqual([(await browser.state()).ai.model, Object.keys((await saved()).keys)], ['claude-haiku-5-5', ['Claude']]);
  assert.ok((await send('ai', { set: { model: 'gpt-6-luna' } })).e);
  /* a key saved by an older Arc moves over when Arc starts again */
  await page.evaluate(async () => {
    const { S } = await chrome.storage.local.get('S');
    delete S.ai.has;
    await chrome.storage.local.remove('keys');
    await chrome.storage.local.set({ S, key: 'sk-ant-old' });
  });
  {
    const cdp = await browser.ctx.newCDPSession(page),
      { targetInfos } = await cdp.send('Target.getTargets');
    await cdp.send('Target.closeTarget', { targetId: targetInfos.find((t) => t.type === 'service_worker').targetId });
    await page.waitForTimeout(600);
  }
  await send('state');
  const moved = await page.evaluate(() => chrome.storage.local.get(['S', 'key', 'keys']));
  assert.deepEqual([moved.key, moved.keys, moved.S.ai.has, moved.S.ai.on], [undefined, { Claude: 'sk-ant-old' }, ['Claude'], true]);
  assert.deepEqual(browser.errs, []);
  console.log('OpenAI screening and provider switching passed');
} finally {
  await browser.close();
}
