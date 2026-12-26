package com.duisternis.fueradecampo.visual

import kotlin.math.cos
import kotlin.math.max
import kotlin.math.PI
import kotlin.math.sin
import kotlin.math.sqrt

enum class Pelo { CORTO, MELENA, MONO, CALVO, SOMBRERO, PUNTAS }

class Actor(val abrigo: Int, val pantalon: Int, val piel: Int, val pelo: Pelo, val colorPelo: Int, val altura: Float = 1.7f, val faldon: Boolean = false)

/** Reparto fijo: quien aprende reconoce a los personajes de una lámina a otra. */
val ANA = Actor(color(0xD9A62E), color(0x2E3550), color(0xE3AC86), Pelo.MELENA, color(0x2A1B18), 1.66f, faldon = true)
val LEO = Actor(color(0x3F6C8F), color(0x23283A), color(0xA9714B), Pelo.CORTO, color(0x17120F), 1.78f)
val ELENA = Actor(color(0xA63D40), color(0x3A2230), color(0xF0C3A0), Pelo.MONO, color(0x8C4A25), 1.68f, faldon = true)
val BRUNO = Actor(color(0x4B4F58), color(0x25272D), color(0xD9A07C), Pelo.SOMBRERO, color(0x2B2D33), 1.82f, faldon = true)
val NICO = Actor(color(0x5D9C76), color(0x37405C), color(0xE8B48E), Pelo.PUNTAS, color(0x3A2415), 1.18f)
val MARTA = Actor(color(0x7C5A8C), color(0x2F2A3B), color(0xC58D68), Pelo.CALVO, color(0xBDBDC4), 1.6f, faldon = true)
fun extra(c: Int, a: Float = 1.7f) = Actor(c, mezcla(c, NEGRO, 0.5f), mezcla(c, color(0xC89878), 0.45f), Pelo.CORTO, mezcla(c, NEGRO, 0.7f), a)

/**
 * Postura en metros para 1,70 de altura, en coordenadas del cuerpo: x hacia su izquierda (derecha del cuadro si mira a cámara),
 * y hacia arriba, z hacia delante.
 */
class Pose(
    val manoD: V3 = v(-0.27, 0.86, 0.06),
    val manoI: V3 = v(0.27, 0.86, 0.06),
    val pieD: V3 = v(-0.1, 0.05, 0),
    val pieI: V3 = v(0.1, 0.05, 0),
    val cadera: V3 = v(0, 0.94, 0),
    val inclina: Float = 0f,
    val giroCabeza: Float = 0f,
    val cabeceo: Float = 0f,
)

object Poses {
    val quieta = Pose()
    fun andar(t: Float, paso: Float = 1f): Pose {
        val s = sin(t * 2 * PI.toFloat() * paso)
        val c = cos(t * 2 * PI.toFloat() * paso)
        return Pose(
            manoD = v(-0.25, 0.9, 0.24f * s), manoI = v(0.25, 0.9, -0.24f * s),
            pieD = v(-0.09, 0.05 + 0.12 * max(0f, -c), -0.3f * s), pieI = v(0.09, 0.05 + 0.12 * max(0f, c), 0.3f * s),
            cadera = v(0, 0.91 + 0.02 * c * c, 0), inclina = 3f,
        )
    }
    fun correr(t: Float): Pose {
        val s = sin(t * 2 * PI.toFloat() * 1.7f)
        val c = cos(t * 2 * PI.toFloat() * 1.7f)
        return Pose(
            manoD = v(-0.24, 1.08, 0.12 + 0.3 * s), manoI = v(0.24, 1.08, 0.12 - 0.3 * s),
            pieD = v(-0.08, 0.08 + 0.34 * max(0f, -c), -0.45f * s), pieI = v(0.08, 0.08 + 0.34 * max(0f, c), 0.45f * s),
            cadera = v(0, 0.88 + 0.04 * c * c, 0), inclina = 14f,
        )
    }
    val sentada = Pose(
        manoD = v(-0.17, 0.62, 0.34), manoI = v(0.17, 0.62, 0.34), pieD = v(-0.13, 0.05, 0.46), pieI = v(0.13, 0.05, 0.46), cadera = v(0, 0.56, 0),
    )
    fun senalar(k: Float = 1f) = Pose(manoI = entre(v(0.27, 0.86, 0.06), v(0.32, 1.42, 0.6), k))
    fun saludar(t: Float) = Pose(manoI = v(0.42 + 0.07 * sin(t * 9), 1.78, 0.12))
    val brazosCruzados = Pose(manoD = v(0.13, 1.14, 0.25), manoI = v(-0.13, 1.18, 0.25))
    val abatida = Pose(inclina = 9f, cabeceo = 28f, manoD = v(-0.23, 0.82, 0.12), manoI = v(0.23, 0.82, 0.12))
    val triunfo = Pose(manoD = v(-0.42, 1.93, 0.05), manoI = v(0.42, 1.93, 0.05), cabeceo = -10f)
    fun coger(k: Float) = Pose(manoI = entre(v(0.27, 0.86, 0.06), v(0.12, 1.02, 0.5), k), cabeceo = 14f * k)
}

class Gesto(
    /** -1 triste, 1 sonriente. */
    val boca: Float = 0f,
    val abierta: Float = 0f,
    /** -1 preocupadas (interior alto), 1 enfadadas. */
    val cejas: Float = 0f,
    val ojos: Float = 1f,
    val iris: Float = 0f,
    val lagrima: Boolean = false,
) {
    companion object {
        val neutro = Gesto()
        val alegre = Gesto(boca = 0.9f, cejas = -0.2f)
        val triste = Gesto(boca = -0.8f, cejas = -0.9f, ojos = 0.8f)
        val miedo = Gesto(boca = -0.3f, abierta = 0.7f, cejas = -1f, ojos = 1.3f)
        val enfado = Gesto(boca = -0.6f, cejas = 1f, ojos = 0.8f)
        fun habla(t: Float, base: Float = 0.1f) = Gesto(boca = base, abierta = 0.25f + 0.25f * temblor(t * 2.2f, 1f).coerceIn(-1f, 1f))
    }
}

private fun parpadeo(t: Float, semilla: Int): Float { val c = (t + 1.3f + semilla * 0.7f) % 3.4f; return if (c < 0.12f) 0.12f else 1f }

/**
 * Coloca a un actor. [mira] es el rumbo en grados: 0 mira a cámara, 90 hacia la derecha del cuadro, 180 de espaldas.
 */
fun Escena.actor(
    quien: Actor, x: Float, z: Float, mira: Float = 0f, pose: Pose = Poses.quieta, gesto: Gesto = Gesto.neutro, suelo: Float = 0f, detalle: Boolean = true,
) {
    val k = quien.altura / 1.7f
    val yaw = rad(mira)
    val frente = V3(sin(yaw), 0f, -cos(yaw))
    val lado = V3(cos(yaw), 0f, sin(yaw))
    val base = V3(x, suelo, z)
    fun m(p: V3) = base + (lado * p.x + V3(0f, p.y, 0f) + frente * p.z) * k
    // El tronco se inclina desde la cadera.
    val inc = rad(pose.inclina)
    fun tronco(px: Float, py: Float, pz: Float): V3 {
        val dy = py - 0.94f
        return V3(pose.cadera.x + px, pose.cadera.y + dy * cos(inc) - pz * sin(inc), pose.cadera.z + dy * sin(inc) + pz * cos(inc))
    }
    val p = ArrayList<Pieza3>(40)
    val abrigo = quien.abrigo
    fun cap(a: V3, b: V3, ra: Float, rb: Float, c: Int) { p += Capsula(m(a), m(b), ra * k, rb * k, c) }

    // Piernas
    for (s in listOf(-1f, 1f)) {
        val cad = V3(pose.cadera.x + s * 0.085f, pose.cadera.y - 0.02f, pose.cadera.z)
        val pie = if (s < 0) pose.pieD else pose.pieI
        val tobillo = pie + V3(0f, 0.05f, 0f)
        val rodilla = articulacion(cad, tobillo, 0.44f, 0.42f, v(0, 0, 1))
        cap(cad, rodilla, 0.088f, 0.064f, quien.pantalon)
        cap(rodilla, tobillo, 0.062f, 0.045f, quien.pantalon)
        cap(pie, pie + V3(0f, -0.005f, 0.13f), 0.05f, 0.042f, mezcla(quien.pantalon, NEGRO, 0.5f))
    }
    // Tronco: una sola masa, para que la luz lo recorra entero.
    val hombros = tronco(0f, 1.3f, 0f)
    val talle = tronco(0f, 0.98f, 0f)
    val masa = ArrayList<Pieza3>()
    for (s in listOf(-1f, 1f)) masa += Capsula(m(tronco(s * 0.105f, 1.33f, 0f)), m(tronco(s * 0.07f, 0.98f, 0f)), 0.108f * k, 0.108f * k, abrigo)
    masa += Capsula(m(tronco(0f, 1.3f, 0.015f)), m(tronco(0f, 0.98f, 0.01f)), 0.118f * k, 0.118f * k, abrigo)
    var abajo = talle
    if (quien.faldon && pose.cadera.y > 0.75f) {
        abajo = V3(pose.cadera.x, 0.62f, pose.cadera.z + (pose.pieD.z + pose.pieI.z) / 4)
        masa += Capsula(m(talle), m(abajo), 0.15f * k, 0.2f * k, abrigo)
    }
    p += Union(masa, m(hombros), m(abajo), 0.2f * k, abrigo)
    // Brazos
    for (s in listOf(-1f, 1f)) {
        val hombro = tronco(s * 0.2f, 1.36f, 0f)
        val mano = if (s < 0) pose.manoD else pose.manoI
        val codo = articulacion(hombro, mano, 0.28f, 0.27f, v(s * 0.35, -0.35, -0.9))
        val d = (mano - codo).unidad()
        val fin = codo + d * 0.27f
        cap(hombro, codo, 0.062f, 0.05f, abrigo)
        cap(codo, fin, 0.05f, 0.04f, abrigo)
        p += Bola(m(fin + d * 0.045f), 0.044f * k, quien.piel)
    }
    // Cabeza
    val cuello = tronco(0f, 1.4f, 0f)
    val garganta = Capsula(m(cuello), m(tronco(0f, 1.5f, 0.015f)), 0.055f * k, 0.05f * k, mezcla(quien.piel, NEGRO, 0.12f))
    p += garganta
    val c = m(tronco(0f, 1.59f, 0.03f))
    val hy = yaw + rad(pose.giroCabeza)
    val hp = rad(-pose.cabeceo + -pose.inclina * 0.5f)
    val hLado = V3(cos(hy), 0f, sin(hy))
    val hFrente = V3(sin(hy) * cos(hp), sin(hp), -cos(hy) * cos(hp))
    val hArriba = V3(-sin(hy) * sin(hp), cos(hp), cos(hy) * sin(hp))
    val escalaCabeza = if (quien.altura < 1.4f) 1.22f * k else k
    fun h(a: Float, b: Float, d: Float) = c + (hLado * a + hArriba * b + hFrente * d) * escalaCabeza

    val cabeza = ArrayList<Pieza3>(30)
    val r = 0.125f
    val haciaCamara = hFrente punto (camara.pos - c).unidad()
    val peloDetras = ArrayList<Pieza3>()
    when (quien.pelo) {
        Pelo.CORTO -> peloDetras += Bola(h(0f, 0.03f, -0.024f), 0.13f * escalaCabeza, quien.colorPelo)
        Pelo.MELENA -> {
            peloDetras += Bola(h(0f, 0.028f, -0.022f), 0.134f * escalaCabeza, quien.colorPelo)
            for (s in listOf(-1f, 1f)) peloDetras += Capsula(h(s * 0.09f, 0.03f, -0.035f), h(s * 0.105f, -0.115f, -0.03f), 0.052f * escalaCabeza, 0.05f * escalaCabeza, quien.colorPelo)
            peloDetras += Capsula(h(0f, 0f, -0.06f), h(0f, -0.12f, -0.06f), 0.11f * escalaCabeza, 0.1f * escalaCabeza, quien.colorPelo)
        }
        Pelo.MONO -> {
            peloDetras += Bola(h(0f, 0.028f, -0.022f), 0.132f * escalaCabeza, quien.colorPelo)
            peloDetras += Bola(h(0f, 0.15f, -0.07f), 0.055f * escalaCabeza, quien.colorPelo)
        }
        Pelo.PUNTAS -> {
            peloDetras += Bola(h(0f, 0.03f, -0.02f), 0.13f * escalaCabeza, quien.colorPelo)
            for (i in -2..2) peloDetras += Capsula(h(i * 0.045f, 0.12f, -0.02f), h(i * 0.075f, 0.2f - kotlin.math.abs(i) * 0.02f, 0.0f), 0.035f * escalaCabeza, 0.008f * escalaCabeza, quien.colorPelo)
        }
        Pelo.CALVO -> peloDetras += Bola(h(0f, 0f, -0.012f), 0.127f * escalaCabeza, quien.colorPelo)
        Pelo.SOMBRERO -> peloDetras += Bola(h(0f, 0f, -0.018f), 0.127f * escalaCabeza, color(0x2A211C))
    }
    val craneo = listOf(
        Union(
            listOf(
                Bola(h(0f, 0f, 0f), r * escalaCabeza, quien.piel),
                Capsula(h(0f, -0.03f, 0.012f), h(0f, -0.068f, 0.022f), 0.104f * escalaCabeza, 0.088f * escalaCabeza, quien.piel),
            ),
            h(0f, -0.02f, 0f), h(0f, -0.02f, 0f), 0.145f * escalaCabeza, quien.piel,
        ),
    )
    val orejas = listOf(-1f, 1f).map { s -> Bola(h(s * 0.124f, -0.008f, -0.005f), 0.024f * escalaCabeza, mezcla(quien.piel, NEGRO, 0.08f)) }
    val sombrero = if (quien.pelo != Pelo.SOMBRERO) emptyList() else listOf(
        Cara((0 until 20).map { i -> val a = i * 2 * PI.toFloat() / 20; h(sin(a) * 0.2f, 0.068f, cos(a) * 0.21f) }, mezcla(quien.colorPelo, NEGRO, 0.2f)),
        Capsula(h(0f, 0.135f, -0.005f), h(0f, 0.165f, -0.005f), 0.115f * escalaCabeza, 0.1f * escalaCabeza, quien.colorPelo),
    )
    if (haciaCamara > -0.15f) {
        // La melena cae por detrás del cuello.
        cabeza += peloDetras; cabeza += garganta; cabeza += orejas; cabeza += craneo
        val fuente = luz.desde.unidad()
        val directa = { u: Float, w: Float -> suave(((hLado * u + hArriba * w + hFrente * 0.115f).unidad()) punto fuente, -0.15f, 0.4f) }
        if (detalle) cabeza += rasgos(::h, r, quien, gesto, total, haciaCamara, directa)
        cabeza += if (camara.pos.y > c.y + 0.1f) sombrero else sombrero.reversed()
    } else {
        cabeza += orejas; cabeza += craneo; cabeza += peloDetras; cabeza += sombrero
    }
    // Las piernas asoman por debajo del abrigo: el tronco se ordena por su punto más cercano a la cámara.
    val cuerpo = p.sortedByDescending { q -> camara.aCamara(q.centro).z - if (q is Union) 0.1f * k else 0f }
    // Desde arriba la cabeza tapa el cuerpo; desde abajo, al revés no llega a notarse: siempre va delante.
    poner(m(v(0, 0.9, 0)), cuerpo + cabeza, ordenar = false)
}

private fun rasgos(h: (Float, Float, Float) -> V3, r: Float, quien: Actor, g: Gesto, t: Float, hacia: Float, luz: (Float, Float) -> Float): List<Pieza3> {
    if (hacia < 0.05f) return emptyList()
    val oscuro = color(0x1C1416)
    val salida = ArrayList<Pieza3>()
    fun sup(u: Float, w: Float, extra: Float = 0.002f): V3 = h(u, w, sqrt(max(0.0001f, r * r - u * u - w * w)) + extra)
    fun ovalo(cu: Float, cw: Float, ru: Float, rw: Float, c: Int, extra: Float, n: Int = 14) {
        salida += Cara((0 until n).map { i -> val a = i * 2 * PI.toFloat() / n; sup(cu + ru * cos(a), cw + rw * sin(a), extra) }, c, directa = luz(cu, cw))
    }
    val abre = (g.ojos * parpadeo(t, quien.abrigo and 3)).coerceIn(0.08f, 1.4f)
    for (s in listOf(-1f, 1f)) {
        val u = s * 0.045f
        val w = 0.008f
        ovalo(u, w, 0.0215f, 0.0135f * abre, color(0xF4EFE8), 0.002f)
        if (abre > 0.3f) {
            val i = u + g.iris * 0.009f
            ovalo(i, w, 0.0112f, 0.0112f * abre.coerceAtMost(1f), color(0x5A3A22), 0.0035f, 12)
            ovalo(i, w, 0.0062f, 0.0062f * abre.coerceAtMost(1f), color(0x0B0808), 0.0045f, 10)
            salida += Bola(sup(i + 0.004f, w + 0.004f, 0.006f), 0.0022f, BLANCO, emite = luz(u, w) > 0.4f)
        }
        salida += Trazo((0..6).map { val a = PI.toFloat() * it / 6; sup(u + 0.0225f * cos(a), w + 0.0145f * abre * sin(a), 0.004f) }, oscuro, 0.0042f, luz(u, w))
        val interior = 0.042f + 0.0f - g.cejas * 0.012f
        val exterior = 0.042f + g.cejas * 0.008f
        salida += Trazo(listOf(sup(s * 0.02f, interior), sup(s * 0.045f, 0.046f), sup(s * 0.068f, exterior - 0.004f)), mezcla(quien.colorPelo, oscuro, 0.4f), 0.0085f, luz(s * 0.045f, 0.046f))
        if (g.lagrima) salida += Capsula(sup(u + s * 0.004f, -0.012f), sup(u + s * 0.006f, -0.034f - 0.02f * (t * 0.5f % 1f)), 0.003f, 0.005f, color(0xCFE6FF), emite = true)
    }
    salida += Capsula(h(0f, 0.004f, r), h(0f, -0.024f, r + 0.013f), 0.008f, 0.0145f, mezcla(quien.piel, color(0xB0604A), 0.12f))
    val yb = -0.062f
    fun boca(u: Float) = sup(u, yb + g.boca * 0.013f * ((u / 0.034f) * (u / 0.034f)) - g.boca * 0.004f, 0.012f)
    if (g.abierta > 0.06f) {
        salida += Cara((0 until 14).map { i -> val a = i * 2 * PI.toFloat() / 14; sup(0.026f * cos(a), yb + 0.024f * g.abierta * sin(a) + 0.002f, 0.0125f) }, color(0x4A1E22), directa = luz(0f, yb))
    }
    salida += Trazo((-4..4).map { boca(it * 0.0085f) }, mezcla(quien.piel, color(0x7A2A2E), 0.65f), 0.0058f, luz(0f, yb))
    return salida
}
