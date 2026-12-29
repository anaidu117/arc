/* Every check, side by side: the rules, then a real browser with made-up companies. */
import { spawn } from 'node:child_process';
const T = [
  'test',
  'profile_test',
  'zoom_test',
  'motion_test',
  'org_test',
  'site_test',
  'sourcing_test',
  'start_test',
  'mcp_test',
  'openai_test',
];
const go = (name, args) =>
  new Promise((ok) => {
    const p = spawn(process.execPath, args, { timeout: 240000 });
    let o = '';
    p.stdout.on('data', (x) => (o += x));
    p.stderr.on('data', (x) => (o += x));
    p.on('close', (c) => {
      console.log(`${c === 0 ? 'passed' : 'FAILED'}  ${name}`);
      if (c !== 0) console.log(o.slice(-3000));
      ok(c === 0);
    });
  });
await import('./browser.mjs').then((b) => b.ready());
/* four at a time, so the computer keeps up and nothing times out */
const jobs = [
    ['rules', ['--test', 'test/extension_core.test.mjs', 'test/extension_org.test.mjs']],
    ...T.map((t) => [t, [`test/extension_${t}.mjs`]]),
  ],
  R = [];
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    for (let x; (x = jobs.shift());) R.push(await go(...x));
  }),
);
process.exit(R.every(Boolean) ? 0 : 1);
