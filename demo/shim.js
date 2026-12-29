/* Stands in for the parts of Chrome an extension has. Nothing is saved or sent. */
(() => {
  const heard = []; let say; const ready = new Promise(r => (say = r));
  const copy = x => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
  const mem = {};
  window.chrome = {
    runtime: { id: 'demo', getURL: p => new URL(p, location.href).href, sendMessage: async m => (await ready)(copy(m)).then(r => ({ ok: 1, r: copy(r) }), e => ({ e: e.message })), onMessage: { addListener() {} } },
    storage: { local: { get: async k => ({ [k]: copy(mem[k]) }), set: async o => { for (const k in o) { mem[k] = copy(o[k]); heard.forEach(f => f({ [k]: { newValue: copy(o[k]) } }, 'local')); } } }, onChanged: { addListener: f => heard.push(f) } },
    permissions: { request: async p => !!p?.permissions, remove: async () => true }, identity: { getRedirectURL: () => '' },
  };
  window.arcDemo = say;
  try { localStorage.setItem('hello', JSON.stringify(new Date().toDateString())); localStorage.setItem('nogate', '1'); localStorage.setItem('who', JSON.stringify(JSON.parse(localStorage.getItem('arc-account'))?.name || 'Alex')); } catch {}
})();
