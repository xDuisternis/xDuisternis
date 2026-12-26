package com.duisternis.fueradecampo.visual

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF

enum class Entrada { CORTE, ENCADENADO, NEGRO }

/** Un plano: cuánto dura y cómo se monta el set en cada instante. */
class Toma(
    val dura: Float,
    /** Se lee en modo estudio, nunca durante un juego. */
    val rotulo: String?,
    /** Falso en los planos de contraste («sin…», «antes»), que confundirían en una pregunta. */
    val clave: Boolean,
    val entrada: Entrada,
    val montar: Escena.(Float) -> Unit,
)

/** Ejemplo animado de un concepto. [trampas] son respuestas erróneas verosímiles: ninguna puede ser cierta de lo que se ve. */
class Lamina(
    val id: String,
    /** Qué mirar. */
    val pie: String,
    val trampas: List<String>,
    val tomas: List<Toma>,
    /** Instante más representativo: es la miniatura. */
    val momento: Float,
) {
    val duracion = tomas.sumOf { it.dura.toDouble() }.toFloat()
    val identificable get() = trampas.size >= 3

    /** La misma lámina sin planos de contraste, para preguntar por ella. */
    val pregunta: Lamina by lazy {
        val clave = tomas.filter { it.clave }
        if (clave.size == tomas.size) this else {
            var t = 0f
            var nuevo = clave.first().dura * 0.6f
            var previo = 0f
            for (x in tomas) { if (momento >= previo && momento < previo + x.dura && x.clave) nuevo = t + momento - previo; previo += x.dura; if (x.clave) t += x.dura }
            Lamina(id, pie, trampas, clave, nuevo)
        }
    }

    fun inicio(indice: Int) = tomas.take(indice).sumOf { it.dura.toDouble() }.toFloat()

    fun pintar(lz: Canvas, w: Float, h: Float, instante: Float, rotulos: Boolean) {
        val t = if (duracion > 0) ((instante % duracion) + duracion) % duracion else 0f
        var i = 0
        var desde = 0f
        while (i < tomas.lastIndex && t >= desde + tomas[i].dura) { desde += tomas[i].dura; i++ }
        val local = t - desde
        val toma = tomas[i]
        val anterior = tomas.getOrNull(i - 1)
        when {
            toma.entrada == Entrada.ENCADENADO && anterior != null && local < CRUCE -> {
                fotograma(lz, w, h, anterior, anterior.dura + local, t)
                lz.saveLayerAlpha(RectF(0f, 0f, w, h), (255 * local / CRUCE).toInt())
                fotograma(lz, w, h, toma, local, t)
                lz.restore()
            }
            else -> {
                fotograma(lz, w, h, toma, local, t)
                val siguiente = tomas.getOrNull(i + 1)
                val sube = if (toma.entrada == Entrada.NEGRO && local < NEGRO_SEG) 1 - local / NEGRO_SEG else 0f
                val baja = if (siguiente?.entrada == Entrada.NEGRO && toma.dura - local < NEGRO_SEG) 1 - (toma.dura - local) / NEGRO_SEG else 0f
                val negro = maxOf(sube, baja)
                if (negro > 0) lz.drawRect(0f, 0f, w, h, Paint().apply { color = conAlfa(NEGRO, negro) })
            }
        }
        if (rotulos && toma.rotulo != null) etiqueta(lz, h, toma.rotulo)
    }

    private fun fotograma(lz: Canvas, w: Float, h: Float, toma: Toma, local: Float, t: Float) {
        val e = Escena()
        e.total = t
        toma.montar(e, local)
        e.pintar(lz, w, h)
    }

    private fun etiqueta(lz: Canvas, h: Float, texto: String) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Tipografia.interfaz; textSize = h * 0.058f }
        val ancho = p.measureText(texto)
        val m = h * 0.035f
        p.color = conAlfa(color(0x0D0D0F), 0.82f)
        lz.drawRoundRect(RectF(m, m, m + ancho + h * 0.06f, m + h * 0.1f), h * 0.012f, h * 0.012f, p)
        p.color = BLANCO
        lz.drawText(texto, m + h * 0.03f, m + h * 0.071f, p)
    }

    companion object {
        const val CRUCE = 1.1f
        const val NEGRO_SEG = 0.7f
    }
}

class Montador {
    val tomas = ArrayList<Toma>()
    fun toma(dura: Float, rotulo: String? = null, clave: Boolean = true, entrada: Entrada = Entrada.CORTE, montar: Escena.(Float) -> Unit) { tomas += Toma(dura, rotulo, clave, entrada, montar) }
}

fun lamina(id: String, pie: String, trampas: String = "", momento: Float? = null, montar: Montador.() -> Unit): Lamina {
    val m = Montador().apply(montar)
    return Lamina(id, pie, trampas.split(' ').filter { it.isNotBlank() }, m.tomas, momento ?: (m.tomas.first().dura * 0.6f))
}
