/* Chrome starts this when Arc has something new to share. It writes your pool to one file on this computer, or deletes that file when you turn sharing off. It also hands Arc the companies Claude suggested, which wait in the inbox folder until Arc says it has them. */
import fs from 'node:fs'; import path from 'node:path';
import { DIR, FILE, INBOX } from './where.js';
let buf = Buffer.alloc(0);
const reply = o => { const b = Buffer.from(JSON.stringify(o)), n = Buffer.alloc(4); n.writeUInt32LE(b.length); process.stdout.write(Buffer.concat([n, b]), () => process.exit(0)); };
process.stdin.on('data', d => {
  buf = Buffer.concat([buf, d]); if (buf.length < 4) return; const n = buf.readUInt32LE(0); if (buf.length < 4 + n) return;
  try {
    const m = JSON.parse(buf.subarray(4, 4 + n));
    if (Array.isArray(m.got)) for (const f of m.got) if (/^[\w-]{1,60}$/.test(f)) fs.rmSync(path.join(INBOX, f + '.json'), { force: true });
    if (m.take) { /* Chrome takes at most 1 MB at a time */
      const out = []; let n = 0; for (const f of fs.existsSync(INBOX) ? fs.readdirSync(INBOX).filter(f => /^[\w-]{1,60}\.json$/.test(f)).sort() : []) { let t; try { t = fs.readFileSync(path.join(INBOX, f), 'utf8'); JSON.parse(t); } catch { continue; } if (t.length > 6e5) continue; if ((n += t.length) > 7e5) break; out.push(JSON.parse(t)); }
      return reply({ ok: 1, leads: out });
    }
    if (m.got) return reply({ ok: 1 });
    if (m.off) fs.rmSync(FILE, { force: true });
    else if (m.pool?.co && m.pool?.th) { fs.mkdirSync(DIR, { recursive: true, mode: 0o700 }); const t = path.join(DIR, `.pool-${process.pid}`); fs.writeFileSync(t, JSON.stringify({ at: new Date().toISOString(), ...m.pool }), { mode: 0o600 }); fs.renameSync(t, FILE); }
    else throw Error('Nothing to save');
    reply({ ok: 1 });
  } catch (e) { reply({ e: e.message }); }
});
process.stdin.on('end', () => process.exit(0));
