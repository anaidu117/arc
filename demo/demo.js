/* The demo's engine: Arc's own records and rules, with saved answers where the AI would be. */
import { OPS, newState, newCompany, put, note, call, known } from './core.js';
import * as O from './org.js';
import { CO, rated } from './data.js';
const ago = d => new Date(Date.now() - d * 864e5).toISOString(), wait = ms => new Promise(r => setTimeout(r, ms));
const REAL = 'The demo only knows a few companies. Arc itself looks up any of them';
let own; try { own = self === top && JSON.parse(localStorage.getItem('arc-account')); } catch {}
const S = newState(), by = c => CO.find(x => x.url === c?.url || x.name === c?.name), save = () => chrome.storage.local.set({ S });
const fill = (c, d, src, at) => d.facts.filter(f => src.test(f[2])).forEach(([k, v, s, q, u]) => put(c, k, v, { src: s, q, url: u || 'https://' + d.url, ...(at && { at }) }));
const judge = (c, d, at) => { c.a = rated(d, S.th.rules.map(r => r.t)); const why = L => L.map(([t, ...refs]) => ({ t, ids: refs, refs })); c.recs.unshift({ id: at, at, model: S.ai.model, th: S.th.v, pro: why(d.pro), con: why(d.con), turn: d.turn && { t: d.turn[0], key: d.turn[1] }, like: [], ask: d.ask, said: '' }); c.recs[0].said = call(c, S.th)[0]; };
S.ai.on = true; S.th.regions = ['Northeast', 'Southeast']; S.th.stages = ['Seed', 'Series A', 'Series B or later']; S.th.sectors = [...S.th.sectors, 'Insurance software']; S.th.check = '$1M to $3M'; S.th.role = 'Follow, or lead small rounds'; S.th.sample = false; S.who = { name: own?.name || 'Alex', email: own?.email || '', role: '', firm: '', intro: '' };
S.folders = [{ id: 'f1', name: 'Health Software', rule: { sector: 'Health software' }, at: ago(20) }, { id: 'f2', name: 'Spring Demo Day', rule: { source: 'Spring Demo Day' }, at: ago(20) }];
CO.filter(d => !d.fresh).forEach((d, i) => {
  const at = ago(1 + i * 1.6), id = 'c' + i, c = (S.co[id] = newCompany({ id, name: d.name, line: d.line, url: d.url, icon: d.icon, about: d.about, saved: true, at, built: at, lists: [i % 2 ? 'Partner Referrals' : 'Spring Demo Day'] }));
  c.read = [1, 2, 3, 4].map(n => 'https://' + d.url + '/' + n); fill(c, d, /./, at); if (i !== 4) judge(c, d, at);
  if (d.call) { c.calls = [{ id: 'k' + i, at, by: 'me', call: d.call, text: d.why, said: c.recs[0]?.said, saidText: '', rec: '', th: 1 }]; c.stage = { Meet: 'Meeting', Pass: 'Passed', Watch: 'Researching' }[d.call]; }
});
const live = new Map();
async function run(id, k, times, at, done) {
  if (live.has(id)) return; const me = {}; live.set(id, me); const on = () => live.get(id) === me && S.co[id];
  S.jobs[id] = { k, step: 0, at: new Date().toISOString() }; await save();
  (async () => {
    for (let i = 0; i < times.length; i++) { await wait(times[i]); if (!on()) return; at?.[i]?.(S.co[id]); if (i < times.length - 1) S.jobs[id].step = i + 1; await save(); }
    done(S.co[id]); live.delete(id); delete S.jobs[id]; await save();
  })();
}
const DO = {
  state: async () => ({ S, on: true }), info: async () => ({ url: 'https://kalepa.com/', title: 'Kalepa', site: 'Kalepa', icon: CO[0].icon, desc: CO[0].line }), logo: async () => '', hints: async () => [{ k: 'Last round', v: '$75M Series B at a $470M valuation', q: 'Kalepa raises $75M Series B at a $470M valuation.' }], watch: async () => 0,
  async add(a) { if (a.url && !CO.some(d => d.url === a.url || d.url === a.url.replace(/\.\w+$/, '.example'))) throw Error(REAL); const d = CO.find(d => d.url.split('.')[0] === a.url?.split('.')[0]), id = OPS.add(S, d ? { ...a, url: d.url, name: d.name } : a); if (d) S.co[id].icon = d.icon; return id; },
  async build({ id }) {
    const c = S.co[id], d = by(c); if (!d) throw Error(REAL);
    await run(id, 'profile', [1000, 1500, 1700, 2300], [c => { c.name = d.name; c.icon = d.icon; }, c => { c.line = d.line; c.about = d.about; fill(c, d, /^(Website|SEC)/); }, c => fill(c, d, /^Web,/)],
      c => { delete c.turned; judge(c, d, new Date().toISOString()); c.built = new Date().toISOString(); c.read = Array.from({ length: d.pages || 4 }, (_, i) => 'https://' + d.url + '/' + i); note(S, c, `Profile built, ${known(c)} facts`); const r = O.sorted(S, c, []); if (r) c.sorted = { ...r, at: c.built }; });
  },
  async verdict({ id }) { const d = by(S.co[id]); if (!d) throw Error(REAL); await run(id, 'verdict', [1100, 1700], null, c => { delete c.turned; judge(c, d, new Date().toISOString()); note(S, c, `Recommendation: ${c.recs[0].said}`); }); },
  async outreach({ id }) { const d = by(S.co[id]); if (!d) throw Error(REAL); const p = d.facts.find(f => /CEO|Founders|CTO/.test(f[0]))?.[1].split(/[ ,]/)[0]; await run(id, 'outreach', [1800], null, c => { if (d.mail) { c.draft = { ...d.mail, at: new Date().toISOString(), edited: false }; return; } const n = d.facts.find(f => f[0] === 'Customers')[1]; c.draft = { to: p || '', subject: `${n} on ${d.name}`, body: `Hi ${p || 'there'},\n\nI saw that ${n} already use ${d.name}. We back early software for businesses like the ones you serve, and I would like to hear how the first few signed up.\n\nDo you have 20 minutes next week?\n\n${S.who.name.split(' ')[0]}`, note: 'Opens with their customers', at: new Date().toISOString(), edited: false }; }); },
  async ask({ id, q }) { const c = S.co[id], w = q.toLowerCase(), hit = Object.entries(c.facts).filter(([k, L]) => L.length && (k + ' ' + L[0].v).toLowerCase().split(/\W+/).some(x => x.length > 3 && w.includes(x.replace(/s$/, ''))))[0]; await run(id, 'ask', [1100], null, c => { c.ans = { q, a: hit ? `${hit[0]}: ${hit[1][0].v}` : 'Nothing saved answers that. In Arc, your AI reads the whole profile for you', refs: hit ? [hit[0]] : [], at: new Date().toISOString() }; }); S.jobs[id].q = q; await save(); },
  async stop({ id }) { live.delete(id); delete S.jobs[id]; await save(); },
  async remove(a) { return OPS.remove(S, a); },
};
for (const k of ['similar', 'share', 'deck', 'readThesis', 'connect', 'disconnect', 'backup', 'restoreAll']) DO[k] = async () => { throw Error('This one works in Arc itself, not in the demo'); };
await save();
arcDemo(async ({ op, args = {} }) => { if (!DO[op] && !OPS[op]) throw Error('This one works in Arc itself, not in the demo'); if (args.id && !S.co[args.id] && op !== 'restore') throw Error('That company is gone'); const r = DO[op] ? await DO[op](args) : OPS[op](S, args); await save(); return r; });
/* the box at the top of the page */
async function look(key) {
  const d = CO.find(x => x.key === key); if (!d) return; let c = Object.values(S.co).find(c => c.url === d.url);
  if (c && !d.fresh) { location.hash = '#co/' + c.id; return; }
  if (c) { live.delete(c.id); delete S.jobs[c.id]; delete S.co[c.id]; }
  const id = await DO.add({ url: d.url }); S.co[id].name = d.name; await save(); await DO.build({ id }); location.hash = '#co/' + id;
}
addEventListener('message', e => { if (e.source === parent && e.origin === location.origin && e.data?.look) look(e.data.look); });
document.addEventListener('click', e => { const a = e.target.closest('a[target=_blank]'); if (!a || /(^|\.)(kalepa|insurancejournal|alleywatch)\.com$/.test(new URL(a.href).hostname)) return; e.preventDefault(); const t = document.querySelector('#toast'); t.innerHTML = '<div class="glass ts one"><span>This company is made up, so there is no page to open</span></div>'; clearTimeout(look.t); look.t = setTimeout(() => (t.innerHTML = ''), 3500); }, true);
parent !== window && parent.postMessage({ arc: 'ready' }, location.origin);
