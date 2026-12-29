/* Looks a company up in the saved SEC Form D filings. Nothing leaves the computer. */
const ST =
  'AL,Alabama;AK,Alaska;AZ,Arizona;AR,Arkansas;CA,California;CO,Colorado;CT,Connecticut;DE,Delaware;DC,Washington DC;FL,Florida;GA,Georgia;HI,Hawaii;ID,Idaho;IL,Illinois;IN,Indiana;IA,Iowa;KS,Kansas;KY,Kentucky;LA,Louisiana;ME,Maine;MD,Maryland;MA,Massachusetts;MI,Michigan;MN,Minnesota;MS,Mississippi;MO,Missouri;MT,Montana;NE,Nebraska;NV,Nevada;NH,New Hampshire;NJ,New Jersey;NM,New Mexico;NY,New York;NC,North Carolina;ND,North Dakota;OH,Ohio;OK,Oklahoma;OR,Oregon;PA,Pennsylvania;RI,Rhode Island;SC,South Carolina;SD,South Dakota;TN,Tennessee;TX,Texas;UT,Utah;VT,Vermont;VA,Virginia;WA,Washington;WV,West Virginia;WI,Wisconsin;WY,Wyoming'
    .split(';')
    .map((x) => x.split(','));
export const keyOf = (n) =>
  n
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const base = (k) => {
  let p;
  do {
    p = k;
    k = k.replace(/\s+(INC|INCORPORATED|LLC|CORP|CORPORATION|CO|COMPANY|LTD|PBC|LP)$/, '');
  } while (k !== p);
  return k;
};
const money = (n) => (n >= 1e9 ? `$${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : `$${Math.round(n / 1e3)}K`);
export const valueOf = (r) =>
  (r.sold
    ? `${money(r.sold)} sold${r.offered > r.sold ? ` of ${money(r.offered)} offered` : ''}`
    : r.offered
      ? `${money(r.offered)} offered`
      : 'Amount not given') +
  `, filed ${new Date(r.date + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
const clean = (t) =>
  ' ' +
  t
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() +
  ' ';
function stateOf(based) {
  for (const t of [based.split(',').at(-1), based]) {
    const b = clean(t),
      hit =
        ST.find((x) => new RegExp(`\\b${x[0]}\\b`).test(t)) ||
        ST.filter((x) => b.includes(clean(x[1]))).sort((x, y) => y[1].length - x[1].length)[0];
    if (hit) return hit[0];
  }
  return '';
}
/* 2 = city and state match, 1 = only the state, 0 = nothing to compare, -1 = somewhere else */
export function place(r, based) {
  if (!based) return 0;
  const s = stateOf(based);
  if (s && s !== r.state) return -1;
  const city = r.city && clean(based).includes(clean(r.city));
  return city && s ? 2 : s ? 1 : 0;
}
export async function find(name, based, open) {
  const k = base(keyOf(name));
  if (k.length < 3) return null;
  const rows = [];
  for (const line of (await open(/[A-Z]/.test(k[0]) ? k[0] : '0')).split('\n')) {
    if (!line.startsWith(k)) continue;
    const f = line.split('\t');
    if (base(f[0]) === k)
      rows.push({
        name: f[1],
        date: f[2],
        amend: +f[3],
        offered: +f[4],
        sold: +f[5],
        city: f[6],
        state: f[7],
        cik: f[8].split('/')[0],
        url: `https://www.sec.gov/Archives/edgar/data/${f[8]}/`,
      });
  }
  if (!rows.length) return null;
  const who = [...new Map(rows.map((r) => [r.cik, r])).keys()]
    .map((c) => rows.filter((r) => r.cik === c).sort((a, b) => b.date.localeCompare(a.date))[0])
    .map((r) => ({ ...r, at: place(r, based) }))
    .sort((a, b) => b.at - a.at || b.date.localeCompare(a.date));
  const top = who[0];
  if (top.at < 0 || (top.at < 2 && who.filter((x) => x.at === top.at).length > 2)) return null;
  return { v: valueOf(top), url: top.url, name: top.name, where: [top.city, top.state].filter(Boolean).join(', '), sure: top.at === 2 };
}
export async function openFile(letter) {
  const r = await fetch(chrome.runtime.getURL(`filings/${letter}.gz`));
  if (!r.ok) return '';
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();
}
