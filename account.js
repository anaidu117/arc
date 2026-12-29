/* The account: a name and an email, kept in this browser. Arc has no server to send them to */
const K = 'arc-account';
export const me = () => { try { const a = JSON.parse(localStorage.getItem(K)); return a?.name ? a : null; } catch { return null; } };
export const save = a => { try { localStorage.setItem(K, JSON.stringify({ name: String(a.name).trim().slice(0, 80), email: String(a.email || '').trim().slice(0, 120) })); return !!me(); } catch { return false; } };
export const forget = () => { try { localStorage.removeItem(K); } catch {} };
/* with Arc in this Chrome, the dashboard is your own. Without it, the one with example companies */
export const installed = () => document.documentElement.dataset.arc === '1';
export const dash = () => { const a = me(); postMessage({ arc: 'open', name: a?.name, email: a?.email }, location.origin); };
