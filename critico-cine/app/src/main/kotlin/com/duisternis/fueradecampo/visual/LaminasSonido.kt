package com.duisternis.fueradecampo.visual

import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

private val CEL = color(0x8FC1E8); private val VER = color(0x8ACB9F); private val NAR = color(0xF0A868); private val ROS = color(0xE58F8F)
/** Golpe que decae: pasos, portazos, disparos. */
internal fun golpe(s: Float, vararg en: Float, cola: Float = 0.18f) = en.maxOf { e -> if (s < e) 0f else max(0f, 1 - (s - e) / cola) }
private fun tramo(s: Float, a: Float, b: Float, n: Float = 0.8f) = if (s in a..b) n else 0f
private fun Escena.notas(x: Float, y: Float, t: Float, c: Int = ORO) = repeat(3) { i -> val k = (t * 0.45f + i / 3f) % 1f; texto(x + 0.05f * sin(k * 6 + i) + i * 0.04f, y - 0.3f * k, if (i % 2 == 0) "♪" else "♫", conAlfa(c, 1 - k), 0.12f) }
internal fun Escena.lluvia(t: Float, n: Int = 46) = repeat(n) { i -> val x = (i * 0.618f) % 1f; val y = ((i * 0.37f + t * 1.7f) % 1.15f) - 0.1f; linea(x, y, x - 0.008f, y + 0.07f, conAlfa(color(0xCFE0FF), 0.4f), 0.004f) }

internal val laminasSonido = listOf(
    lamina("sonido-diegetico", "La radio está en la mesa y Leo mueve la cabeza al compás. Ellos también lo oyen: el sonido vive en su mundo.", "musica-extradiegetica voz-en-off silencio", 2f) {
        toma(6f) { t -> encuadra(0f, 1.05f, 1.9f, 36f); salon(); radio(0.35f, 0.74f, 0.85f); actor(LEO, -0.45f, 0.3f, 30f, Pose(giroCabeza = 9f * onda(t, 1f), cabeceo = 6f * onda(t, 0.5f), manoI = v(0.33, 1.02 + 0.05 * onda(t, 0.5f), 0.3)), Gesto.alegre); sonido(v(0.35, 0.9, 0.7), t); notas(0.68f, 0.45f, t) }
    },
    lamina("musica-extradiegetica", "Nadie en la escena toca ni escucha. La música está en la sala, a nuestro lado, y nos dice cómo mirar ese desierto.", "sonido-diegetico foley sonido-ambiente", 2f) {
        toma(6.5f) { t -> camara = Camara(v(0, 1.8, -9), v(0.6, 2.1, 0), 34f); desierto(); actor(LEO, -2f + t * 0.5f, 0f, 90f, Poses.andar(t)); recuadro(0f, 0.8f, 1f, 0.2f, color(0x0A0A0C), relleno = true); for (i in 0..10) disco(0.05f + i * 0.09f, 0.94f, 0.05f, color(0x26262C)); for (i in 0..4) { val a = 0.06f * onda(t, 1.4f, i * 0.05f); linea(0.18f + i * 0.16f, 0.95f, 0.2f + i * 0.16f + a, 0.82f, ORO, 0.01f) }; notas(0.2f, 0.75f, t); notas(0.75f, 0.75f, t + 0.5f) }
    },
    lamina("sonido-fuera-de-campo", "Oímos los pasos antes de ver a nadie. Elena mira hacia un lado que el cuadro no enseña: el sonido lo agranda.", "musica-extradiegetica voz-en-off leitmotiv", 3f) {
        toma(6.5f) { t -> val k = suave(t, 1.4f, 2f); encuadra(0f, 1.3f, 1.4f, 38f); salon(true); actor(ELENA, -0.35f, 0.3f, entre(-10f, 62f, k), gesto = Gesto(cejas = -0.7f * k, ojos = 1 + 0.2f * k)); if (t > 1f) sonido(v(6, 1, 0.3), t); subtitulo(if (t > 1f) "[ pasos en la escalera ]" else "") }
    },
    lamina("sonido-acusmatico", "Una voz sin cuerpo. Mientras no veamos quién habla, parece estar en todas partes y saberlo todo.", "sonido-directo musica-preexistente foley", 2f) {
        toma(6f) { t -> encuadra(0f, 1.35f, 1.4f, 36f); luz = Luz(v(-1.5, 2, -1.5), 0.6f, 0.12f, dureza = 0.8f); pasillo(color(0x5B616E)); actor(NICO, 0f, 0f, 25f * onda(t, 4f), Pose(cabeceo = -20f, giroCabeza = 30f * onda(t, 3f)), Gesto.miedo); for (x in listOf(-1.42f, 1.42f)) sonido(v(x, 2.3, 1.5), t, CEL, 0.8f); subtitulo("«Sé dónde estás…»") }
    },
    lamina("valor-anadido", "El plano es idéntico las dos veces. Cambia el sonido y juraríamos que ha cambiado la cara.", "sonido-directo foley leitmotiv", 1.4f) {
        fun Escena.igual() { encuadra(0f, 1.45f, 0.95f, 45f); campo(); actor(ANA, 0f, 0f, 0f); recuadro(0f, 0.8f, 1f, 0.2f, conAlfa(color(0x0D0D0F), 0.85f), relleno = true) }
        toma(3f, "Con pájaros y una guitarra") { t -> igual(); notas(0.14f, 0.7f, t, VER); texto(0.5f, 0.9f, "¿serena?", VER, 0.09f, serifa = true, cursiva = true) }
        toma(3f, "Con un zumbido grave") { t -> igual(); for (i in 0..36) { val h = 0.04f * abs(sin(i * 0.7f + t * 9)); linea(0.05f + i * 0.025f, 0.73f - h, 0.05f + i * 0.025f, 0.73f + h, ROS, 0.008f) }; texto(0.5f, 0.9f, "¿amenazada?", ROS, 0.09f, serifa = true, cursiva = true) }
    },
    lamina("sincresis", "El golpe suena justo cuando el puño toca la mesa y ya no puedes separarlos, aunque se grabara con un melón.", "puente-sonoro voz-en-off sonido-ambiente", 1.65f) {
        toma(6f) { t ->
            val c = t % 2f; val k = if (c < 1.4f) suave(c, 0.5f, 1.2f) else 1 - suave(c, 1.4f, 1.5f); val pega = c in 1.5f..1.85f
            encuadra(0f, 1.15f, 1.5f, 40f); salon(mesa = false); mesa(0f, 0f, 1.3f, 0.6f); actor(BRUNO.copia(Pelo.CORTO), 0f, 0.55f, 0f, Pose(manoI = v(0.18, 0.78 + 0.75 * k, 0.42)), Gesto.enfado)
            if (pega) { sonido(v(0.18, 0.8, -0.1), 0.2f + (c - 1.5f), ORO); texto(0.72f, 0.45f, "¡PUM!", ORO, 0.16f) }
            pistas(Pista("Imagen", CEL) { s -> golpe(s % 2f, 1.5f) }, Pista("Sonido", ORO) { s -> golpe(s % 2f, 1.5f) }, ventana = 4f)
        }
    },
    lamina("contrapunto-sonoro", "Un duelo bajo una música de feria. La distancia entre lo que ves y lo que oyes es donde aparece la idea.", "sincresis sonido-directo foley", 2f) {
        toma(6.5f) { t -> encuadra(0f, 1.0f, 2f, 36f); luz = Luz(relleno = 0.32f, clave = 0.55f); campo(sol = false, arboles = false); grado = Grado(0.45f); arbol(-2.6f, 4f, 4f, seco = true); caja(v(0, 0, 0.8), 1.9f, 0.45f, 0.6f, color(0x3E261A)); actor(ELENA, -1.2f, 0.7f, 30f, Poses.abatida, Gesto.triste); actor(BRUNO, 1.2f, 0.8f, -30f, Poses.abatida, Gesto.triste); notas(0.2f, 0.5f, t, NAR); notas(0.72f, 0.45f, t + 0.7f, ROS); subtitulo("[ música de tiovivo ]") }
    },
    lamina("musica-anempatica", "Marta llora y la caja de música sigue girando, exacta y ajena. Que al mundo no le importe duele más.", "voz-en-off foley puente-sonoro", 2f) {
        toma(6.5f) { t -> encuadra(0f, 1.1f, 1.4f, 42f); salon(true, mesa = false); mesa(0.35f, 0.2f, 0.9f, 0.6f); actor(MARTA, -0.35f, 0.5f, 30f, Pose(cabeceo = 24f, inclina = 8f, manoD = v(-0.08, 1.45, 0.2)), Gesto(boca = -0.9f, cejas = -1f, ojos = 0.7f, lagrima = true))
            poner(v(0.45, 0.85, 0.1), carasCaja(v(0.45, 0.74, 0.1), 0.26f, 0.1f, 0.2f, color(0x7A2F3C)) + listOf(Capsula(v(0.45, 0.88, 0.1), v(0.45, 0.98, 0.1), 0.05f, 0.022f, color(0xF3D9E0)), Bola(v(0.45, 1.03, 0.1), 0.026f, color(0xE8B48E)), Capsula(v(0.45, 0.97, 0.1), v(0.45 + 0.09 * cos(t * 4), 1.07, 0.1 + 0.09 * sin(t * 4)), 0.01f, 0.008f, color(0xE8B48E)), Capsula(v(0.45, 0.97, 0.1), v(0.45 - 0.09 * cos(t * 4), 1.07, 0.1 - 0.09 * sin(t * 4)), 0.01f, 0.008f, color(0xE8B48E))), ordenar = false)
            notas(0.68f, 0.45f, t); subtitulo("[ la melodía sigue, alegre ]") }
    },
    lamina("leitmotiv", "Las mismas cuatro notas cada vez que aparece Bruno. A la tercera, basta con oírlas para sentir que está cerca.", "sonido-ambiente silencio sonido-directo", 1f) {
        fun Escena.tema(t: Float) { listOf(0.62f, 0.5f, 0.56f, 0.38f).forEachIndexed { i, y -> if (t > 0.25f + i * 0.28f) { disco(0.72f + i * 0.065f, y * 0.4f + 0.05f, 0.026f, ORO); linea(0.735f + i * 0.065f, y * 0.4f + 0.05f, 0.735f + i * 0.065f, y * 0.4f - 0.06f, ORO, 0.007f) } }; for (i in 0..4) linea(0.68f, 0.13f + i * 0.04f, 0.97f, 0.13f + i * 0.04f, conAlfa(BLANCO, 0.25f), 0.003f) }
        toma(2.2f, "Primera vez") { t -> encuadra(0f, 1.2f, 2f, 36f); calle(); farola(-1.9f, 2.4f); actor(BRUNO, -0.4f, 1f - t * 0.3f, 0f, Poses.andar(t)); tema(t) }
        toma(2.2f, "Otra vez") { t -> encuadra(0f, 1.2f, 2f, 36f); pasillo(); actor(BRUNO, -0.3f, 3f - t * 0.6f, 0f, Poses.andar(t)); tema(t) }
        toma(2.8f, "Ya no hace falta verlo") { t -> encuadra(-0.2f, 1.3f, 1.3f, 40f); salon(true); actor(ELENA, -0.4f, 0f, entre(0f, 70f, suave(t, 0.9f, 1.3f)), gesto = if (t > 1f) Gesto.miedo else Gesto.neutro); tema(t) }
    },
    lamina("puente-sonoro", "El tren se oye antes de verse: el sonido cruza el corte y tira de la escena siguiente.", "sincresis silencio sonido-directo", 2.4f) {
        val p = arrayOf(Pista("Escena 1", CEL) { s -> tramo(s, 0f, 3f, 0.45f) }, Pista("Tren", ORO) { s -> if (s < 1.6f || s > 6f) 0f else minOf(0.9f, (s - 1.6f) * 0.55f) })
        toma(3f, "Dormitorio") { t -> encuadra(0f, 0.95f, 1.6f, 38f); salon(true, false); caja(v(0.2, 0, 1), 1.9f, 0.45f, 0.9f, color(0x5C6B8A)); actor(ANA, -0.2f, 0.75f, 10f, Pose(Poses.sentada.manoD, Poses.sentada.manoI, Poses.sentada.pieD, Poses.sentada.pieI, Poses.sentada.cadera, cabeceo = 12f), Gesto.triste); pistas(*p, cortes = listOf(3f), ventana = 6f) }
        toma(3f, "Estación") { t -> camara = Camara(v(-1.2, 1.5, -4.4), v(0.4, 1.4, 1), 30f); cieloAbajo = color(0xAEB9BE); cieloArriba = color(0x71818C); suelo(color(0x7F8287)); val x = -7f + t * 3.4f; for (i in 0..3) { caja(v(x - i * 4.1f, 0.4, 3), 3.9f, 2.6f, 1.6f, color(0x35607E), sombra = false); for (n in -1..1) caja(v(x - i * 4.1f + n * 1.15f, 1.7, 2.17), 0.8f, 0.8f, 0.02f, color(0xF2D79A), sombra = false, emite = true) }; actor(ANA, 0.5f, 0.2f, -60f); pistas(*p, cortes = listOf(3f), ventana = 6f) }
    },
    lamina("silencio", "Todo se apaga de golpe tras la explosión. El silencio existe porque antes había ruido: mira caer las pistas.", "leitmotiv puente-sonoro musica-extradiegetica", 3.6f) {
        toma(7f) { t -> val b = t > 2.5f; encuadra(0f, 1.4f, 1.2f, 40f); calle(noche = false); if (b) grado = Grado(entre(1f, 0.35f, suave(t, 2.5f, 3.2f)), 1f + 1.4f * max(0f, 1 - (t - 2.5f) / 0.5f)); actor(LEO, 0f, 0f, 15f, Pose(giroCabeza = 18f * onda(t, if (b) 6f else 2f)), if (b) Gesto(ojos = 1.25f, cejas = -0.7f) else Gesto.habla(t)); if (t in 2.5f..2.62f) velo(BLANCO, 0.8f)
            pistas(Pista("Voces", CEL) { s -> if (s in 0f..2.5f) 0.7f else 0f }, Pista("Calle", VER) { s -> if (s in 0f..2.5f) 0.5f else if (s > 5.8f && s < 7f) (s - 5.8f) * 0.4f else 0f }, Pista("Efectos", ORO) { s -> golpe(s, 2.35f, cola = 0.3f) }) }
    },
    lamina("foley", "Alguien camina en un estudio sobre grava, mirando la pantalla. Esos son los pasos que oyes, no los del rodaje.", "sonido-directo musica-extradiegetica voz-en-off", 2f) {
        toma(6f) { t -> encuadra(0.1f, 1.05f, 2.3f, 34f); luz = Luz(v(-1, 1.6, -2), 0.6f, 0.24f); habitacion(color(0x3E434F), color(0x33302E), ventana = null, cuadro = false)
            val f = ((t * 1f) % 1f); enPared(-1.05f, 1.15f, 2.55f, 2.2f, 1.25f, color(0x0E0F13)); enPared(-1.05f, 1.2f, 2.54f, 2.1f, 1.15f, color(0x2C3A5E), emite = true); enPared(-1.05f, 1.2f, 2.53f, 2.1f, 0.3f, color(0x3B4867), emite = true)
            fondo(Bola(v(-1.05, 2.1, 2.5), 0.11f, color(0xD9A62E), true), Capsula(v(-1.05, 1.95, 2.5), v(-1.05, 1.7, 2.5), 0.09f, 0.1f, color(0xD9A62E), true), Capsula(v(-1.05, 1.62, 2.5), v(-1.05 + 0.16 * sin(f * 6.283f), 1.36, 2.5), 0.045f, 0.035f, color(0x1C2136), true), Capsula(v(-1.05, 1.62, 2.5), v(-1.05 - 0.16 * sin(f * 6.283f), 1.36, 2.5), 0.045f, 0.035f, color(0x1C2136), true))
            caja(v(0.75, 0, 0.3), 1f, 0.1f, 0.7f, color(0x8C7F6C)); actor(LEO, 0.75f, 0.3f, -150f, Poses.andar(t), suelo = 0.1f)
            poner(v(1.45, 0.5, 0), listOf(Capsula(v(1.55, 0, 0), v(1.5, 0.55, 0), 0.015f, 0.015f, color(0x9A9CA3)), Capsula(v(1.5, 0.55, 0), v(1.32, 0.5, 0.05), 0.04f, 0.045f, color(0x1C1D22)))); sonido(v(0.75, 0.15, 0.3), t * 1.1f); pistas(Pista("Pasos", ORO) { s -> golpe((s * 2f) % 1f, 0.1f, cola = 0.35f) }) }
    },
    lamina("sonido-ambiente", "Nadie habla y no hay silencio: grillos, viento, un coche lejano. Ese fondo es el lugar, tanto como el decorado.", "voz-en-off leitmotiv silencio", 2f) {
        toma(6.5f) { t -> camara = Camara(v(0, 1.3, -5), v(0.2, 1.4, 1), 30f); luz = Luz(relleno = 0.3f, clave = 0.5f, color = color(0xBBD0FF)); campo(sol = false, arboles = false); cieloArriba = color(0x0B1230); cieloAbajo = color(0x2B3D66); colorNiebla = color(0x25365C); grado = Grado(0.7f, 0.75f, tinte = color(0xB9CCFF)); arbol(-2f, 4f); arbol(2.8f, 6f, 5f); destello(v(6, 7, 30), 0.7f, color(0xE6EEFF)); actor(NICO, 0f, 0f, 160f)
            sonido(v(-1.6, 0.1, 0.5), t, VER, 0.8f); sonido(v(1.9, 0.1, 1.5), t + 0.4f, VER, 0.8f); pistas(Pista("Grillos", VER) { s -> 0.35f + 0.25f * abs(sin(s * 9)) }, Pista("Viento", CEL) { s -> 0.4f + 0.3f * sin(s * 0.9f) }) }
    },
    lamina("voz-en-off", "Marta calla en la imagen, pero la oímos contar. La voz viene de otro tiempo: la imagen recuerda, la voz explica.", "foley sonido-ambiente sincresis", 2f) {
        toma(3.4f) { t -> encuadra(-0.2f, 1.35f, 1.2f, 42f); salon(true); actor(MARTA, -0.45f, 0f, 45f, Pose(cabeceo = 8f)); subtitulo("«Aquel verano yo tenía nueve años…»") }
        toma(3.4f) { t -> encuadra(0f, 0.85f, 1.8f, 36f); campo(); grado = Grado(0.6f, 1.05f, tinte = color(0xFFE2B8)); actor(NICO, -1.4f + t * 0.7f, 0f, 90f, Poses.correr(t), Gesto.alegre); subtitulo("«…y creía que el campo no se acababa nunca.»") }
    },
    lamina("diseno-sonoro", "Cinco capas que alguien ha decidido una por una. Escúchalas entrar: ninguna está ahí por casualidad.", momento = 5f) {
        toma(7f) { t -> encuadra(0f, 1.55f, 1.8f, 36f); calle(); farola(-1.7f, 2f); lluvia(t); actor(BRUNO, 0f, 1.5f - t * 0.2f, 0f, Poses.andar(t))
            pistas(Pista("Lluvia", CEL) { s -> tramo(s, 0f, 7f, 0.5f) }, Pista("Pasos", NAR) { s -> if (s in 1.2f..7f) golpe((s * 2) % 1f, 0.1f, cola = 0.3f) else 0f }, Pista("Trueno", BLANCO) { s -> golpe(s, 2.6f, cola = 1.2f) }, Pista("Música", ORO) { s -> if (s in 3.4f..7f) 0.6f else 0f }) }
    },
    lamina("punto-de-escucha", "Desde fuera, la fiesta suena llena. Cuando el oído pasa a ser el de Nico bajo el agua, todo se vuelve sordo y lejano.", "leitmotiv sonido-directo puente-sonoro", 4.4f) {
        val p = arrayOf(Pista("Agudos", CEL) { s -> if (s in 0f..3f) 0.75f else if (s in 3f..6f) 0.04f else 0f }, Pista("Graves", ORO) { s -> tramo(s, 0f, 6f, 0.6f) })
        toma(3f, "Se oye desde fuera") { t -> camara = Camara(v(0, 1.8, -3.6), v(0, 0.9, 1), 34f); campo(); fondo(Cara(listOf(v(-2, 0.01, -0.6), v(2, 0.01, -0.6), v(2, 0.01, 1.4), v(-2, 0.01, 1.4)), color(0x4FA3C7), emite = true)); actor(ANA, -1.4f, 2f, 0f, Poses.saludar(t), Gesto.alegre); actor(LEO, -0.5f, 2.2f, 0f, Poses.triunfo, Gesto.alegre); actor(NICO, 0.9f, 0.4f, 0f, Poses.quieta, suelo = -0.55f + 0.03f * onda(t, 1f)); pistas(*p, cortes = listOf(3f)) }
        toma(3f, "Se oye desde dentro") { t -> encuadra(0f, 1.0f, 0.8f, 45f); cieloAbajo = color(0x1F6A8C); cieloArriba = color(0x58B4D6); suelo(color(0x155070)); actor(NICO, 0f, 0f, 10f * onda(t, 4f), Pose(manoD = v(-0.5, 1.3 + 0.08 * onda(t, 2f), 0.1), manoI = v(0.5, 1.3 - 0.08 * onda(t, 2f), 0.1)), Gesto(abierta = 0.2f, ojos = 1.1f), suelo = 0.04f * onda(t, 3f)); grado = Grado(0.8f, tinte = color(0xA9DDF2)); velo(color(0x1C6E92), 0.25f); repeat(7) { i -> val k = (t * 0.4f + i * 0.143f) % 1f; disco(0.44f + 0.05f * sin(i * 3f + t * 2) + i * 0.012f, 0.62f - 0.62f * k, 0.012f + 0.004f * (i % 3), conAlfa(BLANCO, 0.5f)) }; pistas(*p, cortes = listOf(3f)) }
    },
    lamina("musica-preexistente", "La canción ya tenía vida antes que la película: bodas, radios, otras escenas. Todo eso entra con ella en la sala.", "foley sonido-ambiente silencio", 2.5f) {
        toma(6f) { t -> encuadra(0f, 0.95f, 1.0f, 45f, eleva = 24f); salon(true, mesa = false); mesa(0f, 0f, 1.6f, 0.9f)
            poner(v(0, 0.8, 0), carasCaja(v(0, 0.74, 0), 0.75f, 0.1f, 0.6f, color(0x7A4A2C)) + listOf(Cara((0 until 40).map { val a = it * Math.PI / 20; v(-0.06 + 0.25 * cos(a), 0.85, 0.25 * sin(a)) }, color(0x15151A), directa = 1f)) + (1..3).map { r -> Trazo((0..30).map { val a = it * Math.PI / 15; v(-0.06 + (0.1 + r * 0.045) * cos(a), 0.852, (0.1 + r * 0.045) * sin(a)) }, color(0x3A3B44), 0.004f) } + listOf(Cara((0 until 20).map { val a = it * Math.PI / 10; v(-0.06 + 0.08 * cos(a), 0.853, 0.08 * sin(a)) }, color(0xC8262C), directa = 1f), Bola(v(-0.06 + 0.05 * cos(-t * 3.4), 0.855, 0.05 * sin(-t * 3.4)), 0.012f, color(0xF3E4B8)), Trazo(listOf(v(0.3, 0.9, 0.2), v(0.28, 0.9, -0.05), v(0.12, 0.87, -0.12)), color(0xC9CBD2), 0.02f), Bola(v(0.3, 0.88, 0.2), 0.035f, color(0x8E9098))), ordenar = false)
            notas(0.62f, 0.45f, t); listOf("1964: la radio", "1978: una boda", "1994: otro filme").forEachIndexed { i, s -> if (t > 0.8f + i * 1.3f) texto(0.03f, 0.14f + i * 0.1f, s, conAlfa(color(0xFFE9BE), 0.95f), 0.066f, centro = false, serifa = true, cursiva = true) } }
    },
    lamina("sonido-directo", "La pértiga asoma sobre la escena: lo que dicen se graba aquí y ahora, con el aire de la habitación incluido.", "musica-extradiegetica leitmotiv puente-sonoro", 2f) {
        toma(6f) { t -> encuadra(0f, 1.42f, 1.9f, 36f); salon(); actor(ANA, -0.45f, 0.3f, 60f, gesto = Gesto.habla(t)); actor(LEO, 0.45f, 0.3f, -60f); poner(v(0.3, 2.2, 0.2), listOf(Capsula(v(1.9, 2.55, 0), v(0.05, 2.12, 0.25), 0.02f, 0.016f, color(0x22242A)), Capsula(v(0.05, 2.12, 0.25), v(-0.14, 2.03, 0.27), 0.055f, 0.06f, color(0x55585F)))); sonido(v(-0.35, 1.52, 0.2), t); pistas(Pista("Micro", ORO) { s -> 0.2f + 0.6f * abs(sin(s * 4.1f) * sin(s * 1.3f)) }) }
    },
    lamina("mezcla", "Los mismos sonidos, distinto equilibrio. Al bajar la calle y la música, la voz pasa a primer término y sabemos a quién atender.", momento = 5f) {
        toma(8f) { t -> val k = suave(t, 2.4f, 3.6f) - suave(t, 7.2f, 7.9f); encuadra(0f, 1.62f, 1.6f, 38f); calle(); farola(1.6f, 3f); actor(ELENA, 0f, 0f, 10f, gesto = Gesto.habla(t)); actor(extra(color(0x6B7A94)), -1.1f, 2f, 60f, Poses.andar(t)); actor(extra(color(0x8A6A6A)), 1.1f, 2.6f, -60f, Poses.andar(t))
            listOf(Triple("Voz", ORO, entre(0.35f, 0.9f, k)), Triple("Calle", CEL, entre(0.8f, 0.25f, k)), Triple("Música", VER, entre(0.75f, 0.35f, k))).forEachIndexed { i, (n, c, v) -> val x = 0.7f + i * 0.1f; recuadro(x - 0.045f, 0.5f, 0.09f, 0.48f, conAlfa(color(0x0D0D0F), 0.85f), relleno = true); linea(x, 0.56f, x, 0.86f, conAlfa(BLANCO, 0.3f)); linea(x, 0.86f, x, 0.86f - 0.3f * v, c, 0.016f); recuadro(x - 0.025f, 0.84f - 0.3f * v, 0.05f, 0.045f, BLANCO, relleno = true); texto(x, 0.93f, n, cuerpo = 0.05f) } }
    },
)
