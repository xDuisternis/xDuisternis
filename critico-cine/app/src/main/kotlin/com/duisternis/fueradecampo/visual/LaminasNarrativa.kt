package com.duisternis.fueradecampo.visual

import kotlin.math.cos
import kotlin.math.sin

private val APAGADO = color(0x3A3D47)
private val AMENAZA = color(0xE07A5F)

/** Banda inferior para gráficos sobre la escena. */
private fun Escena.banda(desde: Float = 0.66f) = recuadro(0f, desde, 1f, 1 - desde, conAlfa(color(0x0D0D0F), 0.88f), relleno = true)

private fun Escena.vineta(i: Int, x: Float, y: Float, w: Float, h: Float, viva: Boolean, texto: String) {
    recuadro(x, y, w, h, if (viva) ORO else APAGADO, relleno = true); texto(x + w / 2, y + h / 2, texto, if (viva) color(0x0D0D0F) else color(0xC8C8D0), 0.085f)
}

/** Rojo a propósito: la mirada lo encuentra antes de que importe. */
internal fun Escena.paraguas(x: Float, z: Float, abierto: Boolean) { val r = color(0xC8262C); if (!abierto) poner(v(x, 0.5, z), listOf(Capsula(v(x, 0.08, z), v(x + 0.06, 0.75, z), 0.02f, 0.05f, r), Capsula(v(x + 0.06, 0.78, z), v(x + 0.08, 0.95, z), 0.014f, 0.014f, color(0x3A2415)))) else poner(v(x, 2, z), listOf(Capsula(v(x, 1.15, z), v(x, 2.1, z), 0.014f, 0.014f, color(0x3A2415)), Cara((0..14).map { val a = Math.PI * it / 14; v(x - 0.72 * cos(a), 1.85 + 0.42 * sin(a), z) } + (0..6).map { val k = it / 6f; v(x + 0.72 - 1.44 * k, 1.85 + 0.05 * sin(k * 18.85f).let { s -> if (s > 0) s else -s }, z) }, r, directa = 0.8f)), ordenar = false) }

internal fun Escena.bomba(x: Float, y: Float, z: Float, t: Float) {
    poner(v(x, y + 0.1f, z), listOf(Bola(v(x, y + 0.12, z), 0.12f, color(0x1B1C21)), Capsula(v(x, y + 0.23, z), v(x, y + 0.26, z), 0.03f, 0.03f, color(0x55585F)), Trazo(listOf(v(x, y + 0.28, z), v(x + 0.05, y + 0.34, z), v(x + 0.11, y + 0.33, z)), color(0xC9B58A), 0.014f)))
    destello(v(x + 0.12, y + 0.33, z - 0.01f), 0.018f + 0.006f * temblor(t * 5), color(0xFFB347))
}

internal val laminasNarrativa = listOf(
    lamina("historia-y-relato", "Arriba, los hechos en su orden; abajo, el orden en que la película los cuenta. Empieza por el final y nos obliga a preguntar cómo.", momento = 3.5f) {
        val orden = listOf(4, 1, 2, 5, 3)
        toma(8f) { t ->
            val i = (t / 1.6f).toInt().coerceIn(0, 4); val n = orden[i]
            when (n) { 1 -> { encuadra(0f, 0.55f, 2.0f, 36f); campo(); actor(NICO, 0f, 0f, 20f, Poses.saludar(t), Gesto.alegre) }; 2 -> { encuadra(0f, 0.72f, 2.75f, 36f); calle(); actor(ANA, -0.4f, 0f, 60f); actor(LEO, 0.4f, 0f, -60f) }; 3 -> { encuadra(0f, 0.72f, 2.75f, 36f); salon(true); actor(LEO, 0.5f, 0.2f, -90f, Poses.senalar(), Gesto.enfado); actor(ANA, -0.6f, 0.2f, 70f, gesto = Gesto.triste) }; 4 -> { encuadra(0f, 0.72f, 2.75f, 36f); pasillo(); actor(LEO, 0f, 0f, 0f, Poses.correr(t), Gesto.miedo) }; else -> { encuadra(0f, 0.72f, 2.75f, 36f); campo(atardecer = true); actor(ANA, 0f, 0f, 180f, Poses.andar(t)) } }
            banda(0.56f); texto(0.1f, 0.68f, "Historia", cuerpo = 0.055f); texto(0.1f, 0.88f, "Relato", cuerpo = 0.055f)
            for (k in 1..5) vineta(k, 0.2f + (k - 1) * 0.155f, 0.6f, 0.145f, 0.15f, k == n, "$k"); for (k in 0..4) vineta(k, 0.2f + k * 0.155f, 0.8f, 0.145f, 0.15f, k == i, if (k <= i) "${orden[k]}" else "?")
        }
    },
    lamina("focalizacion", "Con Elena, sabemos lo que ella: ruido y una puerta. Si la película salta al otro lado, sabemos más que ella y todo cambia.", momento = 4.6f) {
        toma(3.4f, "Sabemos lo mismo que ella") { t -> encuadra(0f, 1.25f, 1.9f, 34f); salon(true, false); puerta(0.7f, 2.6f, 0f); actor(ELENA, -0.5f, 0.5f, 135f, gesto = Gesto.miedo); sonido(v(0.7, 1.2, 2.5), t) }
        toma(3.4f, "Sabemos más que ella") { t -> camara = Camara(v(0, 2.6, -5.2), v(0, 0.9, 0.4), 34f); cieloAbajo = color(0x101116); cieloArriba = color(0x0B0B0E); luz = Luz(v(-1, 2, -3), 0.85f, 0.45f); suelo(color(0x5A4A44)); caja(v(0, 0, 0.4), 0.12f, 2.2f, 2.8f, color(0x5B6170)); actor(ELENA, -1.1f, 0.3f, 90f, gesto = Gesto.miedo); actor(NICO, 1f, 0.2f, -90f, Poses.saludar(t), Gesto.alegre); poner(Bola(v(1.5, 0.95 + 0.05 * onda(t, 1f), 0), 0.2f, color(0xC8262C))) }
    },
    lamina("narrador-no-fiable", "Leo cuenta que fue valiente. La imagen lo repite de otra manera. ¿A cuál de las dos versiones le das crédito?", "flashback elipsis plantar-y-recoger", 1.5f) {
        toma(3.2f, "Lo que cuenta") { t -> encuadra(0f, 1.15f, 2f, 36f); calle(); grado = Grado(1.2f, 1.1f, tinte = color(0xFFE8C0)); actor(LEO, -0.4f, 0f, 60f, Pose(manoD = v(-0.32, 1.0, 0.05), manoI = v(0.32, 1.0, 0.05), cabeceo = -8f), Gesto.enfado); actor(BRUNO, 0.9f + 0.2f * t, 0.2f, 120f, Poses.andar(t)); subtitulo("«Me planté y se marchó.»") }
        toma(3.2f, "Lo que vemos después") { t -> encuadra(0f, 1.15f, 2f, 36f); calle(); grado = Grado(0.5f); actor(BRUNO, 0.7f, 0.2f, -70f, Poses.brazosCruzados, Gesto.enfado); actor(LEO, -0.5f - 0.5f * t, 0f, -90f, Poses.correr(t), Gesto.miedo) }
    },
    lamina("flashback", "La imagen pierde color y la mesa la ocupa una niña de hace cuarenta años. El relato vuelve atrás para explicar el ahora.", "elipsis montaje-alterno in-medias-res", 4.6f) {
        toma(2.8f, "Presente") { t -> encuadra(0f, 1.2f, 1.2f, 42f); cocina(); actor(MARTA, 0f, 0.3f, 15f, Pose(cabeceo = 10f)); taza(0.3f, 0.74f, 0.6f) }
        toma(3.4f, "Hace cuarenta años", entrada = Entrada.ENCADENADO) { t -> encuadra(0f, 1f, 1.5f, 40f); cocina(); grado = Grado(0.28f, 1.1f, tinte = color(0xFFDDA6), grano = 0.5f, vineta = 0.45f); actor(NICO.copia(Pelo.MELENA, abrigo = MARTA.abrigo, piel = MARTA.piel, colorPelo = color(0x3A2415)), -0.25f, 0.2f, 30f, Poses.saludar(t), Gesto.alegre); actor(ELENA, 0.6f, 0.4f, -40f, gesto = Gesto.alegre) }
    },
    lamina("in-medias-res", "Primer plano de la película y ya corren. ¿De qué huyen? La respuesta llegará después; el pulso, no.", "final-abierto tiempo-muerto flashback", 1f) {
        toma(3.6f) { t -> val z = 9f + t * 2.6f; camara = Camara(v(0.5 + 0.1 * temblor(t), 1.2 + 0.07 * temblor(t, 4f), z + 2.7f), v(0, 1.15, z), 28f, giro = 3f * temblor(t, 2f)); luz = Luz(v(-2, 2.4, 3)); calle(); farola(2.1f, 8f); farola(-2.1f, 13f); actor(ANA, -0.35f, z, 180f, Poses.correr(t), Gesto.miedo); actor(NICO, 0.4f, z + 0.2f, 180f, Poses.correr(t + 0.3f), Gesto.miedo) }
        toma(1.8f) { cieloAbajo = NEGRO; cieloArriba = NEGRO; grado = Grado(vineta = 0f); texto(0.5f, 0.5f, "TRES DÍAS ANTES", color(0xF5F5F7), 0.1f, serifa = true) }
    },
    lamina("conflicto", "Ella quiere salir; él ocupa la puerta. Dos deseos que no caben en el mismo hueco: ya hay escena.", "tiempo-muerto elipsis flashback", 2f) {
        toma(6f) { t -> val k = 0.08f * onda(t, 2.4f); encuadra(0f, 1.15f, 2.1f, 34f); salon(true, false); puerta(0.75f, 2.6f, 0f); actor(BRUNO, 0.75f, 1.7f, -40f, Poses.brazosCruzados, Gesto.enfado); actor(ANA, -0.55f + k, 0.9f, 60f, Pose(inclina = 8f, manoI = v(0.2, 1.1, 0.4)), Gesto.habla(t, -0.5f)); flecha(0.36f, 0.24f, 0.5f, 0.24f); flecha(0.64f, 0.24f, 0.53f, 0.24f, AMENAZA) }
    },
    lamina("incidente-desencadenante", "Un teléfono suena en una tarde cualquiera. A partir de aquí ya no se puede volver a la vida del primer plano.", "tiempo-muerto final-abierto flashback", 3.6f) {
        toma(2.4f, "La rutina") { t -> encuadra(0f, 1.05f, 1.9f, 36f); cocina(); telefono(0.35f, 0.74f, 0.75f); actor(LEO, -0.35f, 1.35f, 20f, Pose(manoI = v(0.2, 1.05 + 0.06 * onda(t, 2f), 0.35))) }
        toma(1.4f, "Algo irrumpe") { t -> encuadra(0f, 0.86f, 0.6f, 50f); cocina(); mesa(0f, 0f); telefono(0f, 0.74f + 0.01f * kotlin.math.abs(temblor(t * 5)), 0f, 0f); sonido(v(0, 0.9, 0), t * 1.6f, AMENAZA) }
        toma(2.6f, "Ya nada es igual") { t -> encuadra(0f, 1.5f, 0.8f, 50f); cocina(); val k = suave(t, 0.8f, 1.6f); actor(LEO, 0f, 0f, 8f, Pose(manoI = v(0.17, 1.58, 0.1)), Gesto(cejas = -k, ojos = 1 + 0.3f * k, abierta = 0.5f * k)) }
    },
    lamina("tres-actos", "Planteamiento, confrontación, resolución. Es un mapa útil, no una ley: hay grandes películas que lo ignoran.", momento = 5f) {
        toma(9f) { t ->
            val a = (t / 3).toInt().coerceIn(0, 2); encuadra(0f, 0.85f, 2.5f, 36f)
            when (a) { 0 -> { campo(); actor(ANA, -0.3f, 0f, 60f, Poses.andar(t)); actor(NICO, 1f, 0f, -60f, Poses.saludar(t), Gesto.alegre) }; 1 -> { calle(); actor(BRUNO, 0.7f, 0f, -80f, Poses.senalar(), Gesto.enfado); actor(ANA, -0.6f, 0f, 80f, Pose(inclina = -6f), Gesto.miedo) }; else -> { campo(atardecer = true); actor(ANA, -0.25f, 0f, 180f); actor(NICO, 0.35f, 0f, 180f) } }
            banda(0.62f); curva(listOf(0.1f, 0.28f, 0.2f, 0.5f, 0.42f, 0.72f, 1f, 0.35f, 0.25f), t / 9f, y = 0.67f, h = 0.18f); for (x in listOf(0.28f, 0.72f)) linea(x, 0.65f, x, 0.98f, conAlfa(BLANCO, 0.4f), 0.004f, true)
            listOf("Planteamiento", "Confrontación", "Resolución").forEachIndexed { i, s -> texto(listOf(0.16f, 0.5f, 0.86f)[i], 0.94f, s, if (i == a) ORO else color(0xC8C8D0), 0.055f) }
        }
    },
    lamina("punto-de-giro", "Avanzaba tranquila hasta que abre la maleta. La línea cambia de rumbo: la misma historia es ya otra.", "tiempo-muerto flashback final-abierto", 3.2f) {
        toma(6.5f) { t -> val k = suave(t, 2.4f, 2.8f); encuadra(0f, 0.98f, 2f, 36f); salon(true, false); mesa(0.3f, 0.1f, 0.9f, 0.6f); maletin(0.3f, 0.74f, 0.1f); if (k > 0.5f) destello(v(0.3, 1.15, 0.05), 0.09f, ORO); actor(ELENA, -0.35f, 0.4f, 45f, Pose(manoI = v(0.25, 1.05, 0.4), inclina = 8f - 14f * k), if (k > 0.5f) Gesto.miedo else Gesto.neutro)
            banda(0.74f); linea(0.06f, 0.9f, 0.06f + 0.42f * recta(t, 0f, 2.4f), 0.9f, conAlfa(BLANCO, 0.7f), 0.014f); if (t > 2.4f) { val f = recta(t, 2.4f, 5.5f); linea(0.48f, 0.9f, 0.48f + 0.42f * f, 0.9f - 0.1f * f, ORO, 0.014f); disco(0.48f, 0.9f, 0.03f, ORO) } }
    },
    lamina("climax", "Cara a cara, sin salida ni aplazamiento. Todo lo que la película ha sembrado se decide en esta mirada.", "tiempo-muerto in-medias-res elipsis", 3f) {
        toma(2f) { t -> camara = Camara(v(0, 1.0, -5.5 + 0.2 * t), v(0, 1.3, 0), 34f); luz = Luz(v(0, 1.5, 3), 0.25f, 0.18f, contra = 1f); campo(atardecer = true, arboles = false); actor(ANA, -1.3f, 0f, 90f); actor(BRUNO, 1.3f, 0f, -90f) }
        toma(1.5f) { t -> encuadra(0f, 1.52f, 0.62f - 0.1f * t, 65f); campo(atardecer = true, arboles = false); actor(ANA, 0f, 0f, 20f, gesto = Gesto.enfado) }
        toma(1.5f) { t -> encuadra(0f, 1.7f, 0.6f - 0.1f * t, 65f); campo(atardecer = true, arboles = false); actor(BRUNO, 0f, 0f, -20f, gesto = Gesto.enfado) }
        toma(2f) { t -> encuadra(0f, 1.15f, 2.4f, 36f); campo(atardecer = true, arboles = false); actor(ANA, -0.9f + t * 0.35f, 0f, 90f, Poses.correr(t), Gesto.enfado); actor(BRUNO, 0.9f - t * 0.35f, 0f, -90f, Poses.correr(t), Gesto.enfado); banda(0.8f); curva(listOf(0f, 0.2f, 0.35f, 0.55f, 1f, 0.2f), 0.72f + 0.04f * t, y = 0.82f, h = 0.15f) }
    },
    lamina("arco-de-personaje", "El mismo Leo, tres escenas. No te fijes en lo que le pasa, sino en lo que hace al final que al principio no podía.", "macguffin suspense in-medias-res", 5.2f) {
        toma(2.2f, "No se atreve") { t -> encuadra(0f, 1.1f, 2.1f, 36f); calle(); actor(LEO, -0.6f, 0f, 30f, Poses.abatida, Gesto.triste); actor(BRUNO, 0.7f, 0.4f, -60f, Poses.brazosCruzados, Gesto.enfado) }
        toma(2.2f, "Duda") { t -> encuadra(0f, 1.1f, 2.1f, 36f); calle(); actor(LEO, -0.35f, 0f, 60f, Pose(cabeceo = 6f)); actor(BRUNO, 0.7f, 0.4f, -60f, Poses.brazosCruzados, Gesto.enfado) }
        toma(2.6f, "Da el paso") { t -> val k = suave(t, 0.3f, 1.3f); encuadra(0f, 1.1f, 2.1f, 36f); calle(); actor(LEO, -0.2f + 0.2f * k, 0f, 70f, Poses.senalar(k), Gesto.enfado); actor(BRUNO, 0.7f + 0.25f * k, 0.4f, -60f, Pose(inclina = -8f * k), Gesto(cejas = -0.8f * k, ojos = 1.2f)) }
    },
    lamina("suspense", "Sabemos que hay una bomba bajo la mesa. Ellos hablan de fútbol. La espera, no el estallido, es lo que aprieta.", "macguffin final-abierto tiempo-muerto", 2.5f) {
        toma(3.6f, "Lo que sabemos") { t -> encuadra(0f, 0.75f, 1.8f, 36f); salon(mesa = false); mesa(0f, 0.6f, 1.2f, 0.7f); bomba(0f, 0f, 0.45f, t); actor(ANA, -0.85f, 0.7f, 75f, Poses.sentada, Gesto.habla(t, 0.8f)); actor(LEO, 0.85f, 0.7f, -75f, Poses.sentada, Gesto.alegre); senala(v(0.02, 0.16, 0.45), 0.24f, AMENAZA) }
        toma(2.2f, "El tiempo corre") { t -> encuadra(0f, 1.6f, 0.9f, 50f, z = 2.5f); habitacion(ventana = null, cuadro = false); reloj(0f, 1.6f, 2.5f, 0.32f, 0.93f + t * 0.02f) }
        toma(2.4f, "Lo que ignoran") { t -> encuadra(0f, 1.05f, 1.0f, 45f, z = 0.6f); salon(mesa = false); mesa(0f, 0.6f, 1.2f, 0.7f); actor(ANA, -0.5f, 0.7f, 60f, Poses.sentada, Gesto.habla(t, 0.9f)); actor(LEO, 0.5f, 0.7f, -60f, Poses.sentada, Gesto.alegre) }
    },
    lamina("ironia-dramatica", "Bruno está justo detrás. Nosotros lo vemos; ella sonríe. Saber más que el personaje nos vuelve cómplices e impotentes.", "flashback macguffin final-abierto", 3f) {
        toma(6f) { t -> encuadra(0f, 1.3f, 1.6f, 36f); salon(true, false); actor(BRUNO, 0.6f - 0.12f * t, 2f - 0.17f * t, 10f, Pose(manoD = v(-0.2, 1.3, 0.4)), Gesto.enfado); actor(ANA, -0.35f, 0f, -15f, Pose(manoI = v(0.12, 1.2, 0.3)), Gesto.habla(t, 0.9f)); subtitulo("«Tranquilo, estoy sola en casa.»") }
    },
    lamina("macguffin", "Todos quieren el maletín. ¿Qué hay dentro? Da igual: su único trabajo es que corran detrás.", "suspense flashback tiempo-muerto", 2f) {
        toma(6f) { t -> val x = -1.7f + t * 0.65f; encuadra(0f, 0.95f, 2.4f, 34f); calle(false); actor(ANA, x + 0.9f, 0f, 90f, Poses.correr(t), Gesto.miedo); maletin(x + 1.12f, 0.42f + 0.05f * onda(t, 0.6f), -0.25f, brillo = true); actor(LEO, x - 0.2f, 0.1f, 90f, Poses.correr(t + 0.2f), Gesto.enfado); actor(BRUNO, x - 1.2f, 0.2f, 90f, Poses.correr(t + 0.4f), Gesto.enfado); texto(0.5f, 0.12f, "¿?", ORO, 0.16f, serifa = true) }
    },
    lamina("plantar-y-recoger", "En la primera escena el paraguas solo decora. En la última, salva. Por eso lo vimos dos segundos de más.", "flashback tiempo-muerto in-medias-res", 5f) {
        toma(3f, "Se planta") { t -> encuadra(0f, 1.1f, 2f, 36f); salon(mesa = false); paraguas(1.05f, 1.6f, false); actor(ANA, -0.3f, 0.3f, 15f, gesto = Gesto.habla(t)); if (t > 1.6f) senala(v(1.08, 0.5, 1.6), 0.55f) }
        toma(3f, "Se recoge") { t -> encuadra(0f, 1.38f, 2.2f, 36f); calle(); actor(ANA, -0.3f, 0f, 15f, Pose(manoI = v(0.3, 1.2, 0.12)), Gesto.alegre); actor(NICO, 0.3f, 0f, -15f, gesto = Gesto.alegre); paraguas(0.02f, -0.12f, true); repeat(46) { i -> val x = (i * 0.618f) % 1f; val y = ((i * 0.37f + t * 1.7f) % 1.1f) - 0.1f; if (x !in 0.3f..0.71f || y < 0.12f) linea(x, y, x - 0.008f, y + 0.07f, conAlfa(color(0xCFE0FF), 0.5f), 0.004f) } }
    },
    lamina("motivo", "Una ventana abierta, una jaula, una cometa: siempre algo que quiere volar. La repetición con cambios construye sentido.", "suspense macguffin in-medias-res", 4.8f) {
        fun Escena.pajaro(x: Float, y: Float, z: Float, t: Float, s: Float = 1f) { val a = 0.1 * sin(t * 12) * s; poner(v(x, y, z), listOf(Trazo(listOf(v(x - 0.2 * s, y + a, z), v(x - 0.07 * s, y + 0.05 * s, z), v(x, y, z), v(x + 0.07 * s, y + 0.05 * s, z), v(x + 0.2 * s, y + a, z)), color(0xF3F0E8), 0.035f * s)), sombra = false) }
        toma(2.2f, "Al otro lado del cristal") { t -> encuadra(-1.2f, 1.5f, 1.9f, 38f); salon(mesa = false); actor(NICO, -0.7f, 1.2f, 200f, Pose(cabeceo = -12f)); pajaro(-1.95f + 0.2f * t, 1.8f + 0.08f * onda(t, 1f), 2.5f, t, 0.7f) }
        toma(2.2f, "En una jaula") { t -> encuadra(0f, 1.3f, 1.3f, 45f); salon(true, false); val p = ArrayList<Pieza3>(); for (i in 0..11) { val a = i * Math.PI / 6; p += Trazo(listOf(v(0.26 * cos(a), 1.05, 0.26 * sin(a)), v(0.26 * cos(a), 1.5, 0.26 * sin(a)), v(0, 1.72, 0)), ORO, 0.011f) }; p += Trazo((0..20).map { val a = it * Math.PI / 10; v(0.26 * cos(a), 1.05, 0.26 * sin(a)) }, ORO, 0.02f); p += Trazo(listOf(v(0, 1.72, 0), v(0, 3, 0)), color(0x8E8A80), 0.01f); poner(v(0, 1.4, 0.3), p); pajaro(0.02f, 1.28f, 0f, t * 0.25f, 0.62f) }
        toma(2.6f, "En una cometa") { t -> camara = Camara(v(0, 1.0, -5), v(0.3, 1.9, 0), 32f); campo(); actor(NICO, -0.9f, 0f, 60f, Pose(manoI = v(0.25, 1.75, 0.3)), Gesto.alegre); val x = 1.5f + 0.2f * onda(t, 2f); val y = 3f + 0.15f * onda(t, 1.3f); poner(v(x, y, 1), listOf(Trazo(listOf(v(-0.62, 1.2, -0.05), v(0.4, 1.9, 0.5), v(x, y - 0.3, 1)), color(0xF3F0E8), 0.008f), Cara(listOf(v(x, y - 0.4, 1), v(x + 0.28, y, 1), v(x, y + 0.3, 1), v(x - 0.28, y, 1)), color(0xF3F0E8), directa = 1f, borde = ORO)), sombra = false, ordenar = false) }
    },
    lamina("tema", "«La libertad» no es un tema: es una palabra. «¿Qué perdemos al protegernos?» sí lo es, y todo en la escena la discute.", momento = 4.4f) {
        toma(7f) { t -> encuadra(0f, 1.3f, 2.1f, 34f); salon(true, false); marcoPuerta(-0.6f, x = 0.1f, hueco = 1.5f); actor(NICO, -0.25f, 1.6f, 200f); actor(MARTA, 0.45f, 0.9f, -30f, Poses.brazosCruzados, Gesto.triste); banda(0.76f); if (t < 2.8f) { texto(0.5f, 0.88f, "La libertad", color(0xC8C8D0), 0.1f, serifa = true); linea(0.36f, 0.885f, 0.36f + 0.28f * suave(t, 1.8f, 2.4f), 0.885f, AMENAZA, 0.01f) } else texto(0.5f, 0.88f, "¿Qué perdemos al protegernos?", ORO, 0.092f, serifa = true) }
    },
    lamina("subtexto", "Dice «estoy bien» y se abraza el cuerpo, sin mirarle. La frase va por un lado y la escena, por otro: lee la distancia.", "narrador-no-fiable macguffin in-medias-res", 1.8f) {
        toma(6f) { t -> encuadra(0f, 1.3f, 1.5f, 40f); salon(true); actor(ELENA, -0.35f, 0f, -38f, Pose(manoD = v(0.12, 1.12, 0.22), manoI = v(-0.12, 1.16, 0.22), cabeceo = 12f), if (t < 3f) Gesto.habla(t, -0.4f) else Gesto.triste); actor(LEO, 0.55f, 0.6f, -50f); subtitulo("—Estoy bien, de verdad."); if (t > 2.6f) texto(0.24f, 0.12f, "No te vayas.", conAlfa(ORO, suave(t, 2.6f, 3.4f)), 0.085f, serifa = true, cursiva = true) }
    },
    lamina("significado-sintomatico", "Anuncio alegre de una cocina «moderna». La película no lo señala, pero dice mucho de su época quién sirve y quién espera sentado.", momento = 4.6f) {
        toma(7f) { t -> encuadra(0f, 1.05f, 2.1f, 36f); cocina(); grado = Grado(0.75f, 1.12f, tinte = color(0xFFE6B4), grano = 0.4f); silla(0.65f, 1f, -60f); actor(LEO, 0.65f, 0.9f, -40f, Poses.sentada, Gesto.alegre); actor(ELENA, -0.6f, 0.3f, 60f, Pose(manoD = v(-0.18, 1.05, 0.38), manoI = v(0.18, 1.05, 0.38)), Gesto.alegre); poner(v(-0.3, 1.05, 0.1), listOf(Capsula(v(-0.3, 1.08, 0.12), v(-0.1, 1.08, 0.06), 0.05f, 0.05f, color(0xE9E4D8)))); texto(0.5f, 0.1f, "¡La cocina del mañana!", color(0xC8262C), 0.095f, serifa = true, cursiva = true); if (t > 3f) { senala(v(-0.6, 1.1, 0.3), 0.48f); senala(v(0.65, 0.9, 0.9), 0.46f); texto(0.5f, 0.93f, "¿Qué da por normal?", ORO, 0.075f) } }
    },
    lamina("tension-dramatica", "Un vaso al borde y un niño que juega. La pregunta («¿caerá?») sostiene la escena mientras no se responda.", "tiempo-muerto flashback elipsis", 3f) {
        toma(7f) { t -> encuadra(0f, 0.95f, 1.7f, 38f); salon(mesa = false); mesa(-0.35f, 0.3f, 1.2f); val m = 0.05f * temblor(t * 0.7f) * suave(t, 0f, 6f) * 1.6f; poner(v(0.2, 0.85, 0.1), listOf(Capsula(v(0.22, 0.78, 0.1), v(0.22 + m, 0.92, 0.1), 0.045f, 0.055f, conAlfa(color(0xBFE0F2), 0.85f)))); actor(NICO, 0.65f, 0.6f, -20f + 20f * onda(t, 1.2f), Pose(manoD = v(-0.45 - 0.12 * onda(t, 1.2f), 1.25, 0.1), manoI = v(0.45 + 0.12 * onda(t, 1.2f), 1.25, 0.1)), Gesto.alegre); banda(0.8f); curva(listOf(0.1f, 0.3f, 0.25f, 0.55f, 0.5f, 0.8f, 1f), t / 7f, y = 0.83f, h = 0.13f, c = AMENAZA) }
    },
    lamina("tiempo-muerto", "Ella espera el café. No avanza la trama; avanza el tiempo. Si te aburres, pregúntate qué has empezado a notar.", "climax punto-de-giro suspense", 3f) {
        toma(9f) { t -> encuadra(0.1f, 1.1f, 2.0f, 34f); cocina(); caja(v(2.4, 0.95, 2.1), 0.3f, 0.3f, 0.25f, color(0x2A2C33)); taza(0.3f, 0.74f, 0.8f); actor(ANA, 0.9f, 1.5f, -70f + 6f * onda(t, 9f), Pose(manoD = v(-0.2, 0.86, 0.14), cabeceo = 8f + 6f * onda(t, 6f), giroCabeza = 20f * onda(t, 8f))) }
    },
    lamina("final-abierto", "Leo llega al cruce y la película termina antes de que elija. La duda no es un descuido: se queda contigo.", "climax tres-actos punto-de-giro", 2.6f) {
        toma(4.6f) { t -> camara = Camara(v(0, 2.2, -5.4), v(0, 1.2, 3), 30f); campo(atardecer = true, arboles = false); for (s in listOf(-1, 1)) fondo(Cara(listOf(v(-0.7, 0.005, -8), v(0.7, 0.005, -8), v(0.7, 0.005, 1), v(s * 9 + 1.2, 0.005, 26), v(s * 9 - 1.2, 0.005, 26), v(-0.7, 0.005, 1)), color(0xC9A57A))); actor(LEO, 0f, -2f + 2.2f * suave(t, 0f, 2.2f), 180f, if (t < 2f) Poses.andar(t) else Pose(giroCabeza = 35f * onda(t - 2f, 2.6f))) }
        toma(2.2f) { cieloAbajo = NEGRO; cieloArriba = NEGRO; grado = Grado(vineta = 0f); texto(0.5f, 0.5f, "¿FIN?", color(0xF5F5F7), 0.16f, serifa = true) }
    },
    lamina("genero", "Sombrero y polvo, sombra y lluvia, máscara y pasillo. En dos segundos ya sabes a qué juego te invitan.", "duracion-media-de-plano elipsis macguffin", 0.9f) {
        toma(2f, "Wéstern") { t -> encuadra(0f, 1.25f, 1.9f, 34f, eleva = -4f); desierto(); actor(BRUNO.copia(abrigo = color(0x8A5A34), colorPelo = color(0x5B3A22)), 0f, 0f, 0f, Pose(manoD = v(-0.33, 0.95, 0.08), manoI = v(0.33, 0.95, 0.08)), Gesto.enfado) }
        toma(2f, "Cine negro") { t -> encuadra(0.2f, 1.25f, 1.7f, 38f); grado = Grado(0f, 1f, 1.2f); luz = Luz(v(-2.4, 1.4, -2), 0.9f, 0.1f, dureza = 0.95f, sombra = 0.75f); sombraPared = 2.4f; habitacion(color(0x8E8E8E), z = 2.4f, ventana = null, cuadro = false); actor(BRUNO, -0.2f, 1f, -25f); for (i in 0..6) linea(0f, 0.08f + i * 0.14f, 1f, 0.02f + i * 0.14f, conAlfa(NEGRO, 0.35f), 0.05f) }
        toma(2f, "Terror") { t -> encuadra(0f, 1.25f, 1.6f, 26f, giro = 8f); luz = Luz(v(0.4, -1.2, -1), 0.8f, 0.07f, color = color(0xBFE8C8), dureza = 0.9f); pasillo(color(0x4C5A52)); actor(ELENA, -0.35f, 0f, 15f, gesto = Gesto.miedo); actor(extra(color(0x2A2C30), 1.95f), 0.45f, 3f - 0.5f * t, 0f, detalle = false) }
        toma(2f, "Musical") { t -> encuadra(0f, 1.15f, 2.3f, 34f); luz = Luz(relleno = 0.55f, contra = 0.6f); cieloAbajo = color(0xC2437A); cieloArriba = color(0x5E2A8A); suelo(color(0x7A3A9A)); for (i in -2..2) destello(v(i * 1.3, 3, 3), 0.08f, color(0xFFE08A)); listOf(ANA, LEO, ELENA).forEachIndexed { i, a -> actor(a, (i - 1) * 0.95f, 0f, 0f, Pose(manoD = v(-0.45, 1.5 + 0.35 * onda(t, 0.8f), 0.05), manoI = v(0.45, 1.5 - 0.35 * onda(t, 0.8f), 0.05), pieI = v(0.1 + 0.18 * kotlin.math.abs(onda(t, 1.6f)), 0.05, 0)), Gesto.alegre) } }
    },
    lamina("tono", "Leo resbala. Primero, luz alegre y plano abierto; después, luz fría y plano cerrado. Mismo hecho, otra actitud.", "elipsis eje-de-180 flashback", 1.4f) {
        fun caida(k: Float) = Pose(cadera = v(0, entre(0.94f, 0.3f, k), -0.1 * k), pieD = v(-0.1, 0.05 + 0.3 * k, 0.55 * k), pieI = v(0.1, 0.05 + 0.12 * k, 0.6 * k), manoD = v(-0.5, entre(0.9f, 0.75f, k) + 0.4f * onda(k, 2f), 0), manoI = v(0.5, entre(0.9f, 0.75f, k) + 0.4f * onda(k, 2f), 0), inclina = -28f * k)
        toma(3f, "Con humor") { t -> encuadra(0f, 0.95f, 2.1f, 34f); luz = Luz(relleno = 0.5f); calle(false); grado = Grado(1.25f, 1.08f); actor(LEO, 0f, 0f, 70f, if (t < 0.9f) Poses.andar(t) else caida(suave(t, 0.9f, 1.25f)), if (t > 0.9f) Gesto(ojos = 1.35f, abierta = 0.8f, cejas = -0.6f) else Gesto.alegre); actor(NICO, 1.1f, 0.5f, -70f, if (t > 1.3f) Poses.triunfo else Poses.quieta, Gesto.alegre) }
        toma(3.4f, "Con gravedad") { t -> encuadra(0f, 0.8f, 1.2f, 45f, eleva = 12f); luz = Luz(v(-2, 2, 0), 0.5f, 0.16f); calle(sinLuces = true); grado = Grado(0.35f, tinte = color(0xC4D4F0)); actor(LEO, 0f, 0f, 70f, caida(suave(t, 0.2f, 0.9f)), if (t > 1.2f) Gesto(boca = -0.8f, cejas = -1f, ojos = 0.5f) else Gesto.miedo) }
    },
    lamina("autoria", "Tres películas distintas y siempre lo mismo: una figura de espaldas, un marco y una luz al fondo. Alguien insiste.", momento = 0.9f) {
        toma(2.2f, "Película de 1998") { t -> camara = Camara(v(0, 1.35, -3.4), v(0, 1.2, 2), 32f); salon(true, false); actor(ELENA, 0f, 0.8f, 180f); marcoPuerta(-1f, hueco = 1.2f) }
        toma(2.2f, "Película de 2006") { t -> camara = Camara(v(0, 1.35, -3.4), v(0, 1.2, 2), 32f); campo(atardecer = true); actor(LEO, 0f, 0.8f, 180f); marcoPuerta(-1f, hueco = 1.2f, c = color(0x2B2420)) }
        toma(2.2f, "Película de 2019") { t -> camara = Camara(v(0, 1.35, -3.4), v(0, 1.2, 2), 32f); calle(); farola(0.9f, 6f); actor(NICO, 0f, 0.8f, 180f); marcoPuerta(-1f, hueco = 1.2f, c = color(0x15161B)) }
    },
    lamina("intertextualidad", "Una escalinata, un cochecito que cae. Quien reconozca a Eisenstein verá dos películas a la vez.", momento = 1.8f) {
        toma(6f) { t -> val k = (t * 0.45f) % 2.6f; encuadra(0f, 1.25f, 3.5f, 36f, lado = -24f, eleva = 12f); luz = Luz(v(-1.6, 3, -0.7), 0.85f, 0.3f); cieloAbajo = color(0xC9CBC8); cieloArriba = color(0x8E979C); suelo(color(0x8E8C86)); grado = Grado(0.12f, 1f, 1.15f, grano = 0.7f)
            for (i in 7 downTo 0) caja(v(0, 0, 1f + i * 0.42f), 5f, 0.18f * (i + 1), 0.42f, color(0xC7C3B8), sombra = false); val z = 3.8f - k * 1.35f; val y = 0.18f * (((z - 0.8f) / 0.42f).coerceIn(-0.0f, 8f)); val a = 0.03f * temblor(t * 3)
            poner(v(0, y + 0.5f, z), listOf(Capsula(v(-0.2, y + 0.5 + a, z), v(0.22, y + 0.5 + a, z), 0.19f, 0.17f, color(0x2A2B30)), Bola(v(-0.16, y + 0.68 + a, z), 0.19f, color(0x3A3C43)), Trazo(listOf(v(0.3, y + 0.55 + a, z), v(0.52, y + 0.85 + a, z)), color(0xC9CBD2), 0.022f)) + listOf(-0.2, 0.22).map { x -> Bola(v(x, y + 0.17 + a, z - 0.12), 0.13f, color(0xB9BBC2)) }, ordenar = false); actor(ELENA, -1.3f, 4f, 40f, Pose(manoI = v(0.3, 1.5, 0.5)), Gesto.miedo, suelo = 1.35f) }
    },
)
