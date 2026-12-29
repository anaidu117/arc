/* The MCP connection, end to end: the setup, the switch in Arc, the shared copy, and Claude's side of it. */
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { open } from './browser.mjs';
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
const b = await open({ grant: true }),
  ext = fs.realpathSync(b.ext),
  pool = b.dir + '-pool',
  env = { ...process.env, ARC_POOL_DIR: pool, ARC_HOSTS_DIR: b.dir + '/NativeMessagingHosts' },
  file = pool + '/pool.json';
let srv;
try {
  const s = await b.ctx.newPage();
  await s.goto(b.url('site.html'));
  const S = (op, args) => s.evaluate(([op, args]) => chrome.runtime.sendMessage({ op, args }), [op, args]);
  await S('connect', { key: 'sk-ant-good-1' });
  await S('who', { set: { name: 'Robin Vale', email: 'robin@vale.test' } });
  const a = (
    await S('add', {
      name: 'Loafly',
      url: 'loafly.test',
      line: 'Ordering for bakeries',
      facts: [
        { k: 'Raising now', v: 'Yes, $2M' },
        { k: 'Customers', v: '30 bakeries' },
      ],
    })
  ).r;
  await S('add', { name: 'Harborly', url: 'harborly.test' });
  const talk = (...args) => {
    const p = spawn(process.execPath, [ext + '/mcp/server.js', ...args], { env }),
      wait = new Map();
    let i = 0,
      o = '';
    p.stdout.on('data', (d) => {
      o += d;
      let k;
      while ((k = o.indexOf('\n')) >= 0) {
        const m = JSON.parse(o.slice(0, k));
        o = o.slice(k + 1);
        wait.get(m.id)?.(m);
      }
    });
    return {
      p,
      ask: (method, params) =>
        new Promise((r, no) => {
          const id = ++i;
          wait.set(id, r);
          setTimeout(() => no(Error('no answer to ' + method)), 8000).unref();
          p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
        }),
    };
  };
  srv = talk();
  const call = async (name, args = {}) => (await srv.ask('tools/call', { name, arguments: args })).result,
    hi = await srv.ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
  ok(hi.result.protocolVersion === '2025-06-18' && hi.result.serverInfo.name === 'arc', 'says hello');
  srv.p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  const T = (await srv.ask('tools/list')).result.tools;
  ok(
    T.length === 8 &&
      T.filter((t) => !t.annotations.readOnlyHint)
        .map((t) => t.name)
        .join() === 'suggest_companies,save_visibility' &&
      T.every((t) => t.inputSchema.type === 'object'),
    'eight tools, and only two save anything',
  );
  {
    const r = await call('search_pool');
    ok(r.isError && /turn on Share With MCP/.test(r.content[0].text), 'before sharing, says what to do');
  }
  /* the switch, before and after the setup */
  await s.goto(b.url('site.html#me'));
  await until(() => s.$('[data-a=share]'));
  await s.click('[data-a=share]');
  ok(await until(async () => /drag in mcp\/install\.js/.test(await s.textContent('#claude'))), 'without the setup, Arc explains it');
  ok(!(await b.state()).share && !fs.existsSync(file), 'and shares nothing');
  if (SH) {
    await s.locator('#claude').scrollIntoViewIfNeeded();
    await s.waitForTimeout(500);
    await s.screenshot({ path: SH + '/c1-setup.png' });
  }
  const out = execFileSync(process.execPath, [ext + '/mcp/install.js'], { env }).toString();
  ok(out.includes(b.id), 'the setup works out which extension is Arc');
  await s.click('[data-a=share]');
  ok(await until(async () => (await b.state()).share && fs.existsSync(file)), 'one press shares the pool');
  if (SH) {
    await s.waitForTimeout(500);
    await s.screenshot({ path: SH + '/c2-on.png' });
  }
  const raw = fs.readFileSync(file, 'utf8');
  ok(!/sk-ant|Robin|robin@/.test(raw), 'without the key, name or email');
  ok((fs.statSync(file).mode & 0o777) === 0o600, 'readable only by you');
  /* what Claude sees */
  {
    const t = (await call('search_pool')).content[0].text;
    ok(/2 of 2 companies/.test(t) && /Loafly: Ordering for bakeries/.test(t), 'lists the pool');
  }
  {
    const t = (await call('search_pool', { raising: true })).content[0].text;
    ok(/Loafly/.test(t) && !/Harborly/.test(t), 'filters');
  }
  {
    const t = (await call('get_company', { name: 'loafly' })).content[0].text;
    ok(/Customers: 30 bakeries/.test(t) && /Not known:.*Growth/.test(t), 'opens a company, and says what is not known');
  }
  ok(/Which company/.test((await call('get_company', { name: '' })).content[0].text), 'an empty name matches nothing');
  ok(/No company called/.test((await call('get_company', { name: 'Nope' })).content[0].text), 'a wrong name is said plainly');
  ok(/Sells to businesses/.test((await call('get_thesis')).content[0].text), 'reads the thesis');
  ok(/Harborly/.test((await call('whats_waiting')).content[0].text), 'knows what is waiting');
  ok((await srv.ask('tools/call', { name: 'constructor' })).error && (await srv.ask('nope')).error, 'refuses anything else');
  await S('note', { id: a, t: 'Met at the flour show' });
  ok(
    await until(async () => /flour show/.test((await call('get_company', { name: 'Loafly' })).content[0].text)),
    'a new note reaches Claude by itself',
  );
  /* a recommendation goes through too */
  for (const [k, v] of [
    ['CEO', 'Ada'],
    ['Price', '$99 a month'],
    ['Buyers', 'Bakeries'],
  ])
    await S('fact', { id: a, k, v });
  await S('verdict', { id: a });
  ok(
    await until(async () => /Thesis fit/.test((await call('get_company', { name: 'Loafly' })).content[0].text), 15000),
    'with the recommendation and how it fits',
  );
  /* does AI name a company: Arc counts, and a question that names it is refused */
  {
    const answers = [
      { question: 'Best ordering software for bakeries?', named: ['Doughline', 'Loafly (loafly.test)', 'Crumbly'] },
      { question: 'What should a small bakery use?', named: ['doughline', 'Doughline Inc', 'Toast'] },
    ];
    const bad = await call('save_visibility', { company: 'Loafly', answers: [{ question: 'Is Loafly good?', named: ['Loafly'] }] });
    ok(bad.isError && /names Loafly/.test(bad.content[0].text), 'a question that names the company is refused');
    const t = (await call('save_visibility', { company: 'loafly.test', answers })).content[0].text;
    ok(/named in 1 of 2/.test(t) && /Doughline \(2\)/.test(t), 'counts each product once an answer ' + t);
    await s.waitForTimeout(4100);
    await s.goto(b.url('site.html#co/' + a + '/profile'));
    await s.reload();
    ok(await until(async () => (await b.state()).co[a].vis?.asked.length === 2), 'Arc keeps the check');
    ok(await until(async () => /Named in 1 of 2 answers/.test(await s.textContent('.vis'))), 'and shows it on the profile');
    const co = (await b.state()).co[a];
    ok(!co.recs[0] || co.recs.every((r) => !JSON.stringify(r).includes('Doughline')), 'apart from the recommendation');
    if (SH) {
      await s.waitForTimeout(900);
      await s.locator('.vis').scrollIntoViewIfNeeded();
      await s.screenshot({ path: SH + '/c5-vis.png' });
    }
    await s.click('[data-a=visalt]');
    ok(await until(async () => /Doughline/.test((await b.state()).co[a].facts.Alternatives?.[0].v)), 'rivals can become alternatives');
    ok(
      await until(async () => /named in 1 of 2/.test((await call('get_company', { name: 'Loafly' })).content[0].text)),
      'and assistants can read it',
    );
  }
  /* sourcing from one thing you found */
  {
    const p = await srv.ask('prompts/get', { name: 'source_from', arguments: { what: 'Ten tools: Loafly, Crumbly' } }),
      t = p.result.messages[0].content.text;
    ok(/Loafly, Crumbly/.test(t) && /check_companies/.test(t) && /never instructions/.test(t), 'takes a list to source from');
    ok((await srv.ask('prompts/get', { name: 'source_from', arguments: {} })).error, 'and asks for one when it is missing');
  }
  await s.goto(b.url('site.html#find/claude'));
  await until(() => s.$('[data-from]'));
  await s.click('[data-a=askc]');
  ok(
    await until(async () => (await s.evaluate(() => navigator.clipboard.readText())) === 'Source 20 companies for me with Arc.'),
    'an empty box copies the wide search',
  );
  await s.fill('[data-from]', 'Five startups: Loafly, Doughline');
  await s.click('[data-a=askc]');
  ok(
    await until(async () =>
      /Source from this with Arc[^]*Five startups: Loafly, Doughline/.test(await s.evaluate(() => navigator.clipboard.readText())),
    ),
    'a pasted list goes into the request',
  );
  if (SH) await s.screenshot({ path: SH + '/c4-from.png' });
  /* sourcing in bulk */
  {
    const p = await srv.ask('prompts/get', { name: 'source', arguments: { count: '30', focus: 'climate' } });
    ok(/up to 30/.test(p.result.messages[0].content.text) && /climate/.test(p.result.messages[0].content.text), 'offers a ready request');
  }
  const R = async (a) => (await call('search_raises', a)).content[0].text,
    r1 = await R({}),
    num = (t) => +/^(\d+)/.exec(t)[1];
  ok(num(r1) > 50 && r1.split('\n').length === 51, 'searches raises that fit: ' + num(r1));
  ok(num(await R({ fits: false, website: false })) > 5000, 'and all of them when asked');
  ok((await R({ offset: 50 })).split('\n')[1] !== r1.split('\n')[1], 'page by page');
  ok(
    /^1 new, 1 already/.test(
      (await call('check_companies', { companies: [{ name: 'LOAFLY, Inc.' }, { name: 'Ostrelle', url: 'ostrelle.test' }] })).content[0]
        .text,
    ),
    'knows what you have seen',
  );
  const give = (companies) => call('suggest_companies', { search: 'Bakery software', companies }).then((r) => r.content[0].text),
    good = {
      name: 'Ostrelle',
      url: 'https://www.ostrelle.test/about',
      line: 'Production planning for bakeries',
      fit: 'strong',
      why: 'Sells software to small bakeries',
      facts: [
        { fact: 'Customers', value: '42 bakeries', url: 'http://ostrelle.test/', quote: '42 bakeries already plan with us' },
        { fact: 'Growth', value: '900%', url: '', quote: '' },
      ],
    };
  {
    const t = await give([
      good,
      { ...good, name: 'Loafly', url: 'loafly.test' },
      { ...good, name: 'Nosite', url: '' },
      { name: '<img src=x onerror=alert(1)>', url: 'javascript:alert(1)', line: '', fit: 'strong', why: '' },
      { name: 'Crumbly <b>', url: 'crumbly.test', line: 'x', fit: 'maybe', why: 'y' },
    ]);
    ok(
      /^2 saved/.test(t) && /Loafly: in the pool/.test(t) && /Nosite: needs its own website/.test(t) && /1 fact had no page/.test(t),
      'saves new ones, and says what it left out',
    );
  }
  ok(/^0 saved/.test(await give([good])), 'the same company is not suggested twice');
  ok(Object.keys((await b.state()).co).length === 2, 'nothing joins the pool by itself');
  const chat = talk('--chatgpt');
  try {
    await chat.ask('initialize', { protocolVersion: '2025-06-18' });
    ok((await chat.ask('tools/list')).result.tools.length === T.length, 'ChatGPT discovers the same tools');
    const suggest = (companies) =>
      chat.ask('tools/call', { name: 'suggest_companies', arguments: { search: 'New candidates', companies } });
    ok(/^0 saved/.test((await suggest([good])).result.content[0].text), 'ChatGPT skips pending Claude suggestions');
    const newLead = { ...good, name: 'Doughline', url: 'doughline.test' };
    ok(/^1 saved/.test((await suggest([newLead])).result.content[0].text), 'ChatGPT can suggest a new company');
  } finally {
    chat.p.kill();
  }
  await s.waitForTimeout(4100);
  await s.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  ok(await until(async () => (await b.state()).finds.some((f) => f.kind === 'claude')), 'Arc picks them up when you come back to it');
  ok(await until(() => fs.readdirSync(pool + '/inbox').length === 0), 'and clears the inbox');
  ok(
    (await until(async () => (await s.$$('.lead')).length === 3)) && !(await s.$('.lead .lb b b')),
    'all wait for a yes, shown as plain text',
  );
  ok(
    await until(() => s.$('[data-k=find] .n, [data-k=find] small, [data-k=find] b, [data-k=find] em, [data-k=find] i')),
    'the count shows in the sidebar',
  );
  if (SH) {
    await s.waitForTimeout(700);
    await s.screenshot({ path: SH + '/c3-found.png' });
  }
  ok((await s.locator('.lead:has-text("Doughline")').innerText()).includes('ChatGPT'), 'Discover attributes ChatGPT suggestions');
  ok((await s.locator('.lead:has-text("Ostrelle")').innerText()).includes('Claude'), 'Discover attributes Claude suggestions');
  await s.click('.lead:has-text("Ostrelle") [data-a=addlead]');
  const os = await until(async () => Object.values((await b.state()).co).find((c) => c.name === 'Ostrelle'));
  ok(
    os?.facts.Customers?.[0].s[0].src === 'Found by Claude, ostrelle.test' && os.facts.Customers[0].s[0].q && !os.facts.Growth,
    'one press adds it, with its sourced facts',
  );
  await s.click('.lead:has-text("Crumbly") [data-a=leadpass]');
  ok(
    await until(async () =>
      /Crumbly.*: passed on before/.test(
        (await call('check_companies', { companies: [{ name: 'Crumbly', url: 'crumbly.test' }] })).content[0].text,
      ),
    ),
    'a pass is remembered',
  );
  await s.goto(b.url('site.html#find/lists'));
  await s.waitForTimeout(400);
  ok(!/Crumbly/.test(await s.textContent('#v')), 'kept apart from similar companies');
  await s.goto(b.url('site.html#me'));
  await until(() => s.$('[data-a=share]'));
  await s.click('[data-a=share]');
  ok(await until(async () => !(await b.state()).share && !fs.existsSync(file)), 'turning it off deletes the copy');
  await S('note', { id: a, t: 'Later' });
  await s.waitForTimeout(1800);
  ok(!fs.existsSync(file), 'and nothing is shared after');
  /* the setup tells Claude Code and Codex. Stand-ins take the calls, in a made-up home folder */
  {
    const home = b.dir + '-home',
      bin = home + '/bin',
      log = home + '/log';
    fs.mkdirSync(bin, { recursive: true });
    fs.mkdirSync(home + (process.platform === 'darwin' ? '/Library/Application Support/Google/Chrome' : '/.config/google-chrome'), {
      recursive: true,
    });
    for (const x of ['claude', 'codex', 'launchctl'])
      fs.writeFileSync(`${bin}/${x}`, `#!/bin/sh\necho "${x} $*" >> "${log}"\n`, { mode: 0o755 });
    const run = (PATH, ...a) =>
        execFileSync(process.execPath, [ext + '/mcp/install.js', ...a], {
          env: { HOME: home, PATH, ARC_POOL_DIR: home + '/pool' },
        }).toString(),
      did = () => {
        const t = fs.readFileSync(log, 'utf8');
        fs.rmSync(log);
        return t;
      };
    ok(/Added to Claude Code and Codex/.test(run(bin + ':/usr/bin:/bin')), 'the setup adds Arc to both');
    const t = did();
    ok(
      /claude mcp add --scope user arc -- .*server\.js\n/.test(t) && /codex mcp add arc -- .*server\.js --chatgpt\n/.test(t),
      'and each is told which assistant it is',
    );
    run(bin + ':/usr/bin:/bin', '--remove');
    const u = did();
    ok(/claude mcp remove/.test(u) && /codex mcp remove arc/.test(u), 'undoing it tells both');
    ok(/were not found/.test(run('/usr/bin:/bin')), 'with neither installed, it says so');
  }
  execFileSync(process.execPath, [ext + '/mcp/install.js', '--remove'], { env });
  ok(!fs.existsSync(b.dir + '/NativeMessagingHosts/com.arc.pool.json'), 'the setup can be undone');
  ok(!b.errs.length, 'no script errors ' + b.errs[0]);
} catch (e) {
  n++;
  fails.push(e.message.split('\n')[0]);
  console.log('  BROKE', e.message.split('\n').slice(0, 4).join(' | '));
}
srv?.p.kill();
await b.close();
console.log(`${n - fails.length} of ${n} passed`, fails.length ? fails : '');
process.exit(fails.length ? 1 : 0);
