/* Tidy Up, sorting new companies, and the profile page.   node test/extension_profile_test.mjs */
import * as C from '../extension/core.js';
import { open } from './browser.mjs';
import { calls, bad } from './mock_world.mjs';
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
    await new Promise((r) => setTimeout(r, 50));
  }
  return 0;
};
const b = await open({ grant: true, gid: '12-ab.apps.googleusercontent.com' }),
  s = await b.ctx.newPage();
b.ctx.setDefaultTimeout(6000);
const send = (op, args = {}) => s.evaluate(([op, args]) => chrome.runtime.sendMessage({ op, args }), [op, args]),
  st = () => b.state(),
  at = (h) =>
    s.evaluate((h) => {
      location.hash = h;
    }, h),
  txt = (q = '#v') => s.innerText(q),
  has = (t, q) => until(async () => (await txt(q)).includes(t)),
  shot = async (m) => {
    if (shots) {
      await s.waitForTimeout(900);
      await s.screenshot({ path: `${shots}/r-${m}.png` });
    }
  };
try {
  await s.goto(b.url('site.html'));
  ok(await until(() => s.$('#hi [data-a=google]')), 'opens on a sign-in screen');
  if (shots) {
    await s.waitForTimeout(1200);
    await s.screenshot({ path: shots + '/r-signin.png' });
  }
  await s.click('[data-a=notnow]');
  ok(await until(() => s.$('[data-f=addco]')), 'it can be skipped');
  await s.reload();
  await until(() => s.$('[data-f=addco]'));
  ok(!(await s.$('#hi')), 'and does not ask again');
  ok(await until(async () => (await st()).who?.name === 'Alex'), 'the greeting name becomes the profile name');
  ok(!(await s.$('.tdy')), 'nothing to tidy in an empty pool');
  await send('connect', { key: 'sk-ant-good' });
  const add = async (name, list, F = {}) =>
      (
        await send('add', {
          name,
          url: name.toLowerCase() + '.test',
          list,
          line: name + ' line',
          facts: Object.entries(F).map(([k, v]) => ({ k, v })),
        })
      ).r,
    co = async (id) => (await st()).co[id];
  for (const [x, l, p, k] of [
    ['Oakdesk', 'Demo Day', 'Raleigh, NC', 'Health software'],
    ['Pillbox', 'Demo Day', 'Atlanta, GA', 'Health software'],
    ['Tallybank', '', 'Chicago, IL', 'Payments'],
    ['Ledgerly', '', 'Chicago, IL', 'Payments'],
    ['Paywell', '', 'Austin, TX', 'Payments'],
  ])
    await add(x, l, { 'Based in': p, Sector: k });
  /* tidy up */
  ok(await until(() => s.$('.side .tdy')), 'the sidebar offers Tidy Up');
  await s.click('.side .tdy');
  ok(await has('5 companies have no folder'), 'counts the companies');
  const m0 = calls.length;
  ok((await txt()).includes('Fintech') && (await txt()).includes('Same sector'), 'names folders and says why');
  await shot('tidy');
  const nOn = await s.$$eval('.tdc[aria-checked=true]', (e) => e.length);
  ok(nOn > 0 && (await has(`Create ${nOn} Folder`)), 'button counts the ticks');
  await s.click('.tdc:has-text("Fintech")');
  ok(await has(nOn > 2 ? `Create ${nOn - 1} Folders` : nOn === 2 ? 'Create 1 Folder' : 'Pick the folders'), 'unticking changes the button');
  await s.click('.tdc:has-text("Fintech")');
  await s.click('[data-a=tidyup]');
  ok(await until(async () => (await st()).folders.length === nOn), 'folders are made');
  ok(
    (await st()).folders.some((x) => x.rule.sector === 'Fintech'),
    'and keep sorting by rule',
  );
  ok(await until(() => s.$('.sf:has-text("Fintech")')), 'they appear in the sidebar');
  ok(calls.length === m0, 'no tokens used');
  ok(Object.keys((await st()).co).length === 5, 'no company is lost');
  /* sorting by rule, as it arrives */
  const c1 = await add('Coinpress', '', { Sector: 'Payments' }),
    ff = (await st()).folders.find((x) => x.rule.sector === 'Fintech').id;
  ok((await co(c1)).sorted?.f.includes(ff), 'sorted on arrival');
  await at('#co/' + c1);
  ok(await has('Sorted into Fintech'), 'the company says where it went');
  ok(await s.$('.sf.got'), 'its folder is lit');
  await shot('sorted');
  await s.click('[data-a=unsort]');
  ok(await until(async () => !(await co(c1)).sorted && (await co(c1)).nofold.includes(ff)), 'undo takes it out');
  ok(await until(async () => !(await txt()).includes('Sorted into')), 'and the strip goes');
  await s.click('#toast [data-a=undo]');
  ok(await has('Sorted into Fintech'), 'undo can be undone');
  await s.click('[data-a=refile]');
  ok(await until(() => s.$('.fdb [data-infold]')), 'Change opens the folders');
  await s.click('.fdb label:has-text("Fintech")');
  ok(await until(async () => !(await co(c1)).sorted), 'your own change settles it');
  /* sorting by a question, only when no rule matches */
  const fm = (await send('folder', { name: 'Food Makers' })).r;
  await send('folder', { name: 'Southeast Only', rule: { region: 'West' } });
  const o = await add('Ostrelle');
  ok(!(await co(o)).sorted, 'nothing known, nothing sorted');
  const q = () => calls.filter((c) => /file one company into/.test(JSON.stringify(c.system))),
    idle = () => until(async () => (await co(o)).built && !Object.keys((await st()).jobs).length, 25000);
  await send('build', {
    id: o,
    got: {
      info: {},
      pages: [
        {
          url: 'https://ostrelle.test/',
          title: 'Ostrelle',
          text:
            'Daily production planning for small bakeries. 42 bakeries already plan with us. ' +
            'Production planning software for small bakeries. '.repeat(6),
        },
      ],
    },
  });
  ok(await idle(), 'profile built');
  ok(q().length === 1 && q()[0].model === 'claude-haiku-5-5', 'one question to the light model');
  const asked = JSON.stringify(q()[0]?.messages);
  ok(/Food Makers/.test(asked) && !/Southeast Only/.test(asked), 'only folders about a subject are offered');
  ok((await co(o)).fold?.includes(fm), 'filed where it said');
  await at('#co/' + o);
  ok((await has('Sorted into Food Makers')) && (await has('Plans the daily bake for bakeries')), 'with the reason');
  await shot('asked');
  const p = await b.ctx.newPage();
  await p.goto('http://ostrelle.test/');
  await b.press(p);
  const fr = await b.frame(p);
  ok(fr && (await until(async () => (await fr.innerText('body')).includes('Sorted into Food Makers'))), 'the pop-up says so too');
  if (shots) {
    await p.waitForTimeout(500);
    await p.screenshot({ path: shots + '/r-popup.png' });
  }
  await p.close();
  await s.bringToFront();
  await send('unsort', { id: o });
  await send('build', { id: o });
  await until(async () => Object.keys((await st()).jobs).length);
  await until(async () => !Object.keys((await st()).jobs).length, 25000);
  ok(q().length === 1 && !(await co(o)).sorted, 'looking again never re-sorts');
  await at('#ai');
  await s.click('.ptg:has-text("Sort New Companies")');
  ok(await until(async () => (await st()).ai.sort === false), 'sorting can be turned off');
  const c2 = await add('Mintline', '', { Sector: 'Payments' });
  ok(!(await co(c2)).sorted, 'and stays off');
  /* about you */
  await s.click('.side .meb');
  ok(await until(() => s.$('[data-a=pe][data-k=work]')), 'the name opens the profile');
  await shot('one');
  await s.click('[data-k=work]');
  ok(await until(() => s.evaluate(() => document.activeElement.name === 'role')), 'a press on a row opens it, ready to type');
  ok(!/email you wrote|Next Email|Draft/i.test(await txt()), 'no email drafting here');
  await s.fill('[name=role]', 'Nope');
  await s.keyboard.press('Escape');
  ok((await until(async () => !(await s.$('[name=role]')))) && !(await st()).who?.role, 'Escape changes nothing');
  await s.click('[data-k=work]');
  await s.fill('[name=role]', 'Associate');
  await s.fill('[name=firm]', 'Oak <b>Capital');
  await send('shade', { k: 'corona' });
  await s.waitForTimeout(200);
  ok((await s.inputValue('[name=firm]')) === 'Oak <b>Capital', 'half-typed text survives a change elsewhere');
  await s.press('[name=firm]', 'Enter');
  ok(
    await until(async () => {
      const w = (await st()).who;
      return w.role === 'Associate' && w.firm === 'Oak <b>Capital';
    }),
    'Enter saves',
  );
  ok(!(await s.$('.meh b')), 'typed text is shown as text');
  await shot('about');
  await send('outreach', { id: o });
  ok(await until(async () => (await co(o)).draft && !Object.keys((await st()).jobs).length), 'draft written');
  const d = (await co(o)).draft.body,
    sent = JSON.stringify(calls.at(-1));
  ok(/Alex\nAssociate, Oak <b>Capital$/.test(d) && !d.includes('[Your name]'), 'signed on this computer');
  ok(!/Alex|Associate|Oak/.test(sent), 'nothing about you reaches Claude');
  /* shades: one press recolours the site, the choice is saved, and the pop-up follows */
  {
    const v = (x, k) => x.evaluate((k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), k),
      r1 = await s.$$eval('.swq', (L) => L.length);
    ok(r1 === 12, 'the gradients and Black And White sit in one row');
    await s.click('.see');
    await until(() => s.$('.shd'));
    const n = await s.$$eval('.shd', (L) => L.length);
    ok(
      n === C.SHADES.length && n === 18 && (await v(s, '--leaf')) === C.SHADES[0].leaf && C.SHADES[0].id === 'corona',
      'eighteen looks, starting on Arc Default',
    );
    ok(
      await s.$$eval('.ga .shd i', (L) =>
        Promise.all(
          L.map((i) => {
            const m = new Image();
            m.src = getComputedStyle(i).backgroundImage.slice(5, -2);
            return m.decode().then(() => m.naturalWidth);
          }),
        ).then((w) => w.length === 11 && w.every((x) => x === 300)),
      ),
      'eleven gradients show their picture',
    );
    ok(
      await s.evaluate(
        async (L) => (await Promise.all(L.map(async (k) => (await fetch(`assets/g/${k}.jpg`)).ok))).every(Boolean),
        C.SHADES.filter((x) => x.art).map((x) => x.id),
      ),
      'each has its large picture',
    );
    ok(
      await s.evaluate(() => /corona\.jpg/.test(getComputedStyle(document.querySelector('.sun')).backgroundImage)),
      'the sun is cut from the gradient',
    );
    await s.click('.shd[data-k=undertow]');
    ok(await until(async () => /undertow/.test(await v(s, '--art'))), 'another gradient changes the picture');
    ok((await st()).look === 'undertow' && C.SHADES[0].id === 'corona', 'and leaves the default alone');
    await s.click('.shd[data-k=mono]');
    ok(
      await until(async () => (await v(s, '--leaf')) === '#f4f4f4' && (await v(s, '--fill')) === 'none' && !(await s.$('html.art'))),
      'Black And White has no colour and no picture',
    );
    await s.click('.shd[data-k=ember]');
    ok(
      await until(async () => (await st()).look === 'ember' && (await v(s, '--leaf')) === '#f7cfcd'),
      'a press changes the colour and saves it',
    );
    ok(
      (await s.$eval('.side .si[aria-current]', (e) => getComputedStyle(e).backgroundColor)) === 'rgb(247, 207, 205)',
      'what is selected takes the shade',
    );
    const q = await b.ctx.newPage();
    await q.goto(b.url('panel.html'));
    ok(await until(async () => (await v(q, '--leaf')) === '#f3c0bf'), 'the pop-up follows');
    await q.close();
    await s.bringToFront();
    await s.reload();
    ok(await until(async () => (await v(s, '--leaf')) === '#f7cfcd'), 'still there after a reload');
    ok((await send('shade', { k: 'nope' })).e && (await st()).look === 'ember', 'an unknown shade is refused');
    await until(() => s.$('.swq'));
    ok(await s.$('.swq[data-k=ember][aria-pressed=true]'), 'a plain colour in use joins the row');
    await s.click('.swq[data-k=corona]');
    ok(
      await until(async () => (await v(s, '--leaf')) === C.SHADES[0].leaf && /gradient/.test(await v(s, '--fill'))),
      'back to Arc Default',
    );
    ok(await s.locator('.side .firm svg').isVisible(), 'the logo is in the sidebar');
  }
  /* photo */
  const png = Buffer.from(
    (
      await s.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 300;
        c.height = 500;
        const g = c.getContext('2d');
        g.fillStyle = '#4a7';
        g.fillRect(0, 0, 300, 500);
        return c.toDataURL('image/png');
      })
    ).split(',')[1],
    'base64',
  );
  await s.setInputFiles('.meh .avl [data-photo]', { name: 'me.png', mimeType: 'image/png', buffer: png });
  ok(await until(async () => /^data:image\/webp/.test((await st()).who.pic || '')), 'photo saved');
  ok(
    await until(() =>
      s.evaluate(() => {
        const i = document.querySelector('.meb .av img');
        return i && i.naturalWidth === 256 && i.naturalHeight === 256;
      }),
    ),
    'square, and in the sidebar',
  );
  await shot('photo');
  await s.setInputFiles('.meh .avl [data-photo]', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  ok(await has('not a picture', '#toast'), 'a bad file is refused');
  ok((await send('who', { set: { pic: 'https://x.test/a.png' } })).e, 'links are never stored as photos');
  await s.click('[data-a=nopic]');
  ok(await until(async () => !(await st()).who.pic), 'photo removed');
  /* google, with a stand-in for the sign-in window */
  await s.evaluate(() => {
    window.mode = 'bad';
    chrome.identity.launchWebAuthFlow = async ({ url }) => {
      window.asked = url;
      const q = new URL(url).searchParams;
      if (window.mode === 'shut') throw Error('The user did not approve access.');
      const k = {
          iss: 'https://accounts.google.com',
          aud: q.get('client_id'),
          nonce: window.mode === 'bad' ? 'other' : q.get('nonce'),
          exp: Date.now() / 1000 + 900,
          name: 'Alex Tést',
          email: 'a@test.test',
        },
        e = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(k))))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=/g, '');
      return q.get('redirect_uri') + '#id_token=h.' + e + '.s';
    };
  });
  await s.click('.pcd [data-a=google]');
  ok((await has('could not be checked', '#toast')) && !(await st()).who.google, 'an answer that was not asked for is refused');
  await s.evaluate(() => {
    window.mode = 'shut';
  });
  await s.click('.pcd [data-a=google]');
  ok(await has('closed before', '#toast'), 'closing the window is fine');
  await s.evaluate(() => {
    window.mode = 'ok';
  });
  await s.click('.pcd [data-a=google]');
  ok(await until(async () => (await st()).who.google === 'a@test.test'), 'signs in');
  const gw = (await st()).who;
  ok(gw.name === 'Alex Tést' && gw.email === 'a@test.test' && gw.role === 'Associate', 'fills the blanks, keeps what you typed');
  ok(/scope=openid\+email\+profile/.test(await s.evaluate(() => window.asked)), 'asks only for name, email and photo');
  await shot('signed');
  await s.click('[data-a=gout]');
  ok(await until(() => s.$('#hi [data-a=google]')), 'signing out returns to sign-in');
  await s.click('#hi [data-a=google]');
  ok(
    (await until(async () => (await st()).who.google)) && (await until(async () => !(await s.$('#hi:not([inert])')))),
    'one press signs back in',
  );
  await s.click('[data-a=gout]');
  await s.click('[data-a=notnow]');
  ok(
    await until(async () => {
      const w = (await st()).who;
      return !w.google && w.name === 'Alex Tést';
    }),
    'signing out keeps the profile',
  );
  await s.click('[data-k=name]');
  await s.fill('[name=name]', 'Alex');
  await s.click('[data-k=email]');
  await until(async () => (await st()).who.name === 'Alex');
  /* record and taste */
  await s.click('.prw:has-text("Track Record")');
  ok(await has('No decisions yet'), 'an empty record says so');
  await s.click('.bk');
  await s.click('.prw:has-text("Your Taste")');
  ok(await has('Shows up after 5 meetings'), 'taste waits for enough meetings');
  const P = Object.values((await st()).co).filter((c) => /Tally|Ledger|Paywell|Coinpress|Mintline/.test(c.name));
  for (const c of P) await send('call', { id: c.id, v: 'Meet' });
  await send('why', { id: P.at(-1).id, v: 'Knows the buyer' });
  await send('call', { id: o, v: 'Pass' });
  ok((await has('5 of your 5 meetings')) && (await has('In Thesis')), 'patterns appear at five');
  await shot('taste');
  await s.click('.bk');
  ok((await has('You lean toward')) && (await has('6 decisions, 5 meetings')), 'the rows sum it up');
  await s.click('.prw:has-text("Track Record")');
  ok((await has('5 of 5')) && (await has('knows the buyer')), 'yes by sector, and latest calls');
  ok(await until(async () => /6\s*Decisions/.test(await txt())), 'decisions counted');
  await shot('record');
  await s.click('.cl2');
  ok(await until(() => s.evaluate(() => /^#co\//.test(location.hash))), 'a call opens its company');
  /* a suggestion lands in the thesis unsaved */
  const T = (await st()).th;
  await send('thesis', { th: { ...T, sectors: ['Climate'] }, what: 'test' });
  const v = (await st()).th.v;
  await at('#me/taste');
  await s.click('.lean [data-a=learn]');
  ok(await has(`Save Version ${v + 1}`), 'opens the thesis with the change ready');
  ok((await st()).th.v === v, 'nothing is saved until you say so');
  await s.click('[data-a=tsave]');
  ok(await until(async () => (await st()).th.sectors.includes('Fintech')), 'then it is');
  /* backup keeps it, small screens reach it */
  const B = (await send('backup')).r;
  ok(B.S.who.role === 'Associate', 'the profile is in the backup');
  delete B.S.who;
  ok(!(await send('restoreAll', { data: B })).e, 'older backups open');
  await s.reload();
  ok(await until(async () => (await st()).who?.name === 'Alex'), 'and get a name again');
  await s.setViewportSize({ width: 420, height: 860 });
  await at('#pool');
  await s.click('.mob .si:has-text("Profile")');
  ok(await until(() => s.$('[data-k=work]')), 'reachable on a phone');
  await s.click('[data-k=work]');
  await s.waitForTimeout(150);
  ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'and fits while editing');
  for (const h of ['#me/about', '#me/record', '#me/taste', '#tidy']) {
    await at(h);
    await s.waitForTimeout(150);
    ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll ' + h);
  }
  ok(!b.errs.filter((x) => /extension/.test(x)).length, 'no script errors ' + b.errs[0]);
  ok(!bad.length, 'Claude requests are well formed ' + bad[0]);
} catch (e) {
  f.push(e.message);
  console.log('  BROKE', e.message.slice(0, 400));
}
console.log(`${n - f.length} of ${n} passed`);
await b.close();
process.exit(f.length ? 1 : 0);
