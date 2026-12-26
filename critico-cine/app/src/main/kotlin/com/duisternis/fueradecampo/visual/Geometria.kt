package com.duisternis.fueradecampo.visual

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin
import kotlin.math.sqrt

/** Metros. x hacia la derecha del cuadro, y hacia arriba, z alejándose de la cámara habitual. */
data class V3(val x: Float, val y: Float, val z: Float) {
    operator fun plus(o: V3) = V3(x + o.x, y + o.y, z + o.z)
    operator fun minus(o: V3) = V3(x - o.x, y - o.y, z - o.z)
    operator fun times(k: Float) = V3(x * k, y * k, z * k)
    infix fun punto(o: V3) = x * o.x + y * o.y + z * o.z
    infix fun cruz(o: V3) = V3(y * o.z - z * o.y, z * o.x - x * o.z, x * o.y - y * o.x)
    val largo get() = sqrt(this punto this)
    fun unidad(): V3 { val l = largo; return if (l < 1e-6f) V3(0f, 1f, 0f) else this * (1 / l) }
}

fun v(x: Number, y: Number, z: Number) = V3(x.toFloat(), y.toFloat(), z.toFloat())
fun entre(a: Float, b: Float, t: Float) = a + (b - a) * t
fun entre(a: V3, b: V3, t: Float) = a + (b - a) * t
fun rad(grados: Float) = (grados * PI / 180).toFloat()

/** Avance 0..1 entre dos instantes, con arranque y frenada suaves. */
fun suave(t: Float, desde: Float, hasta: Float): Float {
    val x = ((t - desde) / (hasta - desde)).coerceIn(0f, 1f)
    return x * x * (3 - 2 * x)
}

fun recta(t: Float, desde: Float, hasta: Float) = ((t - desde) / (hasta - desde)).coerceIn(0f, 1f)

/** Vaivén -1..1. */
fun onda(t: Float, periodo: Float, fase: Float = 0f) = sin((t / periodo + fase) * 2 * PI).toFloat()

/** Temblor orgánico: suma de senos sin periodo común visible. */
fun temblor(t: Float, semilla: Float = 0f) =
    (sin(t * 5.3f + semilla) * 0.5f + sin(t * 8.9f + semilla * 2.1f) * 0.3f + sin(t * 13.7f + semilla * 3.7f) * 0.2f)

/**
 * Cámara de cine: posición, punto al que mira, focal (sensor de 35 mm), giro sobre su eje y, si [apertura] > 0,
 * profundidad de campo limitada alrededor de la distancia [foco].
 */
class Camara(
    val pos: V3,
    val mira: V3,
    val focal: Float = 35f,
    val giro: Float = 0f,
    val foco: Float = (mira - pos).largo,
    val apertura: Float = 0f,
) {
    val frente = (mira - pos).unidad()
    private val derecha0: V3
    private val arriba0: V3

    init {
        // En un cenital el «arriba» del mundo no sirve de referencia: se usa la profundidad de la escena.
        val referencia = if (abs(frente.y) > 0.985f) V3(0f, 0f, 1f) else V3(0f, 1f, 0f)
        derecha0 = (referencia cruz frente).unidad()
        arriba0 = frente cruz derecha0
    }

    private val c = cos(rad(giro))
    private val s = sin(rad(giro))
    val derecha = derecha0 * c + arriba0 * s
    val arriba = arriba0 * c - derecha0 * s

    fun aCamara(p: V3): V3 { val d = p - pos; return V3(d punto derecha, d punto arriba, d punto frente) }
    fun direccion(d: V3) = V3(d punto derecha, d punto arriba, d punto frente)

    /** Píxeles por metro a un metro de distancia. */
    fun escala(alto: Float) = focal / ALTO_SENSOR * alto

    companion object {
        const val ALTO_SENSOR = 20.25f
        const val CERCA = 0.08f
    }
}

/** Recorta un polígono (en coordenadas de cámara) contra el plano cercano. */
fun recortarCerca(p: List<V3>): List<V3> {
    if (p.all { it.z >= Camara.CERCA }) return p
    val salida = ArrayList<V3>(p.size + 2)
    for (i in p.indices) {
        val a = p[i]
        val b = p[(i + 1) % p.size]
        val dentroA = a.z >= Camara.CERCA
        val dentroB = b.z >= Camara.CERCA
        if (dentroA) salida += a
        if (dentroA != dentroB) salida += entre(a, b, (Camara.CERCA - a.z) / (b.z - a.z))
    }
    return salida
}

/** Codo o rodilla de una extremidad de dos huesos que se dobla hacia [hacia]. */
fun articulacion(a: V3, b: V3, l1: Float, l2: Float, hacia: V3): V3 {
    val d = b - a
    val l = d.largo.coerceIn(0.02f, (l1 + l2) * 0.999f)
    val dir = d.unidad()
    val x = ((l1 * l1 - l2 * l2 + l * l) / (2 * l)).coerceIn(-l1, l1)
    val h = sqrt(max(0f, l1 * l1 - x * x))
    val perp = (hacia - dir * (hacia punto dir)).unidad()
    return a + dir * x + perp * h
}
