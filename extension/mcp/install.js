/* Connects Arc to Claude and ChatGPT on this computer. Run it once: node mcp/install.js   To undo it: node mcp/install.js --remove
   Codex and the ChatGPT desktop app share one settings file, so adding Arc to Codex covers both. ChatGPT on the web needs mcp/chatgpt.sh instead
   To have Claude source every weekday at 8 (Mac): node mcp/install.js --daily 8   To stop that: node mcp/install.js --daily off */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { DIR, HOST } from './where.js';
const here = path.dirname(fileURLToPath(import.meta.url)), ext = path.dirname(here), H = os.homedir(), off = process.argv.includes('--remove');
if (!['darwin', 'linux'].includes(process.platform)) { console.log('This works on Mac and Linux for now.'); process.exit(1); }
/* Chrome names an extension loaded from a folder after that folder's path */
const id = process.argv.find(a => /^[a-p]{32}$/.test(a)) || [...createHash('sha256').update(ext).digest('hex').slice(0, 32)].map(c => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
const base = process.platform === 'darwin' ? path.join(H, 'Library/Application Support') : path.join(H, '.config'), browsers = process.env.ARC_HOSTS_DIR ? [process.env.ARC_HOSTS_DIR] : (process.platform === 'darwin' ? ['Google/Chrome', 'Chromium', 'BraveSoftware/Brave-Browser', 'Microsoft Edge'] : ['google-chrome', 'chromium', 'BraveSoftware/Brave-Browser', 'microsoft-edge']).map(b => path.join(base, b)).filter(b => fs.existsSync(b)).map(b => path.join(b, 'NativeMessagingHosts'));
const tell = cli => (...a) => { try { execFileSync(cli, a, { stdio: 'pipe' }); return 1; } catch { return 0; } }, claude = tell('claude'), codex = tell('codex'), q = s => `'${s.replace(/'/g, `'\\''`)}'`, run = path.join(DIR, 'host.sh');
const plist = path.join(H, 'Library/LaunchAgents/com.arc.daily.plist'), ctl = (...a) => { try { execFileSync('launchctl', a, { stdio: 'pipe' }); return 1; } catch { return 0; } }, undaily = () => { ctl('bootout', `gui/${process.getuid()}`, plist); fs.rmSync(plist, { force: true }); };
const di = process.argv.indexOf('--daily');
if (di > 0) {
  if (process.platform !== 'darwin') { console.log('The daily run works on a Mac for now.'); process.exit(1); }
  if (process.argv[di + 1] === 'off') { undaily(); console.log('The daily run is off.'); process.exit(0); }
  const hour = Number(process.argv[di + 1] ?? 8); if (!Number.isInteger(hour) || hour < 0 || hour > 23) { console.log('Give an hour from 0 to 23, such as --daily 8'); process.exit(1); }
  let bin = ''; try { bin = execFileSync('/bin/sh', ['-c', 'command -v claude'], { encoding: 'utf8' }).trim(); } catch {} if (!bin) { console.log('Claude Code was not found. The daily run needs it.'); process.exit(1); }
  const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), S = s => `<string>${x(s)}</string>`; fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); fs.mkdirSync(path.dirname(plist), { recursive: true }); undaily();
  fs.writeFileSync(plist, `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>Label</key><string>com.arc.daily</string><key>ProgramArguments</key><array>${[process.execPath, path.join(here, 'daily.js'), '--claude', bin].map(S).join('')}</array><key>EnvironmentVariables</key><dict><key>PATH</key>${S([...new Set([path.dirname(bin), path.dirname(process.execPath), '/usr/bin', '/bin'])].join(':'))}</dict><key>StartCalendarInterval</key><array>${[1, 2, 3, 4, 5].map(d => `<dict><key>Weekday</key><integer>${d}</integer><key>Hour</key><integer>${hour}</integer><key>Minute</key><integer>0</integer></dict>`).join('')}</array></dict></plist>\n`);
  const ok = ctl('bootstrap', `gui/${process.getuid()}`, plist); console.log(ok ? `Claude will source for you every weekday at ${hour}:00, using your Claude Code plan. New companies wait in Arc under Discover, MCP Suggestions.\nWhat it did is kept in ${path.join(DIR, 'daily.log')}. To stop: node mcp/install.js --daily off` : 'macOS did not accept the schedule.'); process.exit(ok ? 0 : 1);
}
if (off) {
  if (process.platform === 'darwin' && !process.env.ARC_HOSTS_DIR) undaily();
  for (const b of browsers) fs.rmSync(path.join(b, HOST + '.json'), { force: true }); for (const f of ['host.sh', 'pool.json']) fs.rmSync(path.join(DIR, f), { force: true });
  if (!process.env.ARC_HOSTS_DIR) { claude('mcp', 'remove', '--scope', 'user', 'arc'); codex('mcp', 'remove', 'arc'); } console.log('Arc is no longer connected to Claude or ChatGPT. Your pool in Chrome is unchanged.'); process.exit(0);
}
if (!browsers.length) { console.log('Chrome was not found on this computer.'); process.exit(1); }
fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); fs.writeFileSync(run, `#!/bin/sh\nexport ARC_POOL_DIR=${q(DIR)}\nexec ${q(process.execPath)} ${q(path.join(here, 'host.js'))}\n`, { mode: 0o700 });
for (const b of browsers) { fs.mkdirSync(b, { recursive: true }); fs.writeFileSync(path.join(b, HOST + '.json'), JSON.stringify({ name: HOST, description: 'Shares your Arc pool with local MCP clients', path: run, type: 'stdio', allowed_origins: [`chrome-extension://${id}/`] }, null, 2)); }
if (process.argv.includes('--host-only')) {
  console.log('Arc Chrome bridge installed. Enable Share With MCP in Your Profile.');
  process.exit(0);
}
const server = path.join(here, 'server.js'), added = [];
if (!process.env.ARC_HOSTS_DIR) {
  claude('mcp', 'remove', '--scope', 'user', 'arc'); if (claude('mcp', 'add', '--scope', 'user', 'arc', '--', process.execPath, server)) added.push('Claude Code');
  codex('mcp', 'remove', 'arc'); if (codex('mcp', 'add', 'arc', '--', process.execPath, server, '--chatgpt')) added.push('Codex');
}
console.log(`Arc is ready to connect. (Arc's ID in Chrome: ${id})
${added.length ? `Added to ${added.join(' and ')}, under the name arc.` : 'Claude Code and Codex were not found, so it was not added there.'}

Next, in Arc: open Your Profile and press Turn On beside Share With MCP.

For the ChatGPT desktop app: restart it. If arc is not listed under Settings, MCP servers, choose Add server, then STDIO, with
  Command: ${process.execPath}
  Arguments: ${server} --chatgpt

For the Claude desktop app, add this under "mcpServers" in its settings file:
${JSON.stringify({ arc: { command: process.execPath, args: [server] } }, null, 2)}`);
