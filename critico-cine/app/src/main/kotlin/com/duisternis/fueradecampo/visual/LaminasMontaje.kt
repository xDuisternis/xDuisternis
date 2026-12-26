package com.duisternis.fueradecampo.visual

import kotlin.math.cos
import kotlin.math.sin

private val AZUL = color(0x3F6C8F); private val ROJO = color(0xA63D40); private val VERDE = color(0x5D9C76); private val GRIS = color(0x4A4D57)

internal fun Escena.cocina(noche: Boolean = false) {
    if (noche) { luz = Luz(v(2, 1.3, -1.2), 0.75f, 0.2f, color = color(0xFFCB8C), sombra = 0.5f) }
    habitacion(color(0x9FA68C), color(0x8C7255), cuadro = false, ventana = if (noche) color(0x1D2F55) else color(0xBFE0F2))
    mesa(0f, 0.9f, 1.4f); caja(v(2.4, 0, 2.2), 1.6f, 0.95f, 0.7f, color(0x6F7C6B))
}

internal fun Escena.taza(x: Float, y: Float, z: Float, c: Int = color(0xF0ECE2)) = poner(v(x, y + 0.05f, z - 0.1f), listOf(Capsula(v(x, y + 0.04, z), v(x, y + 0.085, z), 0.036f, 0.045f, c), Trazo(listOf(v(x + 0.04, y + 0.09, z), v(x + 0.078, y + 0.075, z), v(x + 0.04, y + 0.045, z)), c, 0.013f)), ordenar = false)

private fun Escena.contraplano(ana: Boolean, t: Float) {
    // La cámara queda siempre al mismo lado de la línea que une a los dos.
    if (ana) camara = Camara(v(0.95, 1.55, -0.62), v(-0.55, 1.42, 0.02), 42f) else camara = Camara(v(-0.95, 1.55, -0.62), v(0.55, 1.46, 0.02), 42f)
    luz = Luz(v(0, 2.4, -3), 0.7f, 0.34f)
    cieloAbajo = color(0x3A3227); cieloArriba = color(0x241F1A); suelo(color(0x4C3B30))
    for (i in -3..3) { val s = if (ana) -1 else 1; destello(v(s * (3.2 + (i and 1)), 1.4 + 0.3 * (i % 2), i * 0.9 + 1), 0.06f, color(0xFFC873)) }
    actor(ANA, -0.6f, 0f, 90f, gesto = if (ana) Gesto.habla(t) else Gesto.neutro); actor(LEO, 0.6f, 0f, -90f, gesto = if (ana) Gesto.neutro else Gesto.habla(t, 0.5f))
}

internal val laminasMontaje = listOf(
    lamina("montaje", "Una mano, una puerta, una cara. Ningún plano dice «miedo»: lo dices tú al unirlos.", momento = 5.6f) {
        toma(1.8f, "Una llave") { t -> encuadra(0f, 0.86f, 0.42f, 70f); salon(true); mesa(0f, 0f); poner(v(0, 0.76, -0.2), listOf(Trazo((0..12).map { val a = Math.PI * 2 * it / 12; v(-0.05 + 0.03 * cos(a), 0.752, -0.2 + 0.03 * sin(a)) }, ORO, 0.012f), Trazo(listOf(v(-0.02, 0.752, -0.2), v(0.09, 0.752, -0.2), v(0.09, 0.752, -0.17)), ORO, 0.012f))) ; encuadra(0f, 0.76f, 0.34f, 60f, z = -0.2f, eleva = 40f) }
        toma(1.8f, "Una puerta") { t -> encuadra(0f, 1.1f, 2.3f, 35f, z = 2f); habitacion(color(0x4E5568), color(0x43362D), ventana = null, cuadro = false); puerta(0f, 2.6f, 0.4f * suave(t, 0.4f, 1.8f)) }
        toma(2.4f, "Una cara") { t -> encuadra(0f, 1.56f, 0.5f, 70f); salon(true); actor(ELENA, 0f, 0f, -8f, gesto = Gesto(cejas = -0.5f, ojos = 1.15f)) }
    },
    lamina("raccord", "La taza sigue en la misma mano y a la misma altura al cambiar de plano. En el tercer plano salta de mano: ahí se rompe.", "fundido-a-negro plano-secuencia montaje-paralelo", 1.2f) {
        fun Escena.beber(mano: Int, lejos: Boolean) {
            if (lejos) encuadra(0f, 1.2f, 1.5f, 38f, lado = 10f) else encuadra(0f, 1.38f, 0.75f, 55f, lado = -14f)
            cocina(); val m = v(mano * 0.2, 1.28, 0.36)
            actor(ANA, 0f, 0f, 0f, Pose(manoD = if (mano < 0) m else v(-0.27, 0.86, 0.06), manoI = if (mano > 0) m else v(0.27, 0.86, 0.06))); taza(mano * 0.195f, 1.26f, -0.42f)
        }
        toma(2.2f, "Plano 1") { beber(-1, true) }
        toma(2.2f, "Plano 2 · hay raccord") { beber(-1, false); disco(0.93f, 0.12f, 0.035f, VERDE) }
        toma(2.4f, "Plano 3 · fallo de raccord", clave = false) { beber(1, true); disco(0.93f, 0.12f, 0.035f, color(0xE07A5F)) }
    },
    lamina("montaje-en-continuidad", "Ana sale por la derecha y entra por la izquierda. Mismo sentido, misma acción: apenas notas que son tres planos.", "salto-de-corte montaje-intelectual encadenado", 1.4f) {
        toma(2.4f, "Sale por la derecha") { t -> camara = Camara(v(0, 1.4, -4), v(0, 1.15, 0), 34f); calle(); actor(ANA, -1.6f + t * 1.5f, 0f, 90f, Poses.andar(t)) }
        toma(2.2f, "Entra por la izquierda") { t -> encuadra(0f, 1.2f, 2f, 34f); campo(); actor(ANA, -2.2f + t * 1.5f, 0f, 90f, Poses.andar(t + 0.4f)) }
        toma(2.4f, "Llega, mismo sentido") { t -> encuadra(0f, 1.2f, 2f, 34f); salon(mesa = false); val x = -2f + suave(t, 0f, 1.8f) * 1.7f; actor(ANA, x, 0.4f, 90f, if (t < 1.6f) Poses.andar(t + 0.8f) else Poses.quieta); actor(NICO, 1f, 0.4f, -90f, Poses.saludar(t), Gesto.alegre) }
    },
    lamina("eje-de-180", "La línea une las dos miradas. Mientras la cámara se quede a un lado, Ana mira a la derecha. Si la cruza, parecen dar la espalda.", "efecto-kuleshov montaje-paralelo puente-sonoro", 1.8f) {
        fun Escena.planta(cam: Float) {
            camara = Camara(v(0, 6, -1.2), v(0, 0, 0.1), 34f); luz = Luz(v(-1, 4, -1), relleno = 0.5f, sombra = 0.2f); suelo(color(0x3A4150)); cieloAbajo = color(0x3A4150)
            fondo(Cara(listOf(v(-9, 0.005, -0.03), v(9, 0.005, -0.03), v(9, 0.005, 0.03), v(-9, 0.005, 0.03)), ORO, emite = true))
            actor(ANA, -0.8f, 0f, 90f); actor(LEO, 0.8f, 0f, -90f)
            val z = 1.55f * cam; val c = if (cam < 0) VERDE else color(0xE07A5F)
            poner(v(0, 0.3, z), carasCaja(v(0, 0.1, z), 0.4f, 0.3f, 0.5f, c) + Capsula(v(0, 0.25, z - cam * 0.28f), v(0, 0.25, z - cam * 0.42f), 0.09f, 0.12f, color(0x15161A)))
            fondo(Cara(listOf(v(0, 0.004, z), v(-1.5, 0.004, -0.02 * cam), v(1.5, 0.004, -0.02 * cam)), conAlfa(c, 0.2f), emite = true))
        }
        toma(3f, "Cámara a un lado del eje") { planta(-1f) }
        toma(2f, "Lo que se ve") { encuadra(0f, 1.35f, 1.4f, 40f); calle(); actor(ANA, -0.6f, 0f, 85f); actor(LEO, 0.6f, 0f, -85f) }
        toma(3f, "Salto de eje", clave = false) { planta(1f) }
        toma(2f, "Se invierten", clave = false) { encuadra(0f, 1.35f, 1.4f, 40f); calle(); actor(LEO, -0.6f, 0f, 85f); actor(ANA, 0.6f, 0f, -85f) }
    },
    lamina("plano-contraplano", "Uno, otro, uno. Cada corte responde al anterior y la cámara respeta el lado: por eso parecen mirarse.", "montaje-paralelo efecto-kuleshov plano-secuencia", 1.2f) {
        for (i in 0..3) toma(1.9f, if (i % 2 == 0) "Plano" else "Contraplano") { t -> contraplano(i % 2 == 0, t) }
    },
    lamina("plano-de-situacion", "Primero el lugar entero; después, la gente. Cuando la escena se cierra, ya sabemos dónde está cada cosa.", "inserto plano-de-reaccion salto-de-corte", 1.5f) {
        toma(3.2f, "Dónde estamos") { t -> camara = Camara(v(-2.2 + 0.1 * t, 2, -6.4), v(0.3, 1.9, 3), 26f); calle(); farola(-2.2f, 1f); farola(2.2f, 5f); coche(1f, 3f); actor(ANA, -0.6f, 0f, 60f, detalle = false); actor(LEO, 0.1f, 0f, -60f, detalle = false) }
        toma(2.8f, "La escena") { t -> encuadra(-0.25f, 1.3f, 1.2f, 45f); calle(); farola(-2.2f, 1f); actor(ANA, -0.6f, 0f, 60f, gesto = Gesto.habla(t)); actor(LEO, 0.1f, 0f, -60f) }
    },
    lamina("corte-en-movimiento", "Leo empieza a sentarse en un plano y termina en el otro. El ojo sigue el gesto y no ve el corte.", "encadenado elipsis fundido-a-negro", 1.5f) {
        fun Escena.sentarse(k: Float) { silla(0f, 0.8f); actor(LEO, 0f, 0.55f, 0f, Pose(cadera = v(0, entre(0.94f, 0.56f, k), 0), pieD = v(-0.13, 0.05, 0.4 * k), pieI = v(0.13, 0.05, 0.4 * k), manoD = entre(v(-0.27, 0.86, 0.06), v(-0.17, 0.62, 0.34), k), manoI = entre(v(0.27, 0.86, 0.06), v(0.17, 0.62, 0.34), k), inclina = 26f * onda(k, 2f))) }
        toma(2f, "Empieza el gesto") { t -> encuadra(0f, 1f, 2.1f, 34f, lado = 20f); salon(mesa = false); sentarse(0.5f * suave(t, 1f, 2.6f) / 0.7f) }
        toma(2.6f, "Termina en otro plano") { t -> encuadra(0f, 1.05f, 0.95f, 50f, lado = -25f, z = 0.5f); salon(mesa = false); sentarse(entre(0.42f, 1f, suave(t, 0f, 0.8f))) }
    },
    lamina("corte-por-analogia", "Un reloj, una rueda, una luna: tres círculos en el mismo sitio del cuadro. La forma enlaza lo que la historia separa.", "plano-contraplano montaje-paralelo salto-de-corte", 0.9f) {
        toma(1.8f, "Reloj") { t -> encuadra(0f, 1.6f, 1.1f, 50f, z = 2.5f); habitacion(ventana = null, cuadro = false); reloj(0f, 1.6f, 2.5f, 0.33f, 10.1f + t * 0.05f) }
        toma(1.8f, "Rueda") { t -> encuadra(0f, 1.6f, 1.1f, 50f, z = 2.5f); cieloAbajo = color(0x7B4A36); cieloArriba = color(0x4F2F25); val p = ArrayList<Pieza3>(); val c = v(0, 1.6, 2.5); p += Cara((0 until 36).map { val a = it * Math.PI / 18; c + v(0.36 * cos(a), 0.36 * sin(a), 0) }, color(0x17181C)); p += Cara((0 until 36).map { val a = it * Math.PI / 18; c + v(0.29 * cos(a), 0.29 * sin(a), -0.01) }, color(0xB9BDC6)); for (i in 0..5) { val a = i * Math.PI / 6 + t * 5; p += Trazo(listOf(c + v(0.28 * cos(a), 0.28 * sin(a), -0.03), c - v(0.28 * cos(a), 0.28 * sin(a), 0.03)), color(0x3A3D45), 0.022f) }; p += Bola(c + v(0, 0, -0.05), 0.05f, color(0x2A2C33)); poner(c, p, ordenar = false, sombra = false) }
        toma(1.8f, "Luna") { encuadra(0f, 1.6f, 1.1f, 50f, z = 2.5f); cieloAbajo = color(0x1B2A52); cieloArriba = color(0x070B1A); destello(v(0, 1.6, 2.6), 0.3f, color(0xBFD0F5)); poner(Bola(v(0, 1.6, 2.5), 0.34f, color(0xEDEFF5))); luz = Luz(v(-2, 1, -2), 0.95f, 0.45f, dureza = 0.2f); poner(v(0, 1.6, 2), listOf(Bola(v(-0.1, 1.7, 2.2), 0.05f, color(0xC9CEDB)), Bola(v(0.11, 1.55, 2.2), 0.07f, color(0xC9CEDB)), Bola(v(-0.04, 1.46, 2.2), 0.035f, color(0xC9CEDB)))) }
    },
    lamina("salto-de-corte", "Mismo encuadre, mismo personaje, y sin embargo salta. El corte no se esconde: se nota el tiempo que falta.", "corte-en-movimiento plano-secuencia encadenado", 1.5f) {
        val poses = listOf(Poses.quieta to 0f, Poses.senalar(0.8f) to -25f, Poses.brazosCruzados to 20f, Pose(manoD = v(-0.1, 1.55, 0.16), cabeceo = 10f) to 5f, Poses.triunfo to 0f, Poses.abatida to -10f)
        poses.forEachIndexed { i, (p, g) -> toma(0.85f) { t -> encuadra(0f, 1.3f, 1.2f, 42f); salon(); actor(ANA, listOf(0f, 0.12f, -0.15f, 0.05f, -0.05f, 0.1f)[i], 0f, g, p, Gesto.habla(t + i)) } }
    },
    lamina("elipsis", "Entre un plano y el siguiente faltan horas: lo dicen el reloj, la ventana y las tazas vacías. Lo omitido trabaja por su cuenta.", "corte-en-movimiento plano-contraplano plano-secuencia", 4.6f) {
        toma(3f, "Las cinco") { t -> encuadra(0f, 1.2f, 2f, 34f); cocina(); reloj(0.4f, 2.05f, 2.55f, 0.26f, 5f); silla(-0.1f, 1.7f); actor(MARTA, -0.1f, 1.5f, 0f, Poses.sentada); taza(0.25f, 0.74f, 0.8f) }
        toma(3f, "Las once") { t -> encuadra(0f, 1.2f, 2f, 34f); cocina(true); reloj(0.4f, 2.05f, 2.55f, 0.26f, 11f); silla(-0.1f, 1.7f); actor(MARTA, -0.1f, 1.5f, 0f, Pose(Poses.sentada.manoD, Poses.sentada.manoI, Poses.sentada.pieD, Poses.sentada.pieI, Poses.sentada.cadera, 10f, 0f, 22f), Gesto.triste); for (i in 0..3) taza(0.55f - i * 0.17f, 0.74f, 0.75f + 0.1f * (i % 2)) }
    },
    lamina("montaje-paralelo", "Un banquete y un plato vacío. No importa si ocurren a la vez: ponerlos juntos es ya una opinión.", "plano-secuencia corte-en-movimiento plano-contraplano", 1f) {
        fun Escena.rico(t: Float) { encuadra(0f, 1.05f, 1.6f, 38f); luz = Luz(relleno = 0.5f, color = color(0xFFE3B0)); habitacion(color(0x9C3F3F), color(0x5E2E28), ventana = null); mesa(0f, 0.4f, 1.9f, 0.9f, c = color(0xE9E2D2)); for (i in -3..3) { taza(i * 0.24f, 0.74f, 0.2f, ORO); poner(Bola(v(i * 0.24f + 0.1f, 0.8, 0.5), 0.07f, listOf(ROJO, VERDE, ORO)[(i + 3) % 3])) }; actor(BRUNO, 0f, 1.05f, 0f, Pose(manoI = v(0.25, 1.25 + 0.05 * onda(t, 1f), 0.35), pieD = v(-0.13, 0.05, 0.3), pieI = v(0.13, 0.05, 0.3), cadera = v(0, 0.56, 0)), Gesto.alegre) }
        fun Escena.pobre(t: Float) { encuadra(0f, 0.92f, 1.25f, 38f, eleva = 6f); luz = Luz(relleno = 0.26f, clave = 0.6f, ambiente = color(0x9DB4E0)); habitacion(color(0x5A6070), color(0x3D3D44), ventana = null, cuadro = false); mesa(0f, 0.4f, 0.9f); for ((r, h, c) in listOf(Triple(0.15, 0.755, 0xE2E4E8L), Triple(0.1, 0.758, 0xB9BDC6L))) poner(v(0, 0.76, 0.2), listOf(Cara((0 until 26).map { val a = it * Math.PI / 13; v(r * cos(a), h, 0.28 + r * sin(a)) }, color(c), directa = 0.8f)), sombra = false); actor(NICO, 0f, 0.95f, 0f, gesto = Gesto.triste) }
        toma(2f, "Una línea") { t -> rico(t) }; toma(2f, "Otra línea") { t -> pobre(t) }; toma(1.7f, "Una línea") { t -> rico(t + 2) }; toma(2f, "Otra línea") { t -> pobre(t + 2) }
    },
    lamina("montaje-alterno", "Ella corre, él espera, el reloj avanza. Las dos acciones suceden a la vez y los planos se acortan hasta que se juntan.", "plano-secuencia toma-larga corte-por-analogia", 0.9f) {
        fun Escena.corre(t: Float) { val z = 8f + t * 2.8f; camara = Camara(v(0.7, 1.35, z + 2.6f), v(0.05, 1.15, z), 30f); luz = Luz(v(-2, 2.4, 3)); calle(); for (i in 0..6) farola(if (i % 2 == 0) 2.2f else -2.2f, i * 3f); actor(ANA, 0f, z, 180f, Poses.correr(t), Gesto.miedo) }
        fun Escena.espera(t: Float) { encuadra(0.25f, 1.4f, 1.5f, 38f); salon(true, false); reloj(0.85f, 1.95f, 2.5f, 0.3f, 11.9f + total * 0.01f); actor(LEO, -0.1f, 0.4f, 20f, Pose(giroCabeza = 35f * onda(t, 1.4f)), Gesto(cejas = -0.7f)) }
        toma(1.9f, "Ella") { t -> corre(t) }; toma(1.9f, "Él, a la vez") { t -> espera(t) }; toma(1.2f, "Ella") { t -> corre(t + 2) }; toma(1.2f, "Él") { t -> espera(t + 2) }; toma(0.7f, "Ella") { t -> corre(t + 3.4f) }; toma(0.7f, "Él") { t -> espera(t + 3) }
        toma(2.2f, "Se encuentran") { t -> encuadra(0.1f, 1.3f, 1.4f, 40f); salon(true, false); actor(LEO, -0.35f, 0.4f, 80f, gesto = Gesto.alegre); actor(ANA, 1.3f - 0.8f * suave(t, 0f, 0.9f), 0.4f, -80f, if (t < 0.8f) Poses.correr(t) else Poses.quieta, Gesto.alegre) }
    },
    lamina("efecto-kuleshov", "La cara es exactamente la misma en los tres casos. El hambre, el duelo y la ternura los pones tú.", "salto-de-corte fundido-a-negro plano-secuencia", 0.8f) {
        fun Montador.cara() = toma(1.6f, "El mismo rostro") { encuadra(0f, 1.66f, 0.55f, 65f); luz = Luz(relleno = 0.3f); grado = Grado(0.25f, contraste = 1.08f); habitacion(ventana = null, cuadro = false); actor(LEO, 0f, 0f, 0f) }
        cara(); toma(1.6f, "Un plato") { encuadra(0f, 0.8f, 0.6f, 50f, z = 0f, eleva = 28f); grado = Grado(0.25f, contraste = 1.08f); habitacion(ventana = null, cuadro = false); mesa(0f, 0f); poner(v(0, 0.78, 0), listOf(Capsula(v(0, 0.76, 0), v(0, 0.765, 0), 0.12f, 0.17f, color(0xE6E3DA)), Cara((0 until 24).map { val a = it * Math.PI / 12; v(0.13 * cos(a), 0.86, 0.13 * sin(a)) }, color(0xB5723A)))); for (i in -1..1) { sobreHumo(i * 0.05f, total) } }
        cara(); toma(1.6f, "Un ataúd") { encuadra(0f, 0.65f, 1.5f, 40f, eleva = 14f, lado = 20f); grado = Grado(0.25f, contraste = 1.08f); habitacion(color(0x5E636E), ventana = null, cuadro = false); caja(v(0, 0.35, 0.5), 1.9f, 0.45f, 0.65f, color(0x4A2C1E)); caja(v(0, 0.8, 0.5), 1.7f, 0.08f, 0.5f, color(0x5C3826)); for (x in listOf(-1.25f, 1.25f)) { poner(Capsula(v(x, 0, 0.5), v(x, 0.9, 0.5), 0.03f, 0.03f, color(0xE8E2D0))); destello(v(x, 0.98, 0.5), 0.03f, color(0xFFD27A)) } }
        cara(); toma(1.6f, "Un niño que juega") { t -> encuadra(0f, 0.75f, 1.25f, 42f); grado = Grado(0.25f, contraste = 1.08f); habitacion(cuadro = false); actor(NICO, 0f, 0.3f, 15f, Poses.saludar(t), Gesto.alegre); poner(Bola(v(0.5, 0.2 + 0.25 * kotlin.math.abs(onda(t, 1.2f)), 0f), 0.16f, ROJO)) }
    },
    lamina("montaje-intelectual", "Un orador y un gallo mecánico. No comparten lugar ni historia: del choque nace una idea, la vanidad.", "montaje-en-continuidad plano-contraplano plano-secuencia", 0.8f) {
        fun Escena.orador(t: Float) { encuadra(0f, 1.6f, 1.3f, 35f, eleva = -16f); calle(false); caja(v(0, 0, -0.35), 0.8f, 1.02f, 0.3f, color(0x5B3A2A)); actor(BRUNO, 0f, 0f, 0f, Pose(manoI = v(0.45, 1.75 + 0.1 * onda(t, 0.7f), 0.2), manoD = v(-0.2, 1.1, 0.3)), Gesto(abierta = 0.8f + 0.2f * onda(t, 0.5f), cejas = 0.8f)) }
        fun Escena.gallo(t: Float) {
            encuadra(0f, 0.52f, 1.05f, 45f, lado = 10f); cieloAbajo = color(0x7A2E2E); cieloArriba = color(0x4A1B1E); suelo(color(0x5E2424)); val g = 0.05f * onda(t, 0.5f); val o = color(0xD9A62E)
            poner(v(0, 0.5, 0), listOf(Capsula(v(-0.02, 0.05, 0), v(0, 0.3, 0), 0.025f, 0.03f, o), Capsula(v(-0.1, 0.4, 0), v(0.12, 0.45, 0), 0.15f, 0.12f, o), Capsula(v(0.12, 0.5, 0), v(0.2, 0.74 + g, 0), 0.08f, 0.06f, o)) + (0..4).map { i -> Capsula(v(-0.18, 0.45, 0.02 * i), v(-0.42 + 0.05 * i, 0.55 + 0.09 * i + g, 0.02 * i), 0.05f, 0.03f, listOf(ROJO, VERDE, AZUL, ORO, ROJO)[i]) } + listOf(Bola(v(0.22, 0.79 + g, 0), 0.07f, o), Capsula(v(0.28, 0.78 + g, -0.02), v(0.35, 0.76 + g, -0.02), 0.025f, 0.004f, color(0xE07A3F)), Capsula(v(0.17, 0.87 + g, 0), v(0.27, 0.88 + g, 0), 0.035f, 0.025f, color(0xC8262C)), Bola(v(0.245, 0.8 + g, -0.065), 0.012f, NEGRO), Capsula(v(0, 0.03, 0), v(0.001, 0.035, 0), 0.15f, 0.16f, color(0x3A241A))))
        }
        toma(1.8f, "Un discurso") { t -> orador(t) }; toma(1.6f, "Un gallo mecánico") { t -> gallo(t) }; toma(1.4f, "Un discurso") { t -> orador(t + 2) }; toma(1.6f, "Un gallo mecánico") { t -> gallo(t + 2) }
    },
    lamina("encadenado", "Durante un segundo conviven las dos imágenes. No es un corte ni un final: es un tránsito, casi un recuerdo.", "fundido-a-negro salto-de-corte corte-en-movimiento", 3.55f) {
        toma(3f) { t -> encuadra(0f, 1.52f, 0.7f, 55f); salon(true); actor(MARTA, 0f, 0f, -20f, Pose(cabeceo = 5f), Gesto.triste) }
        toma(3f, entrada = Entrada.ENCADENADO) { t -> camara = Camara(v(0, 1.4, -4.5), v(0, 1.2, 0), 32f); campo(); actor(NICO, -1f + t * 0.6f, 0f, 90f, Poses.andar(t, 1.4f), Gesto.alegre) }
    },
    lamina("fundido-a-negro", "La imagen se apaga hasta el negro y el relato toma aire. Suele cerrar algo; lo siguiente empieza de cero.", "encadenado salto-de-corte corte-por-analogia", 2.5f) {
        toma(3.2f) { t -> encuadra(0f, 1.2f, 2f, 34f); campo(atardecer = true); actor(ANA, -0.3f, 0f + t * 0.4f, 180f, Poses.andar(t)); velo(NEGRO, suave(t, 1.4f, 3f)) }
        toma(3.2f) { t -> encuadra(0f, 1.2f, 2f, 34f); cocina(); actor(ANA, 0f, 0.2f, 0f); velo(NEGRO, 1 - suave(t, 0.4f, 1.8f)) }
    },
    lamina("secuencia-de-montaje", "Diez segundos y pasan meses. Cada plano es un paso del proceso; lo que ves entero es el cambio.", "plano-secuencia plano-contraplano toma-larga", 4.4f) {
        val alturas = listOf(0f, 0.12f, 0.3f, 0.6f, 1f, 1.5f)
        alturas.forEachIndexed { i, h -> toma(1.25f, "Semana ${1 + i * 4}") { t ->
            encuadra(0f, 0.85f, 1.8f, 36f, lado = -15f + i * 6f); campo(atardecer = i % 3 == 2, sol = false, arboles = false); actor(NICO, -0.5f, 0.1f, 55f, if (i % 2 == 0) Pose(manoI = v(0.1, 0.7, 0.45), inclina = 18f, cabeceo = 12f) else Poses.triunfo, Gesto.alegre)
            val p = ArrayList<Pieza3>(); p += Capsula(v(0.35, 0.1, 0), v(0.35, 0.2, 0), 0.14f, 0.19f, color(0xA85B3A))
            if (h > 0) { p += Capsula(v(0.35, 0.3, 0), v(0.37, 0.35 + h, 0), 0.02f, 0.012f, VERDE); for (n in 1..(2 + (h * 5).toInt())) { val y = 0.35 + h * n / (2 + (h * 5).toInt()); val s = if (n % 2 == 0) 1 else -1; p += Capsula(v(0.36, y, 0), v(0.36 + s * 0.14, y + 0.08, 0), 0.018f, 0.04f, VERDE) }; if (h > 1.2f) p += Bola(v(0.37, 0.42 + h, -0.03), 0.12f, ORO) }
            poner(v(0.35, 0.4, 0), p)
        } }
    },
    lamina("duracion-media-de-plano", "Dos películas de diez segundos: una con dos planos, otra con diez. Divide duración entre planos y podrás compararlas.", momento = 4f) {
        toma(10f) { t ->
            val lento = if (t < 5f) 0 else 1; val rapido = t.toInt().coerceAtMost(9)
            val alto = listOf(1.5f, 0.9f, 2.4f, 1.1f, 0.8f, 1.8f, 1f, 2.2f, 0.9f, 1.3f)[rapido]; encuadra(0f, 1.66f - alto * 0.25f, alto, 40f, lado = listOf(0f, 20f, -10f, -25f, 5f, 30f, -5f, 12f, -20f, 0f)[rapido]); calle(); actor(LEO, 0f, 0f, 0f, Poses.andar(t))
            recuadro(0f, 0.5f, 1f, 0.5f, color(0x0D0D0F), relleno = true)
            for ((fila, n) in listOf(2, 10).withIndex()) { val y = 0.6f + fila * 0.2f; for (i in 0 until n) recuadro(0.3f + 0.5f * i / n, y - 0.05f, 0.5f / n - 0.006f, 0.1f, if (i == (if (fila == 0) lento else rapido)) ORO else GRIS, relleno = true); texto(0.15f, y, if (fila == 0) "Película A" else "Película B", cuerpo = 0.06f); texto(0.9f, y, if (fila == 0) "5 s" else "1 s", ORO, 0.075f) }
            linea(0.3f + 0.05f * t, 0.53f, 0.3f + 0.05f * t, 0.87f, BLANCO)
        }
    },
    lamina("ritmo", "Los planos empiezan largos y se van acortando. Mira la tira: el pulso se acelera antes de que pase nada.", "plano-secuencia toma-larga fundido-a-negro", 5.2f) {
        val d = listOf(2.6f, 2f, 1.4f, 1f, 0.7f, 0.5f, 0.35f, 0.35f, 0.3f, 0.3f); val total = d.sum()
        d.forEachIndexed { i, dura -> val ini = d.take(i).sum(); toma(dura) { t ->
            when (i % 3) { 0 -> { encuadra(0f, entre(1.3f, 1.56f, i / 9f), entre(1.5f, 0.55f, i / 9f), 45f); calle(); actor(ELENA, 0f, 0f, 20f, Pose(giroCabeza = 20f * onda(t + ini, 2f)), Gesto.miedo) }; 1 -> { encuadra(0f, 0.18f, 0.7f, 45f, lado = 70f); calle(); actor(BRUNO, 0f, 0f, 0f, Poses.andar(t + ini, 1.2f)) }; else -> { encuadra(0f, 1.3f, 1.9f, 35f); calle(); actor(BRUNO, 0f, 3f - (ini + t) * 0.25f, 0f, Poses.andar(t)); farola(-1.8f, 3f) } }
            tira(d.mapIndexed { n, x -> Tramo("", x, if (n == i) ORO else GRIS) }, (ini + t) / total, 0.88f, 0.08f)
        } }
    },
    lamina("plano-de-reaccion", "No vemos romperse el jarrón: vemos a Nico verlo. La emoción de una escena suele estar en quien escucha o mira.", "plano-de-situacion inserto gran-plano-general", 3f) {
        toma(2f, "El hecho") { t -> val c = suave(t, 0.7f, 1.3f); encuadra(0.1f, 0.65f, 1.5f, 38f); salon(mesa = false); mesa(-0.5f, 0.6f, 0.9f); poner(v(0.05f + 0.25f * c, 0.9f - 0.8f * c * c, 0.4), listOf(Capsula(v(-0.05f + 0.35f * c, 0.84f - 0.75f * c * c, 0.45), v(-0.05f + 0.55f * c, 0.98f - 0.86f * c * c, 0.45), 0.09f, 0.06f, color(0x4F86A8)))) ; actor(NICO, 0.75f, 0.7f, -60f, gesto = Gesto.neutro) }
        toma(3f, "La reacción") { t -> encuadra(0f, 1.09f, 0.5f, 60f); salon(); actor(NICO, 0f, 0f, -12f, Pose(manoD = v(-0.1, 1.42, 0.2), manoI = v(0.1, 1.42, 0.2), cabeceo = 8f), Gesto(abierta = 0.85f, cejas = -1f, ojos = 1.35f)) }
    },
    lamina("inserto", "Un detalle se cuela en la escena: la carta que ella esconde. Dura un segundo y cambia todo lo que sigue.", "plano-de-reaccion plano-de-situacion plano-subjetivo", 3.1f) {
        fun Escena.escena(t: Float) { encuadra(0f, 1.2f, 1.6f, 38f); cocina(); actor(ELENA, -0.35f, 0.3f, 30f, Pose(manoD = v(-0.1, 0.92, -0.2)), Gesto.habla(t, 0.4f)); actor(LEO, 0.55f, 0.35f, -40f) }
        toma(2.4f, "La acción principal") { t -> escena(t) }
        toma(1.5f, "Inserto") { t -> encuadra(0f, 0.95f, 0.42f, 60f); habitacion(color(0x7A3336), ventana = null, cuadro = false); poner(v(0, 0.95, 0.1), listOf(Cara(listOf(v(-0.15, 0.86, 0.02), v(0.13, 0.84, 0.02), v(0.15, 1.02, 0.02), v(-0.13, 1.04, 0.02)), color(0xF1E8D2), borde = color(0xB9A98A), directa = 0.9f), Trazo(listOf(v(-0.13, 1.04, 0.01), v(0.005, 0.93, 0.01), v(0.15, 1.02, 0.01)), color(0xB9A98A), 0.004f), Bola(v(0.005, 0.93, 0), 0.018f, color(0xC8262C)), Capsula(v(-0.3, 0.72, -0.03), v(-0.13, 0.88 + 0.004 * onda(t, 0.8f), -0.03), 0.05f, 0.035f, ELENA.abrigo), Bola(v(-0.11, 0.9, -0.03), 0.04f, ELENA.piel)), ordenar = false) }
        toma(2f, "Vuelta a la escena") { t -> escena(t + 3) }
    },
    lamina("continuidad-intensificada", "Mucho corte, encuadres cerrados, focales extremas y cámara siempre en marcha. La lógica clásica sigue ahí, con más volumen.", "tableau toma-larga plano-fijo", 0.6f) {
        toma(1f) { t -> camara = Camara(v(-0.9 + 0.5 * t, 1.6, -1.1), v(0, 1.55, 0), 40f); calle(); actor(ANA, 0f, 0f, 0f, gesto = Gesto.enfado) }
        toma(0.8f) { t -> encuadra(0f, 1.66f, 0.35f - 0.06f * t, 85f, apertura = 2f); calle(); farola(0.6f, 6f); actor(LEO, 0f, 0f, 20f, gesto = Gesto.enfado) }
        toma(0.9f) { t -> camara = Camara(v(1.2 - t, 0.5, -1.3), v(0, 1.4, 0), 20f, giro = -7f); calle(); actor(ANA, 0f, 0f, 0f, Poses.andar(t), Gesto.enfado) }
        toma(0.7f) { t -> encuadra(0.25f, 0.95f, 0.35f, 70f, lado = -20f + 20 * t); calle(); actor(LEO, 0f, 0f, 0f) }
        toma(0.9f) { t -> camara = Camara(v(0.9 - 0.5 * t, 1.65, -1.0), v(0, 1.62, 0), 45f); calle(); farola(-1.2f, 5f); actor(LEO, 0f, 0f, 10f, gesto = Gesto.habla(t, -0.3f)) }
        toma(1.1f) { t -> val a = -40f + 60 * t; encuadra(0f, 1.3f, 1.5f, 26f, lado = a); calle(); farola(2f, 3f); actor(ANA, -0.4f, 0f, 80f); actor(LEO, 0.4f, 0f, -80f) }
    },
)

private fun Escena.sobreHumo(x: Float, t: Float) = poner(v(x, 1, 0.05), listOf(Trazo((0..8).map { val k = it / 8f; v(x + 0.018 * sin(k * 7 + t * 3 + x * 40), 0.88 + k * 0.17, 0) }, conAlfa(BLANCO, 0.35f), 0.008f)), sombra = false)
