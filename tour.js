/* Plays the walkthrough on the real app: one frame is Arc's full page, the other its pop-up. */
import { CO } from './demo/data.js';
const $ = s => document.querySelector(s), B = document.body, D = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const win = $('#win'), view = $('#view'), cam = $('#cam'), app = $('#app'), pop = $('#pop'), cur = $('#cur'), ka = CO.find(c => c.key === 'kalepa'), small = () => innerWidth <= 800;
let W, H, fit = 1, held = false, step = -1, at = { x: 0, y: 0 };
const LEN = [8, 10, 6, 6, 10, 8, 8], bars = LEN.map(() => $('#prog').appendChild(document.createElement('i')));

/* every pause is counted in frames, so it stops when you pause or leave the tab */
const wait = ms => new Promise(ok => { let left = ms, t = performance.now(); const f = n => { if (!held) left -= Math.min(n - t, 80); t = n; left <= 0 ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); });
const until = async f => { for (let i = 0; i < 400; i++) { try { const r = f(); if (r) return r; } catch {} await wait(60); } throw Error('The walkthrough lost its place'); };
const inn = f => f.contentDocument, find = (f, s, t) => [...inn(f).querySelectorAll(s)].find(e => (!t || e.textContent.trim().startsWith(t)) && e.offsetParent !== null);
const op = (f, op, args) => f.contentWindow.chrome.runtime.sendMessage({ op, args }).then(r => { if (r?.e) throw Error(r.e); return r.r; });

function size() {
  const m = small(), top = m ? 178 : Math.max(118, innerHeight * .142), foot = m ? 62 : Math.max(62, innerHeight * .078), room = innerHeight - top - foot;
  W = m ? 390 : 1280; fit = Math.min((innerWidth - (m ? 28 : 80)) / W, m ? 9 : room / 700); H = m ? room / fit - 46 : Math.min(room / fit - 46, 800);
  win.style.width = W + 'px'; view.style.height = H + 'px'; win.style.transform = `translate(${-W * fit / 2}px,${top}px) scale(${fit})`;
  pop.style.width = Math.min(412, W - 20) + 'px'; pop.style.height = H - 24 + 'px'; if (m) pop.style.right = '10px';
}
addEventListener('resize', size); size();

const box = (el, f) => { const c = cam.getBoundingClientRect(), k = c.width / W; if (!f) { const r = el.getBoundingClientRect(); return { x: (r.left - c.left) / k, y: (r.top - c.top) / k, w: r.width / k, h: r.height / k }; } const r = el.getBoundingClientRect(); return { x: r.left + f.offsetLeft, y: r.top + f.offsetTop, w: r.width, h: r.height }; };
function look(b, z = 1) { if (still) return; if (small()) z = 1; const c = (v, S) => Math.min(0, Math.max(S - S * z, v)); cam.style.transform = b ? `translate(${c(W / 2 - (b.x + b.w / 2) * z, W)}px,${c(H / 2 - (b.y + b.h / 2) * z, H)}px) scale(${z})` : 'none'; }
/* the pointer travels on a slight curve, and slows into what it presses */
async function move(x, y, ms = 850) { const a = { ...at }, d = Math.hypot(x - a.x, y - a.y), bend = Math.min(60, d * .12); let g = 0, t = performance.now(); cur.classList.add('in'); await new Promise(ok => { const f = n => { if (!held) g += Math.min(n - t, 80); t = n; const p = Math.min(1, g / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; at = { x: a.x + (x - a.x) * e, y: a.y + (y - a.y) * e - Math.sin(e * Math.PI) * bend }; cur.style.transform = `translate(${at.x}px,${at.y}px)`; p < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); }
async function tap(el, f, ms, press = true) { const b = box(el, f); await move(b.x + Math.min(b.w * .6, b.w - 8), b.y + b.h * .6, ms); await wait(160); const r = document.createElement('i'); r.className = 'tap'; r.style.left = at.x + 'px'; r.style.top = at.y + 'px'; cam.append(r); setTimeout(() => r.remove(), 600); await wait(110); press && el.click(); }
async function scroll(el, f, gap = 20) { const s = inn(f).querySelector('.pbody'), to = Math.max(0, Math.min(s.scrollHeight - s.clientHeight, s.scrollTop + el.getBoundingClientRect().top - s.getBoundingClientRect().top - gap)); s.scrollTo({ top: to, behavior: still ? 'auto' : 'smooth' }); await wait(750); }

/* brings something on the full page into the middle of the window */
async function bring(el) { const w = app.contentWindow, r = el.getBoundingClientRect(); w.scrollTo({ top: Math.max(0, w.scrollY + r.top + r.height / 2 - H * .5), behavior: still ? 'auto' : 'smooth' }); await wait(850); }

let run = 0;
async function say(t) { const c = $('#cap'); if (c.textContent) { c.className = 'bye'; await wait(280); } c.className = ''; c.innerHTML = t.split(' ').map((w, i, L) => `<span style="animation-delay:${i * .065}s">${w}${i < L.length - 1 ? ' ' : ''}</span>`).join('<wbr>'); }
/* the thin lines fill with the story, not with a clock that can drift from it */
function chapter(i) { step = i; const me = ++run; bars.forEach((b, k) => b.style.setProperty('--p', k < i ? 1 : 0)); let g = 0, t = performance.now(); const f = n => { if (me !== run) return; if (!held) g += Math.min(n - t, 80); t = n; bars[i]?.style.setProperty('--p', 1 - Math.exp(-g / 1000 / LEN[i] * 2.6)); requestAnimationFrame(f); }; if (bars[i]) requestAnimationFrame(f); if (!still) $('.disc').style.transform = ['translate(-6vw,6vh)', 'translate(-34vw,16vh) rotate(-8deg)', 'translate(-62vw,8vh) rotate(6deg)', 'translate(-20vw,34vh)', 'translate(-46vw,20vh) rotate(-6deg)', 'translate(-12vw,10vh)', 'translate(-56vw,14vh) rotate(6deg)', 'none'][i]; }
const place = (icon, url) => { $('#who').style.backgroundImage = `url("${icon}")`; $('#url').textContent = url; };

async function play() {
  await document.fonts.ready;
  await until(() => find(app, '.side .si, .mob button, nav button') && app.contentWindow.arcDemo); await until(() => find(pop, 'button', 'Screen This Company'));
  B.classList.add('on'); place('assets/icon.png', 'Arc'); at = { x: W * .6, y: H * .75 }; cur.style.transform = `translate(${at.x}px,${at.y}px)`;

  const main = s => find(pop, s), panel = (y, h) => look({ x: pop.offsetLeft, y, w: pop.offsetWidth, h }, 1.38), go = h => { app.contentWindow.location.hash = h; app.contentWindow.scrollTo(0, 0); };

  /* 1. open it, and add what you already know. The full page does the same work out of sight, so it is ready later */
  chapter(0); $('#co').classList.add('in'); place(ka.icon, 'kalepa.com'); say('Start On Any Company’s Website');
  let twin; await wait(1700); await move(W - 36, 6, 900); $('#ext').classList.add('hot'); await wait(260); pop.classList.add('in'); await wait(900); $('#ext').classList.remove('hot');
  say('Add What You Already Know'); panel(H * .1, H * .6); await wait(900); const hint = await until(() => main('.hint')); await tap(hint, pop, 800); await wait(1500);

  /* 2. one press */
  chapter(1); say('One Press Does The Rest');
  twin = (async () => { const id = await op(app, 'add', { url: ka.url, name: ka.name }); await op(app, 'build', { id }); while (!(await op(app, 'state', {})).S.co[id].recs.length) await wait(200); return id; })(); twin.catch(() => {});
  await wait(500); await tap(find(pop, 'button', 'Screen This Company'), pop, 700); await wait(500); look(); for (const m of document.querySelectorAll('mark')) { await wait(520); m.classList.add('in'); }
  await wait(1500); say('It Pulls The Facts For You'); panel(H * .1, H * .7);
  await until(() => main('.qv b')); await wait(1200);

  /* 3. the answer, and why */
  chapter(2); say('Weighed Against Your Thesis'); inn(pop).querySelector('.pbody').scrollTo({ top: 0 }); panel(0, H * .7); await wait(1300);
  await tap(find(pop, '.seg button', 'Thesis Fit'), pop, 700); await until(() => main('.rec')); await wait(3600);

  /* 4. decide */
  chapter(3); say('You Make The Call'); const seg = await until(() => find(pop, '[data-a=call]', 'Meet')); await scroll(seg, pop, 130); const sb = box(seg, pop); panel(sb.y, sb.h); await wait(600);
  await tap(seg, pop, 800); await wait(500);
  const why = await until(() => main('textarea[data-why]')), T = 'Wants to know the next round'; for (let i = 1; i <= T.length; i++) { const w = main('textarea[data-why]') || why; w.value = T.slice(0, i); await wait(44); } await wait(900);

  /* 5. the full page */
  const id = await twin; await op(app, 'call', { id, v: 'Meet' }).catch(() => {}); chapter(4); look(); say('Open The Full Picture'); go(`#co/${id}/profile`);
  const full = main('[data-a=full]'); if (full) await tap(full, pop, 900, false); await wait(250);
  app.classList.add('in'); pop.classList.remove('in'); $('#co').classList.remove('in'); place('assets/icon.png', 'Arc'); await wait(2300);
  const grow = await until(() => find(app, '.st[data-k=Growth]')); await bring(grow); await tap(grow, app, 800); say('See Where Each Fact Came From'); await wait(500); const src = await until(() => find(app, '.ff')); await bring(src); look(box(src, app), 1.3); await wait(3000); look();
  const no = find(app, '.ff button', 'Cancel'); no?.click(); await wait(300);

  /* 6. ask it something */
  chapter(5); say('Ask About Anything You Saved'); const plus = await until(() => find(app, '.cap [data-a=menu]')); await bring(plus); await tap(plus, app, 800); await wait(500); await tap(await until(() => find(app, '.menu [data-a=ask]')), app, 600); await wait(500);
  const Q = 'Who are the investors?'; for (let i = 1; i <= Q.length; i++) { find(app, '.cap [name=t]').value = Q.slice(0, i); await wait(46); } await wait(300); await tap(find(app, '.cap .btn'), app, 500);
  const ans = await until(() => { const e = find(app, '.ans'); return e?.textContent.includes('Updata') && e; }); look(box(ans, app), 1.3); await wait(2900); look();

  /* 7. the pool, then the next one */
  chapter(6); say('Compare Your Whole Pool'); cur.classList.remove('in'); go('#pool/table'); const row = await until(() => [...inn(app).querySelectorAll('.tgr')].find(x => x.textContent.includes('Kalepa') && x.offsetHeight)); await wait(1500); await bring(row); look(box(row, app), 1.2); await wait(2300); look();
  say('Then Find The Next One'); go('#find'); await until(() => find(app, '.lead')); await wait(3400);

  chapter(7); B.classList.add('fin'); $('.end').inert = false;
}
const hold = h => { held = h; B.classList.toggle('held', h); $('#hold').setAttribute('aria-label', h ? 'Play' : 'Pause'); };
$('#hold').onclick = () => hold(!held); addEventListener('keydown', e => { if (e.key === ' ' && !B.classList.contains('fin') && e.target.id !== 'hold') { e.preventDefault(); hold(!held); } });
$('#again').onclick = () => location.reload();
play().catch(e => { console.error(e); chapter(7); B.classList.add('on', 'fin'); $('.end').inert = false; });
