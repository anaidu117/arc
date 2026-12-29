/* The example dashboard's engine: Arc's own records and rules, with saved answers where the AI would be. */
import { OPS, LIGHT, newState, newCompany, put, note, call, known } from './core.js';
import * as O from './org.js';
import { LOGOS } from './companies.js';
import { CO, PAST, FINDS, LIKE, THESIS, rated } from './data.js';
const ago = d => new Date(Date.now() - d * 864e5).toISOString(), wait = ms => new Promise(r => setTimeout(r, ms)), up = s => s[0].toUpperCase() + s.slice(1);
const KNOWN = 'This example only knows its own companies. Arc itself looks up any of them', ONLY = 'This one works in Arc itself, not in the example';
let own; try { own = self === top && JSON.parse(localStorage.getItem('arc-account')); } catch {}
const S = newState(), by = c => CO.find(x => x.url === c?.url || x.name === c?.name), save = () => chrome.storage.local.set({ S });
const fill = (c, d, src, at) => d.facts.filter(f => src.test(f[2])).forEach(([k, v, s, q, u]) => put(c, k, v, { src: s, q, url: u, ...(at && { at }) }));
const spend = (id, k, usd, at) => { S.use.push({ id, k, usd, at }); const D = (S.days = S.days || {}), day = at.slice(0, 10); D[day] = +((D[day] || 0) + usd).toFixed(6); };
const judge = (c, d, at) => {
  c.a = rated(d, S.th.rules.map(r => r.t)); const why = L => L.map(([t, ...refs]) => ({ t, ids: refs, refs }));
  const like = (d.like || []).map(n => PAST.find(p => p[0] === n)).filter(Boolean).map(p => ({ n: p[0], o: p[1], w: p[2], t: p[3], at: p[4] }));
  c.recs.unshift({ id: at, at, model: S.ai.model, th: S.th.v, pro: why(d.pro), con: why(d.con), turn: d.turn && { t: d.turn[0], key: d.turn[1] }, like, ask: d.ask, said: '' }); c.recs[0].said = call(c, S.th)[0];
};
/* the example investor */
S.ai.on = true; S.ai.has = ['Claude']; S.ai.model = LIGHT; S.share = true; S.use = [];
Object.assign(S.th, { v: 4, sample: false, stages: ['Seed', 'Series A', 'Series B or later'], sectors: ['AI', 'Software', 'Fintech', 'Health software', 'Creator tools', 'Robotics', 'Defense', 'Energy', 'Insurance software'], regions: [], extra: { sectors: ['AI', 'Software', 'Creator tools', 'Robotics', 'Defense', 'Energy', 'Insurance software'], regions: [] }, check: '$1M to $3M', own: 'Under 5%', role: 'Follow, or lead small rounds', max: 20, mult: 10, dil: 40,
  rules: THESIS.rules.map((t, i) => ({ t, hard: i ? 0 : 1 })), w: { Team: 2, Market: 2, Problem: 1, Traction: 3, Efficiency: 2, Exit: 3 },
  traits: [{ t: 'Knows the buyer from their own work', e: 'CV, customer calls', on: 1 }, { t: 'Still talks to customers every week', e: 'Founder calls', on: 1 }, { t: 'Built the first version themselves', e: 'Founder calls', on: 1 }],
  beliefs: [{ t: 'Phone calls become software', s: 'Voice agents that handle real support lines' }, { t: 'The people who use a tool now choose it', s: 'Free plans that turn into company contracts' }, { t: 'AI needs far more power than the grid has', s: 'Large companies buying power years ahead' }],
  past: PAST.map(([n, o, w, s, d]) => ({ n, o, w, s, d })), hist: [[4, 'Added energy and defense', ago(12)], [3, 'Raised the weight on traction', ago(31)], [2, 'Made consumer a deal breaker', ago(48)], [1, 'First version', ago(63)]] });
S.who = { name: own?.name || 'Alex', email: own?.email || '', role: 'Principal', firm: 'Example Ventures', intro: '' };
S.folders = [{ id: 'f1', name: 'AI', rule: { sector: 'AI' } }, { id: 'f2', name: 'Fintech', rule: { sector: 'Fintech' } }, { id: 'f3', name: 'Creator Economy', rule: { sector: 'Creator tools' } }, { id: 'f4', name: 'Hard Tech', rule: { words: 'fusion, drone, defense' } }, { id: 'f5', name: 'Based In The West', rule: { region: 'West' } }].map(f => ({ ...f, at: ago(20) }));
S.views = [{ id: 'v1', name: 'Best AI Bets', by: 'Stage', f: { sector: 'AI', rec: 'Take the call' }, sort: ['touched', -1] }, { id: 'v2', name: 'Early Rounds', by: 'Sector', f: { round: 'Series A' }, sort: ['touched', -1] }];
const logo = y => ({ ...y, icon: LOGOS[y.url] || '' });
S.finds = FINDS.map(({ ago: a, ...f }) => ({ url: '', ...f, items: f.items.map(logo), at: ago(a) }));
for (const d of CO.slice(1)) {
  const at = ago(d.ago), id = d.key, c = (S.co[id] = newCompany({ id, name: d.name, line: d.line, url: d.url, icon: d.icon, about: d.about, saved: true, at: ago(d.ago + 1.5), built: at, lists: d.list === 'Added by you' ? [] : [d.list], stage: d.stage }));
  c.read = Array.from({ length: 5 + (d.name.length % 5) }, (_, i) => `https://${d.url}/${i}`); fill(c, d, /./, at); judge(c, d, at); spend(id, 'profile', .0026, at); spend(id, 'verdict', .0011, at);
  if (d.call) c.calls = [{ id: 'k' + id, at: ago(d.ago * .8), by: 'me', call: d.call, text: d.why, said: call(c, S.th)[1], saidText: c.recs[0].said, rec: c.recs[0].id, th: 4 }];
  if (d.clash) put(c, d.clash[0], d.clash[1], { src: d.clash[2], q: d.clash[3], url: d.clash[4], at });
  if (d.due) c.followUp = ago(-d.due);
  c.notes = (d.notes || []).map((t, i) => ({ id: id + i, kind: 'note', t, url: '', title: '', at: ago(d.ago + .1 * i), by: 'me' }));
  /* recent news waits at the top. Older news is a saved page */
  if (d.sig) { if (['ramp', 'zipline'].includes(id)) c.sig = { t: d.sig[0], at: d.sig[1] + 'T14:00:00Z' }; c.notes.push({ id: 'n' + id, kind: 'page', t: d.sig[0], url: d.sig[2], title: new URL(d.sig[2]).hostname.replace('www.', ''), at: ago(d.ago), by: 'me' }); }
  for (const n of c.notes) if (n.at > at) n.at = at;
  if (d.vis) c.vis = { at: '2026-12-28T20:00:00Z', provider: 'Claude', asked: d.vis };
  if (id === 'harvey') c.changes = [{ k: 'Yearly revenue', from: '$190M in January 2026', to: 'over $400M in September', src: 'Web', at }];
  if (d.mail && d.call) c.draft = { ...d.mail, body: d.mail.body.replace(/Alex$/, S.who.name.split(' ')[0]), at, edited: false };
}
S.log = Object.values(S.co).map(c => ({ t: c.calls[0] ? `You chose ${c.calls[0].call.toLowerCase()}` : 'Profile built', id: c.id, at: c.calls[0]?.at || c.built })).sort((a, b) => b.at.localeCompare(a.at));

const live = new Map();
async function run(id, k, times, at, done) {
  if (live.has(id)) return; const me = {}; live.set(id, me); const on = () => live.get(id) === me && S.co[id];
  S.jobs[id] = { k, step: 0, at: new Date().toISOString() }; await save();
  (async () => {
    for (let i = 0; i < times.length; i++) { await wait(times[i]); if (!on()) return; at?.[i]?.(S.co[id]); if (i < times.length - 1) S.jobs[id].step = i + 1; await save(); }
    done(S.co[id]); live.delete(id); delete S.jobs[id]; await save();
  })();
}
/* which saved facts a question is about */
const ABOUT = [[/invest|backer|who back/, ['Investors', 'Last round']], [/revenue|earn|\barr\b|money|make/, ['Yearly revenue', 'Growth']], [/grow/, ['Growth', 'Yearly revenue']], [/customer|who (buys|uses)|users/, ['Customers', 'Buyers']], [/price|cost|charge|how much is/, ['Price', 'Business model']], [/founder|started|ceo|cto|team|who runs/, ['CEO', 'Founders', 'Team size']], [/rais|round|valu|worth/, ['Raising now', 'Last round', 'Raised so far']], [/rival|compet|alternative/, ['Alternatives']], [/where|based|locat|office/, ['Based in']], [/when|old|founded/, ['Founded']], [/hir|job|role/, ['Open roles']], [/risk|worr|why now|news|new/, ['Why now']]];
const DO = {
  state: async () => ({ S, on: true }), info: async () => ({ url: 'https://kalepa.com/', title: 'Kalepa', site: 'Kalepa', icon: CO[0].icon, desc: CO[0].line }), logo: async () => '', hints: async () => [{ k: 'Last round', v: '$75M Series B at a $470M valuation', q: 'Kalepa raises $75M Series B at a $470M valuation.' }], watch: async () => 0,
  async add(a) { const n = String(a.url || '').replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0], d = CO.find(d => d.url === n || !n && d.name.toLowerCase() === a.name?.toLowerCase()); if (!d && !a.list) throw Error(KNOWN); const id = OPS.add(S, d ? { ...a, url: d.url, name: d.name } : a); if (d) S.co[id].icon = d.icon; else if (LOGOS[n]) S.co[id].icon = LOGOS[n]; return id; },
  async build({ id }) {
    const c = S.co[id], d = by(c); if (!d) throw Error(KNOWN);
    await run(id, 'profile', [1000, 1500, 1700, 2300], [c => { c.name = d.name; c.icon = d.icon; }, c => { c.line = d.line; c.about = d.about; fill(c, d, /^(Website|SEC)/); }, c => fill(c, d, /^Web,/)],
      c => { delete c.turned; const at = new Date().toISOString(); judge(c, d, at); c.built = at; c.read = Array.from({ length: d.pages || c.read?.length || 5 }, (_, i) => 'https://' + d.url + '/' + i); spend(id, 'profile', .0026, at); spend(id, 'verdict', .0011, at); note(S, c, `Profile built, ${known(c)} facts`); const r = O.sorted(S, c, []); if (r) c.sorted = { ...r, at }; });
  },
  async verdict({ id }) { const d = by(S.co[id]); if (!d) throw Error(KNOWN); await run(id, 'verdict', [1100, 1700], null, c => { delete c.turned; judge(c, d, new Date().toISOString()); note(S, c, `Recommendation: ${c.recs[0].said}`); }); },
  async outreach({ id }) {
    const d = by(S.co[id]); if (!d) throw Error(KNOWN); const f = k => d.facts.find(x => x[0] === k)?.[1], p = (f('CEO') || f('Founders') || '').replace(/^(Dr\.|Co-CEOs|Brothers)\s+/, '').split(/[ ,]/)[0], me = S.who.name.split(' ')[0];
    await run(id, 'outreach', [1800], null, c => { const m = d.mail || { to: p, subject: `${d.name}, and a question`, body: `Hi ${p || 'there'},\n\n${up(d.pro[0][0].replace(/, (it says|by its own count)$/, ''))}. That is what made me write.\n\nWe back companies that sell to businesses and stay for the long run. ${d.ask[0] ? `The question I keep coming back to: ${d.ask[0][0].toLowerCase() + d.ask[0].slice(1)}` : 'I would like to hear how you think about the next two years.'}\n\nWould you have 20 minutes in the next two weeks?\n\n${me}`, note: 'Opens with the strongest fact you saved' }; c.draft = { ...m, body: m.body.replace(/Alex$/, me), at: new Date().toISOString(), edited: false }; });
  },
  async ask({ id, q }) {
    const c = S.co[id], w = q.toLowerCase(), K = [...new Set(ABOUT.filter(x => x[0].test(w)).flatMap(x => x[1]))].filter(k => c.facts[k]?.length).slice(0, 3);
    await run(id, 'ask', [1100], null, c => { c.ans = { q, a: K.length ? K.map(k => `${k}: ${c.facts[k][0].v}`).join('. ') : 'Nothing saved answers that. In Arc, your AI reads the whole profile for you', refs: K, at: new Date().toISOString() }; }); S.jobs[id].q = q; await save();
  },
  async similar({ id }) {
    const d = by(S.co[id]), L = LIKE[d?.key]; if (!L) throw Error('Try this on Ramp, Linear or Anduril. Arc itself does it for any company');
    await run(id, 'similar', [1500, 1700], null, () => { const fid = 's' + id; S.finds = [{ id: fid, kind: 'similar', of: id, title: `Like ${d.name}`, url: '', at: new Date().toISOString(), items: L.map(([name, url, line, fit, why]) => logo({ name, url, line, fit, why })) }, ...S.finds.filter(f => f.id !== fid)]; });
  },
  async stop({ id }) { live.delete(id); delete S.jobs[id]; await save(); },
  async remove(a) { return OPS.remove(S, a); },
};
for (const k of ['share', 'deck', 'readThesis', 'connect', 'disconnect', 'backup', 'restoreAll']) DO[k] = async () => { throw Error(ONLY); };
for (const k of ['ramp', 'beehiiv']) S.finds.push({ id: 's' + k, kind: 'similar', of: k, title: `Like ${S.co[k].name}`, url: '', at: ago(2), items: LIKE[k].map(([name, url, line, fit, why]) => logo({ name, url, line, fit, why })) });
await save();
arcDemo(async ({ op, args = {} }) => { if (!DO[op] && !OPS[op]) throw Error(ONLY); if (args.id && !S.co[args.id] && op !== 'restore') throw Error('That company is gone'); const r = DO[op] ? await DO[op](args) : OPS[op](S, args); await save(); return r; });
/* on its own page the pool is at work when you arrive: Kalepa is being screened, and lands a few seconds later */
if (self === top && /index\.html$|\/$/.test(location.pathname)) setTimeout(async () => { if (Object.values(S.co).some(c => c.url === CO[0].url)) return; const id = await DO.add({ url: CO[0].url, list: 'MCP Suggestions' }); await DO.build({ id }); }, 1600);
parent !== window && parent.postMessage({ arc: 'ready' }, location.origin);
