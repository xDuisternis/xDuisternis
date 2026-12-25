package com.duisternis.fueradecampo.dominio

import kotlin.math.roundToInt

enum class Dimension(val titulo: String, val pregunta: String) {
    TESIS("Claridad de tesis", "¿Hay una afirmación discutible sobre cómo funciona la película?"),
    EVIDENCIA("Evidencia formal frente a sinopsis", "¿Pruebas con lo que se ve y se oye, o cuentas el argumento?"),
    PRECISION("Precisión terminológica", "¿Los términos son exactos y están unidos a un efecto?"),
    TONO("Tono", "¿Suena a criterio argumentado o a frase de cartel?"),
}

enum class Grado(val titulo: String) {
    INICIAL("Por construir"), DESARROLLO("En desarrollo"), SOLIDO("Sólido"), PUBLICABLE("Publicable");

    companion object {
        fun de(puntos: Int) = when {
            puntos < 40 -> INICIAL
            puntos < 65 -> DESARROLLO
            puntos < 85 -> SOLIDO
            else -> PUBLICABLE
        }
    }
}

enum class TipoFrase(val titulo: String) {
    FORMAL("Evidencia formal"), ARGUMENTO("Argumento"), SINOPSIS("Sinopsis"), VALORACION("Valoración sin prueba"), NEUTRA("Enlace o contexto"),
}

data class Frase(val texto: String, val tipo: TipoFrase, val terminos: List<String>)

data class Hallazgo(val dimension: Dimension, val fragmento: String, val problema: String, val propuesta: String)

data class ResultadoDimension(val dimension: Dimension, val puntos: Int, val explicacion: String, val accion: String) {
    val grado: Grado get() = Grado.de(puntos)
}

data class InformeDiagnostico(
    val dimensiones: List<ResultadoDimension>,
    val frases: List<Frase>,
    val hallazgos: List<Hallazgo>,
    val tesis: String?,
    val terminos: List<String>,
    val palabras: Int,
    val prioridad: ResultadoDimension,
) {
    val global: Int get() = dimensiones.map { it.puntos }.average().roundToInt()
    val porcentajeSinopsis: Int get() = if (frases.isEmpty()) 0 else 100 * frases.count { it.tipo == TipoFrase.SINOPSIS } / frases.size
}

/**
 * Diagnóstico de borradores por reglas: cuenta, clasifica y señala. No entiende el texto ni juzga si la lectura
 * de la película es acertada; detecta los hábitos de escritura que la rúbrica penaliza o premia.
 */
class DiagnosticadorBorrador(terminos: List<Termino>) {

    private data class Entrada(val terminoId: String, val patron: Regex)

    // Las formas largas van primero para que «primerísimo primer plano» no se cuente también como «primer plano».
    private val vocabulario: List<Entrada> = terminos
        .flatMap { t -> (listOf(t.nombre) + t.formas).map { t.id to normalizar(it.substringBefore(" (")) } }
        .filter { it.second.length > 2 && it.second !in PALABRAS_CORRIENTES }
        .sortedByDescending { it.second.length }
        .map { (id, forma) -> Entrada(id, formas(Regex.escape(forma) + "(?:s|es)?")) }

    fun diagnosticar(texto: String): InformeDiagnostico? {
        val palabras = contarPalabras(texto)
        if (palabras < MINIMO_PALABRAS) return null

        val frases = dividir(texto).map(::clasificar)
        val normal = normalizar(texto)
        val hallazgos = mutableListOf<Hallazgo>()
        fun buscar(marcas: List<Marca>, dimension: Dimension): Int {
            var total = 0
            for (m in marcas) for (r in m.patron.findAll(normal)) {
                val fragmento = original(texto, normal, r.range)
                if (hallazgos.any { normalizar(fragmento) in normalizar(it.fragmento) }) continue
                hallazgos += Hallazgo(dimension, fragmento, m.problema, m.propuesta)
                total++
            }
            return total
        }

        val cliches = buscar(Lexico.lugaresComunes, Dimension.TONO)
        val absolutos = buscar(Lexico.absolutos, Dimension.TONO)
        val gusto = buscar(Lexico.gusto, Dimension.TESIS)
        val imprecisiones = buscar(Lexico.imprecisiones, Dimension.PRECISION)
        val vagos = buscar(Lexico.vagos, Dimension.PRECISION)

        val terminos = frases.flatMap { it.terminos }.distinct()
        val tesis = buscarTesis(frases)
        val dimensiones = listOf(
            puntuarTesis(tesis, frases, gusto),
            puntuarEvidencia(frases, hallazgos),
            puntuarPrecision(frases, terminos, imprecisiones, vagos),
            puntuarTono(texto, frases, normal, cliches, absolutos, hallazgos),
        )
        return InformeDiagnostico(
            dimensiones = dimensiones,
            frases = frases,
            hallazgos = hallazgos.sortedBy { it.dimension.ordinal },
            tesis = tesis?.value?.texto,
            terminos = terminos,
            palabras = palabras,
            prioridad = dimensiones.minBy { it.puntos },
        )
    }

    private fun clasificar(texto: String): Frase {
        val n = normalizar(texto)
        var resto = n
        val terminos = mutableListOf<String>()
        for (e in vocabulario) if (e.patron.containsMatchIn(resto)) {
            terminos += e.terminoId
            resto = e.patron.replace(resto, " · ")
        }
        val formal = terminos.isNotEmpty() || Lexico.formal.containsMatchIn(n)
        val argumenta = Lexico.argumento.containsMatchIn(n)
        val narra = Lexico.sinopsis.containsMatchIn(n)
        val elogioVacio = Lexico.lugaresComunes.any { it.patron.containsMatchIn(n) }
        val valora = elogioVacio || (Lexico.vagos + Lexico.absolutos + Lexico.gusto).any { it.patron.containsMatchIn(n) }
        val tipo = when {
            // «La fotografía es preciosa» nombra un elemento formal, pero no aporta evidencia.
            formal && valora && !argumenta -> TipoFrase.VALORACION
            formal -> TipoFrase.FORMAL
            narra -> TipoFrase.SINOPSIS
            valora -> TipoFrase.VALORACION
            argumenta -> TipoFrase.ARGUMENTO
            else -> TipoFrase.NEUTRA
        }
        return Frase(texto, tipo, terminos.distinct())
    }

    private fun fuerzaTesis(frase: Frase, indice: Int, total: Int): Int {
        val n = normalizar(frase.texto)
        var p = 0
        if (Lexico.argumento.containsMatchIn(n)) p += 35
        if (Lexico.referenteFilmico.containsMatchIn(n)) p += 15
        if (Lexico.causal.containsMatchIn(n)) p += 20
        if (frase.tipo == TipoFrase.FORMAL) p += 15
        if (p > 0 && (indice < 2 || indice == total - 1)) p += 15
        if (frase.tipo == TipoFrase.VALORACION) p -= 25
        if (frase.tipo == TipoFrase.SINOPSIS) p -= 20
        if (contarPalabras(frase.texto) !in 8..45) p -= 10
        return p.coerceIn(0, 100)
    }

    private fun buscarTesis(frases: List<Frase>): IndexedValue<Frase>? =
        frases.withIndex().maxByOrNull { fuerzaTesis(it.value, it.index, frases.size) }
            ?.takeIf { fuerzaTesis(it.value, it.index, frases.size) >= 50 }

    private fun puntuarTesis(tesis: IndexedValue<Frase>?, frases: List<Frase>, gusto: Int): ResultadoDimension {
        val maxima = frases.withIndex().maxOf { fuerzaTesis(it.value, it.index, frases.size) }
        val puntos = (maxima - gusto.coerceAtMost(4) * 7).coerceIn(0, 100)
        val explicacion = when {
            tesis == null && gusto > 0 -> "El párrafo expresa gustos, pero ninguna frase afirma algo discutible sobre cómo funciona la película."
            tesis == null -> "No se distingue una frase que sostenga el párrafo: hay datos o escenas, falta la afirmación que los une."
            gusto > 0 -> "Hay una afirmación central, debilitada por fórmulas de opinión personal."
            tesis.index >= 2 && tesis.index < frases.size - 1 -> "La afirmación central existe, aunque aparece tarde (frase ${tesis.index + 1} de ${frases.size})."
            else -> "Una frase concentra la lectura y puede discutirse: es lo que debe hacer una tesis."
        }
        val accion = if (tesis == null) {
            "Completa esta frase y ponla al principio: «La película ___ (verbo de acción) ___ mediante ___ (decisión formal), y por eso ___»."
        } else {
            "Comprueba que cada frase restante pruebe, matice o contradiga la tesis; suprime las que no hagan nada de eso."
        }
        return ResultadoDimension(Dimension.TESIS, puntos, explicacion, accion)
    }

    private fun puntuarEvidencia(frases: List<Frase>, hallazgos: MutableList<Hallazgo>): ResultadoDimension {
        val total = frases.size.toDouble()
        val formales = frases.count { it.tipo == TipoFrase.FORMAL }
        val sinopsis = frases.filter { it.tipo == TipoFrase.SINOPSIS }
        val localizadas = frases.count { it.tipo == TipoFrase.FORMAL && Lexico.localizacion.containsMatchIn(normalizar(it.texto)) }
        val puntos = (15 + 85 * (formales / total) - 45 * (sinopsis.size / total) + if (localizadas > 0) 15 else 0).roundToInt().coerceIn(0, 100)
        // Una frase de argumento sitúa al lector; a partir de la segunda ocupa el lugar del análisis.
        sinopsis.drop(1).forEach {
            hallazgos += Hallazgo(
                Dimension.EVIDENCIA, it.texto, "Cuenta lo que ocurre en la historia, no cómo se muestra.",
                "Elige un momento de esa acción y di dónde está la cámara, qué se oye o dónde se corta.",
            )
        }
        val explicacion = when {
            formales == 0 && sinopsis.isNotEmpty() -> "Todo el peso recae en el argumento: ninguna frase describe imagen, sonido o montaje."
            formales == 0 -> "Ninguna frase describe algo que se vea o se oiga en la película."
            sinopsis.size > formales -> "Hay más sinopsis (${sinopsis.size}) que evidencia formal ($formales)."
            localizadas == 0 -> "Hay evidencia formal en $formales de ${frases.size} frases, pero sin situarla en una escena reconocible."
            else -> "Hay evidencia formal en $formales de ${frases.size} frases y al menos una remite a un momento concreto."
        }
        val accion = when {
            formales == 0 -> "Añade una frase que otra persona pueda comprobar viendo la escena: escala, posición, duración o fuente del sonido."
            localizadas == 0 -> "Ancla la evidencia: «en la escena de…», «cuando…», «en el plano final…»."
            sinopsis.size > 1 -> "Reduce el argumento a una sola frase y dedica el espacio a una segunda prueba."
            else -> "Busca una prueba que complique tu tesis: si la resiste, el texto gana autoridad."
        }
        return ResultadoDimension(Dimension.EVIDENCIA, puntos, explicacion, accion)
    }

    private fun puntuarPrecision(frases: List<Frase>, terminos: List<String>, imprecisiones: Int, vagos: Int): ResultadoDimension {
        val base = when (terminos.size) { 0 -> 15; 1 -> 45; 2 -> 60; else -> 70 }
        val conEfecto = frases.count { f ->
            val n = normalizar(f.texto)
            f.terminos.isNotEmpty() && (Lexico.argumento.containsMatchIn(n) || Lexico.causal.containsMatchIn(n))
        }
        // Un término por cada doce palabras ya suena a inventario.
        val sobrecarga = terminos.size > 4 && terminos.size * 12 > frases.sumOf { contarPalabras(it.texto) }
        val puntos = (base + conEfecto.coerceAtMost(3) * 10 - imprecisiones * 10 - vagos.coerceAtMost(6) * 6 - if (sobrecarga) 15 else 0).coerceIn(0, 100)
        val explicacion = when {
            terminos.isEmpty() -> "No aparece ningún término técnico de la Biblioteca."
            conEfecto == 0 -> "Usas ${contar(terminos.size)}, pero ninguno queda unido al efecto que produce."
            sobrecarga -> "Hay tantos términos por frase que el texto se lee como un inventario técnico."
            else -> "Usas ${contar(terminos.size)} y en ${if (conEfecto == 1) "una frase" else "$conEfecto frases"} explicas su efecto."
        }
        val accion = when {
            terminos.isEmpty() -> "Localiza en la Biblioteca el nombre exacto de lo que describes y úsalo una vez, bien."
            conEfecto == 0 -> "Aplica la regla término + efecto: «el plano sostenido obliga a…», «el fuera de campo oculta…»."
            vagos + imprecisiones > 0 -> "Sustituye los adjetivos señalados por el rasgo que te hizo escribirlos."
            else -> "Mantén la proporción: un término exacto por idea, siempre con su consecuencia."
        }
        return ResultadoDimension(Dimension.PRECISION, puntos, explicacion, accion)
    }

    private fun contar(n: Int) = if (n == 1) "un término técnico" else "$n términos técnicos"

    private fun puntuarTono(
        texto: String, frases: List<Frase>, normal: String, cliches: Int, absolutos: Int, hallazgos: MutableList<Hallazgo>,
    ): ResultadoDimension {
        val exclamaciones = texto.count { it == '!' }
        val intensificadores = Lexico.intensificadores.findAll(normal).count()
        val largas = frases.filter { contarPalabras(it.texto) > 45 }
        largas.forEach {
            hallazgos += Hallazgo(
                Dimension.TONO, it.texto, "Frase de ${contarPalabras(it.texto)} palabras: el lector pierde el sujeto.",
                "Divídela donde cambie la idea; una frase para la prueba y otra para la consecuencia.",
            )
        }
        val puntos = (100 - cliches * 14 - absolutos * 10 - exclamaciones.coerceAtMost(4) * 6 - (intensificadores - 1).coerceIn(0, 6) * 4 - largas.size * 8).coerceIn(0, 100)
        val explicacion = when {
            cliches >= 2 -> "$cliches lugares comunes: el texto podría hablar de cualquier otra película."
            cliches == 1 -> "Un lugar común rebaja la voz del párrafo."
            absolutos > 0 -> "Los juicios absolutos piden una prueba que el párrafo no da."
            exclamaciones > 0 -> "Las exclamaciones sustituyen a la argumentación."
            largas.isNotEmpty() -> "El registro es correcto, pero hay frases demasiado largas."
            intensificadores > 2 -> "Los intensificadores («muy», «realmente»…) restan firmeza."
            else -> "Registro sobrio: el juicio se apoya en razones y no en énfasis."
        }
        val accion = if (cliches + absolutos > 0) {
            "Prueba de intercambio: si la frase sirve para otra película, reescríbela con un dato que solo valga para esta."
        } else {
            "Lee el párrafo en voz alta: donde te falte aire, falta un punto."
        }
        return ResultadoDimension(Dimension.TONO, puntos, explicacion, accion)
    }

    /** Recupera el fragmento con sus tildes. Si la normalización alteró la longitud, usa la forma normalizada. */
    private fun original(texto: String, normal: String, rango: IntRange): String =
        (if (texto.length == normal.length) texto.substring(rango) else normal.substring(rango)).trim()

    companion object {
        const val MINIMO_PALABRAS = 25

        /** Sirven para buscar en la Biblioteca, pero en un texto corriente no demuestran vocabulario técnico. */
        private val PALABRAS_CORRIENTES = setOf(
            "aire", "tema", "temas", "tematica", "tematico", "tono", "tonos", "tonal", "registro", "genero", "generos", "trama", "autor", "cita", "citas", "homenaje",
            "referencia", "referencias", "motivo", "motivos", "arco", "giros", "tension", "conflicto", "conflictos", "antagonista", "detonante", "interpretacion",
            "textura", "continuidad", "interpretaciones", "autoria", "ideologia", "imagen generativa", "decorado", "decorados", "edicion", "saturado", "saturada",
        )
        private val CORTE = Regex("(?<=[.!?…])[\"»”)]*\\s+(?=[\\p{Lu}¿¡«\"“(\\d])|\\n+")

        fun dividir(texto: String): List<String> =
            texto.split(CORTE).map { it.trim() }.filter { contarPalabras(it) > 0 }
    }
}
