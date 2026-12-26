package com.duisternis.fueradecampo.visual

import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Caja alineada con los ejes, apoyada en [base]. Solo dibuja las caras visibles. */
fun Escena.caja(base: V3, ancho: Float, alto: Float, fondo: Float, c: Int, sombra: Boolean = true, antes: Boolean = false, emite: Boolean = false, giro: Float = 0f) {
    poner(base + V3(0f, alto / 2, 0f), carasCaja(base, ancho, alto, fondo, c, emite, giro), sombra = sombra, antes = antes, ordenar = false)
}

fun Escena.carasCaja(base: V3, ancho: Float, alto: Float, fondo: Float, c: Int, emite: Boolean = false, giro: Float = 0f): List<Pieza3> {
    val g = rad(giro)
    val x = ancho / 2; val z = fondo / 2
    fun p(a: Float, b: Float, d: Float) = base + V3(a * cos(g) - d * sin(g), b, a * sin(g) + d * cos(g))
    val caras = listOf(
        listOf(p(-x, 0f, -z), p(x, 0f, -z), p(x, alto, -z), p(-x, alto, -z)) to p(0f, 0f, -1f),
        listOf(p(-x, 0f, z), p(x, 0f, z), p(x, alto, z), p(-x, alto, z)) to p(0f, 0f, 1f),
        listOf(p(-x, 0f, -z), p(-x, 0f, z), p(-x, alto, z), p(-x, alto, -z)) to p(-1f, 0f, 0f),
        listOf(p(x, 0f, -z), p(x, 0f, z), p(x, alto, z), p(x, alto, -z)) to p(1f, 0f, 0f),
        listOf(p(-x, alto, -z), p(x, alto, -z), p(x, alto, z), p(-x, alto, z)) to base + V3(0f, 1f, 0f),
        listOf(p(-x, 0f, -z), p(x, 0f, -z), p(x, 0f, z), p(-x, 0f, z)) to base + V3(0f, -1f, 0f),
    )
    return caras.map { (q, n) -> Cara(q, c, emite) to (n - base) }.filter { (q, n) -> (n punto (camara.pos - q.centro)) > 0 }.map { it.first }
}

fun Escena.suelo(c: Int, medio: Float = 60f, juntas: Int? = null, paso: Float = 1f) {
    fondo(Cara(listOf(v(-medio, 0, -medio / 3), v(medio, 0, -medio / 3), v(medio, 0, medio), v(-medio, 0, medio)), c))
    if (juntas != null) {
        val n = 9
        val lineas = ArrayList<Pieza3>()
        for (i in -n..n) {
            lineas += Cara(listOf(v(i * paso - 0.012, 0.001, -6), v(i * paso + 0.012, 0.001, -6), v(i * paso + 0.012, 0.001, 9), v(i * paso - 0.012, 0.001, 9)), juntas)
        }
        for (i in -6..9) lineas += Cara(listOf(v(-n * paso, 0.001, i * paso - 0.012), v(n * paso, 0.001, i * paso - 0.012), v(n * paso, 0.001, i * paso + 0.012), v(-n * paso, 0.001, i * paso + 0.012)), juntas)
        fondo(*lineas.toTypedArray())
    }
}

/** Rectángulo en una pared de fondo. */
fun Escena.enPared(x: Float, y: Float, z: Float, w: Float, h: Float, c: Int, emite: Boolean = false, borde: Int? = null) =
    fondo(Cara(listOf(v(x - w / 2, y, z), v(x + w / 2, y, z), v(x + w / 2, y + h, z), v(x - w / 2, y + h, z)), c, emite, borde))

/** Interior: suelo, pared del fondo y laterales. La cámara queda en el lado abierto. */
fun Escena.habitacion(
    pared: Int = color(0x7F8798), piso: Int = color(0x8A6A50), ancho: Float = 7f, alto: Float = 3.1f, z: Float = 2.6f, ventana: Int? = color(0x9CC3E8), cuadro: Boolean = true, zocalo: Boolean = true,
) {
    val x = ancho / 2
    cieloAbajo = mezcla(pared, NEGRO, 0.55f); cieloArriba = mezcla(pared, NEGRO, 0.7f)
    fondo(
        Cara(listOf(v(-x, 0, -9), v(x, 0, -9), v(x, 0, z), v(-x, 0, z)), piso),
        Cara(listOf(v(-x, 0, -9), v(-x, 0, z), v(-x, alto, z), v(-x, alto, -9)), mezcla(pared, NEGRO, 0.18f)),
        Cara(listOf(v(x, 0, -9), v(x, 0, z), v(x, alto, z), v(x, alto, -9)), mezcla(pared, NEGRO, 0.18f)),
        Cara(listOf(v(-x, 0, z), v(x, 0, z), v(x, alto, z), v(-x, alto, z)), pared),
        // El techo se quita cuando la cámara sube por encima, como en un plató.
        *(if (camara.pos.y < alto) arrayOf(Cara(listOf(v(-x, alto, -9), v(x, alto, -9), v(x, alto, z), v(-x, alto, z)), mezcla(pared, NEGRO, 0.45f))) else emptyArray()),
    )
    if (zocalo) enPared(0f, 0f, z - 0.01f, ancho, 0.14f, mezcla(pared, NEGRO, 0.4f))
    if (ventana != null) {
        enPared(-1.75f, 1.05f, z - 0.02f, 1.3f, 1.45f, mezcla(pared, BLANCO, 0.35f))
        enPared(-1.75f, 1.12f, z - 0.03f, 1.16f, 1.31f, ventana, emite = true)
        enPared(-1.75f, 1.12f, z - 0.04f, 0.05f, 1.31f, mezcla(pared, BLANCO, 0.35f))
        enPared(-1.75f, 1.75f, z - 0.04f, 1.16f, 0.05f, mezcla(pared, BLANCO, 0.35f))
    }
    if (cuadro) {
        enPared(1.75f, 1.45f, z - 0.02f, 0.95f, 0.72f, color(0x2C221B))
        enPared(1.75f, 1.51f, z - 0.03f, 0.83f, 0.6f, color(0x7E8F7A))
        enPared(1.75f, 1.51f, z - 0.04f, 0.83f, 0.22f, color(0x4B5B45))
    }
}

fun Escena.pasillo(pared: Int = color(0x868E9E), piso: Int = color(0x5A606C), puertas: Int = color(0x4A5670), largo: Float = 14f, medio: Float = 1.5f, alto: Float = 2.8f) {
    cieloAbajo = mezcla(pared, NEGRO, 0.6f); cieloArriba = cieloAbajo
    fondo(
        Cara(listOf(v(-medio, 0, -9), v(medio, 0, -9), v(medio, 0, largo), v(-medio, 0, largo)), piso),
        *(if (camara.pos.y < alto) arrayOf(Cara(listOf(v(-medio, alto, -9), v(medio, alto, -9), v(medio, alto, largo), v(-medio, alto, largo)), mezcla(pared, NEGRO, 0.35f))) else emptyArray()),
        Cara(listOf(v(-medio, 0, -9), v(-medio, 0, largo), v(-medio, alto, largo), v(-medio, alto, -9)), pared),
        Cara(listOf(v(medio, 0, -9), v(medio, 0, largo), v(medio, alto, largo), v(medio, alto, -9)), pared),
        Cara(listOf(v(-medio, 0, largo), v(medio, 0, largo), v(medio, alto, largo), v(-medio, alto, largo)), mezcla(pared, BLANCO, 0.12f)),
    )
    for (i in 0..5) for (s in listOf(-1f, 1f)) {
        val z = -4f + i * 3f
        val x = s * (medio - 0.01f)
        fondo(Cara(listOf(v(x, 0, z), v(x, 0, z + 1), v(x, 2.1, z + 1), v(x, 2.1, z)), puertas))
    }
    for (i in 0..4) {
        val z = -2f + i * 3f
        fondo(Cara(listOf(v(-0.35, alto - 0.01, z), v(0.35, alto - 0.01, z), v(0.35, alto - 0.01, z + 0.9), v(-0.35, alto - 0.01, z + 0.9)), color(0xF1F3E4), emite = true))
    }
}

fun Escena.calle(noche: Boolean = true, acera: Int = if (noche) color(0x3A4050) else color(0x9A968E), sinLuces: Boolean = false, semilla: Int = 3) {
    if (noche) { cieloArriba = color(0x0B1022); cieloAbajo = color(0x2B3558); colorNiebla = color(0x222B48); niebla = 0.045f }
    else { cieloArriba = color(0x6FA2CC); cieloAbajo = color(0xD6E3E6); colorNiebla = color(0xC9D6DA); niebla = 0.025f }
    suelo(acera)
    fondo(Cara(listOf(v(-1.9, 0.002, -12), v(1.9, 0.002, -12), v(1.9, 0.002, 50), v(-1.9, 0.002, 50)), if (noche) color(0x262B3A) else color(0x6D6B69)))
    val azar = java.util.Random(semilla.toLong())
    val tonos = if (noche) listOf(0x39415F, 0x2F3753, 0x454B66, 0x33304E) else listOf(0xC9A27C, 0xB7BDB4, 0xD8C6A4, 0x9FAFB8)
    for (i in 7 downTo 0) for (s in listOf(-1f, 1f)) {
        val z = -2f + i * 4.6f
        val alto = 5f + azar.nextFloat() * 5f
        val c = color(tonos[azar.nextInt(tonos.size)].toLong())
        val x = s * 5.6f
        caja(v(x, 0, z + 2.2), 4.4f, alto, 4.3f, c, sombra = false, antes = true)
        val xv = s * 3.39f
        for (piso in 0 until (alto / 1.7f).toInt()) for (n in 0..2) {
            val encendida = azar.nextFloat() < 0.42f && !sinLuces
            val zz = z + 0.5f + n * 1.35f
            val y = 1.1f + piso * 1.65f
            fondo(Cara(listOf(v(xv, y, zz), v(xv, y, zz + 0.7), v(xv, y + 0.95, zz + 0.7), v(xv, y + 0.95, zz)), if (noche && encendida) color(0xF2C46B) else if (noche) color(0x1C2136) else color(0x5D6F7C), emite = noche && encendida))
        }
    }
}

fun Escena.farola(x: Float, z: Float, encendida: Boolean = true) {
    val hierro = color(0x23262E)
    poner(v(x, 1.6, z), listOf(Capsula(v(x, 0, z), v(x, 3.2, z), 0.05f, 0.035f, hierro), Capsula(v(x, 3.2, z), v(x - 0.5f * Math.signum(x), 3.35, z), 0.03f, 0.03f, hierro)))
    val foco = v(x - 0.55f * Math.signum(x), 3.24, z)
    if (encendida) destello(foco, 0.1f, color(0xFFD27A)) else poner(Bola(foco, 0.1f, hierro))
}

fun Escena.arbol(x: Float, z: Float, alto: Float = 4f, copa: Int = color(0x3F6B4A), seco: Boolean = false) {
    val tronco = color(0x4A3A30)
    val p = ArrayList<Pieza3>()
    p += Capsula(v(x, 0, z), v(x + 0.08, alto * 0.62, z), 0.13f, 0.07f, tronco)
    if (seco) {
        for (i in 0..5) { val a = i * 1.1f; val y = alto * (0.35f + 0.08f * i); p += Capsula(v(x, y, z), v(x + sin(a) * 0.9, y + 0.8, z + cos(a) * 0.5), 0.04f, 0.012f, tronco) }
    } else {
        p += Bola(v(x, alto * 0.72, z), alto * 0.2f, copa)
        p += Bola(v(x - alto * 0.13, alto * 0.62, z - 0.05), alto * 0.15f, copa)
        p += Bola(v(x + alto * 0.14, alto * 0.64, z - 0.08), alto * 0.16f, copa)
    }
    poner(v(x, 1, z), p)
}

fun Escena.campo(hierba: Int = color(0x6F8A4E), sol: Boolean = true, atardecer: Boolean = false, arboles: Boolean = true) {
    if (atardecer) { cieloArriba = color(0x3B3A66); cieloAbajo = color(0xF3A35C); colorNiebla = color(0xE9A06A); niebla = 0.03f }
    else { cieloArriba = color(0x5E9CCB); cieloAbajo = color(0xD9E8E4); colorNiebla = color(0xC5D9D6); niebla = 0.02f }
    suelo(hierba)
    val lejos = if (atardecer) color(0x8A5A5A) else color(0x7F9FA0)
    fun sierra(z: Float, alto: Float, c: Int, s: Int) {
        val r = java.util.Random(s.toLong())
        val pts = ArrayList<V3>()
        pts += v(-150, 0, z)
        for (i in 0..30) pts += v(-150 + i * 10, alto * (0.35f + 0.65f * r.nextFloat()), z)
        pts += v(150, 0, z)
        fondo(Cara(pts, c, emite = true))
    }
    if (sol) destello(if (atardecer) v(4, 2.4, 40) else v(-14, 17, 42), if (atardecer) 1.6f else 1.1f, if (atardecer) color(0xFFD08A) else color(0xFFF7DA))
    val n = niebla; niebla = 0f
    sierra(48f, 9f, mezcla(lejos, cieloAbajo, 0.45f), 4); sierra(42f, 5f, mezcla(lejos, cieloAbajo, 0.2f), 9)
    niebla = n
    if (arboles) { arbol(-6f, 10f, 4.5f); arbol(7f, 13f, 5f); arbol(-10f, 17f, 5f); arbol(3.4f, 20f, 4.2f); arbol(12f, 9f, 5.4f) }
}

fun Escena.desierto() {
    cieloArriba = color(0x4E86B5); cieloAbajo = color(0xF2DDB4); colorNiebla = color(0xEBD2A2); niebla = 0.012f
    suelo(color(0xD9A860), medio = 160f)
    val duna = color(0xC08F4C)
    fun loma(x: Float, z: Float, w: Float, h: Float, c: Int) = fondo(Cara((0..12).map { val a = PI.toFloat() * it / 12; v(x - cos(a) * w, sin(a) * h * (0.8f + 0.2f * sin(a * 3)), z) }, c, emite = true))
    loma(-30f, 95f, 40f, 9f, mezcla(duna, cieloAbajo, 0.55f)); loma(34f, 88f, 46f, 7f, mezcla(duna, cieloAbajo, 0.45f)); loma(2f, 70f, 34f, 4f, mezcla(duna, cieloAbajo, 0.25f))
    destello(v(26, 38, 90), 2.2f, color(0xFFF6D6))
}

// ---------- Atrezo ----------

fun Escena.mesa(x: Float, z: Float, ancho: Float = 1.3f, fondo: Float = 0.75f, alto: Float = 0.74f, c: Int = color(0x7A5233)) {
    val p = ArrayList<Pieza3>()
    for (i in listOf(-1, 1)) for (j in listOf(-1, 1)) p += Capsula(v(x + i * (ancho / 2 - 0.07f), 0, z + j * (fondo / 2 - 0.07f)), v(x + i * (ancho / 2 - 0.07f), alto - 0.05f, z + j * (fondo / 2 - 0.07f)), 0.028f, 0.034f, mezcla(c, NEGRO, 0.3f))
    p += carasCaja(v(x, alto - 0.05f, z), ancho, 0.05f, fondo, c)
    poner(v(x, alto * 0.7f, z), p, ordenar = false)
}

fun Escena.silla(x: Float, z: Float, giro: Float = 0f, c: Int = color(0x5B3E2B)) {
    val g = rad(giro)
    fun q(a: Double, y: Double, b: Double) = v(x + a * cos(g) - b * sin(g), y, z + a * sin(g) + b * cos(g))
    val p = ArrayList<Pieza3>()
    for (i in listOf(-0.19, 0.19)) { p += Capsula(q(i, 0.0, -0.18), q(i, 0.45, -0.18), 0.02f, 0.02f, c); p += Capsula(q(i, 0.0, 0.2), q(i, 0.98, 0.22), 0.022f, 0.02f, c) }
    for (y in listOf(0.68, 0.9)) p += Capsula(q(-0.19, y, 0.21), q(0.19, y, 0.21), 0.026f, 0.026f, c)
    p += Cara(listOf(q(-0.22, 0.46, -0.21), q(0.22, 0.46, -0.21), q(0.22, 0.46, 0.21), q(-0.22, 0.46, 0.21)), mezcla(c, BLANCO, 0.1f))
    poner(v(x, 0.4, z), p)
}

fun Escena.lampara(x: Float, z: Float, alto: Float = 1.55f, encendida: Boolean = true, base: Float = 0f, c: Int = color(0xFFCF86)) {
    val pie = color(0x2A2523)
    val p = ArrayList<Pieza3>()
    p += Capsula(v(x, base, z), v(x, base + alto - 0.15f, z), 0.045f, 0.012f, pie)
    p += Capsula(v(x, base + alto - 0.12f, z), v(x, base + alto + 0.06f, z), 0.16f, 0.09f, if (encendida) c else color(0x6B6259), emite = encendida)
    poner(v(x, base + alto, z), p, sombra = false)
    if (encendida) destello(v(x, base + alto - 0.05f, z - 0.02f), 0.05f, c)
}

/** Charco de luz en el suelo. */
fun Escena.charco(x: Float, z: Float, r: Float, c: Int, alfa: Float = 0.35f) {
    for (i in 1..4) { val k = r * i / 4; fondo(Cara((0 until 24).map { val a = it * 2 * PI.toFloat() / 24; v(x + cos(a) * k, 0.003, z + sin(a) * k) }, conAlfa(c, alfa / 3f), emite = true)) }
}

/** Pared con hueco de puerta en primer término: encuadra lo que ocurre detrás. */
fun Escena.marcoPuerta(z: Float, x: Float = 0f, hueco: Float = 1.05f, alto: Float = 2.15f, c: Int = color(0x24262D), marco: Int = color(0x3B2E26)) {
    val g = 0.12f
    val p = listOf(
        Cara(listOf(v(x - 6, 0, z), v(x - hueco / 2, 0, z), v(x - hueco / 2, 4, z), v(x - 6, 4, z)), c),
        Cara(listOf(v(x + hueco / 2, 0, z), v(x + 6, 0, z), v(x + 6, 4, z), v(x + hueco / 2, 4, z)), c),
        Cara(listOf(v(x - hueco / 2, alto, z), v(x + hueco / 2, alto, z), v(x + hueco / 2, 4, z), v(x - hueco / 2, 4, z)), c),
        Cara(listOf(v(x - hueco / 2 - g, 0, z - 0.02f), v(x - hueco / 2, 0, z - 0.02f), v(x - hueco / 2, alto, z - 0.02f), v(x - hueco / 2 - g, alto + g, z - 0.02f)), marco),
        Cara(listOf(v(x + hueco / 2, 0, z - 0.02f), v(x + hueco / 2 + g, 0, z - 0.02f), v(x + hueco / 2 + g, alto + g, z - 0.02f), v(x + hueco / 2, alto, z - 0.02f)), marco),
        Cara(listOf(v(x - hueco / 2 - g, alto + g, z - 0.02f), v(x + hueco / 2 + g, alto + g, z - 0.02f), v(x + hueco / 2, alto, z - 0.02f), v(x - hueco / 2, alto, z - 0.02f)), marco),
    )
    poner(v(x, 1.4, z), p, sombra = false, ordenar = false)
}

/** Puerta que gira sobre su bisagra izquierda; [abierta] 0..1. */
fun Escena.puerta(x: Float, z: Float, abierta: Float, c: Int = color(0x6B3F2C), detras: Int = color(0x0E0F14)) {
    enPared(x, 0f, z - 0.01f, 1.06f, 2.14f, color(0x2E211A))
    enPared(x, 0f, z - 0.015f, 0.94f, 2.06f, detras, emite = true)
    val a = rad(100f * abierta)
    val w = 0.94f
    val bx = x - w / 2
    val fin = V3(bx + w * cos(a), 0f, z - 0.03f - w * sin(a))
    val p = listOf(
        Cara(listOf(v(bx, 0, z - 0.03f), fin, fin + V3(0f, 2.06f, 0f), v(bx, 2.06, z - 0.03f)), c, borde = mezcla(c, NEGRO, 0.4f)),
        Bola(entre(v(bx, 1, z - 0.06f), fin + V3(0f, 1f, -0.03f), 0.88f), 0.035f, ORO),
    )
    poner(v(x, 1, z - 0.3f * abierta), p, sombra = false, ordenar = false)
}

fun Escena.coche(x: Float, z: Float, c: Int = color(0x8E2F2B), haciaDerecha: Boolean = true, faros: Boolean = false, t: Float = 0f) {
    val s = if (haciaDerecha) 1f else -1f
    val p = ArrayList<Pieza3>()
    fun q(a: Double, y: Double, b: Double) = v(x + s * a, y, z + b)
    for (b in listOf(-0.55, 0.55)) {
        p += Capsula(q(-1.75, 0.62, b), q(1.75, 0.58, b), 0.27f, 0.24f, c)
        p += Capsula(q(-0.95, 0.92, b * 0.8), q(0.75, 0.92, b * 0.8), 0.3f, 0.26f, mezcla(c, color(0x2B3A46), 0.8f))
        for (r in listOf(-1.15, 1.15)) { p += Bola(q(r, 0.34, b * 1.25), 0.33f, color(0x16171A)); p += Bola(q(r, 0.34, b * 1.62), 0.14f, color(0x8C8F96)) }
    }
    p += Capsula(q(-0.9, 1.12, 0.0), q(0.6, 1.12, 0.0), 0.2f, 0.18f, c)
    poner(v(x, 0.6, z), p)
    if (faros) { destello(q(2.05, 0.6, -0.5), 0.09f, color(0xFFF0C0)); destello(q(2.05, 0.6, 0.5), 0.09f, color(0xFFF0C0)) }
}

fun Escena.television(x: Float, z: Float, c: Int = color(0x8FB7E8), base: Float = 0.55f) {
    caja(v(x, 0, z), 1.1f, base, 0.45f, color(0x3E2E24))
    caja(v(x, base, z), 0.95f, 0.68f, 0.4f, color(0x201D1C))
    val zz = z - 0.205f
    poner(v(x, base + 0.3f, zz - 0.02f), listOf(Cara(listOf(v(x - 0.4f, base + 0.09f, zz), v(x + 0.4f, base + 0.09f, zz), v(x + 0.4f, base + 0.6f, zz), v(x - 0.4f, base + 0.6f, zz)), c, emite = true)), sombra = false)
}

fun Escena.radio(x: Float, y: Float, z: Float) {
    val p = carasCaja(v(x, y, z), 0.42f, 0.25f, 0.16f, color(0x8A4B2A)) +
        Bola(v(x - 0.09, y + 0.12, z - 0.1), 0.075f, color(0x2A1C14)) + Bola(v(x + 0.12, y + 0.16, z - 0.09), 0.028f, ORO) + Bola(v(x + 0.12, y + 0.07, z - 0.09), 0.02f, color(0xE9DCC0)) +
        Capsula(v(x + 0.17, y + 0.25, z), v(x + 0.32, y + 0.62, z), 0.007f, 0.004f, color(0xB9BCC4))
    poner(v(x, y + 0.1f, z - 0.05f), p, ordenar = false)
}

fun Escena.telefono(x: Float, y: Float, z: Float, descolgado: Float = 0f) {
    val c = color(0x1D1E22)
    val p = carasCaja(v(x, y, z), 0.24f, 0.09f, 0.2f, c) + Bola(v(x, y + 0.09, z - 0.05), 0.05f, color(0x3A3C44)) +
        Capsula(v(x - 0.13, y + 0.15 + descolgado * 0.3, z), v(x + 0.13, y + 0.15 + descolgado * 0.3, z), 0.032f, 0.032f, c)
    poner(v(x, y + 0.1f, z), p, ordenar = false)
}

/** Maletín dorado: el objeto que todos persiguen. */
fun Escena.maletin(x: Float, y: Float, z: Float, c: Int = color(0x4C2F20), brillo: Boolean = false) {
    poner(v(x, y + 0.2f, z), carasCaja(v(x, y, z), 0.56f, 0.38f, 0.16f, c) + Trazo(listOf(v(x - 0.09, y + 0.38, z), v(x - 0.07, y + 0.46, z), v(x + 0.07, y + 0.46, z), v(x + 0.09, y + 0.38, z)), color(0x1F1410), 0.025f) +
        Bola(v(x, y + 0.24, z - 0.09), 0.025f, ORO), ordenar = false)
    if (brillo) destello(v(x, y + 0.36f, z - 0.05f), 0.05f, ORO)
}

fun Escena.reloj(x: Float, y: Float, z: Float, r: Float, horas: Float) {
    fun aguja(largo: Float, vuelta: Float, g: Float) = Trazo(listOf(v(x, y, z - 0.05), v(x + sin(vuelta * 2 * PI) * largo, y + cos(vuelta * 2 * PI) * largo, z - 0.05)), color(0x1B1B1F), g)
    fun disco(k: Float, c: Int, dz: Double) = Cara((0 until 28).map { val a = it * 2 * PI / 28; v(x + sin(a) * k, y + cos(a) * k, z + dz) }, c)
    val marcas = (0 until 12).map { val a = it * 2 * PI / 12; Trazo(listOf(v(x + sin(a) * r * 0.78, y + cos(a) * r * 0.78, z - 0.045), v(x + sin(a) * r * 0.9, y + cos(a) * r * 0.9, z - 0.045)), color(0x55524C), r * 0.04f) }
    poner(v(x, y, z), listOf<Pieza3>(disco(r * 1.1f, color(0x2B2420), 0.0), disco(r, color(0xEFE7D6), -0.03)) + marcas + aguja(r * 0.5f, horas / 12f, r * 0.08f) + aguja(r * 0.76f, horas % 1f, r * 0.05f), ordenar = false, sombra = false)
}

/**
 * Coloca la cámara por lo que se quiere ver: [alto] metros de cuadro centrados en (x, y, z).
 * [lado] rodea al sujeto en grados y [eleva] la sube (picado) o la baja (contrapicado).
 */
fun Escena.encuadra(
    x: Float, y: Float, alto: Float, focal: Float = 40f, z: Float = 0f, lado: Float = 0f, eleva: Float = 0f, giro: Float = 0f, apertura: Float = 0f, foco: Float? = null,
) {
    val d = alto * focal / Camara.ALTO_SENSOR
    val p = V3(x + d * sin(rad(lado)) * cos(rad(eleva)), y + d * sin(rad(eleva)), z - d * cos(rad(lado)) * cos(rad(eleva)))
    camara = Camara(p, V3(x, y, z), focal, giro, foco ?: d, apertura)
}
