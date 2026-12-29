/* Reads a company's public pages as plain text. Runs in the page you are on, or in Arc's own page after you allow it. */
(() => {
  if (globalThis.arcRead) return;
  const JUNK = 'script,style,noscript,template,svg,iframe,canvas,video,audio,form,dialog,[hidden],[aria-hidden=true],#arc-host',
    BLOCK = /^(P|DIV|SECTION|ARTICLE|LI|TR|H[1-6]|BR|HEADER|FOOTER|MAIN|ASIDE|UL|OL|TABLE|DT|DD|BLOCKQUOTE|FIGCAPTION|NAV|TD|TH)$/;
  const WANT = [
    [/about|company|story|mission/, 5],
    [/team|people|leadership|founders/, 5],
    [/pricing|plans/, 5],
    [/customers|case-stud|clients/, 4],
    [/news|press|announce|blog.*(rais|fund|seed|series)/, 4],
    [/investors/, 4],
    [/careers|jobs|join/, 3],
    [/blog|news|insight|changelog|resources/, 2],
    [/product|platform|how-it-works|features|solutions/, 3],
    [/contact/, 1],
  ];
  /* young companies often have these pages without linking to them */
  const GUESS = ['about', 'about-us', 'team', 'company', 'careers', 'jobs', 'pricing', 'customers', 'blog', 'news', 'contact'],
    POST = /\/(blog|news|press|insights?|changelog|resources|posts?)\/[^/]+/i;
  const KEEP =
    /^https:\/\/([\w-]+\.)*(linkedin\.com\/company\/|crunchbase\.com\/organization\/|pitchbook\.com\/profiles\/|tracxn\.com\/d\/)/i;
  function text(doc) {
    let out = '',
      live = doc === document;
    (function walk(n) {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) out += c.data.replace(/\s+/g, ' ');
        else if (c.nodeType === 1) {
          if (c.matches(JUNK) || (live && c.checkVisibility && !c.checkVisibility())) continue;
          const b = BLOCK.test(c.tagName);
          if (b) out += '\n';
          walk(c);
          out += b ? '\n' : ' ';
        }
      }
    })(doc.body || doc);
    const seen = new Set();
    return out
      .split('\n')
      .map((x) => x.replace(/\s+/g, ' ').trim())
      .filter((x) => x && (x.length < 25 || (!seen.has(x) && seen.add(x))))
      .join('\n');
  }
  const meta = (doc, n) => doc.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content?.trim() || '';
  function page(doc, url, max) {
    const extra = [];
    for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const pick = (x) => {
          if (Array.isArray(x)) return x.forEach(pick);
          if (x?.['@graph']) pick(x['@graph']);
          if (/Organization|Corporation|LocalBusiness/.test(x?.['@type'])) {
            const a = x.address;
            extra.push(
              ['name', 'description', 'foundingDate', 'numberOfEmployees']
                .filter((k) => typeof x[k] === 'string')
                .map((k) => `${k}: ${x[k]}`)
                .join('. '),
              a?.addressLocality ? `Address: ${a.addressLocality}, ${a.addressRegion || ''}` : '',
            );
          }
        };
        pick(JSON.parse(s.textContent));
      } catch {}
    }
    const d = meta(doc, 'description') || meta(doc, 'og:description');
    return {
      url,
      title: (doc.title || '').replace(/\s+/g, ' ').trim().slice(0, 140),
      text: [d, ...extra, text(doc)].filter(Boolean).join('\n').slice(0, max),
    };
  }
  /* what this page says outright, found with plain rules. Offered to you, never added on its own */
  const HINT = [
    [
      'Last round',
      /\b(?:rais(?:es|ed)|clos(?:es|ed)|secur(?:es|ed)|announc(?:es|ed|ing))\b[^.$]{0,50}(\$\d[\d.,]*\s?(?:[KMB]\b|million|billion)[^.;!|]{0,70})/i,
    ],
    ['Yearly revenue', /(\$\d[\d.,]*\s?(?:[KMB]\b|million|billion)?\+?\s(?:in )?(?:ARR|annual (?:recurring )?revenue))/i],
    ['Growth', /(\b\d+(?:\.\d+)?(?:%|x) (?:growth|year[- ]over[- ]year|month[- ]over[- ]month|yoy|mom)\b)/i],
    [
      'Customers',
      /(\b\d[\d,]*\+? (?:paying |active |enterprise |happy )?(?:customers|clients)\b|\b\d[\d,]*\+? [a-z]+(?= (?:already |now )?(?:use|trust|rely on|run on|run their|plan with)\b))/i,
    ],
    ['Price', /(\$\d[\d,.]*\s?(?:\/|per |a )\s?(?:user|seat|month|mo|year|yr)\b)/i],
    ['Team size', /(?:team of (\d+)|(\b\d[\d,]*\+? (?:employees|team members|teammates))\b)/i],
    ['Founded', /\b(?:founded|established|started) in ((?:19|20)\d\d)\b/i],
    ['Based in', /\b(?:headquartered|based) in ([A-Z][a-z]+(?: [A-Z][a-z]+)*(?:, [A-Z][A-Za-z]+(?: [A-Z][a-z]+)*)?)/],
  ];
  function hints() {
    const L = text(document)
        .split('\n')
        .flatMap((x) => x.split(/(?<=[a-z%\d)][.!?])\s+(?=[A-Z])/))
        .filter((x) => x.length < 320),
      out = [];
    for (const [k, re] of HINT)
      for (const l of L) {
        const m = re.exec(l),
          v = m && (m[1] || m[2]);
        if (v) {
          out.push({ k, v: v.trim().replace(/[\s,.:]+$/, ''), q: l.slice(0, 220) });
          break;
        }
      }
    return out.slice(0, 4);
  }
  const key = (u) => u.origin.replace('//www.', '//') + u.pathname.replace(/\/(index\.html?)?$/, '');
  function links(doc, base) {
    const L = new Map(),
      home = new URL(base);
    for (const a of doc.querySelectorAll('a[href]')) {
      let u;
      try {
        u = new URL(a.getAttribute('href'), base);
      } catch {
        continue;
      }
      if (
        u.host.replace(/^www\./, '') !== home.host.replace(/^www\./, '') ||
        /\.(pdf|zip|png|jpe?g|svg|mp4|docx?)$/i.test(u.pathname) ||
        /log-?in|sign-?(in|up|out)|log-?out|cart|privacy|terms|legal|cookie|unsubscribe|delete/i.test(u.pathname) ||
        key(u) === key(home)
      )
        continue;
      const s = (u.pathname + ' ' + a.textContent).toLowerCase(),
        w = WANT.reduce((n, [r, p]) => (r.test(s) ? Math.max(n, p) : n), 0) - u.pathname.split('/').length * 0.4 - (u.search ? 1 : 0);
      if (w > 0 && !(L.get(key(u))?.w >= w)) L.set(key(u), { u: u.origin.replace(u.host, home.host) + u.pathname, w });
    }
    return [...L.values()].sort((a, b) => b.w - a.w).map((x) => x.u);
  }
  const out = (doc) =>
    [
      ...new Set(
        [...doc.querySelectorAll('a[href]')]
          .map((a) => a.href || a.getAttribute('href'))
          .filter((h) => KEEP.test(h))
          .map((h) => h.split(/[?#]/)[0]),
      ),
    ].slice(0, 6);
  async function get(url) {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), 9000);
    try {
      const r = await fetch(url, { credentials: 'omit', signal: c.signal });
      if (!r.ok || !/html/.test(r.headers.get('content-type') || '')) return null;
      return { doc: new DOMParser().parseFromString((await r.text()).slice(0, 3e6), 'text/html'), url: r.url || url };
    } catch {
      return null;
    } finally {
      clearTimeout(t);
    }
  }
  const info = (doc, url) => ({
    url,
    title: (doc.title || '').trim(),
    site: meta(doc, 'og:site_name') || meta(doc, 'application-name'),
    desc: meta(doc, 'description') || meta(doc, 'og:description'),
    type: doc.contentType,
    icon: (() => {
      const L = [...doc.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')],
        b = L.find((l) => /apple/.test(l.rel)) || L.find((l) => /svg/.test(l.type + l.getAttribute('href'))) || L.at(-1);
      try {
        return new URL(b ? b.getAttribute('href') : '/favicon.ico', url).href;
      } catch {
        return '';
      }
    })(),
  });
  /* the logo itself, so it still shows later and Arc can tell a white logo from a dark one */
  async function logo(doc = document, at = location.href) {
    const L = [...doc.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map((l) => {
        try {
          return new URL(l.getAttribute('href'), at).href;
        } catch {
          return '';
        }
      }),
      C = [...new Set([info(doc, at).icon, ...L, new URL('/favicon.ico', at).href])]
        .filter((u) => /^(https?|data:image)/.test(u))
        .slice(0, 5);
    for (const u of C)
      try {
        const c = new AbortController(),
          t = setTimeout(() => c.abort(), 4000),
          r = await fetch(u, { credentials: 'omit', signal: c.signal }),
          b = r.ok && (await r.blob());
        clearTimeout(t);
        if (!b || !b.size || b.size > 4e5) continue;
        const type = /svg/.test(b.type) || /\.svg($|\?)/.test(u) ? 'image/svg+xml' : /^image\//.test(b.type) ? b.type : '';
        if (!type || (type === 'image/svg+xml' && b.size > 6e4)) continue;
        return await new Promise((ok) => {
          const f = new FileReader();
          f.onload = () => ok(f.result);
          f.onerror = () => ok('');
          f.readAsDataURL(new Blob([b], { type }));
        });
      } catch {}
    return '';
  }
  /* a page that lists companies: its text and every link with its words */
  globalThis.arcRead = {
    hints,
    info: () => info(document, location.href),
    logo: () => logo(),
    async collect(start) {
      let doc = document,
        url = location.href;
      if (start) {
        let r = null;
        for (const u of start) if ((r = await get(u))) break;
        if (!r) return null;
        ({ doc, url } = r);
      }
      const first = page(doc, url, 12000),
        home = new URL(url),
        more = links(doc, url),
        root = home.origin + '/';
      if (key(home) !== key(new URL(root)) && !more.includes(root)) more.unshift(root);
      const seen = new Set([key(home)]),
        pages = [first],
        ext = new Set(out(doc)),
        start6 = more.slice(0, 6),
        known = new Set(more.map((u) => key(new URL(u))));
      const take = (R, max) => {
        for (const r of R) {
          if (!r || pages.length >= 11) continue;
          const k = key(new URL(r.url));
          if (seen.has(k)) continue;
          seen.add(k);
          const p = page(r.doc, r.url, max);
          out(r.doc).forEach((x) => ext.add(x));
          if (
            p.text.length > 25 &&
            !/\b404\b|not found/i.test(p.title + p.text.slice(0, 80)) &&
            !pages.some((q) => q.text.slice(0, max) === p.text)
          )
            pages.push(p);
        }
      };
      const guess = GUESS.map((g) => root + g).filter((u) => !known.has(key(new URL(u))) && key(new URL(u)) !== key(home));
      const [R, Q] = await Promise.all([Promise.all(start6.map(get)), Promise.all(guess.map(get))]);
      take(R, 7000);
      take(Q, 4000);
      /* one step further: the newest posts often name the founder, and pages such as Team may only be linked from inside */
      const next = new Set();
      for (const r of [...R, ...Q].filter(Boolean)) {
        let n = 0;
        for (const a of r.doc.querySelectorAll('a[href]')) {
          let u;
          try {
            u = new URL(a.getAttribute('href'), r.url);
          } catch {
            continue;
          }
          if (u.host.replace(/^www\./, '') === home.host.replace(/^www\./, '') && POST.test(u.pathname) && !seen.has(key(u)) && n < 2) {
            n++;
            next.add(home.origin + u.pathname);
          }
        }
        links(r.doc, r.url)
          .slice(0, 3)
          .forEach((u) => {
            if (!seen.has(key(new URL(u))) && !start6.includes(u)) next.add(u);
          });
      }
      take(await Promise.all([...next].slice(0, 5).map(get)), 3000);
      const i = info(doc, url);
      i.icon = (await logo(doc, url)) || i.icon;
      return { info: i, pages, ext: [...ext].slice(0, 6) };
    },
  };
})();
