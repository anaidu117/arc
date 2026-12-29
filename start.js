import { me, save, forget, installed } from './account.js';
import { GOOGLE } from './config.js';
const $ = s => document.querySelector(s), V = [...document.querySelectorAll('[data-v]')], here = location.origin + location.pathname;
function show(v) { V.forEach(e => (e.hidden = e.dataset.v !== v)); const a = me(); $('#nm').textContent = a ? ', ' + a.name.split(' ')[0] : ''; $('#out').hidden = !a; if (v === 'new') $('[name=name]').focus({ preventScroll: true }); }
/* logging in finds the account here, or Arc itself when it is installed */
const go = v => show(v === 'in' && (me() || installed()) ? 'back' : v);
document.querySelectorAll('[data-to]').forEach(b => (b.onclick = () => go(b.dataset.to)));
const made = a => { if (save(a)) location.href = 'demo.html'; else { $('[data-v=new] .note').textContent = 'This browser is not letting Arc save an account. Allow site data, then try again.'; } };
$('form').onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (f.name.trim()) made(f); };
$('#out').onclick = () => { forget(); show('pick'); };
/* Google, once a client ID is in config.js. Google sends the name and email straight back to this page */
if (GOOGLE) document.querySelectorAll('.goog').forEach(b => { b.hidden = false; b.onclick = () => { const nonce = crypto.randomUUID(); sessionStorage.setItem('nonce', nonce); location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: GOOGLE, response_type: 'id_token', redirect_uri: here, scope: 'openid email profile', nonce, prompt: 'select_account' }); }; });
function google() {
  const t = new URLSearchParams(location.hash.slice(1)).get('id_token'), nonce = sessionStorage.getItem('nonce'); if (!t) return 0; history.replaceState(null, '', here); sessionStorage.removeItem('nonce');
  try { const k = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (GOOGLE && nonce && k.nonce === nonce && k.aud === GOOGLE && /^(https:\/\/)?accounts\.google\.com$/.test(k.iss) && k.exp * 1000 > Date.now()) { const old = me(); made({ name: k.name || k.email, email: k.email }); return old ? 0 : 1; } } catch {}
  return 0;
}
if (!google()) show(me() ? 'back' : 'pick');
