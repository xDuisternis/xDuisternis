package com.duisternis.fueradecampo.dominio

/** Expresión que el diagnóstico reconoce y lo que propone a cambio. [patron] se compara sobre texto normalizado. */
internal data class Marca(val patron: Regex, val problema: String, val propuesta: String)

private fun marca(patron: String, problema: String, propuesta: String) =
    Marca(Regex("(?<![\\p{L}\\p{N}])(?:$patron)(?![\\p{L}\\p{N}])"), problema, propuesta)

internal fun formas(vararg patrones: String) =
    Regex("(?<![\\p{L}\\p{N}])(?:${patrones.joinToString("|")})(?![\\p{L}\\p{N}])")

internal object Lexico {

    val lugaresComunes = listOf(
        marca("carta de amor al? (?:cine|septimo arte)[^.,;]{0,20}", "Fórmula de cartel: se aplica a cualquier película cinéfila.", "Nombra la cita, el género o el procedimiento que se homenajea y qué le añade la película."),
        marca("no deja(?:ra)? indiferente(?: a nadie)?", "Describe al público, no a la película, y vale para cualquiera.", "Di qué reacción concreta provoca y qué decisión la produce."),
        marca("tour de force", "Elogio importado que no dice de qué esfuerzo se trata.", "Describe la dificultad: duración de la toma, registro del actor, restricción formal."),
        marca("montana rusa(?: de emociones| emocional)?", "Metáfora gastada para «tiene altibajos».", "Señala dos momentos y explica cómo se pasa de uno a otro."),
        marca("(?:es |como )?un personaje mas", "Se dice de cualquier ciudad o casa filmada con interés.", "Explica qué hace el espacio: a quién encierra, separa o expone."),
        marca("poesia visual|poema visual|poetic[oa]s? imagenes|imagenes poeticas", "«Poético» sustituye al análisis de la imagen.", "Describe la imagen: composición, duración, asociación con la anterior."),
        marca("una fotografia (?:muy )?(?:preciosa|hermosa|bella|impecable|espectacular|increible|exquisita|cuidada|maravillosa)|(?:preciosa|hermosa|bella|impecable|espectacular|increible|exquisita|cuidada|maravillosa) fotografia|fotografia es (?:muy )?(?:preciosa|hermosa|bella|impecable|espectacular|increible|exquisita|cuidada|maravillosa)", "Valora la fotografía sin describirla.", "Di de dónde viene la luz, qué contraste tiene y qué sentido produce en esa escena."),
        marca("(?:actuacion|interpretacion|actuaciones|interpretaciones)(?: es| son)? (?:muy )?(?:magistral(?:es)?|brillantes?|soberbias?|impecables?|increibles?|creibles?|espectacular(?:es)?)|(?:magistral|brillante|soberbia|impecable|increible) (?:actuacion|interpretacion)", "Califica al intérprete sin mostrar qué hace.", "Describe un gesto, una pausa o un cambio de voz en una escena concreta."),
        marca("te (?:mantiene|mantendra|deja|dejara) (?:pegado|clavado|al borde)[^.,;]{0,25}|al borde del? (?:asiento|la butaca)", "Fórmula publicitaria para el suspense.", "Explica qué sabe el espectador que el personaje ignora y cuánto dura esa espera."),
        marca("(?:dos )?horas (?:que )?(?:se )?pasan volando|se (?:me )?(?:hace|hizo) (?:muy )?(?:larga|corta|eterna|pesada)", "Mide tu reloj, no el ritmo de la película.", "Localiza dónde se detiene la información y cuánto duran esos planos."),
        marca("(?:que )?(?:te )?hace(?:n)? (?:pensar|reflexionar)|invita(?:n)? a (?:la reflexion|reflexionar)|da(?:n)? que pensar", "Promete una reflexión que no expones.", "Escribe la reflexión: qué pregunta plantea y con qué escena."),
        marca("obra maestra(?: absoluta)?", "Veredicto máximo que rara vez viene demostrado.", "Resérvalo o justifícalo con un criterio: originalidad, coherencia, influencia."),
        marca("joya(?: oculta| imprescindible| del cine)?|imprescindible|de visionado obligatorio|obligatoria para", "Etiqueta de recomendación, no de crítica.", "Di para qué lector importa y por qué."),
        marca("magia del cine|pura magia|es magia", "Convierte un efecto analizable en misterio.", "Nombra el procedimiento que produce el efecto."),
        marca("los pelos de punta|la piel de gallina|corazon en un puno|nudo en la garganta", "Traduce el efecto a tu cuerpo sin explicar la causa.", "Conserva la emoción si quieres, pero añade qué corte, sonido o gesto la dispara."),
        marca("supera(?:r)? (?:las|mis|todas las) expectativas|(?:peor|mejor) de lo (?:que )?esperaba|decepciona(?:nte)?", "Habla de la expectativa previa, no de lo que hay en pantalla.", "Compara la película con el proyecto que ella misma plantea."),
        marca("nada nuevo bajo el sol|mas de lo mismo", "Denuncia un tópico con otro tópico.", "Cita el modelo que repite y qué se pierde en la repetición."),
        marca("ni mas ni menos|sin lugar a dudas|sin duda(?: alguna)?|a nivel de|en definitiva", "Muletilla: ocupa sitio y no argumenta.", "Bórrala; la frase ganará fuerza."),
        marca("estilo (?:propio|unico|inconfundible)|sello (?:propio|personal|inconfundible)", "Afirma un estilo sin definirlo.", "Enumera dos rasgos que reaparezcan en al menos dos películas."),
        marca("guion solido|solido guion|buen guion|guion (?:flojo|malo|predecible|previsible)|previsible|predecible", "Juicio sobre el guion sin prueba.", "Señala la información que se anticipa o la decisión que no se motiva."),
        marca("quimica entre|tienen? (?:mucha )?quimica", "«Química» no explica la relación en pantalla.", "Describe distancias, miradas, réplicas pisadas o compartir el plano."),
        marca("banda sonora (?:es )?(?:muy )?(?:increible|preciosa|espectacular|impecable|maravillosa|envolvente|brutal|acertada)", "Elogia la música sin decir qué hace.", "Indica cuándo entra, cuándo calla y qué contradice o subraya."),
        marca("visualmente (?:impactante|deslumbrante|espectacular|hermosa|preciosa|impresionante|impecable)|deleite visual|espectaculo visual|festin visual|delicia visual", "Adjetivo comodín sobre la imagen.", "Elige una imagen y descríbela con dos datos comprobables."),
        marca("ritmo (?:es )?(?:muy )?(?:lento|trepidante|frenetico|vertiginoso|pausado|agil)", "Confunde velocidad con ritmo.", "Habla de duración de planos, densidad de información y contrastes entre escenas."),
        marca("cine con mayusculas|cine en estado puro|puro cine|cine puro|esto es cine", "Tautología con énfasis.", "Di qué hace que solo el cine podría hacer, en qué plano."),
    )

    val absolutos = listOf(
        marca("(?:el|la|los|las) (?:mejor|peor)(?:es)? [^.;]{0,30}(?:de la historia|de todos los tiempos|del ano|de la decada|jamas|nunca)[^.,;]{0,15}", "Superlativo que no puedes demostrar.", "Acota el campo de comparación: obra del cineasta, género, periodo."),
        marca("nadie (?:puede|podria|ha)|todo el mundo|siempre ha sido|como nunca antes|jamas se ha(?:bia)?(?: visto| hecho)?|nunca se ha(?:bia)?(?: visto| hecho)?", "Generalización sin prueba posible.", "Sustitúyela por un caso comparable y concreto."),
        marca("perfect[oa]s?|insuperables?|inigualables?|sublimes?|absolutamente", "Término absoluto: cierra la discusión en lugar de abrirla.", "Cambia el grado por una razón."),
        marca("basura|bodrio|truno|aburrid[oa]s?|asquer?os[oa]s?|estupid[oa]s?|ridicul[oa]s?", "Desprecio sin análisis.", "Explica qué pretendía la escena y por qué no lo consigue."),
    )

    val gusto = listOf(
        marca("me (?:ha )?(?:gusta|gusto|gustado|encanta|encanto|encantado|aburre|aburrio|aburrido|fascina|fascino|emociono|emociona|parece|parecio|parecido)[^.,;]{0,20}", "Informa de tu gusto; el lector no puede discutirlo.", "Convierte el gusto en criterio: «funciona porque…»."),
        marca("(?:yo )?(?:creo|pienso|opino|siento) que|en mi (?:humilde )?opinion|desde mi punto de vista|para mi(?: gusto)?|personalmente", "Atenuante: lo firmas tú, ya se sabe que es tu opinión.", "Afirma y aporta la prueba en la misma frase."),
    )

    val vagos = listOf(
        marca("muy buen[oa]?s?|muy bien|buenisim[oa]s?|genial(?:es)?|increibles?|espectacular(?:es)?|impresionantes?|brutal(?:es)?|interesantes?|bonit[oa]s?|precios[oa]s?|chul[oa]s?|raro|rara", "Adjetivo sin información.", "Cámbialo por el rasgo que te hizo elegirlo."),
        marca("cosas?|algo asi|de alguna manera|una especie de|como que|tema de", "Palabra comodín.", "Nombra el elemento."),
    )

    /** Usos técnicos imprecisos: término general donde existe uno exacto. */
    val imprecisiones = listOf(
        marca("camara (?:muy )?(?:bonita|buena|bien puesta)|buen(?:os)? planos?|planos? (?:muy )?(?:bonitos?|buenos?|chulos?|preciosos?|hermosos?|espectaculares)", "Valoras el plano sin decir cuál es.", "Indica escala, ángulo o movimiento."),
        marca("(?:zoom|zum) (?:hacia|que se acerca)[^.;]{0,30}camara avanza|camara (?:hace|haciendo) (?:un )?(?:zoom|zum)", "Ojo: el zum cambia la focal; si la cámara se desplaza, es un travelling.", "Comprueba si cambia la perspectiva entre el primer término y el fondo."),
        marca("efectos especiales", "Mezcla lo rodado en el plató con lo añadido después.", "Distingue efectos prácticos (SFX) de efectos visuales digitales (VFX)."),
        marca("camara lenta y rapida|musica de fondo|sonido de fondo", "«De fondo» no indica origen ni función.", "Di si es diegético o extradiegético y qué hace con la escena."),
        marca("planos? secuencia (?:cort[oa]s?|rapid[oa]s?)", "Un plano secuencia desarrolla una escena entera en una toma.", "Si solo es una toma larga, llámala así."),
        marca("angulos? (?:raros?|extranos?|originales)", "No permite imaginar el encuadre.", "Usa picado, contrapicado, cenital, nadir u holandés."),
    )

    /** Vocabulario formal general, además de los términos de la Biblioteca. */
    val formal = formas(
        "camaras?", "planos?", "encuadres?", "encuadra(?:n|do|da)?", "reencuadr\\w+", "montaje", "cortes?", "corta a", "escala", "composicion", "simetri\\w+",
        "angulos?", "luz", "luces", "ilumina\\w*", "sombras?", "contraluz", "penumbra", "claroscuro", "paleta", "color(?:es)?", "tonos? (?:frios?|calidos?)",
        "silencios?", "sonidos?", "fuera de campo", "off", "banda sonora", "musica", "voz en off", "voz over", "ruidos?", "murmullo",
        "travellings?", "panoramicas?", "zum", "zoom", "desenfoque", "foco", "desenfocad[oa]s?", "enfoque", "lentes?", "focal", "objetivo",
        "elipsis", "secuencias?", "toma", "tomas", "puesta en escena", "decorados?", "vestuario", "atrezo", "profundidad de campo", "primer termino",
        "segundo termino", "fondo del plano", "encadenados?", "fundidos?", "raccord", "contraplanos?", "contracampos?", "bloqueo", "steadicam", "camara en mano", "grano", "formato",
    )

    val localizacion = formas(
        "en la (?:escena|secuencia)(?: (?:de|del|en|inicial|final|que))?", "en el plano (?:final|inicial|en que|de)", "plano final", "escena final", "secuencia inicial", "secuencia final",
        "al minuto", "en el minuto", "minutos? \\d+", "hacia el final", "al comienzo", "en el arranque", "en el primer acto", "en el tercer acto", "en el climax",
        "cuando [^.;,]{3,60}", "durante (?:la|el) (?:cena|persecucion|entierro|fiesta|viaje|interrogatorio|baile|dialogo|conversacion)",
    )

    val sinopsis = formas(
        "la (?:pelicula|historia|trama|cinta) (?:cuenta|narra|trata|sigue|relata|gira|va de|nos cuenta|nos narra|nos presenta)", "trata (?:de|sobre)", "narra (?:la|las) (?:historia|vida|vidas|peripecias)", "cuenta la historia",
        "el argumento", "la trama", "un (?:hombre|chico|joven|nino|padre|policia|escritor|soldado|medico|profesor) (?:que|llamado|descubre|decide)", "una (?:mujer|chica|joven|nina|madre|familia|pareja|profesora|medica|escritora) (?:que|llamada|descubre|decide)",
        "descubr(?:e|en|ira|iran)", "conoce(?:n|ra)? a", "se enamora(?:n|ra)?", "decid(?:e|en|ira)", "viaja(?:n|ra)?", "se muda(?:n|ra)?", "regresa(?:n|ra)?", "vuelve(?:n)? a (?:su|casa)", "huye(?:n)?", "escapa(?:n)?", "muere(?:n)?", "asesina(?:n|do|da)?",
        "mata(?:n)?", "se casa(?:n)?", "intenta(?:n|ra)?", "debe(?:n|ra|ran)? (?:enfrentar(?:se)?|encontrar|salvar|luchar|elegir)", "tendra(?:n)? que", "se ve(?:n)? (?:obligad|envuelt|arrastrad)\\w+",
        "despues de (?:que|perder|la muerte|descubrir|conocer)", "tras (?:la muerte|perder|descubrir|conocer|un accidente|anos)", "entonces", "un dia", "a partir de ahi", "finalmente", "mientras tanto", "poco despues",
    )

    val argumento = formas(
        "sostien\\w+", "propon\\w+", "revela\\w*", "conviert\\w+", "convertir\\w*", "subordina\\w*", "desmonta\\w*", "cuestion\\w+", "subray\\w+", "contradi\\w+", "sugier\\w+", "expres\\w+", "transform\\w+", "traduc\\w+", "desplaz\\w+",
        "oblig\\w+ a(?:l| la)?", "impid\\w+", "niega\\w*", "funciona\\w*", "produc\\w+", "constru\\w+", "articul\\w+", "tension\\w+", "reduc\\w+", "aisla\\w*", "iguala\\w*", "significa\\w*", "equival\\w+", "hace visible", "hacen visible", "pone en duda", "deja claro",
        "encierra\\w*", "separa\\w*", "enfrenta\\w*", "sustituy\\w+", "evit\\w+", "renunci\\w+", "refuerza\\w*", "anticipa\\w*", "retras\\w+", "ocult\\w+", "retien\\w+", "exig\\w+", "demuestra\\w*", "confirma\\w*",
    )

    val causal = formas(
        "porque", "pues", "ya que", "de modo que", "de manera que", "por eso", "para que", "gracias a", "a traves de", "mediante", "con lo que", "lo que (?:hace|convierte|obliga|permite|produce|impide)", "asi", "al (?:negar|mostrar|ocultar|mantener|cortar|situar|filmar|evitar|encuadrar|retrasar|alargar|reducir|separar|colocar|dejar)\\w*",
        "sin embargo", "aunque", "pero", "en lugar de", "en vez de", "no (?:es|se trata de|busca|pretende) [^.;]{2,50} sino", "frente a", "a diferencia de", "hasta que",
    )

    val referenteFilmico = formas(
        "pelicula", "filme?", "cinta", "obra", "largometraje", "documental", "cortometraje", "cineasta", "director", "directora", "realizador", "realizadora", "escena", "secuencia", "puesta en escena", "camara", "montaje", "guion", "relato", "plano", "encuadre", "imagen", "imagenes", "sonido",
    )

    val intensificadores = formas("muy", "realmente", "verdaderamente", "totalmente", "completamente", "tan", "super", "sumamente", "extremadamente", "bastante", "demasiado")
}
