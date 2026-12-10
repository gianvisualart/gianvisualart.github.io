/* Testo leggibile da motori di ricerca e da qualsiasi AI.
   Dai dati del sito genera: i dati strutturati (JSON-LD), un riassunto in HTML nascosto alla vista
   dentro index.html, llms.txt e sitemap.xml. La pagina di gestione lo richiama a ogni salvataggio;
   l'aspetto del sito non cambia. */
(function (root) {
  const ORIGIN = 'https://gianvisual.com';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const slugify = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
  const plain = s => String(s || '').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1 ($2)');
  const kindOf = k => /video ?game|videogioc|\bgame\b|gioco/i.test(k || '') ? 'VideoGame' : /photo|foto|picture|scatto/i.test(k || '') ? 'Photograph' : /album|song|disco|vinyl|vinile|\bep\b|single|\blp\b|music|track|brano|canzone/i.test(k || '') ? 'MusicAlbum'
    : /libr|book|novel|romanz|fumett|comic|manga|saggio/i.test(k || '') ? 'Book'
    : /film|movie|cinema|serie|\btv\b|show|documentar|anime/i.test(k || '') ? 'Movie' : 'CreativeWork';
  function links(p) {
    const out = [];
    for (const m of p.media || []) {
      if (m.type === 'youtube' && m.id) out.push('https://www.youtube.com/watch?v=' + m.id + (m.start ? '&t=' + m.start : ''));
      else if (m.type === 'embed' && m.src) out.push(m.src);
    }
    if (p.ig) out.push(p.ig);
    return out;
  }
  function build(site) {
    const S = site.settings || {}, name = S.name || 'Gianluca Schiralli', role = S.role || 'VFX Artist / Designer';
    const used = {}, P = (site.projects || []).map(p => {
      let b = slugify(p.slug || p.t), k = b, n = 2; while (used[k]) k = b + '-' + n++; used[k] = 1; return { ...p, slug: k };
    });
    const I = (site.inspirations || []).filter(x => !x.demo);
    const sameAs = [S.instagram].filter(Boolean);
    const person = { '@type': 'Person', '@id': ORIGIN + '/#person', name, alternateName: 'GianVisual', jobTitle: role, url: ORIGIN + '/', email: S.email ? 'mailto:' + S.email : undefined, sameAs };
    const ld = {
      '@context': 'https://schema.org',
      '@graph': [
        person,
        { '@type': 'WebSite', '@id': ORIGIN + '/#site', url: ORIGIN + '/', name: name + ' — ' + role, author: { '@id': ORIGIN + '/#person' } },
        { '@type': 'CollectionPage', url: ORIGIN + '/', name: name + ' — Portfolio', about: { '@id': ORIGIN + '/#person' },
          mainEntity: { '@type': 'ItemList', itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1,
            item: { '@type': 'CreativeWork', name: p.t, url: ORIGIN + '/#' + p.slug, genre: p.k || undefined, dateCreated: p.y ? String(p.y) : undefined,
              description: plain(p.d) || undefined, creator: { '@id': ORIGIN + '/#person' }, contributor: p.s ? { '@type': 'Organization', name: p.s } : undefined,
              sourceOrganization: p.c ? { '@type': 'Organization', name: p.c } : undefined, sameAs: links(p).length ? links(p) : undefined } })) } }
      ]
    };
    const ldText = JSON.stringify(ld).replace(/</g, '\\u003c');

    const row = p => {
      const meta = [p.c && 'Client: ' + p.c, p.k && 'Type: ' + p.k, p.ru && 'Role: ' + p.ru, p.s && 'Studio: ' + p.s, p.y && 'Year: ' + p.y].filter(Boolean).join(' · ');
      const ln = links(p).map(u => `<a href="${esc(u)}" tabindex="-1">${esc(u)}</a>`).join(' ');
      return `<li><h3><a href="${ORIGIN}/#${esc(p.slug)}" tabindex="-1">${esc(p.t)}</a></h3><p>${esc(meta)}</p>${p.d ? `<p>${esc(plain(p.d))}</p>` : ''}${ln ? `<p>${ln}</p>` : ''}</li>`;
    };
    const body = `<div class="sr-ai" aria-hidden="true"><h1>${esc(name)} — ${esc(role)}</h1>
<p>${esc(name)} (also known as GianVisual) is a ${esc(role)}. This is his portfolio: ${P.length} projects, shown as an interactive 3D sphere, two wheels or a list. Each project can be opened from its own link.</p>
<p>Contact: ${S.email ? `<a href="mailto:${esc(S.email)}" tabindex="-1">${esc(S.email)}</a>` : ''}${S.instagram ? ` · Instagram: <a href="${esc(S.instagram)}" tabindex="-1">${esc(S.instagram)}</a>` : ''}</p>
<h2>Projects</h2><ol>${P.map(row).join('')}</ol>
${I.length ? `<h2>Inspirations (About me)</h2><ul>${I.map(x => `<li>${esc([x.t, x.a, x.k, x.y].filter(Boolean).join(' · '))}${x.n ? ' — ' + esc(plain(x.n)) : ''}</li>`).join('')}</ul>` : ''}
</div>`;

    const llms = `# ${name} — ${role}

> Portfolio of ${name} (GianVisual), ${role}. ${P.length} projects. Website: ${ORIGIN}/

Contact: ${S.email || ''}${S.instagram ? '\nInstagram: ' + S.instagram : ''}

## Projects
${P.map(p => `
### ${p.t}
- Link: ${ORIGIN}/#${p.slug}
${[p.c && '- Client: ' + p.c, p.k && '- Type: ' + p.k, p.ru && '- Role: ' + p.ru, p.s && '- Studio: ' + p.s, p.y && '- Year: ' + p.y].filter(Boolean).join('\n')}
${p.d ? '\n' + plain(p.d) + '\n' : ''}${links(p).length ? '\nMedia: ' + links(p).join(' , ') + '\n' : ''}`).join('')}
${I.length ? `
## Inspirations
${I.map(x => '- ' + [x.t, x.a, x.k, x.y].filter(Boolean).join(' · ') + (x.n ? ' — ' + plain(x.n) : '')).join('\n')}
` : ''}`;

    const today = (site.updated || new Date().toISOString()).slice(0, 10);
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${ORIGIN}/</loc><lastmod>${today}</lastmod></url>
  <url><loc>${ORIGIN}/llms.txt</loc><lastmod>${today}</lastmod></url>
</urlset>
`;
    return { ldText, body, llms, sitemap, kindOf };
  }
  /* sostituisce le parti generate dentro index.html, lasciando intatto tutto il resto */
  function patchIndex(html, out) {
    const rep = (s, a, b, v) => { const i = s.indexOf(a), j = s.indexOf(b); return i < 0 || j < i ? s : s.slice(0, i + a.length) + v + s.slice(j); };
    html = rep(html, '<!--LD:START-->', '<!--LD:END-->', '<script type="application/ld+json">' + out.ldText + '</script>');
    html = rep(html, '<!--AI:START-->', '<!--AI:END-->', out.body);
    return html;
  }
  root.SEO = { build, patchIndex };
  if (typeof module !== 'undefined') module.exports = root.SEO;
})(typeof window !== 'undefined' ? window : globalThis);
