import { STORE, CODE } from './config.js';
import { installed, dash } from './account.js';
const links = document.querySelector('#links');
if (CODE && links) links.append(Object.assign(document.createElement('a'), { href: CODE, textContent: 'GitHub' }));
/* once Arc is in the Chrome Web Store the button goes there. Until then it opens the steps for adding it by hand */
if (STORE) for (const b of document.querySelectorAll('[data-store]')) b.href = STORE;
/* one dashboard: your own when Arc is installed here, the example one when it is not */
for (const b of document.querySelectorAll('[data-dash]')) b.addEventListener('click', e => { if (installed()) { e.preventDefault(); dash(); } });
