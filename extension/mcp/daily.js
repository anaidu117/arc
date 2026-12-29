/* One sourcing run on its own. To source from a saved post, article or list: node mcp/daily.js --from list.txt
   The setup can have your Mac start it each morning. Claude gets Arc and the web here and nothing else: no files, no commands, no other connections. */
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { DIR, FILE } from './where.js'; import { brief, briefFrom, TOOLS } from './source.js';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, count = Math.min(50, Math.max(1, +arg('count', 15) || 15)), log = t => { const l = `${new Date().toLocaleString('en-US')}  ${t}\n`; fs.appendFileSync(path.join(DIR, 'daily.log'), l, { mode: 0o600 }); process.stdout.write(l); };
if (!fs.existsSync(FILE)) { log('Skipped. Share With MCP is off in Arc'); process.exit(0); }
const from = arg('from', ''); if (from && !fs.existsSync(from)) { log(`Skipped. There is no file at ${from}`); process.exit(1); }
const server = { mcpServers: { arc: { type: 'stdio', command: process.execPath, args: [path.join(path.dirname(fileURLToPath(import.meta.url)), 'server.js')], env: { ARC_POOL_DIR: DIR } } } };
const r = spawnSync(arg('claude', 'claude'), ['-p', '--no-session-persistence', '--strict-mcp-config', '--mcp-config', JSON.stringify(server), '--tools', 'WebSearch,WebFetch', '--allowedTools', [...TOOLS, 'WebSearch', 'WebFetch'].join(',')], { input: from ? briefFrom(fs.readFileSync(from, 'utf8').slice(0, 40000)) : brief(count, arg('focus', '')), cwd: DIR, encoding: 'utf8', timeout: 45 * 6e4, maxBuffer: 1e7 });
log(r.status === 0 ? 'Done\n' + r.stdout.trim() : `Did not finish. ${(r.stderr || r.stdout || r.error?.message || '').trim().slice(0, 400)}`); process.exit(r.status === 0 ? 0 : 1);
