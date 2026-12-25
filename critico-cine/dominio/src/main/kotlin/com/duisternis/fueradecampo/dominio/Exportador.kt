package com.duisternis.fueradecampo.dominio

import kotlin.math.roundToInt

enum class FormatoExportacion(val titulo: String, val descripcion: String, val extension: String, val mime: String) {
    TEXTO("Texto plano", "Sin marcas, para pegar en cualquier editor.", "txt", "text/plain"),
    MARKDOWN("Markdown", "Con encabezados y ficha técnica, para blog o web.", "md", "text/markdown"),
    GUION("Guion para voz en off", "Con pausas, énfasis y minutaje estimado para locución.", "guion.txt", "text/plain"),
}

object Exportador {
    /** Locución en español con pausas incluidas: valor prudente para ensayo audiovisual. */
    private const val PALABRAS_POR_MINUTO = 145
    private val ENFASIS = Regex("\\*([^*\\n]+)\\*")

    fun exportar(critica: Critica, formato: FormatoExportacion): String = when (formato) {
        FormatoExportacion.TEXTO -> texto(critica)
        FormatoExportacion.MARKDOWN -> markdown(critica)
        FormatoExportacion.GUION -> guion(critica)
    }

    fun nombreArchivo(critica: Critica, formato: FormatoExportacion): String {
        val base = normalizar(critica.tituloVisible).replace(Regex("[^a-z0-9]+"), "-").trim('-').take(50)
        return "${base.ifEmpty { "critica" }}.${formato.extension}"
    }

    private fun ficha(c: Critica): List<Pair<String, String>> = listOf(
        "Dirección" to c.direccion, "Guion" to c.guion, "Fotografía" to c.fotografia, "Montaje" to c.montaje,
        "Año" to c.anio, "Duración" to duracion(c.duracion),
    ).filter { it.second.isNotBlank() }

    private fun duracion(d: String) = d.trim().let { if (it.isNotEmpty() && it.all(Char::isDigit)) "$it min" else it }

    private fun tituloSeccion(campo: Campo, valor: String) = campo.titulo.takeIf { valor.isNotEmpty() }.orEmpty()

    private fun texto(c: Critica): String = buildString {
        appendLine(c.tituloVisible.uppercase())
        ficha(c).forEach { (k, v) -> appendLine("$k: $v") }
        c.seccionesEscritas().forEach { (campo, valor) ->
            appendLine()
            appendLine(tituloSeccion(campo, valor).uppercase())
            appendLine(ENFASIS.replace(valor, "$1"))
        }
        c.puntuacion?.let { appendLine(); appendLine("PUNTUACIÓN: $it/10") }
        if (c.etiquetas.isNotEmpty()) { appendLine(); appendLine("Etiquetas: ${c.etiquetas.joinToString(", ")}") }
    }.trimEnd() + "\n"

    private fun markdown(c: Critica): String = buildString {
        append("# ").append(c.tituloVisible)
        if (c.anio.isNotBlank()) append(" (${c.anio.trim()})")
        appendLine()
        val ficha = ficha(c).filter { it.first != "Año" }
        if (ficha.isNotEmpty()) {
            appendLine()
            ficha.forEach { (k, v) -> appendLine("- **$k:** $v") }
        }
        c.seccionesEscritas().forEach { (campo, valor) ->
            appendLine()
            if (campo == Campo.TESIS) {
                valor.lines().forEach { appendLine(if (it.isBlank()) ">" else "> $it") }
            } else {
                appendLine("## ${campo.titulo}")
                appendLine()
                if (campo == Campo.CORPUS) valor.lines().filter { it.isNotBlank() }.forEach { appendLine("- ${it.trim()}") } else appendLine(valor)
            }
        }
        c.puntuacion?.let { appendLine(); appendLine("**Puntuación:** $it/10") }
        if (c.etiquetas.isNotEmpty()) { appendLine(); appendLine(c.etiquetas.joinToString(" ") { "#" + it.replace(' ', '-') }) }
    }.trimEnd() + "\n"

    // --- Guion para voz en off ---

    private fun guion(c: Critica): String {
        var segundos = 0.0
        val cuerpo = buildString {
            val entrada = buildString {
                append("**${c.tituloVisible}**")
                if (c.direccion.isNotBlank()) append(", de ${c.direccion.trim()}")
                if (c.anio.isNotBlank()) append(", ${c.anio.trim()}")
                append(".")
            }
            appendLine("[00:00 · ENTRADA]")
            appendLine("$entrada //")
            segundos += segundosDe(entrada) + 1
            c.seccionesEscritas().filter { it.first != Campo.CORPUS }.forEach { (campo, valor) ->
                appendLine()
                appendLine("[PAUSA LARGA]")
                segundos += 2
                appendLine()
                appendLine("[${reloj(segundos)} · ${campo.titulo.uppercase()}]")
                val parrafos = valor.split(Regex("\\n\\s*\\n|\\n")).filter { it.isNotBlank() }
                parrafos.forEachIndexed { i, parrafo ->
                    if (i > 0) { appendLine("[PAUSA]"); segundos += 1.2 }
                    DiagnosticadorBorrador.dividir(parrafo).forEach { frase ->
                        appendLine("${marcarFrase(frase)} //")
                        segundos += segundosDe(frase) + 0.6
                    }
                }
            }
            c.medios?.let {
                appendLine()
                appendLine("[PAUSA LARGA]")
                appendLine()
                appendLine("[${reloj(segundos + 2)} · PUNTUACIÓN]")
                appendLine("Mi puntuación: **${puntuacionHablada(it)}**.")
                segundos += 5
            }
        }
        return buildString {
            appendLine("GUION PARA VOZ EN OFF")
            appendLine("${c.tituloVisible} · duración estimada ${reloj(segundos)} a $PALABRAS_POR_MINUTO palabras por minuto")
            appendLine()
            appendLine("MARCAS")
            appendLine("/  respiración breve    //  pausa de frase    [PAUSA]  un segundo    [PAUSA LARGA]  dos segundos")
            appendLine("**texto**  énfasis de voz")
            appendLine()
            appendLine("----------")
            appendLine()
            append(cuerpo)
        }.trimEnd() + "\n"
    }

    private fun segundosDe(texto: String) = contarPalabras(texto) * 60.0 / PALABRAS_POR_MINUTO

    private fun reloj(segundos: Double): String {
        val s = segundos.roundToInt()
        return "%02d:%02d".format(s / 60, s % 60)
    }

    private val GIROS = Regex("(?<![\\p{L}*])(sin embargo|en cambio|no obstante|por eso|al contrario)(?![\\p{L}*])", RegexOption.IGNORE_CASE)
    private val RESPIRACION = Regex("([,;:])\\s+")

    /** Énfasis del autor (*así*) y giros argumentales en negrita; respiraciones solo en frases que no caben en un aliento. */
    internal fun marcarFrase(frase: String): String {
        val conEnfasis = GIROS.replace(ENFASIS.replace(frase, "**$1**"), "**$1**")
        val hablada = conEnfasis
            .replace(Regex("(\\d+)\\s*%"), "$1 por ciento")
            .replace(Regex("(\\d+)\\s*min\\b"), "$1 minutos")
        if (contarPalabras(frase) <= 16) return hablada
        val trozos = RESPIRACION.split(hablada)
        val signos = RESPIRACION.findAll(hablada).map { it.groupValues[1] }.toList()
        return buildString {
            var desdeRespiracion = 0
            trozos.forEachIndexed { i, trozo ->
                append(trozo)
                desdeRespiracion += contarPalabras(trozo)
                if (i < signos.size) {
                    append(signos[i])
                    // No se respira tras dos palabras ni justo antes del final.
                    val quedan = trozos.drop(i + 1).sumOf(::contarPalabras)
                    if (desdeRespiracion >= 5 && quedan >= 3) { append(" / "); desdeRespiracion = 0 } else append(" ")
                }
            }
        }
    }

    private val CIFRAS = listOf("cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez")

    internal fun puntuacionHablada(medios: Int): String =
        CIFRAS[medios / 2] + (if (medios % 2 == 1) " y medio" else "") + " sobre diez"
}
