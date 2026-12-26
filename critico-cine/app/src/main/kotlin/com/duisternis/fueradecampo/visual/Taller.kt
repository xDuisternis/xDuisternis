package com.duisternis.fueradecampo.visual

import com.duisternis.fueradecampo.dominio.Mando

/** Material de los juegos de taller: viñetas por ordenar, tomas por cortar y platós que dirige quien juega. */
object Taller {
    /** Cuatro viñetas por escena, en el orden correcto. */
    val montajes: Map<String, List<Lamina>> by lazy { escenasPorMontar.toMap() }
    val cortes: Map<String, TomaPorCortar> by lazy { tomasPorCortar.toMap() }
    val planos: Map<String, Escena.(Float, Map<Mando, Float>) -> Unit> by lazy { platos.toMap() }
}

class TomaPorCortar(val antes: Escena.(Float) -> Unit, val despues: Escena.(Float) -> Unit) {
    /** El montaje que resulta de cortar en [instante]. */
    fun montada(id: String, instante: Float): Lamina =
        lamina(id, "") { toma(maxOf(0.3f, instante), montar = antes); toma(2.2f, montar = despues) }
}

private fun vinetas(id: String, vararg planos: Escena.(Float) -> Unit) =
    id to planos.mapIndexed { i, p -> lamina("$id-$i", "", momento = 1.2f) { toma(3f, montar = p) } }

private val AGUA = color(0xCFE0FF)
private fun Escena.plato(x: Float, z: Float, y: Float = 0.745f) =
    poner(v(x, y + 0.02f, z - 0.1f), listOf(disco3(x, y + 0.004f, z, 0.13f, color(0xE9E4D8)), disco3(x, y + 0.008f, z, 0.085f, color(0xCFC8B8))), ordenar = false, sombra = false)
private fun disco3(x: Float, y: Float, z: Float, r: Float, c: Int) = Cara((0 until 20).map { val a = Math.PI * 2 * it / 20; v(x + r * kotlin.math.cos(a), y, z + r * kotlin.math.sin(a)) }, c, directa = 0.9f)

private val escenasPorMontar = listOf(
    vinetas("montaje-llamada",
        { t -> encuadra(0f, 1.05f, 2.3f, 34f); cocina(); telefono(0.4f, 0.74f, 0.75f); actor(LEO, -0.5f, 1.35f, 20f, Pose(manoI = v(0.2, 1.05 + 0.05 * onda(t, 2f), 0.35))) },
        { t -> encuadra(0.4f, 0.84f, 0.62f, 60f, z = 0.7f, eleva = 14f); cocina(); telefono(0.4f, 0.74f, 0.75f, if (onda(t, 0.16f) > 0) 0.05f else 0f); sonido(v(0.4, 0.95, 0.7), t) },
        { t -> encuadra(0f, 1.35f, 1.05f, 45f); cocina(); actor(LEO, 0f, 0.1f, 18f, Pose(manoI = v(0.13, 1.53, 0.05)), Gesto(ojos = 1f)); poner(Capsula(v(0.17, 1.52, 0.02), v(0.15, 1.7, 0.03), 0.028f, 0.028f, color(0x1D1E22)), sombra = false) },
        { t -> encuadra(0f, 1.62f, 0.42f, 80f, lado = 6f); cocina(); actor(LEO, 0f, 0.1f, 8f, gesto = Gesto(boca = -0.7f, cejas = -1f, ojos = 1.3f, abierta = 0.25f)) },
    ),
    vinetas("montaje-subjetivo",
        { t -> encuadra(0f, 1.02f, 0.75f, 50f, lado = 12f); pasillo(); actor(NICO, 0f, 0f, 0f, Pose(cabeceo = 16f - 22f * suave(t, 0.3f, 0.8f)), Gesto(ojos = 1.1f)) },
        { t -> camara = Camara(v(0, 1.05, -2.4), v(0, 1.15, 2), 34f); luz = Luz(v(-1, 2, -2), 0.5f, 0.24f); pasillo(largo = 3.2f); puerta(0f, 3.1f, 0.32f, detras = color(0xF6D48A)) },
        { t -> encuadra(0f, 1.08f, 0.36f, 75f); luz = Luz(v(1, 0.6, -2), 0.8f, 0.2f, color = color(0xFFE0A6)); pasillo(); actor(NICO, 0f, 0f, 0f, gesto = Gesto.miedo) },
        { t -> camara = Camara(v(0.35, 1.45, -2.5), v(0, 1.0, 2), 32f); luz = Luz(v(-1, 2, -2), 0.5f, 0.24f); pasillo(largo = 3.2f); puerta(0f, 3.1f, 0.32f, detras = color(0xF6D48A)); actor(NICO, 0f, 0.4f + 0.25f * t, 180f, Poses.andar(t)) },
    ),
    vinetas("montaje-suspense",
        { t -> encuadra(0f, 0.7f, 1.6f, 38f); salon(true, false); mesa(0f, 0.6f, 1.2f, 0.7f); bomba(0.15f, 0f, 0.35f, t); actor(BRUNO, -0.62f, 0.35f, 60f, Pose(cadera = v(0, 0.55, 0), manoI = v(0.12, 0.42, 0.55), manoD = v(-0.05, 0.4, 0.5), pieD = v(-0.12, 0.05, -0.2), pieI = v(0.12, 0.05, 0.2), inclina = 22f), Gesto.enfado) },
        { t -> encuadra(0f, 0.95f, 1.55f, 38f, z = 0.6f); salon(mesa = false); mesa(0f, 0.6f, 1.2f, 0.7f); taza(-0.25f, 0.74f, 0.5f); taza(0.25f, 0.74f, 0.5f); actor(ANA, -0.85f, 0.7f, 75f, Poses.sentada, Gesto.habla(t, 0.8f)); actor(LEO, 0.85f, 0.7f, -75f, Poses.sentada, Gesto.alegre) },
        { t -> encuadra(0f, 1.6f, 0.85f, 50f, z = 2.5f); habitacion(ventana = null, cuadro = false); reloj(0f, 1.6f, 2.5f, 0.32f, 11.93f + t * 0.01f) },
        { t -> encuadra(0f, 1.0f, 1.9f, 36f); salon(mesa = false); mesa(-0.75f, 0.8f, 1.2f, 0.7f); puerta(1.15f, 2.6f, 0.6f, detras = color(0x2A3448)); actor(ANA, -0.45f, 0.45f, 70f, gesto = Gesto.alegre); actor(NICO, 0.55f, 0.6f, -70f, Pose(manoI = v(0.1, 1.15, 0.62), manoD = v(-0.1, 1.1, 0.6)), Gesto.habla(t, 0.4f)) },
    ),
    vinetas("montaje-acercamiento",
        { t -> camara = Camara(v(0.6, 1.9, -11), v(0, 1.7, 0), 34f); calle(); farola(-2.1f, 1f); farola(2.1f, 6f); actor(ELENA, -0.4f, 1f, 80f); actor(LEO, 0.5f, 1f, -80f) },
        { t -> encuadra(0f, 0.95f, 2.15f, 36f); calle(); farola(-2.1f, 3f); actor(ELENA, -0.45f, 0f, 60f); actor(LEO, 0.5f, 0f, -60f) },
        { t -> encuadra(-0.1f, 1.4f, 0.95f, 48f); calle(); farola(2.1f, 7f); actor(ELENA, 0f, 0f, 30f, gesto = Gesto.habla(t, -0.4f)) },
        { t -> encuadra(0f, 1.60f, 0.17f, 95f); calle(); actor(ELENA, 0f, 0f, 4f, gesto = Gesto(cejas = -0.7f, ojos = 1.05f, lagrima = true)) },
    ),
    vinetas("montaje-persecucion",
        { t -> camara = Camara(v(0, 1.6, -8), v(0.4, 1.4, 0), 34f); calle(); farola(2.1f, 5f); actor(ANA, -1.2f + t * 1.4f, 0.4f, 90f, Poses.correr(t), Gesto.miedo) },
        { t -> encuadra(0f, 1.25f, 1.15f, 45f, lado = -28f); calle(); farola(-2.1f, 6f); actor(BRUNO, 0f, 0f, 35f, Poses.correr(t), Gesto.enfado) },
        { t -> encuadra(0f, 0.22f, 0.62f, 55f); calle(); actor(ANA, 0f, 0f, 90f, Poses.correr(t)); charco(0f, 0.4f, 1.4f, color(0xF2C46B), 0.3f) },
        { t -> encuadra(0.05f, 1.2f, 1.7f, 40f, giro = 5f * temblor(t)); calle(); farola(2.1f, 4f); actor(ANA, 0.42f, 0f, 80f, Pose(inclina = 16f, manoD = v(-0.35, 1.15, -0.3)), Gesto.miedo); actor(BRUNO, -0.55f, 0.15f, 80f, Pose(inclina = 14f, manoI = v(0.12, 1.32, 0.72), pieI = v(0.1, 0.05, 0.4), pieD = v(-0.1, 0.1, -0.4)), Gesto.enfado) },
    ),
    vinetas("montaje-elipsis",
        { t -> encuadra(0f, 1f, 1.9f, 36f); cocina(); plato(-0.35f, 0.75f); plato(0.35f, 0.75f); actor(MARTA, -0.75f, 0.55f, 60f, Pose(manoI = v(0.12, 0.95, 0.5)), Gesto.alegre) },
        { t -> encuadra(0f, 1.35f, 1.9f, 38f, z = 2f); cocina(); reloj(0.75f, 1.85f, 2.5f, 0.3f, 9f); silla(-0.6f, 1.6f, 0f); plato(0.1f, 0.75f) },
        { t -> encuadra(0.1f, 1f, 1.8f, 38f); luz = Luz(v(2.4, 1.2, -0.6), 0.8f, 0.24f, color = color(0xFFC27A), sombra = 0.6f); habitacion(color(0x5C6456), color(0x4A3B2D), cuadro = false, ventana = color(0x12203F)); mesa(0f, 0.9f, 1.4f); lampara(0.95f, 1f, 0.5f, base = 0.74f); plato(-0.3f, 0.75f); actor(MARTA, -0.72f, 0.95f, 60f, Poses.sentada, Gesto.triste) },
        { t -> encuadra(-0.1f, 1.15f, 1.15f, 45f); luz = Luz(v(2.4, 1.2, -0.6), 0.8f, 0.26f, color = color(0xFFC27A), sombra = 0.6f); habitacion(color(0x5C6456), color(0x4A3B2D), cuadro = false, ventana = color(0x12203F)); actor(MARTA, 0f, 0.3f, 20f, Pose(manoI = v(0.14, 1.02, 0.36), manoD = v(-0.14, 1.02, 0.36), cabeceo = 22f), Gesto.triste); plato(0.12f, -0.02f, 1.02f) },
    ),
    vinetas("montaje-planta",
        { t -> encuadra(0.75f, 0.62f, 1.25f, 45f, z = 2f); salon(mesa = false); puerta(0.1f, 2.6f, 0f); paraguas(1.05f, 2.2f, false) },
        { t -> encuadra(0.2f, 1.1f, 1.95f, 36f); salon(mesa = false); puerta(0.1f, 2.6f, 0.7f, detras = color(0x8FA6BC)); paraguas(1.05f, 2.2f, false); actor(ANA, -0.2f, 1.4f, 30f, Poses.saludar(t), Gesto.alegre) },
        { t -> camara = Camara(v(0, 1.7, -5), v(0, 1.7, 2), 32f); calle(); farola(-2.1f, 3f); farola(2.1f, 8f); lluvia(t, 70) },
        { t -> encuadra(0.1f, 0.95f, 1.9f, 38f); calle(); farola(-2.1f, 4f); actor(NICO, 0f, 0f, 55f, Poses.correr(t).conMano(v(0.3, 1.42, 0.3)), Gesto.alegre); poner(v(0.4, 1.1, -0.2), listOf(Capsula(v(0.3, 0.78, -0.22), v(0.36, 1.35, -0.22), 0.02f, 0.05f, color(0xC8262C)))); lluvia(t, 46) },
    ),
    vinetas("montaje-flashback",
        { t -> encuadra(0f, 1.25f, 1.15f, 44f); cocina(); actor(MARTA, 0f, 0.3f, 15f, Pose(manoI = v(0.12, 1.08, 0.36), cabeceo = 20f)); taza(0.12f, 1.06f, -0.08f, color(0xD07A54)) },
        { t -> encuadra(0f, 0.84f, 0.4f, 70f, z = 0.4f, apertura = 3.4f, foco = 0.4f + 0.75f * suave(t, 0f, 1.1f)); cocina(); grado = Grado(0.5f, 1.15f, tinte = color(0xFFDDA6), grano = 0.4f, vineta = 0.5f); taza(0f, 0.76f, 0.6f, color(0xD07A54)) },
        { t -> encuadra(0f, 1f, 1.5f, 40f); cocina(); grado = Grado(0.3f, 1.1f, tinte = color(0xFFDDA6), grano = 0.5f, vineta = 0.45f); taza(0.3f, 0.74f, 0.7f, color(0xD07A54)); actor(NICO.copia(Pelo.MELENA, abrigo = MARTA.abrigo, piel = MARTA.piel, colorPelo = color(0x3A2415)), -0.35f, 0.3f, 40f, gesto = Gesto.alegre); actor(ELENA, 0.65f, 0.5f, -50f, Pose(manoD = v(-0.1, 1.05, 0.45)), Gesto.alegre) },
        { t -> encuadra(0.02f, 1.35f, 0.72f, 60f); cocina(); actor(MARTA, 0f, 0.3f, 8f, Pose(manoI = v(0.08, 1.22, 0.33), cabeceo = 6f), Gesto(boca = 0.5f, cejas = -0.4f, lagrima = true)); taza(0.08f, 1.2f, -0.04f, color(0xD07A54)) },
    ),
)

private fun Pose.conMano(i: V3) = Pose(manoD, i, pieD, pieI, cadera, inclina, giroCabeza, cabeceo)
private fun mezclar(a: Pose, b: Pose, k: Float) = Pose(entre(a.manoD, b.manoD, k), entre(a.manoI, b.manoI, k), entre(a.pieD, b.pieD, k), entre(a.pieI, b.pieI, k), entre(a.cadera, b.cadera, k), entre(a.inclina, b.inclina, k), entre(a.giroCabeza, b.giroCabeza, k), entre(a.cabeceo, b.cabeceo, k))

private fun Escena.pelota(t: Float) {
    cieloArriba = color(0x2C4A73); cieloAbajo = color(0xE3A277)
    camara = Camara(v(0, 1.4, -5), v(0, 1.4, 0), 35f); campo(sol = false, atardecer = true, arboles = false)
    // Entra por la izquierda y pasa por el centro del cuadro a los dos segundos.
    val x = (t - 2f) * 1.9f
    poner(Bola(v(x, 1.42 - 0.22 * (t - 2f) * (t - 2f) + 0.02, 0), 0.42f, color(0xF1EDE2)))
    actor(NICO, -2.1f, 0.4f, 70f, Pose(manoI = v(0.2, 1.7, 0.4), manoD = v(-0.2, 1.7, 0.4)), Gesto.alegre)
}

private val tomasPorCortar = listOf(
    "corte-sentarse" to TomaPorCortar(
        { t -> encuadra(0f, 0.95f, 2.1f, 36f); salon(mesa = false); silla(0f, 0.12f); actor(LEO, 0f, 0f, 25f, mezclar(Pose(giroCabeza = -20f), Poses.sentada, suave(t, 1.5f, 2.4f)).let { p -> if (t in 1.5f..2.4f) Pose(p.manoD, p.manoI, p.pieD, p.pieI, p.cadera, 22f * onda(t - 1.5f, 1.8f), p.giroCabeza, p.cabeceo) else p }) },
        { t -> encuadra(0.05f, 1.1f, 0.85f, 48f, lado = 28f); salon(mesa = false); silla(0f, 0.12f); actor(LEO, 0f, 0f, 25f, mezclar(Pose(), Poses.sentada, suave(t, -0.5f, 0.45f)), Gesto(boca = 0.3f)) },
    ),
    "corte-mirada" to TomaPorCortar(
        { t -> val k = suave(t, 1.75f, 2.05f) - suave(t, 2.9f, 3.25f); encuadra(0f, 1.52f, 0.55f, 62f); salon(true, false); actor(ELENA, 0f, 0f, 0f, Pose(giroCabeza = 32f * k, cabeceo = 12f * (1 - k)), Gesto(iris = 0.9f * k, cejas = -0.6f * k, ojos = 1f + 0.2f * k)) },
        { t -> encuadra(0f, 1.15f, 2.2f, 36f, z = 1.6f); salon(true, false); puerta(0.4f, 2.6f, 0.75f, detras = color(0x3A4A66)); actor(BRUNO, 0.45f, 2.2f, 0f, gesto = Gesto.enfado) },
    ),
    "corte-portazo" to TomaPorCortar(
        { t -> val s = golpe(t, 2f, cola = 0.45f); encuadra(0.02f * s * temblor(t * 6), 1.15f + 0.02f * s * temblor(t * 6, 3f), 2.25f, 34f, z = 1.4f); salon(true, false); val fuera = suave(t, 0.2f, 1.6f); if (fuera < 0.98f) actor(LEO, 0.45f, entre(0.9f, 2.5f, fuera), 180f, Poses.andar(t)); puerta(0.4f, 2.6f, if (t < 1.75f) 0.85f else 0.85f * (1 - recta(t, 1.75f, 2f)), detras = color(0x2B3B5E)); if (s > 0) { sonido(v(0.4, 1.2, 2.4), t, fuerza = 1.6f); texto(0.77f, 0.3f, "¡PLAM!", conAlfa(ORO, s), 0.13f, serifa = true) } },
        { t -> camara = Camara(v(0.5, 1.4, 2.6), v(0, 1.2, 0), 32f); calle(); farola(-2.1f, 5f); farola(2.1f, 9f); actor(LEO, 0f, 5.2f - t * 0.9f, 0f, Poses.andar(t), Gesto.enfado); camara = Camara(v(0.5, 1.4, -1), v(0, 1.2, 4), 32f) },
    ),
    "corte-lagrima" to TomaPorCortar(
        { t -> encuadra(0f, 1.56f, 0.45f, 78f, lado = 8f, apertura = 1.4f); salon(true, false); val k = suave(t, 1.4f, 3f); actor(ELENA, 0f, 0f, 8f, Pose(cabeceo = 6f * suave(t, 5f, 6f)), Gesto(boca = -0.7f * k + 0.5f * suave(t, 5f, 5.8f), cejas = -0.9f * k, ojos = 1f - 0.12f * k, lagrima = t > 3.6f)) },
        { t -> encuadra(0f, 1.2f, 2.8f, 32f); salon(true); actor(ELENA, 0.2f, 1.4f, 200f) },
    ),
    "corte-salida" to TomaPorCortar(
        { t -> encuadra(0f, 1f, 2.1f, 36f); calle(); farola(-2.1f, 5f); actor(ANA, -1.3f + 1.4f * t, 0f, 90f, Poses.andar(t, 1.2f)) },
        { t -> encuadra(0f, 1f, 2.1f, 36f); campo(); actor(ANA, -2.2f + 1.4f * t, 0f, 90f, Poses.andar(t, 1.2f), Gesto.alegre) },
    ),
    "corte-forma" to TomaPorCortar(
        { t -> pelota(t) },
        { t -> camara = Camara(v(0, 1.4, -5), v(0, 1.4, 0), 35f); cieloArriba = color(0x070B18); cieloAbajo = color(0x16203C); grado = Grado(vineta = 0.35f); repeat(40) { i -> disco((i * 0.618f) % 1f, (i * 0.377f) % 0.95f, 0.0025f + 0.002f * (i % 3), conAlfa(BLANCO, 0.7f)) }; destello(v(0, 1.42, 0.2), 0.05f, color(0xDCE6FF)); poner(Bola(v(0, 1.44, 0), 0.42f, color(0xDDE2EA)), sombra = false); for (c in listOf(v(-0.12, 1.56, -0.4), v(0.14, 1.36, -0.4), v(0.02, 1.24, -0.38))) poner(Bola(c, 0.05f, color(0xB9C0CC)), sombra = false) },
    ),
)

/** Traduce los mandos a cámara y luz. [ojos] es la altura a la que mira la cámara en los planos cortos; [talla], la de la figura. */
private fun Escena.mandar(m: Map<Mando, Float>, x: Float, ojos: Float, talla: Float, z: Float = 0f) {
    val e = m[Mando.ESCALA] ?: 0.45f
    val alto = Mando.altoDeCuadro(e)
    val largo = suave(alto, 0.5f, talla * 1.5f)
    // En los planos cortos manda la mirada; en los largos, el cuerpo entero con algo de aire por arriba.
    val y = entre(ojos, talla * 0.5f, largo) + (if (alto > 3f) alto * 0.16f else 0f)
    val focal = entre(85f, 30f, suave(e, 0.05f, 0.6f))
    val aire = ((m[Mando.AIRE] ?: 0.5f) - 0.5f) * alto * 16 / 9 * 0.72f
    encuadra(x - aire, y, alto, focal, z, lado = 5f, eleva = Mando.grados(m[Mando.ALTURA] ?: 0.42f), giro = ((m[Mando.GIRO] ?: 0.5f) - 0.5f) * 56f, apertura = (m[Mando.FOCO] ?: 0f) * entre(1.1f, 6f, suave(alto, 0.3f, 3f)), foco = alto * focal / Camara.ALTO_SENSOR - 0.1f)
}

/** De clave baja a clave alta, siempre con la fuente en el mismo sitio. */
private fun Escena.alumbrar(m: Map<Mando, Float>, calida: Boolean = true) {
    val k = m[Mando.LUZ] ?: 0.55f
    luz = Luz(v(entre(-3.2f, -1.4f, k), entre(1.2f, 3f, k), entre(-0.8f, -3.2f, k)), entre(0.78f, 0.66f, k), entre(0.13f, 0.5f, k), dureza = entre(0.95f, 0.2f, k), color = if (calida) color(0xFFE6C2) else color(0xE6EEFF), sombra = entre(0.65f, 0.22f, k))
    grado = Grado(exposicion = entre(0.98f, 1.1f, k), contraste = entre(1.05f, 0.98f, k), vineta = entre(0.55f, 0.12f, k))
}

private val platos: List<Pair<String, Escena.(Float, Map<Mando, Float>) -> Unit>> = listOf(
    "plano-indefenso" to { t, m -> mandar(m, 0f, 1.08f, 1.18f); alumbrar(m, false); calle(); farola(-2.1f, 2.5f); farola(2.1f, 8f); actor(NICO, 0f, 0f, 0f, Pose(giroCabeza = 26f * onda(t, 4f), manoD = v(-0.14, 1.05, 0.2), manoI = v(0.14, 1.05, 0.2)), Gesto.miedo) },
    "plano-amenaza" to { t, m -> mandar(m, 0f, 1.62f, 1.82f); alumbrar(m); pasillo(); actor(BRUNO, 0f, 0f, 0f, Pose(manoD = v(-0.31, 0.93, 0.05), manoI = v(0.31, 0.93, 0.05), inclina = 1f * onda(t, 3f)), Gesto.enfado) },
    "plano-secreto" to { t, m -> mandar(m, 0f, 1.54f, 1.66f); salon(); actor(LEO, 1.3f, 1.9f, -30f, Poses.andar(t * 0.2f)); actor(MARTA, -1.2f, 2f, 40f); actor(ANA, 0f, 0f, 6f, gesto = Gesto(ojos = 1.25f, cejas = -0.7f, iris = 0.5f * suave(t % 5f, 2f, 2.4f) - 0.5f * suave(t % 5f, 4f, 4.3f), abierta = 0.2f)) },
    "plano-vertigo" to { t, m -> mandar(m, 0f, 1.55f, 1.68f); pasillo(); actor(ELENA, 0f, 0f, 6f, Pose(manoD = v(-0.42, 1.2, 0.2), manoI = v(0.12, 1.56, 0.14), inclina = 3f * onda(t, 3.4f)), Gesto(cejas = -1f, ojos = 0.7f, boca = -0.4f)) },
    "plano-espera" to { t, m -> mandar(m, 0f, 1.46f, 1.6f); alumbrar(m, false); calle(); farola(2.1f, 1.6f); farola(-2.1f, 6f); actor(MARTA, 0f, 0f, -62f, Pose(manoD = v(-0.06, 0.96, 0.24), manoI = v(0.06, 0.96, 0.24), cabeceo = 5f * onda(t, 5f)), Gesto(boca = -0.2f, cejas = -0.4f)) },
    "plano-comedia" to { t, m -> mandar(m, 0f, 1.53f, 1.66f); alumbrar(m); salon(); actor(ANA, 0f, 0f, 4f, Pose(manoD = v(-0.42, 1.2 + 0.05 * onda(t, 1.1f), 0.24), manoI = v(0.44, 1.3 + 0.06 * onda(t, 0.9f), 0.24), giroCabeza = 7f * onda(t, 2f)), Gesto.habla(t, 0.9f)) },
    "plano-paisaje" to { t, m -> mandar(m, 0f, 1.62f, 1.78f); campo(atardecer = true); actor(LEO, 0f, 0f, 168f, Pose(manoD = v(-0.28, 0.8, 0.02))); maletin(0.36f, 0.42f, 0f) },
    "plano-ojos" to { t, m -> mandar(m, 0f, 1.712f, 1.82f); alumbrar(m); val l = luz; oeste(); luz = l; actor(BRUNO.copia(Pelo.CORTO), 0f, 0f, 0f, Pose(manoD = v(-0.34, 0.98, 0.05), manoI = v(0.34, 0.98, 0.05)), Gesto(cejas = 0.8f, ojos = 0.72f, iris = 0.5f * onda(t, 4f))) },
    "plano-culpa" to { t, m -> mandar(m, 0f, 1.62f, 1.78f); alumbrar(m); habitacion(cuadro = false, ventana = color(0x27406B)); lampara(2.2f, 2f); actor(LEO, 0f, 0f, 6f, Pose(cabeceo = 9f, giroCabeza = 5f * onda(t, 4f)), Gesto(cejas = -0.6f, boca = -0.4f, iris = 0.7f * suave(t % 6f, 2f, 2.3f) - 0.7f * suave(t % 6f, 3.4f, 3.7f))) },
    "plano-mapa" to { t, m ->
        mandar(m, 0f, 1.5f, 1.4f); alumbrar(m); habitacion(ancho = 9f, z = 4f, cuadro = false, ventana = null)
        fondo(Cara((0 until 40).map { val a = it * 2 * Math.PI / 40; v(1.9 * kotlin.math.cos(a), 0.004, 1.9 * kotlin.math.sin(a)) }, color(0x8E3B3B)))
        mesa(0f, 0f, 1.5f, 1f)
        actor(ANA, -1.15f, 0f, 90f, Poses.sentada); actor(LEO, 1.15f, 0f, -90f, Poses.sentada); actor(NICO, 0f, -1f, 180f); actor(MARTA, 0f, 1f, 0f, Poses.sentada)
    },
)
