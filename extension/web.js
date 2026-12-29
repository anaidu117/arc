/* Web search in plain code. Every search runs at once, and only the lines that matter go on to Claude, so nothing is paid for twice. */
const AT = 'https://api.firecrawl.dev/v2/search';
/* Two services. Parallel costs a tenth of a cent and says the most, so its key is the one to add. Firecrawl works without a key for a few companies a day, and with one costs two credits, at $5 for 2,500 */
export const isFire = (key) => !key || /^fc-/.test(key),
  each = (key) => (!key ? 0 : isFire(key) ? 0.004 : 0.001);
async function deep({ goal, asks }, { key, signal }, again) {
  const r = await fetch('https://api.parallel.ai/v1/search', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-api-key': key },
    body: JSON.stringify({ mode: 'fast', objective: goal, search_queries: asks, max_chars_total: 16000 }),
  });
  if (r.status === 429 && !again) {
    await wait(Math.min(15, +r.headers.get('retry-after') || 5) * 1000, signal);
    return deep({ goal, asks }, { key, signal }, 1);
  }
  if ([401, 402, 403, 429].includes(r.status)) throw new Full(String(r.status));
  if (!r.ok) throw Error('search ' + r.status);
  return ((await r.json()).results || [])
    .filter((y) => /^https?:\/\//.test(y.url || ''))
    .map((y) => ({ url: y.url, title: y.title, description: (y.excerpts || []).join(' ... ') }));
}
export class Full extends Error {}
/* without a key the free allowance is small, so once it is used up Arc stops asking for an hour */
let rest = 0;
const wait = (ms, signal) =>
  new Promise((ok, no) => {
    const t = setTimeout(ok, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      no(new DOMException('abort', 'AbortError'));
    });
  });
export const wake = () => {
  rest = 0;
};
/* free to ask. Says how many credits are left, or throws when the key is wrong */
export async function left(key) {
  if (!isFire(key)) {
    try {
      await deep({ goal: 'Find the Parallel website', asks: ['parallel.ai'] }, { key });
    } catch (e) {
      throw Error(
        e.message === '401' || e.message === '403'
          ? 'Parallel refused the key'
          : e.message === '402'
            ? 'That Parallel account has no credit'
            : 'Could not reach Parallel',
      );
    }
    return null;
  }
  const r = await fetch('https://api.firecrawl.dev/v2/team/credit-usage', { headers: { authorization: `Bearer ${key}` } });
  if (r.status === 401 || r.status === 403) throw Error('Firecrawl refused the key');
  if (!r.ok) throw Error('Could not reach Firecrawl');
  return (await r.json()).data?.remainingCredits ?? null;
}
async function one(q, { key, signal }, again) {
  if (!key && Date.now() < rest) throw new Full('resting');
  const r = await fetch(AT, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
    body: JSON.stringify({ query: q.slice(0, 300), limit: 10, highlights: { maxCharacters: 900 }, timeout: 20000 }),
  });
  if (r.status === 429 && key && !again) {
    await wait(Math.min(15, +r.headers.get('retry-after') || 6) * 1000, signal);
    return one(q, { key, signal }, 1);
  }
  if (r.status === 429 && !key) rest = Date.now() + 36e5;
  if (r.status === 401 || r.status === 402 || r.status === 403 || r.status === 429) throw new Full(String(r.status));
  if (!r.ok) throw Error('search ' + r.status);
  return ((await r.json()).data?.web || []).filter((y) => /^https?:\/\//.test(y.url || ''));
}
/* goals are the same questions put the way Parallel likes them. Results in the order found, one entry a page. ok is how many searches worked. full means the allowance has run out */
export async function find(queries, o = {}) {
  const two = !isFire(o.key) && o.goals,
    clean = (q) => q.replace(/\s+/g, ' ').trim(),
    Q = two ? o.goals.map((g) => g.asks[0]) : [...new Set(queries.map(clean).filter(Boolean))],
    R = await Promise.allSettled(
      two ? o.goals.map((g) => deep({ goal: clean(g.goal), asks: g.asks.map((q) => clean(q).slice(0, 200)) }, o)) : Q.map((q) => one(q, o)),
    );
  if (o.signal?.aborted) throw new DOMException('abort', 'AbortError');
  const M = new Map(),
    good = R.filter((r) => r.status === 'fulfilled').length;
  const L = R.map((r) => r.value || []);
  for (let i = 0; i < 10; i++)
    L.forEach((y, q) => {
      const p = y[i];
      if (!p) return;
      const u = p.url.split('#')[0],
        was = M.get(u),
        t = tidy(p.description).slice(0, 2600);
      if (!was) M.set(u, { url: u, title: tidy(p.title), text: t, q });
      else if (t && !was.text.includes(t)) was.text = `${was.text} ... ${t}`;
    });
  return {
    items: [...M.values()],
    tried: Q.filter((_, i) => R[i].status === 'fulfilled'),
    ok: good,
    asked: Q.length,
    full: R.some((r) => r.reason instanceof Full),
  };
}
const tidy = (s) =>
  String(s || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_|`>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const flat = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
/* keep a page only when it names the company, its website or its people. Pages from a search for rivals are kept for the first few */
export function about(items, c, rival = -1) {
  const root = String(c.url || '').split('.')[0],
    keys = [flat(c.name), flat(c.url), flat(root), ...(c.people || []).map(flat)].filter((k) => k.length > 2);
  let n = 0;
  return items.filter((y) => {
    const t = ` ${flat(`${y.title} ${y.text} ${y.url}`)} `,
      j = t.replace(/ /g, '');
    return keys.some((k) => t.includes(` ${k} `) || (k.length > 6 && j.includes(k.replace(/ /g, '')))) || (y.q === rival && ++n <= 3);
  });
}
