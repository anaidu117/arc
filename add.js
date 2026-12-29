import { STORE } from './config.js';
if (STORE && document.querySelector('#get')) location.replace(STORE);
const L = [...document.querySelectorAll('#steps>li')], scene = document.querySelector('#scene');
/* one step is open at a time, and the picture beside it follows */
function show(n) { L.forEach((l, i) => { l.className = i < n ? 'ok' : i === n ? 'now' : ''; l.firstElementChild.setAttribute('aria-expanded', i === n); }); scene.dataset.s = n + 1; }
L.forEach((l, i) => (l.firstElementChild.onclick = () => show(i)));
document.querySelector('#get')?.addEventListener('click', () => setTimeout(() => show(1), 900));
/* copies the words, says so, then opens the next step if there is one */
document.querySelectorAll('[data-copy]').forEach(b => { const t = b.textContent, n = L.indexOf(b.closest('li')) + 1; b.onclick = async () => { let ok = 1; try { await navigator.clipboard.writeText(b.dataset.copy); } catch { ok = 0; } b.textContent = ok ? 'Copied' : 'Type ' + b.dataset.copy; if (ok || n < L.length) setTimeout(() => { b.textContent = t; if (n < L.length) show(n); }, ok ? 1100 : 2600); }; });
document.querySelectorAll('.next').forEach(b => (b.onclick = () => show(L.indexOf(b.closest('li')) + 1)));
/* Claude or ChatGPT: the words and the picture follow the choice. connect.html#chatgpt opens on ChatGPT */
const P = [...document.querySelectorAll('.pick button')], use = w => { document.body.dataset.with = w; P.forEach(b => b.setAttribute('aria-pressed', b.dataset.with === w)); };
P.forEach(b => (b.onclick = () => use(b.dataset.with))); if (/^#(chatgpt|openai)$/i.test(location.hash)) use('gpt');
show(0);
