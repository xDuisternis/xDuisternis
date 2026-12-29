/* Corrector de Última fila: reglas de lengua, estilo y oficio para críticas de cine en español.
   Sin dependencias ni red. Uso: Corrector.analizar(texto, ficha) -> notas ancladas al texto. */
(function (g) {
  'use strict';

  const palabra = (s, f = 'giu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, f);
  const sinTildes = s => s.toLowerCase().normalize('NFD').replace(/[\u0300\u0301\u0308]/g, m => (m === '\u0303' ? m : '')).normalize('NFC');
  /** Copia las mayúsculas del original en el reemplazo. */
  const comoEl = (orig, nuevo) => {
    if (orig.length > 1 && orig === orig.toUpperCase() && orig !== orig.toLowerCase()) return nuevo.toUpperCase();
    return orig[0] !== orig[0].toLowerCase() ? nuevo[0].toUpperCase() + nuevo.slice(1) : nuevo;
  };

  /* ---------- 1. Palabras que siempre están mal escritas ---------- */
  const TILDE = `película películas también además así después según través detrás quizás quizá jamás ningún algún común
    fácil difícil útil inútil débil frágil móvil álbum época épocas música músicas título-x cámara cámaras corazón
    último última últimos últimas único única únicos únicas máximo máxima mínimo mínima próximo próxima clásico clásica clásicos clásicas
    mágico mágica trágico trágica cómico cómica cómicos cómicas dramático dramática dramáticos romántico romántica auténtico auténtica
    fantástico fantástica típico típica típicos típicas lógico lógica básico básica político política políticos políticas
    técnico técnica técnicos técnicas estético estética ético ética poético poética épico épica icónico icónica icónicos simbólico simbólica
    psicológico psicológica cinematográfico cinematográfica cinematográficos cinematográficas fotográfico fotográfica temático temática
    erótico erótica irónico irónica exótico exótica hipnótico hipnótica onírico onírica caótico caótica magnífico magnífica
    carácter interés inglés francés japonés atrás rápido rápida sílaba héroe héroes heroína síntoma metáfora metáforas diálogo diálogos
    panorámica panorámico escénico escénica espíritu día días todavía había habían habíamos tenía tenían podía podían quería querían parecía parecían
    mayoría fantasía energía melancolía ironía teoría simpatía compañía poesía melodía tecnología trilogía antología ideología psicología
    mitología biografía coreografía escenografía cinematografía filmografía fotografía cronología categoría alegría policía garantía valentía cercanía
    lejanía monotonía sangría sería-x vacío vacía ningún allí aquí ahí-x acá sofá cliché clichés dúo trío
    increíble increíbles creíble creíbles imágenes jóvenes orígenes límites número-x números código códigos símbolo símbolos
    página páginas público-x pánico cáncer lápiz difíciles fáciles útiles hábil hábiles sutilísimo árbol azúcar cárcel túnel
    maldición árido ácido ácida cálido cálida sólido sólida nítido nítida lánguido tímido tímida íntimo-x íntima brújula crónica crónicas
    escéptico histórico histórica históricos históricas ficción-x teléfono fenómeno cerámica protagónico antagónico íntegro
    asfixió-x murió sonrió decidió ocurrió consiguió sucedió eligió convirtió construyó dirigió escribió rodó-x`
    .split(/\s+/).filter(w => w && !w.endsWith('-x'));

  const MAL = new Map();
  for (const w of TILDE) { const s = sinTildes(w); if (s !== w) MAL.set(s, w); }
  // Formas que sin tilde también son correctas (o demasiado ambiguas para marcarlas a ciegas)
  for (const w of ['sabia', 'hacia', 'seria', 'esta', 'solo', 'critica', 'genero', 'practica', 'practico', 'interprete', 'policia-']) MAL.delete(w);

  const FALTA = {
    exelente: 'excelente', exelentes: 'excelentes', expectacular: 'espectacular', expectaculares: 'espectaculares',
    enserio: 'en serio', apesar: 'a pesar', sobretodo: 'sobre todo', talvez: 'tal vez', derrepente: 'de repente', derepente: 'de repente',
    almenos: 'al menos', atravez: 'a través', atraves: 'a través', osea: 'o sea', hiba: 'iba', hiban: 'iban', ahy: 'ahí', aveces: 'a veces',
    dirije: 'dirige', dirijida: 'dirigida', dirijido: 'dirigido', dirijen: 'dirigen', elije: 'elige', elijen: 'eligen', proteje: 'protege',
    esena: 'escena', esenas: 'escenas', personage: 'personaje', personages: 'personajes', exhuberante: 'exuberante', preveer: 'prever',
    absorver: 'absorber', vizual: 'visual', hechar: 'echar', aogarse: 'ahogarse', desir: 'decir', hacen_: '', trayler: 'tráiler', trailer: 'tráiler',
    tb: 'también', tmb: 'también', xq: 'porque', pq: 'porque', q: 'que', xk: 'porque', k: 'que', d: 'de', bn: 'bien', peli: 'película', pelis: 'películas',
    interezante: 'interesante', envez: 'en vez', aparece_: '', guionizado: 'escrito', guionizada: 'escrita', suspence: 'suspense',
    haiga: 'haya', nadien: 'nadie', rebeler: 'revelar', yendo_: '', conciencia_: '', desición: 'decisión', desicion: 'decisión', escusa: 'excusa',
    exéntrico: 'excéntrico', exentrico: 'excéntrico', mounstro: 'monstruo', mounstruo: 'monstruo', monstro: 'monstruo', mounstros: 'monstruos',
    asia_: '', valla_: '', vívida_: '', cojer: 'coger', recojer: 'recoger', bayo_: '', suvir: 'subir', bolver: 'volver', benir: 'venir',
    estubo: 'estuvo', estubiera: 'estuviera', tubo_: '', tubiera: 'tuviera', andubo: 'anduvo', quizo: 'quiso', hizó: 'hizo', dijó: 'dijo', fué: 'fue', fuí: 'fui',
    vió: 'vio', dió: 'dio', tí: 'ti', ésto: 'esto', éso: 'eso', guión: 'guion', guíon: 'guion', imágen: 'imagen', exámen: 'examen', jóven: 'joven', órigen: 'origen', volúmen: 'volumen'
  };
  const NOMBRES = {
    hitchcok: 'Hitchcock', hitchcook: 'Hitchcock', hitchock: 'Hitchcock', hichcock: 'Hitchcock', hitcock: 'Hitchcock', kubrik: 'Kubrick', kubric: 'Kubrick',
    spilberg: 'Spielberg', spielber: 'Spielberg', speilberg: 'Spielberg', villenueve: 'Villeneuve', villeneuv: 'Villeneuve', scorcese: 'Scorsese', scorsesse: 'Scorsese', scorsesse_: '',
    shamalan: 'Shyamalan', shyamalam: 'Shyamalan', miyasaki: 'Miyazaki', almodovar: 'Almodóvar', bunuel: 'Buñuel', amenabar: 'Amenábar', cuaron: 'Cuarón',
    iñarritu: 'Iñárritu', aronofski: 'Aronofsky', aronosfky: 'Aronofsky', linch: 'Lynch', tarantinno: 'Tarantino', berlanga_: '', nollan: 'Nolan', finscher: 'Fincher',
    kurosawua: 'Kurosawa', coppolla: 'Coppola', copola: 'Coppola', felini: 'Fellini', bergmann: 'Bergman', tarkosvky: 'Tarkovski', dicaprío: 'DiCaprio'
  };
  const PORQUE_FALTA = {
    guion: 'Desde 2010 la RAE lo escribe sin tilde: a efectos ortográficos es una sola sílaba.',
    fue: 'Los monosílabos no llevan tilde: fue, fui, vio, dio.', fui: 'Los monosílabos no llevan tilde.', vio: 'Los monosílabos no llevan tilde.', dio: 'Los monosílabos no llevan tilde.',
    ti: '«Ti» nunca lleva tilde: no hay otro «ti» con el que confundirlo.', esto: '«Esto» y «eso» nunca llevan tilde.', eso: '«Esto» y «eso» nunca llevan tilde.',
    imagen: 'Es llana y acaba en -n: sin tilde. En plural sí la lleva, porque pasa a esdrújula: imágenes.', joven: 'Llana acabada en -n: sin tilde. El plural, jóvenes, sí la lleva.',
    'película': '«Peli» funciona hablando. Por escrito resta autoridad, salvo que sea tu voz a propósito.', 'películas': '«Pelis» funciona hablando. Por escrito resta autoridad, salvo que sea tu voz a propósito.',
    prever: 'Es pre + ver, así que se conjuga como «ver»: prever, prevé, previó.', escrito: 'Un guion se escribe. «Guionizar» existe, pero casi siempre suena a jerga.', escrita: 'Un guion se escribe. «Guionizar» existe, pero casi siempre suena a jerga.'
  };

  /* ---------- 2. Reglas por patrón ---------- */
  const PART = 'sido|hecho|dirigido|logrado|conseguido|estado|visto|ganado|dado|puesto|escrito|rodado|tenido|querido|sabido|perdido|convertido|pasado|quedado|demostrado|creado|llegado|gustado|parecido';
  const R = [];
  const regla = (id, tipo, titulo, porque, patron, arreglo, extra) => R.push({ id, tipo, titulo, porque, re: patron instanceof RegExp ? patron : extra?.crudo ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${patron})`, 'giu') : palabra(patron), arreglo, ...extra });

  // Lengua
  regla('cion', 'lengua', 'Falta la tilde en -ión', 'Las palabras acabadas en -ción o -sión son agudas y terminan en -n: siempre llevan tilde en singular. En plural la pierden: actuaciones.',
    '\\p{Ll}{2,}[cs]ion', m => (/ss/.test(m) ? null : m.replace(/ion$/, 'ión')), { sinNombres: true });
  regla('ografia', 'lengua', 'Falta la tilde', 'La i es tónica y va junto a una a: forman hiato, y el hiato se marca con tilde.', '\\p{L}{2,}(?:ograf|olog)ias?', m => m.replace(/ia(s?)$/, 'ía$1'));
  regla('mente', 'lengua', 'Falta la tilde del adjetivo', 'Los adverbios en -mente conservan la tilde del adjetivo del que vienen: técnica → técnicamente.',
    '(?:tecnic|unic|rapid|ultim|practic|basic|logic|tragic|dramatic|magic|autentic|clasic|psicologic|cinematografic|automatic|historic|politic|poetic|ironic|especific|maxim|minim)amente|facilmente|dificilmente|comunmente|habilmente|debilmente',
    m => { const b = { tecnic: 'técnic', unic: 'únic', rapid: 'rápid', ultim: 'últim', practic: 'práctic', basic: 'básic', logic: 'lógic', tragic: 'trágic', dramatic: 'dramátic', magic: 'mágic', autentic: 'auténtic', clasic: 'clásic', psicologic: 'psicológic', cinematografic: 'cinematográfic', automatic: 'automátic', historic: 'históric', politic: 'polític', poetic: 'poétic', ironic: 'irónic', especific: 'específic', maxim: 'máxim', minim: 'mínim', facil: 'fácil', dificil: 'difícil', comun: 'común', habil: 'hábil', debil: 'débil' };
      const r = m.toLowerCase().replace(/a?mente$/, ''); return b[r] ? comoEl(m, b[r] + m.slice(r.length)) : null; });
  regla('articulo-tilde', 'lengua', 'Falta la tilde', 'Con artículo delante es un sustantivo y lleva tilde: la crítica, el público, el género. Sin ella serían verbos: «yo publico», «él critica».',
    '(?<=(?:el|la|un|una|al|del|este|esta|ese|esa|su|mi|gran|otra|otro|cada|los|las|unos|unas|sus|de)\\s)(?:critica|criticas|critico|criticos|publico|publicos|genero|generos|titulo|titulos|interprete|interpretes|calculo|numero|animo)',
    m => comoEl(m, { critica: 'crítica', criticas: 'críticas', critico: 'crítico', criticos: 'críticos', publico: 'público', publicos: 'públicos', genero: 'género', generos: 'géneros', titulo: 'título', titulos: 'títulos', interprete: 'intérprete', interpretes: 'intérpretes', calculo: 'cálculo', numero: 'número', animo: 'ánimo' }[m.toLowerCase()]));
  regla('mas', 'lengua', '«Mas» y «más»', 'Con tilde indica cantidad. Sin tilde significa «pero», y hoy casi nadie lo usa.', 'mas', m => comoEl(m, 'más'));
  regla('a-ha', 'lengua', 'Es el verbo haber: «ha»', 'Delante de un participio va el verbo haber, con hache: ha sido, ha logrado.', `a (?=(?:${PART})(?![\\p{L}]))`, m => comoEl(m, 'ha '), { crudo: true });
  regla('echo', 'lengua', '«Hecho» lleva hache', '«Hecho» viene de hacer. «Echo», sin hache, viene de echar.', '(?<=(?:ha|he|has|han|hemos|había|habían|haber|está|están|bien|mal)\\s)(?:echo|echa|echos|echas)', m => comoEl(m, 'h' + m.toLowerCase()));
  regla('echo-menos', 'lengua', '«Echar de menos» va sin hache', 'Viene de echar, no de hacer.', 'hech[oaen]+ (?=(?:de menos|en falta))', m => m.replace(/^h/i, ''), { crudo: true });
  regla('haz-has', 'lengua', '«Has» y «haz»', '«Has» es del verbo haber (has visto). «Haz» es una orden de hacer (haz esto).', `haz (?=(?:${PART}))`, m => comoEl(m, 'has '), { crudo: true });
  regla('haber-ver', 'lengua', 'Es «a ver»', '«A ver si…» es la preposición a con el verbo ver. «Haber» es el auxiliar.', 'haber (?=(?:si|qué|cómo|cuándo|quién))', m => comoEl(m, 'a ver '), { crudo: true });
  regla('va-haber', 'lengua', 'Falta la «a»', 'La perífrasis es ir + a + infinitivo: va a haber.', '(?:va|van|iba|voy) (?:haber|ver)', m => m.replace(/ /, ' a '));
  regla('ay-que', 'lengua', 'Es «hay»', '«Hay» es del verbo haber, «ahí» es un lugar y «ay» es una queja.', 'ay (?=(?:que|un|una|muchos|muchas|algo|escenas|momentos))', m => comoEl(m, 'hay '), { crudo: true });
  regla('habian', 'lengua', '«Haber» no se pone en plural', 'Cuando significa existir, haber solo va en singular: había muchas escenas, hubo aplausos.', '(?:habían|habian|hubieron) (?=(?:much|poc|vari|alg|tant|dos|tres|cuatro|un[oa]s|escenas|momentos|planos|personajes))', m => (/^hubieron/i.test(m) ? comoEl(m, 'hubo ') : comoEl(m, 'había ')), { crudo: true });
  regla('dequeismo', 'lengua', 'Sobra el «de»', 'Es dequeísmo. Truco: pregunta al verbo. Se piensa «algo», no «de algo».', '(?:pienso|creo|opino|considero|digo|dice|dicen|parece|supongo|siento|piensa|cree) de que', m => m.replace(/ de que$/i, ' que'));
  regla('queismo', 'lengua', 'Falta el «de»', 'Es queísmo. Uno se da cuenta «de algo» y está seguro «de algo».', '(?:cuenta|seguro|segura|convencido|convencida|a pesar|consciente) que', m => m.replace(/ que$/i, ' de que'), { filtro: (t, i, m) => !/^cuenta/i.test(m) || /\b(?:da|dan|das|doy|damos|dar|dé|dio|dando|darse|darte)\s$/i.test(t.slice(Math.max(0, i - 8), i)) });
  regla('en-base-a', 'lengua', 'Mejor «a partir de»', '«En base a» es un calco desaconsejado. Prueba con «a partir de», «según» o «basado en».', 'en base a', m => comoEl(m, 'a partir de'));
  regla('contra-mas', 'lengua', '«Cuanto más»', '«Contra más» es coloquial. En un texto escrito: cuanto más.', 'contra m[aá]s', m => comoEl(m, 'cuanto más'));
  regla('mio', 'lengua', '«Detrás de mí»', 'Detrás, delante y encima son adverbios: no admiten posesivo.', '(?:detrás|delante|encima|cerca|enfrente) (?:mío|mía|suyo|suya|nuestro|tuyo)', m => { const [a, b] = m.split(' '); return `${a} de ${{ mío: 'mí', mía: 'mí', suyo: 'él', suya: 'ella', nuestro: 'nosotros', tuyo: 'ti' }[b.toLowerCase()]}`; });
  regla('primer', 'lengua', '«Primera» ante femenino', '«Primer» y «tercer» solo van delante de masculinos: el primer plano, la primera escena.', '(?:la|una) (?:primer|tercer) (?=\\p{L}+a(?![\\p{L}]))', m => m.replace(/er $/, 'era '), { crudo: true });
  regla('porque-sust', 'lengua', '«El porqué»', 'Con artículo es un sustantivo que significa «la razón»: va junto y con tilde.', '(?<=(?:el|un|su)\\s)(?:porque|por que|por qué)', () => 'porqué');
  regla('para-mi', 'lengua', '«Mí» lleva tilde aquí', 'Tras preposición es pronombre: para mí, a mí. Sin tilde es posesivo: mi película.', '(?:para|a) mi(?=\\s*[,.;:]|\\s(?:me|es|no|fue|ha|sí))', m => m.replace(/mi$/, 'mí'));
  regla('tambien-que', 'lengua', 'Falta la tilde interrogativa', 'En preguntas y exclamaciones, qué, cómo, quién, dónde y cuándo llevan tilde.', /(?<=[¿¡]\s?)(?:por que|que|como|quien|donde|cuando|cual|cuanto|cuanta)(?!\p{L})/giu,
    m => comoEl(m, { 'por que': 'por qué', que: 'qué', como: 'cómo', quien: 'quién', donde: 'dónde', cuando: 'cuándo', cual: 'cuál', cuanto: 'cuánto', cuanta: 'cuánta' }[m.toLowerCase()]));
  regla('sino', 'lengua', '«Sino» va junto', 'Cuando corriges lo anterior (no esto, sino lo otro) se escribe junto. «Si no» separado es una condición.', '(?<=no [^.;!?]{3,40}, )si no (?=que|una?|el|la|por|de)', m => comoEl(m, 'sino '), { crudo: true });

  // Tipografía
  regla('puntos', 'lengua', 'Los puntos suspensivos son tres', 'Siempre tres, ni dos ni seis. Y con cuentagotas: suelen tapar una frase sin terminar.', /(?<!\.)(?:\.{2}|\.{4,})(?!\.)/gu, () => '…');
  regla('coma-espacio', 'lengua', 'El espacio va después de la coma', 'Los signos de puntuación se pegan a la palabra anterior y dejan espacio detrás.', /\s+[,;:.](?=\s|$)|(?<=\p{L}),(?=\p{L})/gu, m => (m.trim() === m ? ', ' : m.trim()));
  regla('doble-espacio', 'lengua', 'Hay espacios de más', 'Un solo espacio entre palabras.', /(?<=\S) {2,}(?=\S)/gu, () => ' ');
  regla('exclamaciones', 'estilo', 'Baja el volumen', 'Un crítico no necesita gritar: si la frase tiene fuerza, sobra el signo. Y si no la tiene, el signo no se la da.', /[!¡]{2,}|[?¿]{2,}/gu, m => m[0], { leccion: 'reescribir' });
  regla('apertura-signo', 'lengua', 'Falta el signo de apertura', 'En español las preguntas y exclamaciones se abren y se cierran: ¿…?, ¡…!', /(?<=^|[.!?…\n]\s*)[^\s.!?…¿¡][^.!?…¿¡\n]{1,160}[?!]/gu,
    m => (m.endsWith('?') ? '¿' : '¡') + m.match(/^\S+/)[0], { ancla: m => m.match(/^\S+/)[0] });
  regla('mayus', 'estilo', 'No hace falta gritar', 'Las mayúsculas enteras suenan a voces. Si quieres énfasis, coloca la palabra al final de la frase.', /(?<!\p{L})\p{Lu}{5,}(?:\s\p{Lu}{2,})*(?!\p{L})/gu, m => m.toLowerCase());
  regla('minuscula', 'lengua', 'Mayúscula tras el punto', 'Después de punto se empieza con mayúscula.', /(?<=\p{L}{3,}\.\s+)\p{Ll}\p{L}*/gu, m => m[0].toUpperCase() + m.slice(1), { filtro: (t, i) => !/(?:etc|pág|núm|vol|cap|min|seg|aprox|dir)\.\s+$/i.test(t.slice(0, i)) });

  // Oficio de crítico
  const CLICHES = {
    'obra maestra': '¿Qué hace esta película que no haga ninguna otra? Escríbelo y la etiqueta sobrará.',
    'no (?:te |os |le |les )?(?:va a |van a )?deja(?:r|rá|rán)? indiferente(?: a nadie)?': 'Decir que no deja indiferente es no decir qué provoca. ¿Rabia, risa, incomodidad? ¿En qué momento?',
    '(?:una )?montaña rusa(?: de emociones| emocional)?': 'Todas las películas suben y bajan. ¿Dónde está la primera caída de esta?',
    'al borde de(?:l| la) (?:asiento|butaca)': '¿Qué escena te tensó el cuerpo y con qué recurso?',
    '(?:pequeña |auténtica |verdadera )?joya(?: oculta| escondida)?': '¿Qué tiene de valioso? Nombra una escena que lo pruebe.',
    'soplo de aire fresco': '¿Fresco respecto a qué? Compárala con lo que se suele hacer.',
    'un antes y un después': 'Afirmación enorme. ¿Qué película posterior le debe algo a esta?',
    'carta de amor (?:al|a la|a los|a las) \\p{L}+': 'Muy gastada. ¿En qué gesto concreto se nota ese cariño?',
    'imprescindible|de visionado obligatorio|de obligado visionado|hay que verla sí o sí': 'No des la orden: da la razón. ¿Qué se pierde quien no la vea?',
    'te atrapa(?: desde el (?:primer minuto|principio|minuto uno))?|engancha desde el (?:primer minuto|principio|minuto uno)': '¿Qué ocurre en ese primer minuto? Cuéntalo y engancharás tú también.',
    'en estado de gracia|se come la pantalla|está inmens[oa]|lo borda|da un recital': 'Describe un gesto, una pausa o una mirada de esa interpretación.',
    '(?:gran |buena |mucha |tienen |hay )?química entre (?:los|ellos|ellas|ambos|las)(?: \\p{L}+)?': 'Cuenta un instante entre los dos: cómo se miran, quién interrumpe a quién.',
    'tour de force': 'Expresión comodín. ¿Cuál es exactamente la dificultad y cómo la resuelve?',
    'hace (?:pensar|reflexionar)|invita a (?:la reflexión|reflexionar|pensar)|da que pensar': '¿Pensar en qué? Escribe la pregunta que te llevaste a casa.',
    'giros? inesperados?|giros de guion': 'Todos los giros son inesperados. ¿Es honesto o hace trampa?',
    'visualmente (?:impactante|impresionante|increíble|espectacular|preciosa|preciosísima|impecable|potente)|espectáculo visual|festín visual|poesía visual': 'Elige un plano y descríbelo: luz, color, distancia. El lector lo verá.',
    'para pasar el rato|entretenida sin más|cumple(?: con)? su (?:función|cometido|cometido sin más)|ni fu ni fa': '¿Cuál era su cometido? Si la película es tibia, di dónde se enfría.',
    'se (?:me |te |nos )?hace (?:larga|eterna|pesada)|se pasa volando': '¿En qué tramo? Ahí hay una observación sobre el montaje.',
    'para gustos(?: los)? colores|sobre gustos no hay nada escrito': 'Esa frase desactiva tu crítica. Has venido a defender una mirada.',
    'no apta para todos los públicos|no es para todo el mundo': '¿Para quién sí? Describe a ese espectador.',
    'los amantes del género|los fans del género': 'Piensa en un espectador más concreto que «los amantes del género».',
    'brilla con luz propia|marca la diferencia|la guinda del pastel|pone la piel de gallina|pone los pelos de punta': 'Imagen muy usada. ¿Qué viste u oíste justo en ese momento?'
  };
  const HUECOS = {
    'increíbles?|impresionantes?|espectacular(?:es)?|alucinantes?|flipantes?|brutal(?:es)?|tremend[oa]s?': 'Dice cuánto te gustó, no qué viste. ¿Qué hace la película en ese momento?',
    'buenísim[oa]s?|genial(?:es)?|maravillos[oa]s?|fantástic[oa]s?|fabulos[oa]s?|excelentes?|magnífic[oa]s?|estupend[oa]s?|perfect[oa]s?|impecables?': 'Es una nota, no una descripción. ¿Qué detalle te hizo pensarlo?',
    'bonit[oa]s?|precios[oa]s?|bell[oa]s?|hermos[oa]s?': '¿Bonito cómo: cálido, simétrico, gastado, borroso?',
    'interesantes?|curios[oa]s?|originales': 'Suele significar «no sé qué decir de esto». ¿Qué pregunta te despierta?',
    'aburrid[oa]s?|mal[oa]s|malísim[oa]s?|horribles?|pésim[oa]s?|penos[oa]s?|flojit[oa]s?|bodrio|basura|truño': 'Señala dónde falla y por qué. Una crítica dura necesita más pruebas que una amable.'
  };
  regla('cliche', 'oficio', 'Frase hecha', null, Object.keys(CLICHES).join('|'), null, { pregunta: buscarEn(CLICHES), porque: 'La ha escrito tanta gente que ya no dice nada de esta película. Cámbiala por lo que viste tú.', leccion: 'pruebas' });
  regla('hueco', 'oficio', 'Adjetivo hueco', null, Object.keys(HUECOS).join('|'), null, { pregunta: buscarEn(HUECOS), porque: 'Valora, pero no describe. El lector tiene que fiarse de ti; dale una prueba y lo verá por sí mismo.', leccion: 'pruebas', max: 8 });
  regla('opinion', 'oficio', 'Ya sabemos que es tu opinión', 'Firmas la crítica: todo es opinión tuya. Quita la coletilla y la frase gana autoridad.',
    '(?:en )?mi (?:humilde |modesta )?opinión(?: personal)?|desde mi punto de vista|personalmente|creo que|pienso que|considero que|opino que|bajo mi punto de vista|a mi parecer|a mi juicio|me parece que', null, { leccion: 'tesis', max: 5 });
  regla('muletilla', 'estilo', 'Muletilla', 'Prueba a borrarla. Si la frase dice lo mismo, no hacía falta.',
    'la verdad es que|de alguna manera|de alguna forma|en cierto modo|en cierta manera|de cierta forma|básicamente|simplemente|literalmente|realmente|como tal|por así decirlo|digamos que|a día de hoy|hoy en día|cabe destacar que|hay que decir que|he de decir que|tengo que decir que|decir que|a fin de cuentas|al fin y al cabo|un tanto|un poco(?! (?:más|menos|de))', null, { leccion: 'reescribir', max: 8, filtro: (t, i, m) => !/^decir que/i.test(m) || /(?:^|[.\n])\s*$/.test(t.slice(0, i)) });
  regla('presentacion', 'oficio', 'Entra ya en la película', 'El lector ya sabe que vas a hablar de ella: lo pone en el título. Empieza por la imagen o la idea más fuerte.',
    'hoy (?:vengo|vamos|voy|os|les|toca) [^.\\n]{0,40}?(?:hablar(?:os|les|te)?|traigo|reseñar|comentar)(?: de| sobre)?|en esta (?:reseña|crítica)(?: voy a| vamos a)?|esta es mi (?:reseña|crítica|opinión)|bienvenidos', null, { leccion: 'arranque' });
  regla('trata', 'oficio', 'Aquí empieza el resumen', 'Cuidado: después de esta fórmula suele venir la sinopsis. Con dos frases de argumento basta.',
    '(?:la película|el filme|el film|la cinta|la historia|el argumento) (?:trata (?:de|sobre)|nos cuenta|cuenta la historia|narra|gira en torno a|nos narra|nos presenta)', null, { leccion: 'resumen', max: 3 });
  regla('spoiler', 'spoiler', '¿Estás destripando algo?', 'Quien lea esto quizá no la ha visto. Habla del efecto sin contar el hecho, o activa el aviso de destripes en la ficha.',
    '(?:al|en el) final (?:se |de la película |de la cinta )?(?:descubr\\p{L}*|muere|mata\\p{L}*|resulta|revela|sabemos|vemos|todo era|él|ella)|resulta (?:ser )?que (?:el|la|él|ella|todo|en realidad)|(?:el|la) asesin[oa] (?:es|era|resulta)|se descubre que|se revela que|(?:muere|mueren|es asesinad[oa]) (?:al final|en la última|en el desenlace)|todo era un sueño|estaba muert[oa] (?:desde|todo)', null, { leccion: 'destripes' });
  regla('grabar', 'cine', 'Las películas se ruedan', '«Grabar» viene del vídeo. En cine se dice rodar o filmar, también en digital.', '(?:grabad[oa]s?|grabó|graba|grabaron|grabar|grabando)(?= (?:en|con|la|el|una?|toda|entera|cámara|por|las|los))',
    m => comoEl(m, { grabada: 'rodada', grabado: 'rodado', grabadas: 'rodadas', grabados: 'rodados', grabó: 'rodó', graba: 'rueda', grabaron: 'rodaron', grabar: 'rodar', grabando: 'rodando' }[m.toLowerCase()] || m), { leccion: 'palabras' });
  regla('cinematografia', 'cine', '¿Querías decir «fotografía»?', 'Falso amigo del inglés. «Cinematografía» es el arte del cine entero; la luz, el color y el encuadre son la fotografía.', '(?:la|su|una) cinematograf[ií]a(?! (?:española|mundial|europea|japonesa|francesa|italiana|mexicana|argentina|nacional|de los|del siglo))', m => m.replace(/cinematograf[ií]a/i, 'fotografía'), { leccion: 'palabras' });
  regla('anglicismo', 'cine', 'Hay palabra en español', 'No es una falta, pero el término español suele ser más claro y más tuyo.', 'plot twists?|soundtrack|performances?|storytelling|screenplay|casting|background|spoilers?|mood|cast|filmmaker',
    m => comoEl(m, { 'plot twist': 'giro', 'plot twists': 'giros', soundtrack: 'banda sonora', performance: 'interpretación', performances: 'interpretaciones', storytelling: 'forma de narrar', screenplay: 'guion', casting: 'reparto', background: 'pasado', spoiler: 'destripe', spoilers: 'destripes', mood: 'tono', cast: 'reparto', filmmaker: 'cineasta' }[m.toLowerCase()] || m), { leccion: 'palabras' });
  regla('gerundio', 'estilo', 'Gerundio de consecuencia', 'El gerundio expresa algo simultáneo, no lo que pasa después. Haz una frase nueva o usa «y».', /(?<=,\s)(?:siendo|convirtiéndose|haciendo|logrando|consiguiendo|provocando|dejando|resultando|creando|generando)(?!\p{L})/giu, null, { leccion: 'reescribir', max: 4 });

  function buscarEn(tabla) {
    const pares = Object.entries(tabla).map(([k, v]) => [new RegExp(`^(?:${k})$`, 'iu'), v]);
    return m => (pares.find(([r]) => r.test(m)) || [])[1] || null;
  }

  const ORDEN = { lengua: 0, cine: 1, spoiler: 2, oficio: 3, estilo: 4 };
  const VACIAS = new Set(('esta este esto estos estas como para pero porque cuando donde sobre entre desde hasta tiene tienen hacer hace sido siendo estar están había habían también además aunque mientras todo toda todos todas otra otro otros otras mismo misma algo nada cada mucho mucha muchos muchas poco menos ellos ellas nosotros aquel aquella quien quién cual cuál'
    + ' solo sólo después antes ahora siempre nunca parece puede pueden quiere debe sino según durante contra hacia dentro fuera tanto tanta tan más muy bien').split(' '));

  function frases(t) {
    const out = [];
    const re = /[^.!?…\n]+(?:[.!?…]+|\n|$)/gu;
    let m;
    while ((m = re.exec(t))) { const s = m[0].trim(); if (s) { const ini = m.index + m[0].indexOf(s[0]); out.push({ ini, fin: ini + s.length, texto: s, n: contar(s) }); } }
    return out;
  }
  const contar = t => (t.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
  const parrafos = t => t.split(/\n+/).map(s => s.trim()).filter(Boolean);

  /** Devuelve las notas ancladas: {ini, fin, cita, regla, tipo, titulo, porque, propuesta, pregunta, leccion, clave} */
  function analizar(t, ficha = {}) {
    const notas = [];
    const poner = (ini, cita, r) => notas.push({ ini, fin: ini + cita.length, cita, regla: r.id, tipo: r.tipo, titulo: r.titulo, porque: r.porque, propuesta: r.propuesta ?? null, pregunta: r.pregunta ?? null, leccion: r.leccion || null, clave: `${r.id}|${cita.trim().toLowerCase()}` });

    // Los títulos entre *asteriscos* y las citas entre comillas no se corrigen
    const intocables = [...t.matchAll(/\*[^*\n]{1,80}\*|«[^»\n]{1,200}»|“[^”\n]{1,200}”/gu)].map(m => [m.index, m.index + m[0].length]);
    const intocable = (a, b) => intocables.some(([x, y]) => a >= x && b <= y);

    for (const m of t.matchAll(/\p{L}+/gu)) {
      const w = m[0], k = w.toLowerCase();
      if (intocable(m.index, m.index + w.length)) continue;
      if (NOMBRES[k]) { poner(m.index, w, { id: 'nombre', tipo: 'lengua', titulo: 'Revisa el nombre', porque: 'Escribir bien los nombres es lo primero que comprueba un editor: si falla un apellido, el lector duda del resto.', propuesta: NOMBRES[k] }); continue; }
      if (w.length === 1 && w !== k) continue;
      if (Object.hasOwn(FALTA, k) && FALTA[k]) { poner(m.index, w, { id: 'falta', tipo: 'lengua', titulo: 'Se escribe de otra forma', porque: PORQUE_FALTA[FALTA[k]] || 'Error frecuente de escritura.', propuesta: comoEl(w, FALTA[k]) }); continue; }
      if (MAL.has(k)) poner(m.index, w, { id: 'tilde', tipo: 'lengua', titulo: 'Falta la tilde', porque: porqueTilde(MAL.get(k)), propuesta: comoEl(w, MAL.get(k)) });
    }

    for (const r of R) {
      if (r.id === 'spoiler' && ficha.spoilers) continue;
      let n = 0;
      r.re.lastIndex = 0;
      for (const m of t.matchAll(r.re)) {
        const cita = m[0];
        if (!cita || intocable(m.index, m.index + cita.length)) continue;
        if (r.filtro && !r.filtro(t, m.index, cita)) continue;
        if (r.sinNombres && /\p{Lu}/u.test(cita)) continue;
        const propuesta = r.arreglo ? r.arreglo(cita) : null;
        if (r.arreglo && (propuesta === null || propuesta === cita)) continue;
        const pregunta = typeof r.pregunta === 'function' ? r.pregunta(cita) : r.pregunta;
        if (++n > (r.max || 12)) break;
        poner(m.index, r.ancla ? r.ancla(cita) : cita, { ...r, propuesta, pregunta });
      }
    }

    // Frases largas
    const fr = frases(t);
    let largas = 0;
    for (const f of fr) if (f.n > 42 && ++largas <= 4) {
      const cab = f.texto.match(/^(?:\S+\s+){0,3}\S+/)[0];
      poner(f.ini, cab, { id: 'larga', tipo: 'estilo', titulo: `Frase de ${f.n} palabras`, porque: 'Léela en voz alta. Donde te falte el aire, pon un punto. Las frases largas valen cuando son a propósito.', leccion: 'reescribir' });
    }
    // Tres frases seguidas que empiezan igual
    for (let i = 2; i < fr.length; i++) {
      const p = [0, 1, 2].map(j => (fr[i - j].texto.match(/\p{L}+/u) || [''])[0].toLowerCase());
      if (p[0].length > 1 && p[0] === p[1] && p[1] === p[2]) { poner(fr[i].ini, fr[i].texto.match(/\p{L}+/u)[0], { id: 'arranques', tipo: 'estilo', titulo: 'Tres frases empiezan igual', porque: 'Si no buscas el efecto, cambia el orden: empieza por el lugar, por la acción o por el detalle.', leccion: 'reescribir' }); i += 2; }
    }
    // Repeticiones cercanas
    const toks = [...t.matchAll(/\p{L}{5,}/gu)].map((m, i) => ({ i, ini: m.index, w: m[0], k: sinTildes(m[0]).replace(/(?:es|s)$/, '') })).filter(x => !VACIAS.has(x.w.toLowerCase()));
    const vistos = new Map(), avisadas = new Set();
    const titulo = new Set(sinTildes(ficha.pelicula || '').match(/\p{L}{5,}/gu) || []);
    for (const x of toks) {
      const l = (vistos.get(x.k) || []).filter(y => x.ini - y.ini < 380); l.push(x); vistos.set(x.k, l);
      if (l.length >= 3 && !avisadas.has(x.k) && !titulo.has(x.k) && !intocable(x.ini, x.ini + x.w.length)) {
        avisadas.add(x.k);
        poner(x.ini, x.w, { id: 'repeticion', tipo: 'estilo', titulo: `«${x.w.toLowerCase()}» se repite`, leccion: 'reescribir',
          porque: x.k === 'pelicula' ? 'Tres veces en pocas líneas. No busques sinónimos raros: muchas veces basta con quitar la palabra o poner al director de sujeto.' : 'Tres veces en pocas líneas. Quita una, usa un pronombre o reordena la frase.' });
      }
    }
    // Adverbios en -mente
    const adv = [...t.matchAll(/(?<!\p{L})\p{L}{3,}mente(?!\p{L})/giu)];
    if (adv.length >= 3 && adv.length / Math.max(contar(t), 1) > 1 / 70) for (const m of adv.slice(0, 5)) poner(m.index, m[0], { id: 'mente-exceso', tipo: 'estilo', titulo: 'Muchos adverbios en -mente', porque: `Llevas ${adv.length}. Pesan y riman entre sí. Quédate con el que de verdad cambia la frase.`, leccion: 'reescribir' });
    const muy = [...t.matchAll(palabra('muy|bastante|súper|super'))];
    if (muy.length >= 3) for (const m of muy.slice(0, 4)) poner(m.index, m[0], { id: 'muy', tipo: 'estilo', titulo: 'Intensificadores repetidos', porque: '«Muy» suele esconder un adjetivo flojo. «Muy triste» puede ser desolada; «muy rápido», atropellado.', leccion: 'reescribir' });
    // Nombres del equipo: los da la ficha de la película y se comparan con los del texto
    const buenos = new Map();
    for (const [, ns] of ficha.peli?.equipo || []) for (const n of ns) for (const p of n.match(/\p{Lu}\p{L}{3,}/gu) || []) buenos.set(p.toLowerCase(), [p, n]);
    if (buenos.size) for (const m of t.matchAll(/(?<!\p{L})\p{Lu}\p{L}{3,}(?!\p{L})/gu)) {
      const w = m[0], k = w.toLowerCase();
      if (buenos.has(k) || NOMBRES[k] || intocable(m.index, m.index + w.length)) continue;
      const x = [...buenos].find(([b]) => sinTildes(b) === sinTildes(k) || (k.length > 4 && b.length > 4 && b[0] === k[0] && aUnaLetra(sinTildes(b), sinTildes(k))));
      if (x) poner(m.index, w, { id: 'equipo', tipo: 'dato', titulo: '¿Está bien el nombre?', porque: `En la ficha de la película aparece ${x[1][1]}.`, propuesta: x[1][0] });
    }
    // Primera frase floja
    const p1 = fr[0];
    if (p1 && contar(t) > 25 && /^(?:esta|la) (?:película|cinta|peli) (?:es|está|trata|cuenta|narra|nos|va de)\s|^(?:es|se trata de) una (?:película|cinta)|^.{0,60}es una película (?:de|dirigida|del)/iu.test(p1.texto)) {
      const cab = p1.texto.match(/^(?:\S+\s+){0,4}\S+/)[0];
      poner(p1.ini, cab, { id: 'arranque', tipo: 'oficio', titulo: 'Arranque de ficha técnica', porque: 'La primera frase decide si te siguen leyendo. Los datos pueden esperar al segundo párrafo.', pregunta: '¿Cuál es la imagen que recuerdas sin esfuerzo? Prueba a empezar por ella.', leccion: 'arranque' });
    }
    // Título de la película en cursiva
    if (ficha.pelicula && ficha.pelicula.trim().length > 2) {
      const tit = ficha.pelicula.trim();
      const i = t.search(new RegExp(`(?<![*\\p{L}])${tit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![*\\p{L}])`, 'u'));
      if (i >= 0) poner(i, tit, { id: 'cursiva', tipo: 'lengua', titulo: 'Los títulos van en cursiva', porque: 'Las películas, los libros y los discos se escriben en cursiva. Aquí se marca con asteriscos y al leerla sale bien.', propuesta: `*${tit}*` });
    }

    // La lengua manda: si dos notas de la misma familia pisan el mismo sitio, queda la más específica
    notas.sort((a, b) => a.ini - b.ini || ORDEN[a.tipo] - ORDEN[b.tipo] || a.fin - b.fin);
    const fuera = new Set(ficha.ignoradas || []);
    const fin = [];
    for (const n of notas) {
      if (fuera.has(n.clave)) continue;
      const choca = fin.find(o => o.ini < n.fin && n.ini < o.fin && (n.propuesta !== null) === (o.propuesta !== null));
      if (choca) continue;
      fin.push(n);
    }
    return fin;
  }

  /** ¿Se pasa de una palabra a otra cambiando, quitando, añadiendo o bailando una letra? */
  function aUnaLetra(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }

  function porqueTilde(w) {
    const l = w.toLowerCase();
    if (/[íú]/.test(l) && /[aeoáéó][íú]|[íú][aeo]/.test(l)) return 'La vocal débil es tónica junto a una fuerte: es un hiato y siempre lleva tilde.';
    const nucleos = [];
    for (const g of l.replace(/qu|gu(?=[eiéí])/g, 'k').match(/[aeiouáéíóúü]+/g) || []) { const f = g.match(/[aeoáéóíú]/g); nucleos.push(...(f || [g])); }
    const dist = nucleos.length - 1 - nucleos.findIndex(v => /[áéíóú]/.test(v));
    if (dist >= 2) return 'Es esdrújula, y todas las esdrújulas llevan tilde.';
    if (dist === 0) return 'Es aguda y termina en vocal, -n o -s: lleva tilde.';
    return 'Es llana y no termina en vocal, -n ni -s: lleva tilde.';
  }

  /* ---------- 3. Las siete butacas: de qué hablas en tu crítica ---------- */
  const FACETAS = [
    { id: 'direccion', nombre: 'Dirección', re: palabra('direcci[oó]n|dirige|dirigid[oa]|director[ae]?|puesta en escena|cineasta|filma|filmad[oa]|rueda|encuadra|mirada de'), ayuda: '¿Qué decisión se nota que es del director y no del guion?' },
    { id: 'guion', nombre: 'Guion', re: palabra('gui[oó]n|guionistas?|diálogos?|trama|estructura|tercer acto|primer acto|segundo acto|subtramas?|frases?|conflicto|elipsis|desenlace|arco'), ayuda: '¿Hay un diálogo o un silencio que cuente más de lo que dice?' },
    { id: 'interpretacion', nombre: 'Interpretación', re: palabra('interpreta\\p{L}*|interpretaci[oó]n(?:es)?|actor(?:es)?|actri(?:z|ces)|actuaci[oó]n(?:es)?|reparto|gestos?|intérpretes?|voz de'), ayuda: 'Elige un gesto del actor o la actriz y descríbelo.' },
    { id: 'fotografia', nombre: 'Fotografía', re: palabra('fotograf[ií]a|luz|luces|iluminaci[oó]n|ilumina\\p{L}*|colores|color|paleta|encuadres?|primer plano|primeros planos|planos?|contraluz|claroscuro|sombras?|blanco y negro|gran angular|formato'), ayuda: '¿Qué color o qué luz domina? ¿Cambia en algún momento?' },
    { id: 'montaje', nombre: 'Montaje', re: palabra('montaje|monta|montador[a]?|corta|cortes?|ritmo|plano secuencia|duraci[oó]n|transici[oó]n(?:es)?|elipsis|minutos|encadena\\p{L}*|metraje'), ayuda: '¿Dónde corre la película y dónde se queda quieta?' },
    { id: 'sonido', nombre: 'Sonido', re: palabra('sonidos?|m[uú]sica|banda sonora|silencios?|ruidos?|canci[oó]n(?:es)?|compositor[a]?|partitura|suena|suenan|o[ií]mos|fuera de campo|notas'), ayuda: 'Cierra los ojos y recuerda una escena. ¿Qué se oye?' },
    { id: 'contexto', nombre: 'Contexto', re: palabra('g[eé]nero|cl[aá]sico|filmograf[ií]a|anterior(?:es)?|remake|adaptaci[oó]n|adapta|novela|d[eé]cada|época|a[ñn]os (?:sesenta|setenta|ochenta|noventa|\\d+)|recuerda a|hereda|heredera?|influencias?|como en|igual que en|siglo'), ayuda: '¿Con qué otra película conversa? ¿Qué toma y qué cambia?' }
  ];
  const facetas = t => FACETAS.map(f => { f.re.lastIndex = 0; const m = t.match(f.re) || []; return { id: f.id, nombre: f.nombre, ayuda: f.ayuda, n: m.length, palabras: [...new Set(m.map(x => x.toLowerCase()))].slice(0, 4) }; });

  /* ---------- 4. Repaso de estructura ---------- */
  const FORMATOS = {
    breve: { nombre: 'Breve', min: 80, max: 200, para: 'Letterboxd o redes' },
    clasica: { nombre: 'Clásica', min: 300, max: 700, para: 'blog, revista o periódico' },
    ensayo: { nombre: 'Ensayo', min: 900, max: 1800, para: 'una idea llevada hasta el fondo' }
  };
  const ESCENA = palabra('escenas?|secuencias?|plano en (?:el )?que|en el plano|cuando|mientras|hay un momento|en un momento|al (?:abrir|entrar|salir|llegar|cerrar|mirar)|la primera vez|el último plano|la primera imagen', 'iu');
  const PERO = palabra('pero|aunque|sin embargo|en cambio|no obstante|eso sí|a cambio|tropieza|falla|flaquea|le sobra|le falta|chirría', 'iu');
  const contenido = s => new Set((sinTildes(s).match(/\p{L}{5,}/gu) || []).filter(w => !VACIAS.has(w)).map(w => w.slice(0, 4)));

  function repaso(f, notas) {
    const t = f.texto || '', n = contar(t), ps = parrafos(t), fr = frases(t), fmt = FORMATOS[f.formato] || FORMATOS.clasica;
    const tesis = (f.tesis || '').trim(), nt = contar(tesis);
    const luces = facetas(t).filter(x => x.n).length, metaLuces = f.formato === 'breve' ? 2 : 3;
    const hay = id => notas.some(x => x.regla === id);
    const cierre = ps.length > 1 ? contenido(ps[ps.length - 1]) : new Set();
    const eco = [...contenido(tesis + ' ' + (f.titular || ''))].some(w => cierre.has(w));
    return [
      { id: 'tesis', ok: nt >= 6 && !/^(?:es|está|me (?:gust|parec)).{0,25}(?:buena|mala|bien|mal|mucho)\.?$/iu.test(tesis), titulo: 'Tienes una idea que defender', ayuda: 'Escríbela en una frase, arriba, en «La idea». Tiene que poder discutirse.', leccion: 'tesis' },
      { id: 'arranque', ok: n > 25 && !hay('arranque') && !hay('presentacion') && !!fr[0] && fr[0].n <= 38, titulo: 'El arranque engancha', ayuda: 'Primera frase corta, con una imagen o una afirmación. Los datos, después.', leccion: 'arranque' },
      { id: 'ficha', ok: !!(f.pelicula && (f.director || '').trim()) && n > 0 && sinTildes(t).includes(sinTildes((f.director || '~').trim().split(/\s+/).pop())), titulo: 'Se sabe de quién es la película', ayuda: 'Rellena la ficha y nombra al director al menos una vez en el texto.', leccion: 'resumen' },
      { id: 'escena', ok: n > 60 && ESCENA.test(t), titulo: 'Hay una escena concreta', ayuda: 'Una crítica sin escenas es una lista de adjetivos. Lleva al lector a un momento preciso.', leccion: 'pruebas' },
      { id: 'facetas', ok: luces >= metaLuces, titulo: `Hablas de cómo está hecha (${luces} de ${metaLuces})`, ayuda: 'Luz, montaje, sonido, interpretación… Elige las que sostienen tu idea, no todas.', leccion: 'palabras' },
      { id: 'pero', ok: n > 60 && PERO.test(t), titulo: 'Reconoces la otra cara', ayuda: 'Si te encantó, di qué no funciona. Si no te gustó, di qué salvas. Te hace creíble.', leccion: 'contra' },
      { id: 'spoiler', ok: n > 25 && (f.spoilers || !hay('spoiler')), titulo: 'No destripas nada', ayuda: 'Hay una frase que suena a destripe. Cámbiala o activa el aviso en la ficha.', leccion: 'destripes' },
      { id: 'cierre', ok: ps.length >= (f.formato === 'breve' ? 2 : 3) && (eco || !tesis) && !/^(?:en conclusión|en resumen|en definitiva|para concluir|resumiendo)/iu.test(ps[ps.length - 1] || ''), titulo: 'El cierre vuelve a tu idea', ayuda: 'El último párrafo recoge la idea del principio y la deja un paso más allá. Sin «en conclusión».', leccion: 'cierre' },
      { id: 'titular', ok: contar(f.titular || '') >= 2, titulo: 'Tiene titular propio', ayuda: 'Que no sea el título de la película. Si resume tu idea, funciona.', leccion: 'arranque' },
      { id: 'extension', ok: n >= fmt.min && n <= fmt.max, titulo: `Extensión de ${fmt.nombre.toLowerCase()} (${fmt.min} a ${fmt.max} palabras)`, ayuda: n > fmt.max ? `Te sobran unas ${n - fmt.max}. Corta primero argumento, luego adjetivos.` : `Te faltan unas ${Math.max(0, fmt.min - n)}.`, leccion: 'reescribir' }
    ];
  }

  g.Corrector = { analizar, facetas, repaso, contar, parrafos, frases, FORMATOS, FACETAS, sinTildes };
})(typeof globalThis !== 'undefined' ? globalThis : window);
