/* Starts a separate test browser with the extension loaded. Never touches your own Chrome. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as W from './mock_world.mjs';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
const TMP = fileURLToPath(new URL('./.tmp', import.meta.url));
/* a throwaway certificate, so the stand-in can answer in place of api.anthropic.com */
export function ready() {
  if (fs.existsSync(TMP + '/c.pem')) return;
  fs.mkdirSync(TMP, { recursive: true });
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      TMP + '/k.pem',
      '-out',
      TMP + '/c.pem',
      '-days',
      '3650',
      '-subj',
      '/CN=api.anthropic.com',
    ],
    { stdio: 'ignore' },
  );
}
export async function open({
  ext = new URL('../extension', import.meta.url).pathname,
  w = 1400,
  h = 900,
  grant = false,
  hello = false,
  gid = '',
} = {}) {
  const net = await (ready(), W.start(TMP)),
    dir = fs.mkdtempSync(os.tmpdir() + '/arc-');
  if (grant) {
    const d = dir + '-ext';
    fs.cpSync(ext, d, { recursive: true });
    const m = JSON.parse(fs.readFileSync(d + '/manifest.json'));
    m.host_permissions.push('*://*/*');
    m.permissions.push('nativeMessaging');
    fs.writeFileSync(d + '/manifest.json', JSON.stringify(m));
    if (gid)
      fs.writeFileSync(d + '/config.js', fs.readFileSync(d + '/config.js', 'utf8').replace(/GOOGLE_ID = '[^']*'/, `GOOGLE_ID = '${gid}'`));
    ext = d;
  }
  const ctx = await chromium.launchPersistentContext(dir, {
    executablePath: process.env.CHROME || chromium.executablePath(),
    headless: false,
    viewport: { width: w, height: h },
    permissions: ['clipboard-read', 'clipboard-write'],
    args: [
      '--headless=new',
      `--disable-extensions-except=${ext}`,
      `--load-extension=${ext}`,
      '--enable-unsafe-extension-debugging',
      '--ignore-certificate-errors',
      `--host-resolver-rules=MAP api.openai.com 127.0.0.1:${net.ai}, MAP api.anthropic.com 127.0.0.1:${net.ai}, MAP api.firecrawl.dev 127.0.0.1:${net.ai}, MAP api.parallel.ai 127.0.0.1:${net.ai}, ${W.hosts.map((h) => `MAP ${h} 127.0.0.1:${net.web}`).join(', ')}, MAP news.test 127.0.0.1:${net.web}`,
    ],
  });
  await ctx.addInitScript(() => {
    if (location.protocol === 'chrome-extension:' && !localStorage.getItem('who')) localStorage.setItem('who', '"Alex"');
  });
  /* the daily welcome has its own test, so the others start past it */
  if (!hello)
    await ctx.addInitScript(() => {
      if (location.protocol === 'chrome-extension:') localStorage.setItem('hello', JSON.stringify(new Date().toDateString()));
    });
  /* so does the sign-in screen, which has its own test */
  if (!gid)
    await ctx.addInitScript(() => {
      if (location.protocol === 'chrome-extension:') localStorage.setItem('nogate', '1');
    });
  const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker')),
    id = new URL(sw.url()).host,
    errs = [];
  const watch = (p) => {
    p.on('pageerror', (e) => errs.push(p.url().slice(0, 80) + ': ' + e.message));
    p.on(
      'console',
      (m) =>
        m.type() === 'error' &&
        !/Failed to load resource|ERR_|^Loading the image 'http:\/\/strict/.test(m.text()) &&
        errs.push(p.url().slice(0, 60) + ': ' + m.text()),
    );
  };
  ctx.pages().forEach(watch);
  ctx.on('page', watch);
  const cdp = await ctx.browser()?.newBrowserCDPSession?.();
  /* a real press of the toolbar button, with the permission that comes with it */
  async function press(page) {
    await ctx
      .serviceWorkers()[0]
      ?.evaluate(() => 1)
      .catch(() => {});
    await page.bringToFront();
    const s = await ctx.newCDPSession(page),
      { targetInfo: t } = await s.send('Target.getTargetInfo');
    const all = (await s.send('Target.getTargets', { filter: [{ type: 'tab' }] }).catch(() => ({ targetInfos: [] }))).targetInfos,
      tab = all.find((x) => x.url === t.url);
    let err;
    for (const target of [tab?.targetId, t.targetId].filter(Boolean))
      for (const c of [cdp, s].filter(Boolean))
        try {
          await c.send('Extensions.triggerAction', { id, targetId: target });
          await s.detach().catch(() => {});
          await page.waitForTimeout(600);
          return;
        } catch (e) {
          err = e;
        }
    throw err;
  }
  const frame = async (p) => {
    for (let i = 0; i < 40; i++) {
      const f = p.frames().find((f) => /panel\.html/.test(f.url()));
      if (f && (await f.$('.pop .top b').catch(() => null))) return f;
      await p.waitForTimeout(100);
    }
    return null;
  };
  const state = () => sw.evaluate(() => chrome.storage.local.get('S').then((r) => r.S));
  return {
    ctx,
    ext,
    dir,
    port: net.web,
    sw: () => ctx.serviceWorkers()[0],
    id,
    errs,
    press,
    frame,
    state,
    url: (p) => `chrome-extension://${id}/${p}`,
    close: async () => {
      await ctx.close();
      net.stop();
    },
  };
}
