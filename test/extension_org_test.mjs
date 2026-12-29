/* Folders, the pool table and saved views, used the way a person would. node test/extension_org_test.mjs */
import { open } from './browser.mjs';
let n = 0;
const f = [],
  ok = (v, t) => {
    n++;
    if (!v) {
      f.push(t);
      console.log('  FAIL', t);
    }
  },
  b = await open({ grant: true }),
  shots = process.env.SHOTS;
b.ctx.setDefaultTimeout(6000);
const until = async (g, t = 6000) => {
  for (const s = Date.now(); Date.now() - s < t;) {
    const v = await Promise.resolve()
      .then(g)
      .catch(() => 0);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 60));
  }
  return 0;
};
const s = await b.ctx.newPage(),
  txt = () => s.innerText('#v'),
  has = (t) => until(async () => (await txt()).includes(t)),
  send = (op, args) => s.evaluate(([op, args]) => chrome.runtime.sendMessage({ op, args }), [op, args]),
  st = () => b.state(),
  at = (h) =>
    s.evaluate((h) => {
      location.hash = h;
    }, h);
try {
  await s.goto(b.url('site.html'));
  const add = async (name, list, F) =>
    (await send('add', { name, url: name.toLowerCase() + '.test', list, facts: Object.entries(F).map(([k, v]) => ({ k, v })) })).r;
  const oak = await add('Oakdesk', 'Spring Demo Day', { Sector: 'Health software', 'Based in': 'Raleigh, NC', 'Raising now': 'Yes, $3M' }),
    pill = await add('Pillbox', 'Spring Demo Day', { Sector: 'Health software', 'Based in': 'Atlanta, GA' }),
    tally = await add('Tallybank', '', { Sector: 'Payments', 'Based in': 'Chicago, IL' });
  await s.reload();
  ok(
    (await until(() => s.$('.board'))) &&
      !(await s.$('.tgr')) &&
      (await s.$$eval('.seg [role=tab]', (L) => L.map((e) => e.textContent + (e.ariaSelected === 'true' ? '*' : '')).join())) ===
        'Overview*,Table',
    'the pool opens on Overview',
  );
  await s.click('.seg [role=tab]:has-text("Table")');
  ok(
    (await until(() => s.$('.tgr'))) &&
      (await s.evaluate(() => location.hash)) === '#pool/table' &&
      (await s.$eval('.seg [aria-selected=true]', (e) => e.textContent)) === 'Table',
    'Table is one click away',
  );
  await s.reload();
  ok((await has('Health Software')) && (await has('Fintech')), 'grouped by sector');
  await s.click('.chips button:has-text("Region")');
  ok((await has('Southeast')) && (await has('Midwest')), 'regrouped by region');
  await s.reload();
  ok(await has('Midwest'), 'the grouping is remembered');
  await s.click('.tgh:has-text("Midwest")');
  ok(await until(async () => !(await txt()).includes('Tallybank')), 'a group closes');
  await s.reload();
  ok((await has('Midwest')) && !(await txt()).includes('Tallybank'), 'and stays closed');
  await s.click('.tgh:has-text("Midwest")');
  await s.click('[data-a=tsort][data-k=name]');
  const names = await s.$$eval('.tgn b', (L) => L.map((x) => x.textContent));
  ok(names.indexOf('Oakdesk') < names.indexOf('Pillbox'), 'sorted by name');
  /* a folder with a rule */
  await s.click('.nf');
  await s.click('.fed .chips button:has-text("Health Software")');
  ok(await until(async () => (await s.inputValue('.fed [name=name]')) === 'Health Software'), 'a suggestion fills the form');
  ok(await has('2 companies in your pool match now'), 'says how many match');
  await s.selectOption('[data-fe=region]', 'Southeast');
  await s.fill('.fed [name=name]', 'Southern Health');
  await s.click('text=Create Folder');
  ok(await until(async () => (await st()).folders?.[0]?.name === 'Southern Health'), 'folder saved with the typed name');
  ok((await has('Oakdesk')) && (await has('Pillbox')) && !(await txt()).includes('Tallybank'), 'filled by its rule');
  if (shots) await s.screenshot({ path: shots + '/o1-folder.png' });
  const late = await add('Wardly', '', { Sector: 'Healthcare software', 'Based in': 'Durham, NC' });
  ok(await has('Wardly'), 'a new company joins by itself');
  await s.click('[data-a=fpick]');
  await s.fill('[data-pq]', 'tally');
  await s.click('.pkr:has-text("Tallybank") input');
  const F = (await st()).folders[0].id;
  ok(await until(async () => (await st()).co[tally].fold?.includes(F)), 'added by hand');
  await s.fill('[data-pq]', 'pill');
  await s.click('.pkr:has-text("Pillbox") input');
  ok(await until(async () => (await st()).co[pill].nofold?.includes(F)), 'taken out by hand');
  await s.click('[data-a=fpick]');
  ok(
    await until(async () => {
      const t = await txt();
      return t.includes('Tallybank') && !t.includes('Pillbox');
    }),
    'your changes win over the rule',
  );
  /* from a company page, and by dragging */
  await at('#co/' + late);
  await s.click('[data-a=fds]');
  await s.fill('[data-f=newfold] input', 'Partner Picks');
  await s.click('[data-f=newfold] button');
  ok(
    await until(async () => {
      const x = await st(),
        p = x.folders.find((y) => y.name === 'Partner Picks');
      return p && x.co[late].fold?.includes(p.id);
    }),
    'new folder from the company page',
  );
  if (shots) {
    await s.waitForTimeout(500);
    await s.screenshot({ path: shots + '/o2-company.png' });
  }
  await at('#pool/table');
  await until(() => s.$(`.tgr[data-id="${oak}"]`));
  await s.dragAndDrop(`.tgr[data-id="${oak}"]`, '.sf:has-text("Partner Picks")');
  ok(
    await until(async () => {
      const x = await st();
      return x.co[oak].fold?.includes(x.folders[1].id);
    }),
    'dragged into a folder',
  );
  await s.click('.chips button:has-text("Stage")');
  await send('stage', { id: pill, v: 'Meeting' });
  await until(() => s.$('.tg[data-drop=Meeting]'));
  await s.dragAndDrop(`.tgr[data-id="${oak}"]`, '.tg[data-drop=Meeting]');
  ok(await until(async () => (await st()).co[oak].stage === 'Meeting'), 'dragged to another stage');
  /* filters and views */
  await s.click('[data-a=fopen]');
  await s.selectOption('[data-tf=region]', 'Midwest');
  ok(
    await until(async () => {
      const t = await s.innerText('.tgw');
      return t.includes('Tallybank') && !t.includes('Oakdesk');
    }),
    'filtered',
  );
  await s.click('.fpop .btn:has-text("Show")');
  await s.click('[data-a=vname]');
  await s.fill('.vnf input', 'Midwest Only');
  await s.click('.vnf button:has-text("Save")');
  ok(await until(async () => (await st()).views?.length === 1 && /pool\/view/.test(s.url())), 'view saved');
  await s.reload();
  ok(await until(async () => (await s.textContent('h1')) === 'Midwest Only'), 'view opens from its address');
  await s.click('.sv:has-text("Raising Now")');
  ok(
    await until(async () => {
      const t = await s.innerText('.tgw');
      return t.includes('Oakdesk') && !t.includes('Tallybank');
    }),
    'built-in view',
  );
  await s.goBack();
  ok(await until(async () => (await s.textContent('h1')) === 'Midwest Only'), 'Back works');
  await s.click('[data-a=vd0]');
  await s.click('[data-a=vdel]');
  ok(await until(async () => !(await st()).views.length), 'view deleted');
  /* deleting a folder keeps its companies */
  await s.click('.sf:has-text("Southern Health")');
  await s.click('[data-a=fedit]');
  await s.click('[data-a=fdel0]');
  await s.click('[data-a=fdel]');
  ok(await until(async () => (await st()).folders.length === 1), 'folder deleted');
  ok(Object.keys((await st()).co).length === 4, 'its companies stay');
  const back = (await send('backup', {})).r;
  ok(back.S.folders.length === 1, 'folders are in the backup');
  await s.keyboard.press('Meta+k');
  await s.fill('#fq', 'partner');
  ok(await until(async () => /Folder/.test(await s.innerText('#fr'))), 'search finds folders');
  await s.keyboard.press('Escape');
  /* data saved before folders existed */
  delete back.S.folders;
  delete back.S.views;
  await send('restoreAll', { data: back });
  await at('#folder/new');
  await s.fill('.fed [name=name]', '<img src=x onerror=window.pwned=1>');
  await s.click('text=Create Folder');
  ok(await until(async () => (await st()).folders.length === 1), 'older data gains folders');
  ok(!(await s.evaluate(() => window.pwned)), 'names are shown as text');
  const c = (await send('add', { name: 'Ostrelle', url: 'ostrelle.test' })).r,
    p = await b.ctx.newPage();
  await p.goto('http://ostrelle.test/');
  await b.press(p);
  const fr = await b.frame(p);
  await send('fact', { id: c, k: 'Sector', v: 'Bakery software' });
  await fr.click('[data-a=fds]');
  await fr.click('.fdb input[type=checkbox]');
  ok(await until(async () => (await st()).co[c].fold?.length === 1), 'added from the pop-up');
  if (shots) {
    await p.waitForTimeout(400);
    await p.screenshot({ path: shots + '/o3-popup.png' });
  }
  const bad = b.errs.filter((x) => /extension/.test(x));
  ok(!bad.length, 'no script errors ' + bad[0]);
} catch (e) {
  f.push(e.message);
  console.log('  BROKE', e.message.slice(0, 400));
}
console.log(`${n - f.length} of ${n} passed`);
await b.close();
process.exit(f.length ? 1 : 0);
