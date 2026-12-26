package com.duisternis.fueradecampo.visual

import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.sin

private val VERDE_CROMA = color(0x1FB24A)
private val FONDO = color(0x0D0D0F)

/** Criatura digital: [modo] 0 malla, 1 volumen gris, 2 acabada. */
private fun Escena.criatura(x: Float, z: Float, t: Float, modo: Int, k: Float = 1f, brazoD: V3? = null, brazoI: V3? = null) {
    val piel = if (modo == 2) color(0x3F8F7E) else color(0x9A9CA5); val claro = if (modo == 2) color(0xB9DE9A) else color(0xB4B6BE); val b = 0.03f * onda(t, 1.6f)
    fun q(a: Number, y: Number, c: Number) = v(x + a.toFloat() * k, y.toFloat() * k, z + c.toFloat() * k)
    val md = brazoD ?: v(-0.62, 1.15 + b, -0.25); val mi = brazoI ?: v(0.62, 1.15 - b, -0.25)
    val huesos = listOf(
        Capsula(q(-0.24, 0.1, 0), q(-0.22, 0.6, 0.05), 0.15f * k, 0.19f * k, piel), Capsula(q(0.24, 0.1, 0), q(0.22, 0.6, 0.05), 0.15f * k, 0.19f * k, piel),
        Capsula(q(0, 0.75, 0.05), q(0, 1.35 + b, 0), 0.36f * k, 0.3f * k, piel), Capsula(q(0, 0.75, -0.12), q(0, 1.2 + b, -0.12), 0.25f * k, 0.18f * k, claro),
        Capsula(q(-0.32, 1.42 + b, 0), q(md.x, md.y, md.z), 0.12f * k, 0.09f * k, piel), Capsula(q(0.32, 1.42 + b, 0), q(mi.x, mi.y, mi.z), 0.12f * k, 0.09f * k, piel),
        Capsula(q(0, 1.75 + b, -0.02), q(0, 1.68 + b, -0.2), 0.27f * k, 0.22f * k, piel),
        Capsula(q(-0.16, 1.98 + b, 0), q(-0.32, 2.3 + b, 0.05), 0.06f * k, 0.015f * k, claro), Capsula(q(0.16, 1.98 + b, 0), q(0.32, 2.3 + b, 0.05), 0.06f * k, 0.015f * k, claro),
    )
    if (modo == 0) {
        val hilo = color(0x6FE0C8); val p = ArrayList<Pieza3>()
        huesos.forEach { h ->
            val eje = (h.b - h.a).unidad(); val u = (eje cruz (if (abs(eje.y) > 0.9f) V3(1f, 0f, 0f) else V3(0f, 1f, 0f))).unidad(); val w = eje cruz u
            fun aro(f: Float) = (0..12).map { val a = it * Math.PI.toFloat() / 6; val r = entre(h.ra, h.rb, f.coerceIn(0f, 1f)); entre(h.a, h.b, f) + u * (cos(a) * r) + w * (sin(a) * r) }
            for (i in 0..4) p += Trazo(aro(i / 4f), hilo, 0.008f); for (i in 0..11 step 2) p += Trazo((0..4).map { f -> aro(f / 4f)[i] }, hilo, 0.006f)
        }
        poner(v(x, 1, z), p, sombra = false)
    } else {
        poner(v(x, 1, z), huesos); val cara = listOf(-1, 1).flatMap { s -> listOf(Bola(q(s * 0.13, 1.78 + b, -0.25), 0.075f * k, if (modo == 2) color(0xF6F1D8) else color(0xC9CBD2)), Bola(q(s * 0.13, 1.78 + b, -0.315), 0.034f * k, if (modo == 2) color(0x201A14) else color(0x77797F))) }
        poner(q(0, 1.7, -0.5), cara + Trazo((-4..4).map { q(it * 0.04, 1.57 + b + 0.002 * it * it, -0.41) }, if (modo == 2) color(0x1E4A40) else color(0x66686F), 0.022f * k), ordenar = false, sombra = false)
    }
}

private fun Escena.camaraRodaje(x: Float, z: Float, giro: Float = 0f, alto: Float = 1.3f) {
    val c = color(0x1B1C21); val g = rad(giro); fun q(a: Double, y: Double, d: Double) = v(x + a * cos(g) + d * sin(g), y, z - a * sin(g) + d * cos(g))
    poner(v(x, 1, z), listOf(-0.4 to 0.25, 0.4 to 0.25, 0.0 to -0.45).map { (a, d) -> Capsula(q(a, 0.0, d), q(0.0, alto - 0.15, 0.0), 0.022f, 0.03f, color(0x3A3C44)) } + carasCaja(q(0.0, alto - 0.12, 0.0), 0.24f, 0.28f, 0.46f, c, giro = -giro) + listOf(Capsula(q(0.0, alto + 0.02, 0.24), q(0.0, alto + 0.02, 0.44), 0.075f, 0.1f, color(0x2A2C33)), Bola(q(0.0, alto + 0.24, -0.1), 0.1f, c), Bola(q(0.0, alto + 0.24, 0.14), 0.1f, c)), ordenar = false)
}

internal val laminasContemporaneo = listOf(
    lamina("efectos-visuales", "Rodado, añadido, terminado. Fíjate en la mirada de Leo: el efecto se sostiene porque él miraba al sitio justo.", "efectos-practicos cine-de-pantalla metraje-encontrado", 7.2f) {
        fun Escena.base(k: Float) { encuadra(0.25f, 1.35f, 2.8f, 30f); if (k > 0) calle() else { cieloAbajo = color(0x7F858E); cieloArriba = color(0x666C75); suelo(color(0x6B6E75)); for (i in 0..5) { val x = -2.2f + i * 0.95f; fondo(Trazo(listOf(v(x - 0.06, 1.6 + 0.5 * (i % 2), 3), v(x + 0.06, 1.6 + 0.5 * (i % 2), 3)), color(0xE8E8EC), 0.02f), Trazo(listOf(v(x, 1.54 + 0.5 * (i % 2), 3), v(x, 1.66 + 0.5 * (i % 2), 3)), color(0xE8E8EC), 0.02f)) } }; actor(LEO, -1.0f, 0f, 65f, Pose(cabeceo = -18f, inclina = -5f), Gesto.miedo) }
        toma(2.4f, "Lo que se rodó") { base(0f); poner(Bola(v(0.95, 2.0, 0.4), 0.08f, color(0xE07A3F))); poner(Capsula(v(0.95, 0, 0.4), v(0.95, 1.92, 0.4), 0.02f, 0.015f, color(0x44464E))) }
        toma(2.4f, "Lo que se añade") { t -> base(0f); criatura(0.95f, 0.5f, t, if (t < 1.2f) 0 else 1, 1.15f) }
        toma(3.2f, "Lo que se ve") { t -> base(1f); farola(-2.1f, 3f); criatura(0.95f, 0.5f, t, 2, 1.15f) }
    },
    lamina("cgi", "Malla, volumen, piel, escena: nada de esto estuvo ante una cámara. Se modela, se anima y se ilumina en un ordenador.", "efectos-practicos croma dron", 0.9f) {
        fun Escena.vista(t: Float) { encuadra(0f, 1.2f, 2.8f, 36f, lado = -30f + 12f * t) }
        toma(2f, "1 · Malla") { t -> vista(t); cieloAbajo = color(0x15171D); cieloArriba = color(0x0F1014); suelo(color(0x15171D), 8f, color(0x2C3038)); criatura(0f, 0f, t, 0) }
        toma(2f, "2 · Volumen y luz") { t -> vista(t + 2); cieloAbajo = color(0x2C2E36); cieloArriba = color(0x1C1D23); suelo(color(0x34363F), 8f, color(0x44464F)); criatura(0f, 0f, t, 1) }
        toma(2.6f, "3 · Color y escena") { t -> encuadra(0f, 1.2f, 2.8f, 36f, lado = 12f + 5 * t); campo(); criatura(0f, 0f, t, 2) }
    },
    lamina("efectos-practicos", "La ciudad es una maqueta y la lluvia sale de una regadera. Ocurre de verdad ante la cámara, y la luz lo sabe.", "cgi croma imagen-generativa", 1.6f) {
        fun Escena.maqueta(t: Float) { suelo(color(0x3A4150)); val r = java.util.Random(4); for (i in -3..3) for (j in 0..2) if (i != 0) { val h = 0.35f + r.nextFloat() * 0.6f; caja(v(i * 0.36, 0.7, 0.2 + j * 0.34), 0.27f, h, 0.26f, color(listOf(0x59607A, 0x6E6478, 0x4F5B70)[r.nextInt(3)].toLong())); for (n in 0..2) poner(v(i * 0.36, 0.7 + h * 0.3 * (n + 0.5), 0.05 + j * 0.34), listOf(Cara(listOf(v(i * 0.36 - 0.08, 0.72 + h * 0.3 * n, 0.065 + j * 0.34), v(i * 0.36 + 0.08, 0.72 + h * 0.3 * n, 0.065 + j * 0.34), v(i * 0.36 + 0.08, 0.72 + h * 0.3 * n + 0.07, 0.065 + j * 0.34), v(i * 0.36 - 0.08, 0.72 + h * 0.3 * n + 0.07, 0.065 + j * 0.34)), color(0xF2C46B), emite = true)), sombra = false) } }
        toma(3f, "En la pantalla") { t -> camara = Camara(v(0, 0.78, -1.1), v(0, 1.0, 1), 26f); cieloArriba = color(0x141A30); cieloAbajo = color(0x46395A); maqueta(t); caja(v(0, 0.66, 0.5), 3.4f, 0.04f, 1.8f, color(0x2B2F3B)); repeat(50) { i -> val x = (i * 0.618f) % 1f; val y = ((i * 0.37f + t * 1.9f) % 1.1f) - 0.1f; linea(x, y, x, y + 0.08f, conAlfa(BLANCO, 0.4f), 0.004f) } }
        toma(3.6f, "En el plató") { t -> camara = Camara(v(-1.5, 1.9, -3.7), v(0.25, 1.2, 0.4), 34f); cieloAbajo = color(0x3A3E49); cieloArriba = color(0x24262D); luz = Luz(v(-1, 2, -3), 0.85f, 0.45f); suelo(color(0x34363E)); mesa(0f, 0.5f, 3f, 1.7f, 0.7f, color(0x3E424E)); maqueta(t); camaraRodaje(-0.45f, -1.3f); actor(ELENA, 1.35f, 0.9f, -60f, Pose(manoI = v(0.3, 1.55, 0.6), manoD = v(-0.1, 1.5, 0.6)), Gesto.alegre); poner(v(0.75, 1.75, 0.6), listOf(Capsula(v(0.85, 1.72, 0.65), v(0.75, 1.72, 0.62), 0.12f, 0.12f, color(0x4F86A8)), Capsula(v(0.7, 1.75, 0.6), v(0.42, 1.88, 0.55), 0.025f, 0.05f, color(0x4F86A8))) + (0..9).map { i -> val k = (t * 1.6f + i * 0.1f) % 1f; Trazo(listOf(v(0.4 - i * 0.035, 1.84 - k * 0.75, 0.5), v(0.4 - i * 0.035, 1.77 - k * 0.75, 0.5)), color(0xBFE0F2), 0.008f) }) }
    },
    lamina("croma", "El verde desaparece y entra otro mundo. Mira el borde del pelo y la dirección de la luz: ahí se nota si encaja.", "efectos-practicos dron cine-de-pantalla", 1f) {
        toma(6.5f) { t ->
            val k = suave(t, 2f, 4.4f); encuadra(0f, 1.3f, 1.7f, 38f); desierto(); sobreVerde(k); actor(ANA, 0f, 0f, 15f, Pose(giroCabeza = 12f * onda(t, 4f)))
            if (k in 0.01f..0.99f) linea(k, 0f, k, 1f, BLANCO, 0.006f)
        }
    },
    lamina("produccion-virtual", "El desierto es un muro de pantallas que se mueve con la cámara. A diferencia del croma, ilumina de verdad a quien actúa.", "efectos-practicos metraje-encontrado cine-con-movil", 2.5f) {
        toma(7f) { t -> val a = 14f * onda(t, 7f); encuadra(0f, 1.6f, 4.2f, 30f, lado = a); luz = Luz(v(0.5, 1.2, 2), 0.35f, 0.42f, contra = 0.7f, ambiente = color(0xFFE6BE)); cieloAbajo = color(0x121318); cieloArriba = color(0x0B0B0E); suelo(color(0x1E2026))
            val n = 9; val d = a / 40f
            for (i in 0 until n) { val g = rad(-64f + 128f * i / n); val h = rad(-64f + 128f * (i + 1) / n)
                fun p(b: Float, y: Float) = v(3.4 * sin(b), y, 0.2 + 3.4 * cos(b))
                fun tira(y1: Float, y2: Float, c: Int) = fondo(Cara(listOf(p(g, y1), p(h, y1), p(h, y2), p(g, y2)), c, emite = true))
                for (s in 0..5) tira(1.35f + s * 0.42f, 1.77f + s * 0.42f, mezcla(color(0xF2DDB4), color(0x4E86B5), s / 5f)); val alt = 0.25f * sin((i + d * 3) * 1.3f) + 0.15f; tira(0.1f, 1.35f, color(0xD9A860)); fondo(Cara(listOf(p(g, 1.3f), p(h, 1.3f), p(h, 1.35f + max(0f, 0.25f * sin((i + 1 + d * 3) * 1.3f) + 0.15f)), p(g, 1.35f + max(0f, alt))), color(0xB98A4C), emite = true)); fondo(Trazo(listOf(p(g, 0.1f), p(g, 3.87f)), conAlfa(NEGRO, 0.35f), 0.015f)) }
            fondo(Cara((0 until 30).map { val b = it * Math.PI / 15; v(1.7 * cos(b), 0.01, 0.9 + 1.4 * sin(b)) }, color(0xC79A5C)))
            actor(ANA, 0.1f, 0.9f, 20f, detalle = false); camaraRodaje(-1.2f, -1.2f, 25f); actor(extra(color(0x3A3D47)), -1.6f, -1.6f, 150f, Pose(manoI = v(0.2, 1.3, 0.35)), detalle = false) }
    },
    lamina("captura-de-interpretacion", "Leo mueve un brazo y la criatura lo mueve también. Los puntos registran el gesto; la emoción sigue siendo suya.", "croma dron alta-frecuencia", 1.6f) {
        toma(6.5f) { t ->
            val a = onda(t, 2.2f); val md = v(-0.5 - 0.1 * a, 1.35 + 0.35 * a, 0.12); val mi = v(0.5 - 0.1 * a, 1.35 - 0.35 * a, 0.12); encuadra(0f, 1.15f, 2.6f, 34f); cieloAbajo = color(0x2A2D37); cieloArriba = color(0x191B22); suelo(color(0x2A2D37), 8f, color(0x3D414D)); val x = -0.95f
            actor(LEO.copia(abrigo = color(0x2A2D36), pantalon = color(0x2A2D36)), x, 0f, 0f, Pose(manoD = md, manoI = mi), Gesto(boca = 0.8f * a, cejas = -0.5f * a)); val k = LEO.altura / 1.7f
            listOf(md, mi, v(-0.2, 1.36, 0.1), v(0.2, 1.36, 0.1), v(0, 1.18, 0.13), v(-0.09, 0.9, 0.12), v(0.09, 0.9, 0.12), v(-0.1, 0.5, 0.1), v(0.1, 0.5, 0.1), v(-0.1, 0.12, 0.1), v(0.1, 0.12, 0.1)).forEach { p -> poner(v(x, 1, -0.3), listOf(Bola(v(x + p.x * k, p.y * k, -(p.z + 0.03) * k), 0.026f, BLANCO, true)), sombra = false) }
            criatura(0.95f, 0f, t, 2, 0.98f, brazoD = v(-0.6 - 0.12 * a, 1.4 + 0.42 * a, -0.2), brazoI = v(0.6 - 0.12 * a, 1.4 - 0.42 * a, -0.2)); flecha(0.45f, 0.5f, 0.54f, 0.5f)
        }
    },
    lamina("rejuvenecimiento-digital", "Las arrugas se borran y las canas se oscurecen. Pero mira el cuerpo y el gesto: la edad también vive ahí.", "efectos-practicos croma video-vertical", 1f) {
        toma(7f) { t -> val k = suave(t, 1.8f, 4.6f); encuadra(0f, 1.66f, 0.6f, 65f); salon(); actor(LEO.copia(colorPelo = mezcla(color(0xD5D6DA), color(0x17120F), k), piel = mezcla(color(0x9E6C49), LEO.piel, k)), 0f, 0f, 0f, Pose(cabeceo = 4f), Gesto(boca = 0.15f)); val c = conAlfa(color(0x5A3522), 0.75f * (1 - k)); val y = 1.665f; val z = -0.03f
            fun surco(vararg p: Triple<Double, Double, Double>) = Trazo(p.map { (a, b, d) -> v(a, y + b, z - d) }, c, 0.0035f)
            if (k < 0.98f) poner(v(0, y, -0.4), listOf(surco(Triple(-0.05, 0.072, 0.115), Triple(0.0, 0.077, 0.122), Triple(0.05, 0.072, 0.115)), surco(Triple(-0.045, 0.088, 0.107), Triple(0.0, 0.093, 0.113), Triple(0.045, 0.088, 0.107)), surco(Triple(-0.03, -0.022, 0.135), Triple(-0.044, -0.05, 0.13), Triple(-0.046, -0.068, 0.122)), surco(Triple(0.03, -0.022, 0.135), Triple(0.044, -0.05, 0.13), Triple(0.046, -0.068, 0.122)), surco(Triple(-0.066, -0.012, 0.118), Triple(-0.045, -0.018, 0.128), Triple(-0.028, -0.012, 0.132)), surco(Triple(0.066, -0.012, 0.118), Triple(0.045, -0.018, 0.128), Triple(0.028, -0.012, 0.132))), ordenar = false, sombra = false)
            recuadro(0f, 0.86f, 1f, 0.14f, conAlfa(FONDO, 0.82f), relleno = true); linea(0.3f, 0.93f, 0.7f, 0.93f, conAlfa(BLANCO, 0.4f)); disco(0.3f + 0.4f * k, 0.93f, 0.026f, ORO); texto(0.2f, 0.93f, "68 años", cuerpo = 0.055f); texto(0.8f, 0.93f, "35 años", cuerpo = 0.055f) }
    },
    lamina("valle-inquietante", "El robot de juguete nos cae bien; la persona, también. Entre ambos, la casi persona nos incomoda y cuesta decir por qué.", momento = 3f) {
        toma(8f) { t -> val i = (t / 2.6f).toInt().coerceIn(0, 2); encuadra(0f, 1.26f, 1.5f, 46f); cieloAbajo = color(0x3E4350); cieloArriba = color(0x2A2D37); suelo(color(0x343843))
            val m = color(0xD7DAE2); poner(v(-0.8, 1.45, 0), carasCaja(v(-0.8, 1.0, 0), 0.36f, 0.32f, 0.26f, color(0xE07A3F)) + carasCaja(v(-0.8, 1.36, 0), 0.32f, 0.26f, 0.24f, m) + listOf(Bola(v(-0.87, 1.5, -0.13), 0.035f, color(0x2FD0D8), true), Bola(v(-0.73, 1.5, -0.13), 0.035f, color(0x2FD0D8), true), Trazo(listOf(v(-0.87, 1.42, -0.13), v(-0.8, 1.405, -0.13), v(-0.73, 1.42, -0.13)), color(0x3A3C44), 0.015f), Capsula(v(-0.8, 1.62, 0), v(-0.8, 1.72, 0), 0.01f, 0.01f, m), Bola(v(-0.8, 1.74, 0), 0.03f, color(0xE07A3F))), ordenar = false)
            actor(ANA.copia(piel = color(0xD9CFC9), abrigo = color(0x8E93A0), colorPelo = color(0x3A3530)), 0f, 0f, 0f, Poses.quieta, Gesto(boca = 0.9f, ojos = 1.38f)); actor(ANA, 0.8f, 0f, 0f, Pose(giroCabeza = 10f * onda(t, 3f)), Gesto(boca = 0.5f))
            recuadro(0f, 0.68f, 1f, 0.32f, conAlfa(FONDO, 0.9f), relleno = true); curva(listOf(0.35f, 0.62f, 0f, 1f), listOf(0.3f, 0.66f, 1f)[i] * suave(t % 2.6f, 0f, 1f).coerceAtLeast(if (i == 0) 0f else 0.55f), y = 0.74f, h = 0.2f); texto(0.12f, 0.73f, "Agrado", conAlfa(BLANCO, 0.7f), 0.05f); texto(0.66f, 0.96f, "el valle", color(0xE07A5F), 0.055f) }
    },
    lamina("intermedio-digital", "El negativo pasa por el escáner y se vuelve datos. A partir de ahí se etalona, se limpia y se termina en el ordenador.", momento = 3.2f) {
        toma(7f) { t -> val k = suave(t, 1f, 5.4f); encuadra(0f, 1.3f, 1.8f, 38f); calle(false); actor(ELENA, 0f, 0f, 15f); sobreCrudo(k); linea(0.13f + 0.74f * k, 0f, 0.13f + 0.74f * k, 1f, color(0x8FF0E0), 0.012f)
            recuadro(0f, 0f, 0.13f, 1f, color(0x17120E), relleno = true); recuadro(0.87f, 0f, 0.13f, 1f, color(0x17120E), relleno = true); for (i in 0..5) for (x in listOf(0.045f, 0.915f)) recuadro(x, ((i * 0.18f + t * 0.03f) % 1.08f) - 0.06f, 0.04f, 0.09f, color(0xD8CDB8), relleno = true) }
    },
    lamina("costura-digital", "Cuando la columna tapa el cuadro, cambia la toma. El corte existe, pero está escondido en ese negro.", "salto-de-corte fundido-a-negro croma", 3.05f) {
        toma(6.5f) { t -> val x = -2.6f + t * 0.8f; val dos = x > 0f; camara = Camara(v(x, 1.45, -2.2), v(x + 0.35f, 1.3, 1), 30f); if (dos) { luz = Luz(v(2, 1.4, -1), 0.75f, 0.24f, color = color(0xFFD09A)) }
            habitacion(if (dos) color(0x8C6A5E) else color(0x66748C), ventana = if (dos) color(0x2B4878) else color(0xAFD0EA), ancho = 11f, cuadro = !dos); actor(ANA, x + 0.75f, 0.4f, 90f, Poses.andar(t)); if (dos) lampara(2.6f, 1.6f)
            caja(v(0.02, 0, -1.55), 0.62f, 3.4f, 0.3f, color(0x0B0B0D), sombra = false); texto(0.86f, 0.1f, if (dos) "toma 2" else "toma 1", if (dos) ORO else color(0x8FC1E8), 0.07f) }
    },
    lamina("camara-virtual", "El tiempo se congela y el punto de vista sigue volando. Ninguna cámara con peso podría hacer este recorrido.", "plano-fijo camara-en-mano cine-con-movil", 2f) {
        toma(7f) { t -> val a = -50f + 200f * suave(t, 0.8f, 6f); encuadra(0f, 1.45f, 2.7f, 24f, lado = a, eleva = 12f * onda(t, 7f)); calle(); actor(ANA, 0f, 0f, 60f, Pose(cadera = v(0, 1.15, 0), pieD = v(-0.1, 0.75, -0.55), pieI = v(0.1, 0.9, 0.55), manoD = v(-0.4, 1.6, 0.3), manoI = v(0.4, 1.4, -0.3), inclina = 18f), Gesto.enfado, suelo = 0.3f)
            repeat(16) { i -> val b = i * 2.4; val r = 0.7 + 0.09 * (i % 7); poner(Bola(v(r * cos(b), 0.5 + 0.11 * i, r * sin(b)), 0.022f + 0.008f * (i % 3), color(0xCFE6F5))) } }
    },
    lamina("dron", "Altura, deslizamiento y nadie al mando a la vista. Pregunta siempre qué aporta la vista de pájaro además de ser bonita.", "camara-en-mano plano-subjetivo cine-de-pantalla", 2.5f) {
        toma(7f) { t -> val z = -14f + t * 2.2f; camara = Camara(v(1.5 * onda(t, 14f), 13, z), v(0, 0, z + 15), 26f); campo(sol = false, arboles = false); luz = Luz(v(-3, 2.6, -1)); val r = java.util.Random(11)
            fondo(Cara(listOf(v(-1.3, 0.01, -20), v(1.3, 0.01, -20), v(1.8, 0.01, 60), v(-0.8, 0.01, 60)), color(0xB9B2A2))); repeat(34) { val x = (r.nextFloat() * 34 - 17).let { a -> if (abs(a) < 3) a + 6 else a }; arbol(x, r.nextFloat() * 44 - 6, 3f + r.nextFloat() * 2) }
            for ((x, zz, c) in listOf(Triple(-4.2f, 6f, 0xC98B6B), Triple(4.6f, 12f, 0xD9C7A2), Triple(-5f, 19f, 0xB7A08C))) { caja(v(x, 0, zz), 3f, 2f, 2.6f, color(c.toLong())); poner(v(x, 3, zz), listOf(Cara(listOf(v(x - 1.6, 2, zz - 1.4), v(x + 1.6, 2, zz - 1.4), v(x + 1.6, 3, zz), v(x - 1.6, 3, zz)), color(0x9A4B3A)), Cara(listOf(v(x - 1.6, 2, zz + 1.4), v(x + 1.6, 2, zz + 1.4), v(x + 1.6, 3, zz), v(x - 1.6, 3, zz)), color(0x7E3B2E))), ordenar = true) }; coche(0.1f, -2f + t * 2.4f + 6f) }
    },
    lamina("cine-de-pantalla", "Toda la historia cabe en este escritorio. El suspense está en tres puntos que parpadean y en un mensaje que se borra.", "metraje-encontrado dron tableau", 4.2f) {
        toma(8f) { t -> camara = Camara(v(0.25, 1.52, -1.9), v(0.25, 1.46, 0), 48f); salon(true, false); actor(ELENA, 0f, 0f, 5f, Pose(cabeceo = 5f), if (t > 5f) Gesto.miedo else Gesto.neutro)
            val g = color(0x23252D); recuadro(0f, 0f, 1f, 0.12f, g, relleno = true); recuadro(0.6f, 0f, 0.4f, 1f, g, relleno = true); recuadro(0f, 0.9f, 1f, 0.1f, g, relleno = true); recuadro(0f, 0f, 0.05f, 1f, g, relleno = true); listOf(0xE0605A, 0xE5B84A, 0x64B96A).forEachIndexed { i, c -> disco(0.075f + i * 0.025f, 0.06f, 0.016f, color(c.toLong())) }; texto(0.32f, 0.06f, "Videollamada · 00:0${t.toInt()}", color(0xC8C8D0), 0.048f)
            recuadro(0.62f, 0.12f, 0.36f, 0.78f, color(0x15161B), relleno = true); fun globo(y: Float, s: String, mia: Boolean, w: Float) { recuadro(if (mia) 0.965f - w else 0.635f, y, w, 0.115f, if (mia) ORO else color(0x34363F), relleno = true); texto((if (mia) 0.965f - w else 0.635f) + w / 2, y + 0.057f, s, if (mia) FONDO else BLANCO, 0.052f) }
            globo(0.17f, "¿Llegaste bien?", true, 0.23f); if (t > 1.2f) globo(0.32f, "Sí, en casa", false, 0.18f); if (t > 2.6f) globo(0.47f, "Entonces…", true, 0.16f); if (t > 3.8f) globo(0.62f, "¿quién está detrás?", true, 0.29f); if (t in 5f..7.4f) { recuadro(0.635f, 0.77f, 0.1f, 0.09f, color(0x34363F), relleno = true); for (i in 0..2) disco(0.66f + i * 0.025f, 0.815f, 0.012f, conAlfa(BLANCO, if (((t * 3).toInt() % 3) == i) 1f else 0.4f)) }
            if (t > 3.2f) sobreIntruso(t); flecha(0.56f + 0.02f * onda(t, 3f), 0.8f, 0.55f + 0.02f * onda(t, 3f), 0.76f, BLANCO, 0.01f) }
    },
    lamina("metraje-encontrado", "Fecha en pantalla, foco nervioso, alguien que respira tras la cámara. Finge que no hay película, solo una cinta.", "tableau dron clave-alta", 1.8f) {
        toma(6.5f) { t -> val z = -1f + t * 0.5f; camara = Camara(v(0.12 * temblor(t, 2f), 1.5 + 0.06 * temblor(t, 5f), z - 2.2f), v(0.3 * temblor(t * 0.6f, 9f), 1.25 + 0.12 * temblor(t * 0.8f, 3f), z + 1), 26f, giro = 3f * temblor(t * 0.7f, 1f)); luz = Luz(v(0, 0.4, -3), 1f, 0.3f, dureza = 0.6f, sombra = 0f); pixeles = 170; grado = Grado(0.1f, 1.9f, 1.05f, color(0xB7F2B4), grano = 0.35f, vineta = 0.5f); campo(sol = false, arboles = false); cieloArriba = color(0x0A0F0C); cieloAbajo = color(0x1E2A22); colorNiebla = color(0x101813); niebla = 0.13f; for (i in 0..9) arbol(-4f + (i * 2.9f) % 8, 1.5f + i * 0.9f, 4.4f, seco = true); if (t > 2.6f && t < 4.4f) actor(extra(color(0xB9BDB6), 1.9f), 0.6f, z + 3.4f, 0f, Pose(cabeceo = 20f), detalle = false)
            disco(0.06f, 0.1f, 0.022f, if (t % 1f < 0.6f) color(0xE5383B) else 0); texto(0.13f, 0.1f, "REC", cuerpo = 0.065f); texto(0.17f, 0.91f, "14 OCT 02:%02d".format(17 + t.toInt()), cuerpo = 0.06f) }
    },
    lamina("cine-hibrido", "Marta repara redes desde hace cincuenta años y aquí se interpreta a sí misma. La claqueta delata que también esto se prepara.", momento = 5f) {
        toma(3.2f, "Parece un documental") { t -> encuadra(0.25f, 1.35f, 1.4f, 42f); campo(sol = false, arboles = false); fondo(Cara(listOf(v(-60, 0.02, 9), v(60, 0.02, 9), v(60, 0.02, 60), v(-60, 0.02, 60)), color(0x5C8CA3))); actor(MARTA, -0.1f, 0f, 20f, Pose(manoD = v(-0.12, 1.02 + 0.04 * onda(t, 1f), 0.34), manoI = v(0.14, 1.04 - 0.04 * onda(t, 1f), 0.34), cabeceo = 14f)); poner(v(0, 0.9, -0.4), (0..6).map { i -> Trazo(listOf(v(-0.3 + i * 0.1, 1.02, -0.36), v(-0.36 + i * 0.12, 0.5, -0.4)), color(0xD8CDB0), 0.007f) } + (0..4).map { i -> Trazo(listOf(v(-0.34, 0.95 - i * 0.1, -0.38), v(0.34, 0.95 - i * 0.1, -0.38)), color(0xD8CDB0), 0.007f) }); recuadro(0.04f, 0.78f, 0.4f, 0.16f, conAlfa(FONDO, 0.8f), relleno = true); recuadro(0.04f, 0.78f, 0.008f, 0.16f, ORO, relleno = true); texto(0.065f, 0.83f, "Marta", centro = false, cuerpo = 0.065f); texto(0.065f, 0.9f, "Redera", color(0xC8C8D0), 0.05f, centro = false) }
        toma(3.4f, "Y es también una escena") { t -> encuadra(0f, 1.2f, 2.3f, 34f); campo(sol = false, arboles = false); fondo(Cara(listOf(v(-60, 0.02, 9), v(60, 0.02, 9), v(60, 0.02, 60), v(-60, 0.02, 60)), color(0x5C8CA3))); actor(MARTA, -0.5f, 0.6f, 20f, gesto = Gesto.alegre); camaraRodaje(0.95f, -0.3f, -35f); actor(LEO, 0.25f, 0.2f, 180f, Pose(manoI = v(0.12, 1.35, 0.4), manoD = v(-0.12, 1.35, 0.4)), detalle = false); val k = if (t > 1.6f) 0f else 0.12f; poner(v(-0.05, 1.45, 0.65), listOf(Cara(listOf(v(-0.2, 1.28, 0.62), v(0.12, 1.28, 0.62), v(0.12, 1.5, 0.62), v(-0.2, 1.5, 0.62)), color(0x1C1D22), borde = BLANCO), Cara(listOf(v(-0.2, 1.51, 0.61), v(0.12, 1.51 + k, 0.61), v(0.12, 1.56 + k, 0.61), v(-0.2, 1.56, 0.61)), BLANCO)), ordenar = false) }
    },
    lamina("cine-con-movil", "El teléfono es la cámara principal. Cabe donde no cabe un equipo, y eso cambia qué escenas se pueden rodar.", "produccion-virtual grua croma", 2f) {
        toma(6.5f) { t -> camara = Camara(v(0.55, 1.62, -2.1), v(0.1, 1.38, 0), 34f, foco = 2f); calle(); farola(-2.1f, 4f); val x = 0.12f * onda(t, 5f); actor(ANA, -0.35f, 1.2f, 25f, Poses.andar(t, 0.8f)); val c = v(0.42 + x, 1.5, -0.95)
            poner(c, listOf(Capsula(c + v(0.02, -0.55, 0.02), c + v(0, -0.16, 0), 0.028f, 0.022f, color(0x2A2C33)), Bola(c + v(0, -0.14, 0), 0.04f, color(0x3A3C44)), Capsula(c + v(0.3, -0.75, -0.2), c + v(0.05, -0.42, -0.02), 0.06f, 0.045f, LEO.abrigo), Bola(c + v(0.03, -0.38, -0.02), 0.055f, LEO.piel)) + Cara(listOf(c + v(-0.26, -0.125, 0), c + v(0.26, -0.125, 0), c + v(0.26, 0.125, 0), c + v(-0.26, 0.125, 0)), color(0x101115), emite = true), ordenar = false); sobreMovil(c, t) }
    },
    lamina("video-de-baja-definicion", "Bloques, colores que se corren y líneas que tiemblan. Lo que un día fue pobre hoy huele a recuerdo y a verdad.", "alta-frecuencia clave-baja produccion-virtual", 2f) {
        toma(6.5f) { t -> encuadra(0f + 0.05f * temblor(t * 0.4f), 0.95f, 1.7f, 36f, giro = 2f * temblor(t * 0.3f)); pixeles = 84; grado = Grado(1.5f, 1.1f, 1.15f, color(0xFFE6D8), grano = 0.25f); salon(); actor(NICO, 0f, 0f, 10f, Poses.saludar(t), Gesto.alegre); actor(MARTA, 0.8f, 0.6f, -25f, gesto = Gesto.alegre); mesa(-0.8f, 0.3f, 0.7f); poner(Capsula(v(-0.8, 0.78, 0.3), v(-0.8, 0.9, 0.3), 0.18f, 0.18f, color(0xF0D9D0))); for (i in 0..2) destello(v(-0.88 + i * 0.08, 1.12, 0.2), 0.016f, color(0xFFD27A)); for (i in 0..40) linea(0f, i / 40f, 1f, i / 40f, conAlfa(NEGRO, 0.18f), 0.006f); val y = (t * 0.23f) % 1.2f; recuadro(0f, y, 1f, 0.025f, conAlfa(BLANCO, 0.2f), relleno = true); texto(0.2f, 0.9f, "12.07.1994", color(0xFFD27A), 0.075f) }
    },
    lamina("alta-frecuencia", "Arriba, pocas imágenes por segundo: la bola salta. Abajo, muchas más: resbala. Esa fluidez extrema puede resultar extraña.", "dron croma cine-de-pantalla", 2f) {
        toma(5f) { t -> encuadra(0f, 0.9f, 4.4f, 45f, eleva = 32f); cieloAbajo = color(0x2A2D37); cieloArriba = color(0x1A1C23); suelo(color(0x30343F)); for (z in listOf(1.3, -1.2)) fondo(Cara(listOf(v(-7, 0.005, z - 0.85), v(7, 0.005, z - 0.85), v(7, 0.005, z + 0.85), v(-7, 0.005, z + 0.85)), color(0x434855)))
            val x = -4.6f + 9.2f * (t / 5f); val salto = -4.6f + 9.2f * (floor(t * 4f) / 4f / 5f); poner(Bola(v(salto, 0.5, 1.3), 0.5f, color(0xC8443C))); poner(Bola(v(x, 0.5, -1.2), 0.5f, color(0x3F7FB0))); for (i in 0..20) if (-4.6f + i * 0.46f < x) fondo(Bola(v(-4.6 + i * 0.46, 0.03, 0.62), 0.07f, color(0xE58F8F), true)); for (i in 0..80) if (-4.6f + i * 0.115f < x) fondo(Bola(v(-4.6 + i * 0.115, 0.03, -1.88), 0.035f, color(0x8FC1E8), true)); texto(0.03f, 0.2f, "Cadencia baja", color(0xE58F8F), 0.06f, false); texto(0.03f, 0.95f, "Cadencia alta", color(0x8FC1E8), 0.06f, false) }
    },
    lamina("sonido-inmersivo", "Un helicóptero cruza la sala por encima de tu cabeza. Cada sonido es un objeto con posición, también en el techo.", "voz-en-off foley silencio", 2f) {
        toma(7f) { t -> camara = Camara(v(0, 6.2, -6.6), v(0, 0.9, 0.6), 34f); cieloAbajo = color(0x101116); cieloArriba = color(0x0B0B0E); luz = Luz(relleno = 0.35f, sombra = 0.2f); suelo(color(0x1A1C23)); fondo(Cara(listOf(v(-2.6, 0.5, 4), v(2.6, 0.5, 4), v(2.6, 2.6, 4), v(-2.6, 2.6, 4)), color(0xCFDDEB), emite = true)); for (f in 0..3) for (c in -3..3) { caja(v(c * 0.62, 0, -0.4 + f * 0.85), 0.46f, 0.42f, 0.4f, color(0x6E2B33)); caja(v(c * 0.62, 0.42, -0.6 + f * 0.85), 0.46f, 0.36f, 0.1f, color(0x83343D)) }
            for (z in listOf(-0.8, 1.2, 3.2)) for (s in listOf(-1, 1)) { caja(v(s * 3.1, 1.3, z), 0.25f, 0.4f, 0.3f, color(0x3A3D47)); caja(v(s * 1.3, 3.1, z), 0.3f, 0.12f, 0.3f, color(0x3A3D47)) }; val a = t * 0.9f; val p = v(2.4 * cos(a), 2.3 + 0.5 * sin(a * 2), 1.2 + 1.9 * sin(a)); for (i in 1..12) { val b = a - i * 0.09f; poner(Bola(v(2.4 * cos(b), 2.3 + 0.5 * sin(b * 2), 1.2 + 1.9 * sin(b)), 0.05f * (1 - i / 14f), conAlfa(ORO, 1 - i / 13f), true), sombra = false) }; destello(p, 0.12f, ORO); sonido(p, t) }
    },
    lamina("animacion-estilizada", "Contorno de tinta, tramas de cómic y movimiento a saltos. Es ordenador, pero no quiere parecer real: quiere parecer dibujado.", "metraje-encontrado croma dron", 1.5f) {
        toma(6f) { t0 -> val t = floor(t0 * 8) / 8f; encuadra(0f, 1.25f, 1.9f, 30f, lado = -18f, eleva = -12f); tinta = 0.018f; luz = Luz(v(-2, 2, -1.5), 0.85f, 0.42f, dureza = 1f, ambiente = color(0xE08AE8)); calle(); cieloArriba = color(0x3A1C6E); cieloAbajo = color(0xF0567A); colorNiebla = color(0xC24A86); grado = Grado(1.5f, 1.1f, 1.1f, vineta = 0f); actor(ANA, 0f, 0f, 20f, Poses.correr(t * 0.6f), Gesto.alegre); sobreTrama(); if (t % 2f < 0.8f) { texto(0.8f, 0.25f, "¡ZAS!", NEGRO, 0.2f); texto(0.793f, 0.24f, "¡ZAS!", color(0xFFE04A), 0.2f) }; for (i in 0..7) { val a = i * 0.785f + t * 5; linea(0.5f + 0.42f * cos(a), 0.5f + 0.5f * sin(a), 0.5f + 0.62f * cos(a), 0.5f + 0.74f * sin(a), conAlfa(BLANCO, 0.7f), 0.012f) } }
    },
    lamina("video-vertical", "El cuadro es alto y estrecho: cabe una persona entera, no un paisaje. La mano que sostiene el teléfono decide la forma.", "tableau dron plano-holandes", 2f) {
        toma(6.5f) { t -> relacion = 9f / 16f; encuadra(0f, 1.05f, 2.1f, 30f); campo(); actor(ELENA, 0f, 0f, 0f, Pose(manoI = v(0.4, 1.5 + 0.1 * onda(t, 1f), 0.1), pieI = v(0.1 + 0.12 * abs(onda(t, 1f)), 0.05, 0)), Gesto.alegre); texto(0.615f, 0.55f, "♥", color(0xF0567A), 0.09f); texto(0.615f, 0.63f, "24", cuerpo = 0.04f); val k = (t * 0.6f) % 1f; texto(0.6f + 0.012f * sin(k * 9), 0.5f - 0.35f * k, "♥", conAlfa(color(0xF0567A), 1 - k), 0.07f); recuadro(0.368f, 0.95f, 0.264f * (t / 6.5f), 0.012f, BLANCO, relleno = true) }
    },
    lamina("imagen-generativa", "Del ruido emerge una imagen verosímil a partir de una frase. Convence de lejos; de cerca, cuenta los dedos.", "efectos-practicos captura-de-interpretacion dron", 4f) {
        toma(8f) { t -> val k = suave(t, 1.6f, 4.4f); val cerca = t > 5.4f
            if (!cerca) { encuadra(0f, 1.3f, 1.6f, 38f); calle(); farola(-1.7f, 2.4f); actor(ANA, 0f, 0f, 8f, Pose(manoI = v(0.2, 1.35, 0.3))); if (k < 0.97f) sobreRuido(1 - k, t) } else { encuadra(0f, 1.4f, 0.55f, 55f); calle(); val p = ArrayList<Pieza3>(); p += Capsula(v(0.05, 0.9, 0.05), v(0, 1.25, 0), 0.1f, 0.055f, ANA.abrigo); p += Capsula(v(0, 1.29, 0), v(0, 1.36, 0), 0.05f, 0.068f, ANA.piel); for (i in 0..4) { val a = -0.5 + i * 0.25; p += Capsula(v(0.055 * (i - 2) * 0.55, 1.4, 0), v(0.055 * (i - 2) * 0.55 + 0.13 * sin(a), 1.4 + 0.15 * cos(a), -0.01), 0.017f, 0.014f, ANA.piel) }; p += Capsula(v(0.045, 1.33, -0.02), v(0.13, 1.41, -0.04), 0.02f, 0.016f, ANA.piel); poner(v(0, 1.3, 0), p); texto(0.8f, 0.2f, "¿6 dedos?", ORO, 0.1f) }
            val s = "«mujer con abrigo amarillo, noche»"; recuadro(0.03f, 0.84f, 0.94f, 0.12f, conAlfa(FONDO, 0.88f), relleno = true); texto(0.055f, 0.9f, s.take((t * 24).toInt().coerceAtMost(s.length)) + if (t % 0.8f < 0.4f) "|" else "", cuerpo = 0.062f, centro = false) }
    },
)

// ---------- Tratamientos de imagen propios de esta categoría ----------

/** Pantalla verde que se retira de izquierda a derecha por detrás de los actores. */
private fun Escena.sobreVerde(k: Float) {
    if (k >= 1f) return
    val alto = 1.7f * 1.35f; val medio = 1.7f * 0.95f * 1.12f
    val x = -medio + 2 * medio * k
    fondo(Cara(listOf(v(x, 1.3 - alto, 0.45), v(medio * 1.2f, 1.3 - alto, 0.45), v(medio * 1.2f, 1.3 + alto, 0.45), v(x, 1.3 + alto, 0.45)), VERDE_CROMA, emite = true))
}

/** Aspecto de negativo a la derecha del cabezal del escáner. */
private fun Escena.sobreCrudo(k: Float) = sobre { lz ->
    val w = lz.clipBounds.width().toFloat(); val h = lz.clipBounds.height().toFloat(); val x = w * (0.13f + 0.74f * k)
    val p = android.graphics.Paint()
    p.blendModeCompat(android.graphics.PorterDuff.Mode.SCREEN); p.color = color(0x7A4A28); lz.drawRect(x, 0f, w * 0.87f, h, p)
    p.blendModeCompat(android.graphics.PorterDuff.Mode.MULTIPLY); p.color = color(0xF0B27A); lz.drawRect(x, 0f, w * 0.87f, h, p)
}

private fun android.graphics.Paint.blendModeCompat(m: android.graphics.PorterDuff.Mode) { xfermode = android.graphics.PorterDuffXfermode(m) }

/** Sombra que aparece al fondo de la videollamada. */
private fun Escena.sobreIntruso(t: Float) = actor(extra(color(0x17181C), 1.85f), 0.33f, 2.1f - 0.12f * (t - 3.2f), 0f, detalle = false)

private fun Escena.sobreTrama() = sobre { lz ->
    val b = lz.clipBounds; val paso = b.height() / 34f; val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = conAlfa(color(0x2A0E4A), 0.5f) }
    var y = 0f; var fila = 0
    while (y < b.height()) { var x = if (fila % 2 == 0) 0f else paso / 2; while (x < b.width()) { val k = (y / b.height()) * 0.42f; lz.drawCircle(x, y, paso * k * 0.8f, p); x += paso }; y += paso * 0.86f; fila++ }
}

private fun Escena.sobreRuido(k: Float, t: Float) = sobre { lz ->
    val b = lz.clipBounds; val azar = java.util.Random((t * 12).toLong()); val n = 26; val c = b.height() / n.toFloat(); val p = android.graphics.Paint()
    for (i in 0..(b.width() / c).toInt()) for (j in 0 until n) if (azar.nextFloat() < k * 1.15f) { val g = azar.nextInt(256); p.color = conAlfa(android.graphics.Color.rgb((g + azar.nextInt(120)) / 2, g * 2 / 3, (g + azar.nextInt(160)) / 2), 0.35f + 0.65f * k); lz.drawRect(i * c, j * c, (i + 1) * c, (j + 1) * c, p) }
}

/** Lo que muestra la pantalla del teléfono: la misma escena, desde el objetivo del móvil. */
private fun Escena.sobreMovil(c: V3, t: Float) = sobre { lz ->
    val a = proyectar(c + v(-0.245, 0.11, 0)) ?: return@sobre; val b = proyectar(c + v(0.245, -0.11, 0)) ?: return@sobre
    lz.save(); lz.clipRect(a.first, a.second, b.first, b.second); lz.translate(a.first, a.second)
    val e = Escena(); e.total = total; e.relacion = (b.first - a.first) / (b.second - a.second); e.encuadra(-0.35f, 1.35f, 1.0f, 34f, z = 1.2f, lado = 14f); e.calle(); e.farola(-2.1f, 4f); e.actor(ANA, -0.35f, 1.2f, 25f, Poses.andar(t, 0.8f)); e.pintar(lz, b.first - a.first, b.second - a.second); lz.restore()
    val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = color(0xE5383B) }; if (t % 1f < 0.6f) lz.drawCircle(b.first - (b.first - a.first) * 0.07f, a.second + (b.second - a.second) * 0.13f, (b.second - a.second) * 0.05f, p)
}
