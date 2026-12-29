/* Buscador de películas. Los datos salen de Wikidata y el cartel de Wikipedia, en directo y sin clave:
   si hoy se estrena algo y ya tiene ficha allí, aquí aparece. */
(function (g) {
  'use strict';
  const WIKIDATA = 'https://www.wikidata.org/w/api.php', EN = 'https://en.wikipedia.org/w/api.php', ES = 'https://es.wikipedia.org/w/api.php';
  // Tipos de obra que cuentan como película (P31): largometraje, corto, animación, documental, telefilme, anime, muda, proyecto…
  const TIPOS = ['Q11424', 'Q24862', 'Q202866', 'Q29168811', 'Q17517379', 'Q93204', 'Q506240', 'Q20650540', 'Q226730', 'Q24869', 'Q229390', 'Q18011172'];
  const memoria = new Map();
  const OFICIOS = [['P57', 'Dirección'], ['P58', 'Guion'], ['P344', 'Fotografía'], ['P1040', 'Montaje'], ['P86', 'Música'], ['P161', 'Reparto']];
  const trozos = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

  async function api(base, p, signal) {
    const r = await fetch(base + '?' + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...p }), { signal });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), r.status === 429 ? { espera: Math.min(60, +r.headers.get('retry-after') || 20) } : {});
    const j = await r.json();
    if (j.error) throw Object.assign(new Error(j.error.info || j.error.code), /busy|ratelimited|maxlag/.test(j.error.code) ? { espera: 5 } : {});
    return j;
  }
  const entidades = (ids, p, signal) => Promise.all(trozos(ids, 50).map(l => api(WIKIDATA, { action: 'wbgetentities', ids: l.join('|'), ...p }, signal))).then(rs => Object.assign({}, ...rs.map(r => r.entities)));

  const etiqueta = (e, orden = ['es', 'es-419', 'es-mx', 'mul', 'en']) => { for (const l of orden) if (e?.labels?.[l]) return e.labels[l].value; return Object.values(e?.labels || {})[0]?.value || ''; };
  const valores = (e, p) => { const l = (e.claims?.[p] || []).filter(c => c.rank !== 'deprecated' && c.mainsnak.snaktype === 'value'), pref = l.filter(c => c.rank === 'preferred'); return (pref.length && p !== 'P577' && p !== 'P161' ? pref : l).map(c => c.mainsnak.datavalue.value); };
  const anio = e => { const l = valores(e, 'P577').map(v => +v.time.slice(1, 5)).filter(Boolean); return l.length ? String(Math.min(...l)) : ''; };
  const sinParentesis = t => t.replace(/\s*\((?:[^()]*(?:película|film|movie|filme|telefilme|documental|cortometraje)[^()]*|\d{4})\)$/i, '');

  /** Cartel y descripción de una lista de títulos de Wikipedia: {título: {url, desc}}. */
  async function paginas(titulos, ancho, signal) {
    const m = {};
    await Promise.all(trozos([...new Set(titulos.filter(Boolean))], 50).map(async l => {
      const q = (await api(EN, { action: 'query', prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: ancho, pilimit: 50, pilicense: 'any', redirects: 1, titles: l.join('|') }, signal)).query || {};
      const vuelta = new Map([...(q.normalized || []), ...(q.redirects || [])].map(x => [x.from, x.to]));
      const pag = new Map((q.pages || []).map(p => [p.title, { url: p.thumbnail?.source, desc: p.description || '' }]));
      for (const t of l) { let f = t; for (let i = 0; i < 3 && vuelta.has(f); i++) f = vuelta.get(f); if (pag.has(f)) m[t] = pag.get(f); }
    }));
    return m;
  }

  // La descripción tiene que decir que es una película, no que habla de una (bandas sonoras, novelas, sagas…)
  const CINE = new RegExp("^(?:(?:una?|próxima|futura|primera|segunda|tercera|cuarta|quinta) )?(?:pel[ií]cula|largometraje|mediometraje|corto(?:metraje)?|documental|telefilme?|filme?|cinta)\\b|^(?:(?!based|from|of|in|for|about|by|on)[\\w'’-]+ ){0,6}(?:film|movie|documentary)\\b(?! (?:series|festival|score|director|producer|actor|actress|company|studio|soundtrack|character|award|franchise|trilogy))", 'i');
  /** «película de 1979 dirigida por Ridley Scott» → año y dirección, sin pedir la ficha entera. */
  function deDescripcion(d) {
    return { anio: (d.match(/\b(?:18|19|20)\d\d\b/) || [''])[0], director: (d.match(/(?:dirigid[oa] por|\bdirected by|\b(?:film|movie|documentary) by)\s+(.+?)\s*$/i) || [, ''])[1].replace(/ and /g, ' y ') };
  }

  /** Letras que hay que cambiar, quitar o poner para pasar de una palabra a otra. */
  function distancia(a, b) {
    let f = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] !== b[j - 1])); f = g; }
    return f[b.length];
  }

  /** Busca por título, en español o en el original. Devuelve [{id, titulo, anio, director, tipo, en, es}]. */
  async function buscar(q, signal) {
    q = q.trim(); if (q.length < 2) return [];
    const clave = q.toLowerCase(); if (memoria.has(clave)) return memoria.get(clave);
    const llano = t => t.normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase(), busco = llano(q), alias = {};
    const hallado = (await api(WIKIDATA, { action: 'wbsearchentities', search: q, language: 'es', uselang: 'es', type: 'item', limit: 30 }, signal)).search.filter(x => CINE.test(x.description || ''));
    for (const x of hallado) if (x.match?.type === 'alias' && /^es/.test(x.match.language)) alias[x.id] = x.match.text;
    const nombre = hallado.map(x => x.id);
    // Si salen pocas, se pregunta también a la Wikipedia en español, que recoge los títulos de estreno en cada país
    const limpio = q.replace(/[^\p{L}\p{N}'’. ]+/gu, ' ').trim();
    let texto = [], completa = true;
    if (nombre.length < 4 && limpio) {
      const j = await api(ES, { action: 'query', generator: 'search', gsrsearch: `${limpio} hastemplate:"Ficha de película"`, gsrlimit: 3, prop: 'pageprops', ppprop: 'wikibase_item' }, signal).catch(e => { if (signal?.aborted || !nombre.length) throw e; completa = false; return {}; });
      texto = (j.query?.pages || []).sort((a, b) => a.index - b.index).map(p => p.pageprops?.wikibase_item).filter(Boolean);
    }
    // Nada: quizá hay una errata. Se admite una letra distinta en las palabras largas
    if (!nombre.length && !texto.length && limpio) texto = (await api(WIKIDATA, { action: 'query', list: 'search', srsearch: `${limpio.split(/\s+/).map(w => w.length > 3 ? w + '~1' : w).join(' ')} haswbstatement:${TIPOS.map(x => 'P31=' + x).join('|')}`, srnamespace: 0, srlimit: 12, srprop: '' }, signal)).query.search.map(x => x.title);
    const ids = [...new Set([...nombre, ...texto])].slice(0, 20); if (!ids.length) return [];
    const es = await entidades(ids, { props: 'labels|descriptions|sitelinks', languages: 'es|es-419|es-mx|mul|en' }, signal);
    // Primero lo que se llama justo así; luego lo que casi se llama así, lo que propone Wikipedia y lo más conocido o reciente
    const hoy = new Date().getFullYear(), valor = p => p.fama + (p.anio >= hoy - 1 && p.anio <= hoy + 1 ? 25 : 0);
    const peso = p => { const t = llano(p.titulo), k = texto.indexOf(p.id); return t === busco ? 1000 + valor(p) : busco.length > 4 && distancia(t, busco) < 3 ? 600 + valor(p) : k >= 0 ? 400 - 20 * k : valor(p); };
    const lista = ids.map(id => { const e = es[id], d = e.descriptions?.es?.value || e.descriptions?.en?.value || ''; return { id, porno: /porn|XXX.*parod/i.test(d + etiqueta(e)), titulo: sinParentesis(etiqueta(e)), alias: alias[id], ...deDescripcion(d), en: e.sitelinks?.enwiki?.title, es: e.sitelinks?.eswiki?.title, fama: Object.keys(e.sitelinks || {}).length }; }).filter(p => p.titulo && !p.porno).map(p => p.alias && llano(p.alias) === busco ? { ...p, titulo: p.alias.replace(/\.$/, ''), alias: '' } : p).sort((a, b) => peso(b) - peso(a)).slice(0, 8);
    if (completa) memoria.set(clave, lista);
    return lista;
  }

  /** Pone el cartel a cada resultado, y el año y la dirección si Wikidata no los decía. */
  async function minis(lista, signal) {
    const m = await paginas(lista.map(p => p.en), 132, signal);
    for (const p of lista) { const x = m[p.en]; if (!x) continue; const d = deDescripcion(x.desc); p.mini = x.url; p.anio ||= d.anio; p.director ||= d.director; }
    return lista;
  }

  /** El cartel se guarda reducido dentro de la crítica: así se ve sin conexión y viaja en las copias. */
  async function reducir(url) {
    const b = await (await fetch(url)).blob(), u = URL.createObjectURL(b);
    try {
      const im = new Image(); im.src = u; await im.decode();
      const w = Math.min(320, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return c.toDataURL('image/jpeg', .84);
    } finally { URL.revokeObjectURL(u); }
  }

  /** Ficha completa de una película: datos, equipo y cartel. */
  async function ficha(id) {
    const e = (await entidades([id], { props: 'labels|claims|sitelinks', languages: 'es|es-419|es-mx|mul|en', sitefilter: 'enwiki|eswiki' }))[id];
    const gente = OFICIOS.map(([p, n]) => [n, [...new Set(valores(e, p).map(v => v.id))].slice(0, p === 'P161' ? 14 : 4)]), paises = valores(e, 'P495').map(v => v.id).slice(0, 3);
    const en = e.sitelinks?.enwiki?.title, es = e.sitelinks?.eswiki?.title;
    const [nombres, cartel] = await Promise.all([
      entidades([...new Set([...gente.flatMap(g => g[1]), ...paises])], { props: 'labels', languages: 'es|mul|en' }).catch(() => ({})),
      en ? paginas([en], 500).then(m => m[en]?.url ? reducir(m[en].url) : null).catch(() => null) : null
    ]);
    const n = q => etiqueta(nombres[q], ['es', 'mul', 'en']), equipo = gente.map(([o, l]) => [o, l.map(n).filter(Boolean)]).filter(g => g[1].length), min = valores(e, 'P2047')[0];
    return {
      id, t: Date.now(), titulo: sinParentesis(etiqueta(e)), anio: anio(e), directores: (equipo.find(g => g[0] === 'Dirección') || [, []])[1], equipo,
      original: valores(e, 'P1476')[0]?.text || '', duracion: min && /Q7727$/.test(min.unit) ? Math.round(+min.amount) : null, paises: paises.map(n).filter(Boolean), cartel,
      enlace: es ? 'https://es.wikipedia.org/wiki/' + encodeURIComponent(es.replace(/ /g, '_')) : en ? 'https://en.wikipedia.org/wiki/' + encodeURIComponent(en.replace(/ /g, '_')) : ''
    };
  }

  g.Cine = { buscar, minis, ficha };
})(typeof globalThis !== 'undefined' ? globalThis : window);
