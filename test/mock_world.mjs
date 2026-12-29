/* A stand-in Claude and a few made-up websites, so the extension can be tested without a key or the internet. */
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
export const calls = [],
  bad = [];
export const set = { fail: 0, slow: 0, price: '$99 a month', refuse: 0, stall: 0, web: true, fire: 0 };
/* a stand-in search service. set.fire makes it refuse */
export const looked = [];
const HITS = [
  {
    url: 'https://news.test/ostrelle',
    title: 'Bakery software startups Ostrelle and Loafly raise seed rounds',
    description: 'Ostrelle reports **about $480K in yearly revenue** and raised $600K in 1 round. It is raising $2M.',
  },
  { url: 'https://other.test/x', title: 'An unrelated page about ovens', description: 'Nothing to do with it. growing 95% a year' },
];
function fire(q, r) {
  let d = '';
  q.on('data', (x) => (d += x));
  q.on('end', () => {
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };
    if (q.method === 'OPTIONS') {
      r.writeHead(204, h);
      return r.end();
    }
    const par = /parallel/.test(q.headers.host),
      k = par ? q.headers['x-api-key'] : q.headers.authorization || '';
    if (par ? k !== 'par-good' : k && !/fc-good/.test(k)) {
      r.writeHead(401, h);
      return r.end('{}');
    }
    if (/credit-usage/.test(q.url)) {
      r.writeHead(200, h);
      return r.end(J({ success: true, data: { remainingCredits: 900 } }));
    }
    looked.push({ q: par ? JSON.parse(d).objective : JSON.parse(d).query, key: k, par });
    r.writeHead(set.fire || 200, h);
    r.end(
      set.fire
        ? '{}'
        : J(
            par
              ? { results: (set.hits || HITS).map((y) => ({ url: y.url, title: y.title, excerpts: [y.description] })) }
              : { success: true, data: { web: set.hits || HITS } },
          ),
    );
  });
}
const J = JSON.stringify;
const PDF = (() => {
  const t = ['Ostrelle, December 2026', '$504K annual recurring revenue', 'Raising $2.0M'];
  const o = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 640 400]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
  ];
  const st = `BT /F1 26 Tf 50 320 Td ${t.map((x) => `(${x}) Tj 0 -60 Td`).join(' ')} ET`;
  o.push(`<</Length ${st.length}>>stream\n${st}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>');
  let s = '%PDF-1.4\n',
    off = [];
  o.forEach((x, i) => {
    off.push(s.length);
    s += `${i + 1} 0 obj${x}endobj\n`;
  });
  const x = s.length;
  s += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${off.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${o.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(s);
})();
export const pdf = PDF;
const page = (t, b, m = '') =>
  `<!doctype html><html><head><meta charset=utf-8><title>${t}</title>${m}<link rel=icon href="/icon.svg"><style>body{font:17px/1.6 Georgia,serif;margin:0;background:#fbf7ef;color:#2b1b10}header{background:#a8481c;color:#fff;padding:26px 40px;font-size:26px}main{padding:40px;max-width:620px}h1{font-size:44px;line-height:1.1}nav a{margin-right:18px}</style></head><body>${b}</body></html>`;
const nav =
  '<nav><a href="/about">About</a> <a href="/team">Team</a> <a href="/pricing">Pricing</a> <a href="/customers">Customers</a> <a href="/careers">Careers</a> <a href="/login">Log in</a> <a href="https://www.linkedin.com/company/ostrelle">LinkedIn</a></nav>';
const SITES = {
  'palelogo.test': (p) =>
    ({
      '/': page(
        'Palelogo',
        '<main><h1>Palelogo</h1><p>Backup power software for data centers, sold to small operators across the Southeast.</p></main>',
      ),
      '/careers': page('Careers', '<main><p>Open role: Field Engineer, Durham.</p></main>'),
      '/blog': page('Blog', '<main><a href="/blog/launch">Our launch</a></main>'),
      '/blog/launch': page('Launch', '<main><p>Written by Ada Pale, who runs the company day to day.</p></main>'),
      '/icon.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="white" d="M0 0h24v11.500H0zM0 12.500h24V24H0z"/></svg>',
    })[p],
  'ostrelle.test': (p) =>
    ({
      '/': page(
        'Ostrelle | Daily production planning for bakeries',
        `<header>Ostrelle</header><main><h1>Know tomorrow’s bake today</h1><p>Daily production planning for small bakeries. 42 bakeries already plan with us.</p>${nav}<script>var secret=1</script><p style="display:none">hidden words 999</p></main>`,
        '<meta property="og:site_name" content="Ostrelle"><meta name=description content="Production planning software for small bakeries.">',
      ),
      '/about': page(
        'About',
        `<main><p>Ostrelle was founded in 2024 in Raleigh, North Carolina. We sell software to independent bakeries with under 50 staff.</p></main>`,
      ),
      '/team': page(
        'Team',
        '<main><p>Ines Dufort, CEO. Nine years as a production manager at a commercial bakery.</p><p>Marek Oyelaran, CTO. Built forecasting systems at a grocery chain.</p></main>',
      ),
      '/pricing': page('Pricing', `<main><p>One plan, ${set.price} for each bakery. Cancel any time.</p></main>`),
      '/customers': page('Customers', '<main><p>Bakeries cut waste by a third in the first month.</p></main>'),
      '/careers': page('Careers', '<main><p>Open role: Head of Sales.</p></main>'),
      '/icon.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#a8481c" d="M2.500 14.200C2.500 8.600 6.600 5 12 5s9.500 3.600 9.500 9.200c0 2.600-1.200 3.800-3.300 3.800H5.800c-2.100 0-3.300-1.200-3.300-3.800z"/></svg>',
      '/deck.pdf': PDF,
    })[p],
  'podium.test': (p) =>
    p === '/'
      ? page(
          'Podium',
          '<main><h1>Podium</h1><p>Podium helps local shops answer customers by text message. We are based in Lehi, Utah. Shops use it to collect reviews, take payments and answer questions from the people who walk in every day.</p></main>',
        )
      : null,
  'empty.test': (p) => (p === '/' ? page('Blank', '<div id=root></div>') : null),
  'strict.test': (p) =>
    p === '/'
      ? page('Strict Labs', '<main><h1>Strict Labs</h1><p>We make strict things for strict people and nobody else at all.</p></main>')
      : null,
  localhost: (p) =>
    p === '/'
      ? page(
          'Sealed Labs',
          '<main><h1>Sealed Labs</h1><p>We seal boxes for small shippers across the Southeast, and we do it every single day.</p></main>',
        )
      : null,
  'demo.test': (p) =>
    p === '/'
      ? page(
          'Spring Demo Day | Triangle Launch',
          '<main><h1>Spring Demo Day</h1><p>Meet the twelve companies in this class, presented by Triangle Launch.</p><ul><li><a href="https://ostrelle.test/">Ostrelle</a>: daily production planning for small bakeries</li><li><a href="https://loafly.test/">Loafly</a>: ordering software for wholesale bakers</li><li><a href="https://gravelyard.test/">Gravelyard</a>: marketplace for landscape stone</li></ul><p>Sponsored by Big Bank.</p></main>',
        )
      : null,
  'triangle.test': (p) =>
    page(
      'The software that counts croissants, Ostrelle grows | Triangle Daily',
      '<main><h1>The software that counts croissants</h1><p id=q>Ostrelle now has a team of 5 people, up from three this summer.</p></main>',
    ),
  'bigco.test': (p) =>
    page(
      'Bigco',
      '<main><h1>Bigco</h1><p id=q>Bigco makes routing software for freight carriers across the whole country and has done so for years.</p><p>We raised a $75M Series B in May 2026.</p><p>Our office is in Denver, Colorado. Freight carriers of every size use it to plan the day, and drivers see the plan on their phones before they leave the yard.</p></main>',
    ),
  'www.linkedin.com': (p) =>
    page(
      'Ines Dufort | LinkedIn',
      '<main><h1>Ines Dufort</h1><p id=q>Sold planning software to 30 bakeries before founding the company</p></main>',
    ),
};
const FACTS = () => [
  ['Customers', '42 bakeries', 1, '42 bakeries already plan with us'],
  ['Team size', '420 people', 1, '42 bakeries already plan with us'],
  ['Founded', '2024', 2, 'founded in 2024 in Raleigh'],
  ['Based in', 'Raleigh, North Carolina', 2, 'in Raleigh, North Carolina'],
  ['Buyers', 'Independent bakeries with under 50 staff', 2, 'independent bakeries with under 50 staff'],
  [
    'CEO',
    'Ines Dufort, 9 years running bakery production',
    3,
    'Ines Dufort, CEO. Nine years as a production manager at a commercial bakery',
  ],
  ['CTO', 'Marek Oyelaran, built forecasting for a grocery chain', 3, 'Marek Oyelaran, CTO. Built forecasting systems at a grocery chain'],
  ['Price', set.price, 4, `One plan, ${set.price} for each bakery`],
  ['Sector', 'Bakery software', 1, 'Production planning software for small bakeries'],
  ['Business model', 'Monthly subscription', 4, 'totally made up words'],
  ['Open roles', 'Head of Sales', 6, 'Open role: Head of Sales'],
];
/* facts come back as one slot a kind, each with the numbers of the lines that state it. A quote that is on no line gets a number that does not exist */
const slots = (b, L) => {
  const T = b.messages[0].content.map ? b.messages[0].content.map((x) => x.text).join('\n') : b.messages[0].content,
    N = T.split('\n')
      .map((l) => /^(\d+)> (.*)$/.exec(l))
      .filter(Boolean),
    at = (q) =>
      +(N.find((m) => m[2].replace(/ \| /g, ' ').includes(q)) ||
        N.find((m) => m[2].includes(q.split(/[,.] /)[0]) && q.length > 25) || [0, 9999])[1],
    K = Object.keys(
      (b.output_config.format?.schema || JSON.parse(b.system.at(-1).text.split('JSON schema:\n')[1])).properties.facts.properties,
    ),
    o = Object.fromEntries(K.map((k) => [k, []]));
  for (const f of L) o[f.k] = [{ n: [at(f.q)], v: f.v }];
  return o;
};
function answer(b) {
  const s = Array.isArray(b.system) ? b.system.map((x) => x.text).join('\n') : b.system,
    u = J(b.messages[0].content);
  if (/company profiles/.test(s) && /podium/i.test(u))
    return J({
      name: 'Podium',
      line: 'Texting for local shops',
      serves: 'Podium sells texting tools to local shops.',
      product: 'Shops answer customers by text.',
      facts: slots(b, [{ k: 'Based in', v: 'Lehi, Utah', q: 'based in Lehi, Utah' }]),
    });
  if (/company profiles/.test(s) && /Bigco/.test(u))
    return J({
      name: 'Bigco',
      line: 'Routing software for freight carriers',
      serves: 'Bigco sells routing software to freight carriers.',
      product: 'It plans the day for each driver.',
      people: [],
      facts: slots(b, [
        { k: 'Last round', v: 'Series B, $75M, May 2026', q: 'We raised a $75M Series B in May 2026.' },
        { k: 'Based in', v: 'Denver, Colorado', q: 'Our office is in Denver, Colorado.' },
        { k: 'Buyers', v: 'Freight carriers of every size', q: 'Freight carriers of every size use it' },
        { k: 'Sector', v: 'Freight routing software', q: 'Bigco makes routing software for freight carriers' },
      ]),
    });
  if (/company profiles/.test(s)) {
    return J({
      name: 'Ostrelle',
      line: 'Production planning for small bakeries',
      serves: 'Ostrelle sells planning software to independent bakeries.',
      product: 'It tells a bakery how much to bake each morning, from past sales.',
      facts: slots(
        b,
        FACTS().map(([k, v, , q]) => ({ k, v, q })),
      ),
    });
  }
  if (/find private companies/.test(s))
    return (
      'Found these.\n' +
      J({
        items: [
          {
            name: 'Loafly',
            url: 'loafly.test',
            line: 'Ordering software for wholesale bakers',
            fit: set.simfit || 'strong',
            why: 'Same buyers, small bakeries',
            src: 'https://news.test/ostrelle',
          },
          { name: 'Ghost Bakery Tools', url: 'ghost.test', line: 'Made up', fit: 'strong', why: 'x', src: 'https://news.test/ostrelle' },
          { name: 'Ostrelle', url: 'ostrelle.test', line: 'Itself', fit: 'strong', why: 'x', src: 'https://news.test/ostrelle' },
          {
            name: 'Doughbot',
            url: 'doughbot.test',
            line: 'Robot mixers for bakeries',
            fit: 'maybe',
            why: 'Same buyers',
            src: 'https://invented.test/x',
          },
        ],
      })
    );
  if (/screen a page that lists companies/.test(s))
    return J({
      items: [
        {
          name: 'Ostrelle',
          url: 'https://ostrelle.test/',
          line: 'Daily production planning for small bakeries',
          fit: 'strong',
          why: 'Bakery software in the Southeast',
        },
        {
          name: 'Loafly',
          url: 'https://loafly.test/',
          line: 'Ordering software for wholesale bakers',
          fit: 'maybe',
          why: 'Software, region unknown',
        },
        {
          name: 'Gravelyard',
          url: 'https://gravelyard.test/',
          line: 'Marketplace for landscape stone',
          fit: 'no',
          why: 'Not software for small trades',
        },
        { name: 'Phantom Co', url: 'https://phantom.test/', line: 'Not on the page', fit: 'strong', why: 'x' },
        { name: 'Big Bank', url: '', line: 'Sponsor', fit: 'no', why: 'x' },
      ],
    });
  const WEB = [
    { k: 'Yearly revenue', v: '$480K', url: 'https://news.test/ostrelle', q: 'about $480K in yearly revenue' },
    { k: 'Raised so far', v: '$600K in 1 round', url: 'https://news.test/ostrelle', q: 'raised $600K in 1 round' },
    { k: 'Growth', v: '90% a year', url: 'https://invented.test/x', q: 'growing 90% a year' },
    { k: 'Raising now', v: 'Yes, $2M', url: 'https://news.test/ostrelle', q: 'is raising $2M' },
  ];
  if (/web search/.test(s) && !b.tools) return J({ about: '', facts: slots(b, WEB) });
  if (/web search/.test(s)) return 'Here is what I found.\n' + J({ facts: WEB });
  if (/sharpest partner/.test(s)) {
    const id = (k) => new RegExp(`(F\\d+) ${k}:`).exec(u)?.[1] || 'F1',
      a = (r, why, ...k) => ({ r, why, refs: k.map(id) }),
      past = /D1 ([^,:]+)/.exec(u);
    return J({
      owner: 'Venture-backed',
      ask: [
        'How many bakeries joined in the last three months?',
        'What does a bakery pay after the first year?',
        'Who else is in this round?',
      ],
      stage: 'Seed',
      sector: 'Vertical software',
      region: 'Southeast',
      round: 2,
      areas: {
        Team: a('strong', 'The CEO spent nine years running bakery production.', 'CEO'),
        Market: a('mixed', 'Many small bakeries, each paying little.', 'Buyers', 'Price'),
        Problem: a('strong', 'Waste is a daily cost and the product targets it.', 'Customers'),
        Traction: a('mixed', '42 bakeries pay, with growth not known.', 'Customers'),
        Efficiency: { r: 'unknown', why: 'Spending is not known.', refs: [] },
        Exit: a('strong', 'Invented support', 'Nothing'),
      },
      rules: [
        { n: 1, r: 'yes', why: '42 bakeries use it.', refs: [id('Customers')] },
        { n: 2, r: 'unknown', why: 'Nothing says whether they are full time.', refs: [] },
        { n: 3, r: 'yes', why: 'Priced by the month.', refs: [id('Price')] },
      ],
      pro: [
        { t: 'The CEO ran bakery production for nine years and sells to people like their old self.', refs: [id('CEO')] },
        { t: '42 bakeries already plan with it, at a clear monthly price.', refs: [id('Customers'), id('Price')] },
      ],
      con: [
        { t: 'Growth is not known, so it is unclear how fast the 42 arrived.', refs: ['?Growth'] },
        { t: 'Claim with no support', refs: ['F99'] },
      ],
      turn: { t: 'How many bakeries joined in the last three months.', key: 'Growth' },
      like: past ? [{ d: 'D1', t: 'Both sell to small food businesses. This one is cheaper to try.' }] : [],
    });
  }
  if (/pitch decks/.test(s))
    return J({
      company: 'Ostrelle',
      facts: [
        { k: 'Yearly revenue', v: '$504K', p: 1, q: '$504K annual recurring revenue' },
        { k: 'Raising now', v: 'Yes, $2.0M', p: 1, q: 'Raising $2.0M' },
        { k: 'Growth', v: '40% a year', p: 1, q: 'growing fast' },
      ],
      finds: [
        { t: 'Raising $2.0M on $504K of recurring revenue', p: 1, q: 'Raising $2.0M ... $504K annual recurring revenue' },
        { t: 'Debt of $900K', p: 1, q: 'no such words' },
      ],
    });
  if (/investor's question/.test(s)) return J({ a: 'One plan at $99 a month for each bakery.', refs: ['F8', 'F999', 'P1'] });
  if (/thesis into settings/.test(s))
    return J({
      stages: ['Pre-seed'],
      sectors: ['Robotics', 'Climate'],
      regions: ['Midwest'],
      check: '$50K to $250K',
      own: null,
      role: 'Lead',
      max: 3,
      mult: null,
      rules: [{ t: 'Sells to businesses', hard: true }],
      w: { Team: 'high', Market: 'high', Problem: 'medium', Traction: 'low', Efficiency: 'low', Exit: 'medium' },
      traits: [{ t: 'Technical founder', e: 'Shipped product' }],
      beliefs: [],
    });
  if (/file one company into/.test(s)) {
    const id = /(D\d+): Food Makers/.exec(u)?.[1];
    return J({ folder: id || 'none', why: 'Plans the daily bake for bakeries.' });
  }
  if (/first cold email/.test(s))
    return J({
      to: 'Ines',
      subject: 'Your 42 bakeries',
      body: 'Hi Ines,\n\n42 bakeries plan with you already. Are you free for 20 minutes next week?',
      note: 'Led with customers',
    });
  return '{}';
}
/* the rules Claude's service sets, so a mistake fails here and not on a real key */
function lint(b, h) {
  const no = (m) => bad.push(m);
  if (!h.authorization) no('no key');
  if (h['anthropic-dangerous-direct-browser-access'] !== 'true') no('no browser header');
  for (const k of ['temperature', 'top_p', 'top_k', 'tool_choice']) if (k in b) no(k);
  if (!b.stream) no('not streamed');
  if (b.thinking?.type !== 'adaptive') no('thinking');
  if (!b.output_config?.effort) no('effort');
  if (b.model !== 'claude-haiku-5-5' && b.fallbacks !== 'default') no('fallbacks');
  if (b.model === 'claude-haiku-5-5' && b.fallbacks) no('haiku fallbacks');
  if (b.output_config?.format && b.tools) no('format with search');
  if (/—/.test(b.system)) no('dash in prompt');
  let either = 0;
  (function w(s) {
    if (!s || typeof s !== 'object') return;
    if (s.type === 'object' && (s.additionalProperties !== false || Object.keys(s.properties).length !== s.required.length))
      no('schema object');
    for (const k of ['minimum', 'maximum', 'minItems', 'maxItems', 'minLength', 'maxLength']) if (k in s) no('schema ' + k);
    if (s.anyOf || Array.isArray(s.type)) either++;
    Object.values(s).forEach(w);
  })(b.output_config?.format?.schema);
  if (either > 16) no('more than 16 either/or fields: ' + either);
}
function claude(q, r) {
  if (/firecrawl|parallel/.test(q.headers.host)) return fire(q, r);
  let d = '';
  q.on('data', (x) => (d += x));
  q.on('end', () => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (q.method === 'OPTIONS') {
      r.writeHead(204, cors);
      return r.end();
    }
    const err = (c, t, m) => {
      r.writeHead(c, { ...cors, 'content-type': 'application/json' });
      r.end(J({ type: 'error', error: { type: t, message: m } }));
    };
    if (q.headers.host === 'api.openai.com') {
      if (q.headers.authorization !== 'Bearer sk-proj-test') return err(401, 'invalid_api_key', 'Invalid key');
      r.setHeader('content-type', 'application/json');
      if (q.url === '/v1/models/gpt-6-luna') return r.end(J({ id: 'gpt-6-luna' }));
      if (q.url !== '/v1/responses') return err(404, 'missing', 'Unknown endpoint');
      const body = JSON.parse(d);
      calls.push(body);
      const content = typeof body.input === 'string' ? body.input : body.input[0].content;
      const text = answer({ system: body.instructions, messages: [{ content }], output_config: body.text });
      return r.end(
        J({
          status: 'completed',
          output: [{ type: 'message', content: [{ type: 'output_text', text }] }],
          usage: { input_tokens: 1000, input_tokens_details: { cached_tokens: 100 }, output_tokens: 100 },
        }),
      );
    }
    if (!/^Bearer sk-ant-good/.test(q.headers.authorization)) return err(401, 'authentication_error', 'invalid x-api-key');
    if (q.url.startsWith('/v1/models')) {
      r.writeHead(200, { ...cors, 'content-type': 'application/json' });
      return r.end(J({ data: [], has_more: false }));
    }
    const b = JSON.parse(d);
    calls.push(b);
    lint(b, q.headers);
    if (set.fail) return err(set.fail, 'x', set.fail === 400 ? 'Your credit balance is too low' : 'no');
    if (set.noformat && b.output_config?.format) return err(400, 'invalid_request_error', 'Schema is too complex for compilation.');
    if (set.odd) return err(400, 'invalid_request_error', 'messages: something odd');
    if (set.stall) return;
    const live = set.live ? set.live(b) : null;
    setTimeout(async () => {
      const said = await live;
      r.writeHead(200, { ...cors, 'content-type': 'text/event-stream' });
      const e = (t, x) => r.write(`event: ${t}\ndata: ${J({ type: t, ...x })}\n\n`),
        text = said?.text ?? said ?? answer(b),
        web = !!b.tools,
        urls = said?.urls || ['https://news.test/ostrelle'];
      let i = 0;
      e('message_start', {
        message: {
          id: 'm',
          type: 'message',
          role: 'assistant',
          model: b.model,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 5200, output_tokens: 1 },
        },
      });
      const blk = (c, deltas = []) => {
        e('content_block_start', { index: i, content_block: c });
        deltas.forEach((x) => e('content_block_delta', { index: i, delta: x }));
        e('content_block_stop', { index: i++ });
      };
      if (web) {
        blk({ type: 'server_tool_use', id: 's1', name: 'web_search', input: {} }, [
          { type: 'input_json_delta', partial_json: '{"query":"Ostrelle"}' },
        ]);
        blk({
          type: 'web_search_tool_result',
          tool_use_id: 's1',
          content: urls.map((url) => ({
            type: 'web_search_result',
            url,
            title: set.title || 'Bakery software startups Loafly and Doughbot raise seed rounds',
            encrypted_content: 'x',
            page_age: null,
          })),
        });
      }
      if (!set.refuse) {
        const half = Math.floor(text.length / 2);
        blk({ type: 'text', text: '' }, [{ type: 'text_delta', text: text.slice(0, half) }]);
        blk({ type: 'text', text: '' }, [{ type: 'text_delta', text: text.slice(half) }]);
      }
      e('message_delta', {
        delta: { stop_reason: set.refuse ? 'refusal' : 'end_turn', stop_sequence: null },
        usage: { output_tokens: 900, ...(web && { server_tool_use: { web_search_requests: 2 } }) },
      });
      e('message_stop', {});
      r.end();
    }, set.slow);
  });
}
export function start(dir) {
  const web = http.createServer((q, r) => {
    const h = q.headers.host.split(':')[0],
      p = q.url.split('?')[0],
      b = SITES[h.replace(/^www\.(?!linkedin)/, '')]?.(p);
    if (!b) {
      r.writeHead(404);
      return r.end('no');
    }
    const H = { 'content-type': p.endsWith('.svg') ? 'image/svg+xml' : p.endsWith('.pdf') ? 'application/pdf' : 'text/html' };
    if (h === 'localhost') {
      H['cross-origin-embedder-policy'] = 'require-corp';
    }
    if (h === 'strict.test') {
      H['content-security-policy'] = "default-src 'none'; frame-src 'none'; style-src 'unsafe-inline'";
      H['x-frame-options'] = 'DENY';
    }
    r.writeHead(200, H);
    r.end(b);
  });
  const ai = https.createServer({ key: fs.readFileSync(dir + '/k.pem'), cert: fs.readFileSync(dir + '/c.pem') }, claude);
  return new Promise((f) =>
    web.listen(0, '127.0.0.1', () =>
      ai.listen(0, '127.0.0.1', () =>
        f({
          web: web.address().port,
          ai: ai.address().port,
          stop: () => {
            web.close();
            ai.close();
            web.closeAllConnections();
            ai.closeAllConnections();
          },
        }),
      ),
    ),
  );
}
export const hosts = Object.keys(SITES).filter((h) => h !== 'localhost');
