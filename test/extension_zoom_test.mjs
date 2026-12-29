/* Welcome, company zoom, gliding selection, row peek and the growing filter.   node test/extension_zoom_test.mjs */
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
  shots = process.env.SHOTS;
const until = async (g, t = 6000) => {
  for (const s = Date.now(); Date.now() - s < t;) {
    const v = await Promise.resolve()
      .then(g)
      .catch(() => 0);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 20));
  }
  return 0;
};
const b = await open({ hello: true }),
  s = await b.ctx.newPage(),
  shot = async (m) => shots && s.screenshot({ path: `${shots}/z-${m}.png` }),
  w = (ms) => s.waitForTimeout(ms);
b.ctx.setDefaultTimeout(6000);
const css = (q, p) => s.$eval(q, (e, p) => getComputedStyle(e)[p], p),
  gone = (q) => until(async () => !(await s.$(q)));
try {
  await s.goto(b.url('site.html'));
  await until(() => s.$('[data-f=addco]'));
  ok(!(await s.$('#hi')), 'no welcome while the pool is empty');
  await s.evaluate(async () => {
    const { S } = await chrome.storage.local.get('S'),
      at = new Date().toISOString(),
      F = (v) => [{ v, s: [{ src: 'Website', url: '', q: '', at }], at }];
    for (let i = 0; i < 40; i++) {
      const id = 'k' + i;
      S.co[id] = {
        id,
        name: ['Oakdesk', 'Phaidra', 'Kiteline', 'Loafly'][i % 4] + (i > 3 ? ' ' + i : ''),
        line: 'Software for small teams',
        url: id + '.test',
        icon: '',
        about: [],
        saved: true,
        stage: ['Researching', 'Meeting'][i % 2],
        facts:
          i === 3
            ? {}
            : {
                'Raising now': F('Yes, $2M'),
                CEO: F('Ines Dufort'),
                Customers: F('42 customers'),
                'Based in': F(i % 2 ? 'Atlanta, GA' : 'London, UK'),
              },
        changes: [],
        notes: i === 1 ? [{ id: 'n', t: 'Met at demo day', at, kind: 'note' }] : [],
        built: i === 3 ? '' : at,
        recs: [],
        calls: [],
        draft: null,
        followUp: '',
        a: null,
        at,
        by: 'me',
      };
    }
    await chrome.runtime.sendMessage({ op: 'restoreAll', args: { data: { app: 'Arc', S } } });
  });
  await w(500);
  await s.evaluate(() => {
    location.hash = '';
  });
  await s.reload();
  ok(await until(() => s.$('#hi .btn')), 'the first look of the day is the welcome');
  await w(900);
  await shot('hi');
  const t = await s.innerText('#hi');
  ok(
    /^(Arc\s+)?Good (morning|afternoon|evening), Alex/.test(t) && /Continue$/.test(t.trim()) && !/need|Open Pool/.test(t),
    'a greeting and Continue, nothing else',
  );
  const mid = await s.evaluate(() => {
    const r = document.createRange(),
      h = document.querySelector('#hi h1');
    r.selectNodeContents(h);
    const a = r.getBoundingClientRect(),
      b = document.querySelector('#hi .btn').getBoundingClientRect(),
      u = document.querySelector('.sun').getBoundingClientRect(),
      f = parseFloat(getComputedStyle(h).fontSize),
      g = document.createElement('canvas').getContext('2d');
    g.font = getComputedStyle(h).font;
    const m = g.measureText('G'),
      base = a.top + (a.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    return {
      x: (a.left + a.right) / 2 - innerWidth / 2,
      bx: (b.left + b.right) / 2 - innerWidth / 2,
      y: (base - m.actualBoundingBoxAscent + b.bottom) / 2 - innerHeight / 2,
      sx: (u.left + u.right) / 2 - innerWidth / 2,
      sy: (u.top + u.bottom) / 2 - innerHeight / 2,
    };
  });
  console.log(JSON.stringify(mid));
  ok(
    Object.values(mid).every((v) => Math.abs(v) < 2),
    'dead centre, with the sun',
  );
  ok((await css('#stage', 'visibility')) === 'hidden', 'nothing behind it');
  ok(
    await s.evaluate(() => {
      const r = document.querySelector('.sun').getBoundingClientRect();
      return Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2 && Math.abs(r.top + r.height / 2 - innerHeight / 2) < 2;
    }),
    'the sun sits in the middle',
  );
  await s.click('#hi .btn');
  ok(await gone('#hi'), 'it goes away');
  ok((await css('#stage', 'visibility')) === 'visible', 'the pool is there');
  await w(1300);
  await s.reload();
  await until(() => s.$('.board .kc'));
  await w(200);
  ok(!(await s.$('#hi')), 'once a day only');
  await s.evaluate(() => localStorage.setItem('hello', '"x"'));
  await s.goto(b.url('site.html#co/k1'));
  await s.reload();
  await until(() => s.$('.coh'));
  ok(!(await s.$('#hi')), 'never in front of a company you asked for');
  await s.goto(b.url('site.html#pool/table'));
  await s.reload();
  await until(() => s.$('#hi .btn'));
  await s.keyboard.press('Escape');
  ok(await gone('#hi'), 'Escape skips it');
  await w(1200);
  /* zoom */
  await s.evaluate(() => scrollTo(0, 700));
  await w(150);
  const id = await s.$$eval('.tgr[data-id]', (L) => L.find((e) => e.getBoundingClientRect().top > 300).dataset.id),
    y0 = await s.evaluate(() => scrollY),
    from = await s.$eval(`.tgr[data-id=${id}] .tile`, (e) => e.getBoundingClientRect().top);
  const p1 = await s.evaluate(async (id) => {
    document.querySelector(`.tgr[data-id=${id}]`).click();
    await new Promise(requestAnimationFrame);
    const t = document.querySelector('#sky .tile'),
      a = t?.getBoundingClientRect();
    return {
      top: a?.top,
      w: a?.width,
      n: document.querySelectorAll('#sky>*').length,
      hid: getComputedStyle(document.querySelector('.coh .tile')).visibility,
    };
  }, id);
  ok(p1.n === 2 && Math.abs(p1.top - from) < 40 && p1.w < 45, 'the logo and name leave from the row ' + JSON.stringify(p1));
  ok(p1.hid === 'hidden', 'never shown twice');
  await w(120);
  await s.evaluate(() => dispatchEvent(new HashChangeEvent('hashchange')));
  ok(await s.$('#sky'), 'a redraw does not cut it short');
  await shot('fly');
  ok((await gone('#sky')) && (await css('.coh .tile', 'visibility')) === 'visible' && !(await s.$('.aloft')), 'and land in the header');
  await w(700);
  const back = await s.evaluate(async () => {
    history.back();
    await new Promise((r) => addEventListener('popstate', r, { once: true }));
    await new Promise((r) => setTimeout(r, 60));
    return { sky: !!document.querySelector('#sky'), y: scrollY };
  });
  ok(Math.abs(back.y - y0) < 5, `Back returns to the same place (${y0}, ${back.y})`);
  ok(back.sky, 'and flies home');
  ok((await gone('#sky')) && !(await s.$('.aloft')), 'to its row');
  await w(400);
  /* peek */
  await s.evaluate(() => scrollTo(0, 0));
  await w(100);
  await s.hover('.tgr[data-id=k1]');
  await w(150);
  ok(!(await s.$('#peek.on')), 'passing over shows nothing');
  ok(await until(() => s.$('#peek.on')), 'resting on a row shows the peek');
  await w(300);
  await shot('peek');
  const pk = await s.innerText('#peek');
  ok(
    /Phaidra/.test(pk) && /\$2M/.test(pk) && /Ines Dufort/.test(pk) && /42 customers/.test(pk) && /Met at demo day/.test(pk),
    'with its key facts',
  );
  ok(
    await s.evaluate(() => {
      const r = document.querySelector('#peek').getBoundingClientRect();
      return r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight;
    }),
    'inside the window',
  );
  await s.hover('.tgr[data-id=k3]');
  ok(await until(async () => /Not screened yet/.test(await s.innerText('#peek'))), 'an empty company says so');
  await s.hover('h1');
  ok(await gone('#peek.on'), 'leaves with the pointer');
  await s.hover('.tgr[data-id=k1]');
  await until(() => s.$('#peek.on'));
  await s.click('.tgr[data-id=k1]');
  ok(!(await s.$('#peek.on')) && (await until(() => s.$('.coh'))), 'never blocks the click');
  /* glide */
  await gone('#sky');
  await w(500);
  await s.click('.side .si:has-text("Thesis")');
  ok(await s.$('.glide'), 'the highlight glides');
  ok(
    await s.evaluate(() => document.querySelector('.glide').compareDocumentPosition(document.querySelector('.side .si')) & 4),
    'behind the labels',
  );
  await w(60);
  await shot('glide');
  ok(
    (await gone('.glide')) && !(await s.$('.gd')) && /Thesis/.test(await s.innerText('.side .si[aria-current]')),
    'and settles on the new page',
  );
  /* filter */
  await s.click('.side .si:has-text("Pool")');
  await until(() => s.$('.board'));
  await s.click('.seg [role=tab]:has-text("Table")');
  await until(() => s.$('.tbar'));
  await w(500);
  const y = await s.$eval('.tgw', (e) => e.getBoundingClientRect().top);
  await s.click('[data-a=fopen]');
  await w(70);
  await shot('grow');
  await w(400);
  await shot('filter');
  ok((await s.$eval('.tgw', (e) => e.getBoundingClientRect().top)) === y, 'the table does not jump');
  ok(await s.evaluate(() => document.activeElement.matches('.fpop')), 'the panel takes the keyboard');
  await s.keyboard.press('Tab');
  ok(await s.evaluate(() => document.activeElement.matches('.fpop select')), 'Tab goes to the first choice');
  await s.selectOption('[data-tf=region]', 'Southeast');
  ok(await until(async () => /Show 19/.test(await s.innerText('.fpop'))), 'counts what matches');
  ok(await s.evaluate(() => document.activeElement.dataset.tf === 'region'), 'keeps your place on the keyboard');
  await s.click('.fpop .btn:has-text("Show 19")');
  ok((await gone('.fpop')) && /Filter \(1\)/.test(await s.innerText('.tbar')), 'folds back into the button');
  await s.click('[data-a=fopen]');
  await w(350);
  await s.keyboard.press('Escape');
  ok(await gone('.fpop'), 'Escape folds it');
  await s.click('[data-a=fopen]');
  await w(350);
  await s.click('h1');
  ok(await gone('.fpop'), 'so does a press elsewhere');
  await s.click('[data-a=fopen]');
  await w(350);
  await s.click('[data-a=fclear]');
  ok((await gone('.fpop')) && !/\(1\)/.test(await s.innerText('.tbar')), 'clears');
  await s.setViewportSize({ width: 420, height: 860 });
  await w(200);
  await s.click('[data-a=fopen]');
  await w(400);
  await shot('phone');
  ok(
    await s.evaluate(() => {
      const r = document.querySelector('.fpop').getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
    }),
    'fits a phone',
  );
  await s.keyboard.press('Escape');
  await gone('.fpop');
  await s.setViewportSize({ width: 1400, height: 900 });
  /* name */
  await s.evaluate(() => {
    location.hash = 'me';
  });
  await s.click('[data-a=pe][data-k=name]');
  await s.fill('[name=name]', 'Sam');
  await s.press('[name=name]', 'Enter');
  await until(async () => (await b.state()).who?.name === 'Sam');
  await s.evaluate(() => localStorage.setItem('hello', '"x"'));
  await s.goto(b.url('site.html#pool/table'));
  await s.emulateMedia({ reducedMotion: 'reduce' });
  await s.reload();
  ok(await until(async () => /, Sam/.test(await s.innerText('#hi'))), 'greets by the name you set');
  await s.keyboard.press('Enter');
  ok(await gone('#hi'), 'Enter continues');
  await until(() => s.$('.tgr[data-id=k1]'));
  await s.click('.tgr[data-id=k1]');
  ok(!(await s.$('#sky')) && (await s.$('.coh')), 'still for people who ask for less movement');
  ok(!b.errs.length, 'no script errors ' + b.errs[0]);
} catch (e) {
  f.push(e.message.slice(0, 500));
  await shot('broke');
}
console.log(`${n - f.length} of ${n} passed`, f);
await b.close();
process.exit(f.length ? 1 : 0);
