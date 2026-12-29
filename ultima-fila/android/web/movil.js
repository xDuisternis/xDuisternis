/* Puente entre la app y el teléfono. Solo existe en el APK. */
(function () {
  'use strict';
  const N = window.Nativo; if (!N) return;
  const aBase64 = async data => {
    const b = data instanceof Blob ? data : new Blob([data]);
    return new Promise((si, no) => { const l = new FileReader(); l.onload = () => si(l.result.split(',')[1] || ''); l.onerror = () => no(l.error); l.readAsDataURL(b); });
  };
  const tipoDe = n => ({ png: 'image/png', md: 'text/markdown', json: 'application/json' }[n.split('.').pop()] || 'application/octet-stream');
  const fallo = (code, detalle) => Object.assign(new Error(detalle || code), { code, detalle });

  /* ---- Editor con la clave de quien usa la app ---- */
  const cliente = clave => new Anthropic({ apiKey: clave, dangerouslyAllowBrowser: true, maxRetries: 2 });
  const FAMILIAS = [['opus', 'el que mejor lee'], ['sonnet', 'equilibrado'], ['haiku', 'el más barato']];
  /** Un modelo por familia, el más reciente: la lista viene de la propia API, así que no envejece. */
  async function modelos(clave) {
    const l = []; for await (const m of cliente(clave).models.list({ limit: 100 })) l.push(m);
    return FAMILIAS.map(([f, nota]) => { const m = l.filter(x => x.id.includes(f)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0]; return m && { id: m.id, nombre: m.display_name, familia: f, nota }; }).filter(Boolean);
  }
  function traducir(e) {
    if (e?.code) return e;
    if (e instanceof Anthropic.APIUserAbortError) return fallo('cancelled');
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return fallo('clave');
    if (e instanceof Anthropic.PaymentRequiredError || e?.type === 'billing_error') return fallo('saldo');
    if (e instanceof Anthropic.RateLimitError) return fallo('rate_limited');
    if (e instanceof Anthropic.NotFoundError) return fallo('modelo');
    if (e instanceof Anthropic.APIConnectionError) return fallo('sin_red');
    if (e instanceof Anthropic.InternalServerError) return fallo('ocupado');
    return fallo('otro', e?.apiMessage || e?.message);
  }
  async function completar(prompt, { signal, onText, webSearch } = {}) {
    const clave = N.clave(); if (!clave) throw fallo('clave');
    const c = cliente(clave), modelo = N.ajuste('modelo'), messages = [{ role: 'user', content: prompt }];
    const p = { model: modelo, max_tokens: 32000, output_config: { effort: 'medium' }, messages };
    if (!modelo.includes('haiku')) Object.assign(p, { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
    if (webSearch) p.tools = [{ type: 'web_search_20260318', name: 'web_search', max_uses: 6 }];
    let texto = '';
    try {
      for (let vuelta = 0; vuelta < 5; vuelta++) {
        const s = c.beta.messages.stream(p, { signal });
        s.on('text', d => { texto += d; onText?.({ delta: d, text: texto }); });
        const m = await s.finalMessage();
        if (m.stop_reason === 'refusal') throw fallo('refused');
        if (m.container?.id) p.container = m.container.id;
        if (m.stop_reason !== 'pause_turn') {
          if (m.stop_reason === 'max_tokens') throw fallo('invalid_json');
          if (!texto.trim()) throw fallo('empty_completion');
          return texto.trim();
        }
        messages.push({ role: 'assistant', content: m.content });
      }
      throw fallo('empty_completion');
    } catch (e) { throw traducir(e); }
  }
  function leerJson(t) {
    for (const [a, z] of [['{', '}'], ['[', ']']].sort((x, y) => (t.indexOf(x[0]) + 1 || 1e9) - (t.indexOf(y[0]) + 1 || 1e9))) {
      const i = t.indexOf(a), j = t.lastIndexOf(z);
      if (i >= 0 && j > i) try { return JSON.parse(t.slice(i, j + 1)); } catch { /* prueba con el otro */ }
    }
    throw fallo('invalid_json');
  }
  const editor = async (prompt, op) => ({ text: await completar(prompt, op) });
  editor.json = async (prompt, op) => leerJson(await completar(prompt, op));

  window.Movil = {
    version: N.version(),
    leer: () => JSON.parse(N.leer()),
    guardar: (lista, id, p) => N.guardar(lista, id, p ? JSON.stringify(p) : null),
    copiar: t => N.copiar(t),
    abrirClaude: t => N.abrirClaude(t),
    compartirTexto: (titulo, t) => N.compartirTexto(titulo, t),
    compartirArchivo: async (nombre, data) => N.compartirArchivo(nombre, tipoDe(nombre), await aBase64(data)),
    descargas: { save: async ({ filename, data }) => N.guardarArchivo(filename, tipoDe(filename), await aBase64(data)) },
    barras: (a, b) => N.barras(a, b),
    editor: {
      fn: () => N.clave() && N.ajuste('modelo') ? editor : null,
      modelo: () => N.ajuste('modelo'),
      ponerModelo: m => N.ponerAjuste('modelo', m),
      quitar: () => N.ponerClave(''),
      modelos: () => modelos(N.clave()).catch(e => { throw traducir(e); }),
      /** Comprueba la clave con la API antes de guardarla y elige el primer modelo de la lista. */
      async poner(clave) {
        let l; try { l = await modelos(clave); } catch (e) { throw traducir(e); }
        if (!l.length) throw fallo('modelo');
        if (!N.ponerClave(clave)) throw fallo('otro', 'El teléfono no ha podido guardar la clave.');
        if (!l.some(m => m.id === N.ajuste('modelo'))) N.ponerAjuste('modelo', l[0].id);
        return l;
      }
    }
  };
})();
