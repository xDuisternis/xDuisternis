package com.duisternis.fueradecampo.visual

import kotlin.math.cos
import kotlin.math.sin

private val TONOS = listOf(color(0x6B7A94), color(0x8A6A6A), color(0x5F8078), color(0x8C7D5B))
private fun Escena.gente(t: Float, z: Float, n: Int = 3, paso: Float = 0.9f, hacia: Float = 1f, sep: Float = 2.6f) = repeat(n) { i ->
    val x = hacia * (((t * paso + i * sep) % (n * sep)) - n * sep / 2)
    actor(extra(TONOS[i % 4], 1.6f + 0.08f * i), x, z + 0.4f * i, 90f * hacia, Poses.andar(t + i * 0.3f), detalle = false)
}

internal val laminasMovimiento = listOf(
    lamina("puesta-en-escena", "Un plató vacío se llena por capas: decorado, objetos, luz, ropa, cuerpo. Todo lo que ves en un plano alguien lo puso ahí.", momento = 8.5f) {
        toma(9f) { t ->
            val l = suave(t, 5f, 5.6f)
            encuadra(0f, 1.2f, 2.3f, 32f); luz = Luz(v(2.4, 1.4, -1.6), entre(0.6f, 0.85f, l), entre(0.42f, 0.2f, l), color = if (l > 0.5f) color(0xFFCB8C) else BLANCO, sombra = entre(0.2f, 0.5f, l))
            if (t < 1.4f) { cieloAbajo = color(0x4A4C55); cieloArriba = color(0x2B2C33); suelo(color(0x55565E)) } else habitacion(color(0x6F7F78), ventana = if (l > 0.5f) color(0x2C4675) else color(0xAFC9DF), cuadro = t > 2.4f)
            if (t > 2.6f) mesa(0.75f, 0.9f); if (t > 3.2f) silla(-0.4f, 1.1f, 200f); if (t > 3.8f) lampara(1.05f, 0.95f, 0.55f, l > 0.5f, 0.74f); if (t > 4.3f) telefono(0.6f, 0.74f, 0.8f)
            if (t > 6.6f) actor(ELENA, -0.1f, 0.35f, 40f, if (t > 7.6f) Pose(giroCabeza = 15f, manoI = v(0.32, 0.95, 0.38)) else Poses.quieta, if (t > 7.6f) Gesto.triste else Gesto.neutro)
            val nombre = when { t < 1.4f -> "Plató"; t < 2.6f -> "Decorado"; t < 5f -> "Atrezo"; t < 6.6f -> "Luz"; else -> "Vestuario e interpretación" }
            texto(0.04f, 0.93f, nombre, ORO, 0.065f, centro = false)
        }
    },
    lamina("bloqueo", "Mira quién ocupa el centro y quién cede el sitio. Al cruzarse, el poder cambia de lado sin una palabra.", momento = 3.4f) {
        toma(7f) { t ->
            encuadra(0f, 0.9f, 2.7f, 32f, eleva = 24f); salon(mesa = false)
            val k = suave(t, 1.4f, 3.6f); val a = rad(180f * k); val mov = t in 1.4f..3.6f
            val x = -0.9f * cos(a); val z = -0.9f * sin(a)
            fondo(*(0..12).map { val b = Math.PI * it / 12; Cara(listOf(v(-0.9 * cos(b) - 0.03, 0.01, -0.9 * sin(b) - 0.03), v(-0.9 * cos(b) + 0.03, 0.01, -0.9 * sin(b) - 0.03), v(-0.9 * cos(b) + 0.03, 0.01, -0.9 * sin(b) + 0.03), v(-0.9 * cos(b) - 0.03, 0.01, -0.9 * sin(b) + 0.03)), ORO, emite = true) }.toTypedArray())
            actor(LEO, x, z, if (mov) 90f - 90f * k else entre(80f, -70f, k), if (mov) Poses.andar(t) else Poses.brazosCruzados, Gesto.enfado)
            actor(ANA, 0.75f - 0.9f * suave(t, 3f, 4.4f), 0.6f + 0.5f * suave(t, 3f, 4.4f), entre(-60f, 30f, k), if (t > 3.6f) Poses.abatida else Poses.quieta, if (t > 3f) Gesto.triste else Gesto.neutro)
        }
    },
    lamina("panoramica", "La cámara gira sobre su eje sin moverse del sitio, como cuando vuelves la cabeza. Fíjate: la perspectiva no cambia.", "travelling zoom grua plano-fijo", 2.6f) {
        toma(7f) { t ->
            val x = -5.5f + 11f * suave(t, 0.4f, 6.4f); camara = Camara(v(0, 1.5, -6), v(x, 1.0, 1.5), 35f); campo(); coche(x, 1.6f, t = t); arbol(-4f, 4f, 3.6f); arbol(4.6f, 4.4f, 4f); arbol(0.4f, 5f, 3.4f)
        }
    },
    lamina("travelling", "La cámara se desplaza con Ana. Lo cercano pasa deprisa y lo lejano despacio: ese deslizamiento es la señal.", "panoramica zoom plano-fijo", 2.1f) {
        toma(6f) { t ->
            val x = -3f + t; camara = Camara(v(x + 0.3f, 1.35, -3.4), v(x + 0.3f, 1.1, 0), 32f); campo(arboles = false); for (i in 0..7) arbol(-6f + i * 2.4f, 4.5f + (i % 3), 3.8f); for (i in -4..6) farola(i * 2.3f, -0.95f, encendida = false)
            actor(ANA, x, 0f, 90f, Poses.andar(t))
        }
    },
    lamina("travelling-compensado", "La cámara se acerca mientras la focal se abre. Elena no cambia de tamaño, pero el pasillo huye a su espalda: vértigo.", "panoramica steadicam grua", 5.2f) {
        toma(7f) { t ->
            val f = entre(95f, 16f, suave(t, 1f, 5f)); encuadra(0f, 1.5f, 0.75f, f); pasillo(largo = 18f); actor(ELENA, 0f, 0f, gesto = if (t > 2f) Gesto.miedo else Gesto.neutro)
        }
    },
    lamina("zoom", "La cámara no se mueve: cambia la focal. La imagen se amplía plana, como al acercar una fotografía.", "travelling panoramica grua", 2.8f) {
        toma(6f) { t -> camara = Camara(v(0, 1.5, -5.5), entre(v(0, 1.2, 0), v(0, 1.52, 0), suave(t, 0.8f, 4f)), entre(28f, 170f, suave(t, 0.8f, 4f))); calle(); farola(-2f, 3f); actor(LEO, 0f, 0f, gesto = if (t > 3.4f) Gesto(cejas = -0.9f, ojos = 1.25f, abierta = 0.4f) else Gesto.neutro); actor(extra(TONOS[0]), -1.3f, 2f, 180f); actor(extra(TONOS[1]), 1.2f, 3f, 180f) }
    },
    lamina("camara-en-mano", "El encuadre tiembla, corrige y llega tarde. Parece que alguien está allí, respirando, sin saber qué va a pasar.", "steadicam plano-fijo grua", 1.5f) {
        toma(6f) { t ->
            val z = t * 1.5f; camara = Camara(v(0.25 * temblor(t * 0.7f, 2f), 1.45 + 0.09 * temblor(t, 5f), z - 2.3f), v(0.22 * temblor(t * 0.8f, 9f), 1.3 + 0.13 * temblor(t * 0.9f, 3f), z), 30f, giro = 4.5f * temblor(t * 0.7f, 7f))
            calle(); actor(LEO, 0.2f * onda(t, 3f), z, if (t % 3f > 2.3f) 150f else 180f, Poses.correr(t))
        }
    },
    lamina("steadicam", "Seguimos a Elena sin raíles y sin temblor. La cámara flota: acompaña con una calma que puede ser elegante o amenazante.", "camara-en-mano plano-fijo zoom", 2.4f) {
        toma(7f) { t ->
            val z = -2f + t * 1.15f; camara = Camara(v(0.35 * onda(t, 9f), 1.45, z - 2.3f), v(0, 1.25, z), 26f); pasillo(color(0x9A7F6B), color(0x6E3B34), color(0x4B2F28), largo = 20f); actor(ELENA, 0f, z, 180f, Poses.andar(t))
        }
    },
    lamina("grua", "De la cara a los tejados en un solo trazo vertical. Al subir, la persona se pierde en la ciudad que la contiene.", "panoramica zoom camara-en-mano", 4f) {
        toma(7f) { t ->
            val k = suave(t, 0.8f, 6f); camara = Camara(entre(v(0.3, 1.5, -1.7), v(1.4, 9.5, -8), k), entre(v(0, 1.45, 0), v(0, 1.0, 1.5), k), 32f); calle(); farola(-2.2f, 3f); farola(2.2f, 7f); actor(ANA, 0f, 0f); coche(-1f, 6f)
            repeat(5) { i -> actor(extra(TONOS[i % 4]), -2.6f + i * 1.3f, 4f + (i * 1.7f) % 5, 40f * i, Poses.andar(t + i), detalle = false) }
        }
    },
    lamina("plano-secuencia", "De la calle al salón sin un solo corte. El tiempo de la escena es el tiempo del rodaje: nada se puede arreglar después.", "plano-contraplano montaje-paralelo salto-de-corte", 9f) {
        toma(11f) { t ->
            val a = suave(t, 0.5f, 5f); val b = suave(t, 5f, 8f); val c = suave(t, 8f, 10.4f)
            val pos = entre(entre(entre(v(-1.6, 1.5, -7.4), v(0, 1.45, -3.2), a), v(0.1, 1.45, 0.1), b), v(-0.9, 1.5, 1.1), c); val mira = entre(entre(v(-0.6, 1.2, -4), v(0, 1.25, 2.2), a), v(0.9, 1.15, 2.4), c)
            camara = Camara(pos, mira, 28f); luz = Luz(v(-2, 3, -3), entre(0.6f, 0.8f, b), 0.32f)
            habitacion(z = 4f, ancho = 8f, piso = if (pos.z > -0.9f) color(0x8A6A50) else color(0x4A4F5C), ventana = color(0x2B4878))
            mesa(0.95f, 2.6f); lampara(1.35f, 2.7f, 0.5f, base = 0.74f)
            actor(MARTA, 1.15f, 3.2f, 0f, Poses.sentada, Gesto.alegre); actor(NICO, 1.95f, 2.9f, -20f, Poses.saludar(t), Gesto.alegre)
            val za = entre(-4.4f, 2.3f, suave(t, 0.8f, 8.4f)); actor(ANA, entre(-0.5f, -0.1f, a), za, entre(180f, 110f, c), if (t < 8f) Poses.andar(t) else Poses.quieta)
            if (pos.z < -1.3f) marcoPuerta(-1.2f, hueco = 1.2f, c = color(0x3A4056))
            texto(0.86f, 0.08f, "1 plano · ${t.toInt()} s", ORO, 0.06f)
        }
    },
    lamina("toma-larga", "No hay corte que alivie. Marta espera, el reloj corre y nosotros con ella: la duración es el contenido.", "salto-de-corte plano-contraplano grua", 5f) {
        toma(10f) { t -> encuadra(0f, 1.25f, 2.0f, 34f); salon(); reloj(0.35f, 2.15f, 2.5f, 0.28f, 5f + t * 0.05f); silla(-0.35f, 1.55f, 0f); actor(MARTA, -0.35f, 1.4f, 15f, Pose(manoD = v(-0.17, 0.8, 0.34), manoI = v(0.17, 0.8, 0.34), pieD = v(-0.13, 0.05, 0.46), pieI = v(0.13, 0.05, 0.46), cadera = v(0, 0.56, 0), giroCabeza = 30f * suave(t, 3f, 4f) - 30f * suave(t, 6f, 7f), cabeceo = 14f * suave(t, 7.5f, 8.5f)), Gesto.triste); texto(0.9f, 0.08f, "%.1f s".format(java.util.Locale.forLanguageTag("es"), t), ORO, 0.06f) }
    },
    lamina("plano-fijo", "La cámara no hace nada. Todo el movimiento ocurre dentro: por eso cada entrada y salida de cuadro cuenta.", "travelling panoramica camara-en-mano", 2.5f) {
        toma(8f) { t -> camara = Camara(v(0, 1.4, -5), v(0, 1.15, 0), 32f); calle(false); gente(t, 1.6f, 3); gente(t + 1, 0f, 2, 1.2f, -1f, 4f); actor(MARTA, 0.2f, 0.7f, 0f, gesto = Gesto.triste) }
    },
    lamina("movimiento-motivado", "Leo se levanta y la cámara sube con él: el gesto la arrastra. Después avanza sola, sin causa visible, y eso inquieta.", momento = 1.6f) {
        toma(4f, "Motivado por el actor") { t ->
            val k = suave(t, 0.9f, 2f); encuadra(0.7f * suave(t, 2f, 3.6f), entre(0.95f, 1.35f, k), 1.2f, 36f, z = 0.6f); salon(mesa = false); silla(0f, 0.85f)
            actor(LEO, 0.7f * suave(t, 2f, 3.6f), 0.6f, if (t > 2f) 80f else 0f, when { t < 0.9f -> Poses.sentada; t < 2f -> Pose(cadera = v(0, entre(0.56f, 0.94f, k), 0), pieD = v(-0.13, 0.05, 0.46 * (1 - k)), pieI = v(0.13, 0.05, 0.46 * (1 - k)), manoD = entre(v(-0.17, 0.62, 0.34), v(-0.27, 0.86, 0.06), k), manoI = entre(v(0.17, 0.62, 0.34), v(0.27, 0.86, 0.06), k), inclina = 25f * onda(k, 2f)); t < 3.6f -> Poses.andar(t); else -> Poses.quieta })
        }
        toma(4f, "Inmotivado") { t -> val k = suave(t, 0.3f, 3.8f); camara = Camara(v(-0.4 + 0.5 * k, 1.5, -3.4 + 2.6 * k), v(1.4 * k, 1.2, 2.6), 34f); salon(true, mesa = false); silla(0.3f, 1.8f, 30f); puerta(1.5f, 2.6f, 0.12f) }
    },
    lamina("composicion-en-profundidad", "Tres acciones en un solo cuadro: la madre firma, el padre discute y el niño, al fondo, decide su propia tarde.", "foco-selectivo plano-cenital plano-holandes", 3f) {
        toma(7f) { t ->
            camara = Camara(v(-0.2, 1.35, -1.9), v(0.15, 1.12, 2), 25f); habitacion(z = 5f, ancho = 8f, cuadro = false, ventana = null)
            enPared(0.45f, 0.8f, 4.98f, 1.6f, 1.5f, color(0xE7EEF3)); enPared(0.45f, 0.87f, 4.97f, 1.46f, 1.36f, color(0xBFDDF0), emite = true)
            actor(NICO, 0.55f + 0.3f * onda(t, 5f), 4.4f, 180f, Poses.saludar(t)); mesa(0.4f, 1.7f, 1f); actor(LEO, 1.15f, 1.9f, -60f, Poses.senalar(0.6f + 0.3f * onda(t, 2f)), Gesto.habla(t)); actor(MARTA, -0.72f, -0.55f, 50f, gesto = Gesto.triste)
        }
    },
    lamina("espacio-escenico", "El decorado visto como lo ve quien lo diseña: habitaciones, pasos y puertas que obligan a los personajes a encontrarse… o a evitarse.", momento = 3f) {
        toma(8f) { t ->
            val a = rad(-30f + 60f * (0.5f + 0.5f * onda(t, 8f))); camara = Camara(v(8.2 * sin(a), 7.4, -8.2 * cos(a)), v(0, 0.3, 0), 36f); cieloAbajo = color(0x15161B); cieloArriba = color(0x0D0D0F); luz = Luz(v(-2, 4, -2), sombra = 0.25f)
            suelo(color(0x1C1E25)); fondo(Cara(listOf(v(-3.4, 0.01, -2), v(3.4, 0.01, -2), v(3.4, 0.01, 2), v(-3.4, 0.01, 2)), color(0x8A6A50)))
            val p = color(0x8A93A6)
            caja(v(0, 0, 2), 6.9f, 1.5f, 0.1f, p); caja(v(-3.4, 0, 0), 0.1f, 1.5f, 4f, p); caja(v(3.4, 0, 0), 0.1f, 1.5f, 4f, p); caja(v(-0.6, 0, 1.2), 0.1f, 1.5f, 1.6f, p); caja(v(-0.6, 0, -1.5), 0.1f, 0.5f, 1f, p); caja(v(1.6, 0, 1.2), 0.1f, 1.5f, 1.6f, p)
            mesa(-2f, 0.6f); silla(-2f, 1.3f); caja(v(2.5, 0, 1.2), 1.1f, 0.4f, 1.3f, color(0x9A5B5B)); lampara(1.1f, 1.5f, 1.2f); television(0.5f, 1.7f, base = 0.3f)
            actor(ELENA, -1.2f, -0.6f, 90f, Poses.andar(t), detalle = false); actor(LEO, 1.0f, 0.3f, -90f, detalle = false)
        }
    },
    lamina("vestuario-y-atrezo", "El mismo actor, tres vidas. Bastan un color, un corte y un objeto en la mano para que supongamos oficio, época y carácter.", "etalonaje distancia-focal eje-de-180", 2.8f) {
        val base = LEO
        toma(2f, "Ejecutivo") { encuadra(0f, 1.05f, 2f, 38f); habitacion(color(0x8E929C), cuadro = false); actor(base.copia(abrigo = color(0x23283A), pantalon = color(0x1C2030)), 0f, 0f, 10f); maletin(0.3f, 0.36f, -0.06f, color(0x3A241A)) }
        toma(2f, "Detective de otra época") { encuadra(0f, 1.05f, 2f, 38f); calle(); farola(-1.8f, 2f); actor(base.copia(Pelo.SOMBRERO, color(0xA08458), color(0x4A3D30), color(0x6E5636), faldon = true), 0f, 0f, 10f, Pose(manoI = v(0.12, 1.42, 0.24)), Gesto(cejas = 0.5f)) }
        toma(2f, "Jardinero") { encuadra(0f, 1.05f, 2f, 38f); campo(); actor(base.copia(abrigo = color(0x6E8F5A), pantalon = color(0x5C7599)), 0f, 0f, 10f, gesto = Gesto.alegre); poner(v(0.36, 0.8, -0.12), listOf(Capsula(v(0.36, 0, -0.12), v(0.36, 1.5, -0.12), 0.018f, 0.018f, color(0x7A5233)), Capsula(v(0.2, 0.03, -0.12), v(0.52, 0.03, -0.12), 0.025f, 0.025f, color(0x55585F)))) }
    },
    lamina("registro-interpretativo", "La misma noticia, dos registros: uno guarda el dolor en la mirada; el otro lo saca al cuerpo entero. Ninguno es mejor en abstracto.", "distancia-focal etalonaje relacion-de-aspecto", 4.4f) {
        toma(3f, "Contenido") { t -> val k = suave(t, 0.8f, 1.6f); encuadra(0f, 1.3f, 1.2f, 45f); salon(); actor(ELENA, 0f, 0f, 8f, Pose(giroCabeza = -10f * k, cabeceo = 6f * k), Gesto(boca = -0.25f * k, cejas = -0.35f * k)) }
        toma(3f, "Expansivo") { t -> val k = suave(t, 0.4f, 0.8f); encuadra(0f, 1.3f, 1.2f, 45f); salon(); actor(ELENA, 0f, 0f, 8f, Pose(manoD = entre(v(-0.27, 0.86, 0.06), v(-0.2, 1.68 + 0.04 * onda(t, 0.7f), 0.1), k), manoI = entre(v(0.27, 0.86, 0.06), v(0.55, 1.6 + 0.05 * onda(t, 0.8f), 0.1), k), cabeceo = -14f * k, giroCabeza = 14f * onda(t, 1.1f)), Gesto(boca = -1f, abierta = 0.95f * k, cejas = -1f, ojos = 1.2f, lagrima = true)) }
    },
    lamina("tableau", "Frontal, simétrico y quieto como un retrato de familia. La cámara no guía: el ojo recorre el cuadro por su cuenta.", "camara-en-mano plano-subjetivo panoramica", 2f) {
        toma(7f) { t ->
            camara = Camara(v(0, 1.3, -6.2), v(0, 1.3, 2.6), 42f); luz = Luz(v(-0.6, 2, -4), 0.55f, 0.5f, dureza = 0.2f, sombra = 0.2f); habitacion(color(0xD9A7A0), color(0x9C5F5A), ventana = null, cuadro = false)
            for (x in listOf(-2.1f, 2.1f)) { enPared(x, 1.35f, 2.58f, 0.8f, 1.1f, color(0x7A3E46)); enPared(x, 1.42f, 2.57f, 0.66f, 0.96f, color(0xF0D9B8)) }
            enPared(0f, 0f, 2.58f, 1.2f, 2.3f, color(0x7A3E46)); enPared(0f, 0f, 2.57f, 1.04f, 2.2f, color(0x5B2C35))
            actor(MARTA, 0f, 1f, 0f); actor(BRUNO, -0.8f, 1f, 0f); actor(ELENA, 0.8f, 1f, 0f); actor(LEO, -1.55f, 1f, 0f); actor(ANA, 1.55f, 1f, 0f); actor(NICO, 0f, 0.4f, 0f, Pose(giroCabeza = if (t > 4f && t < 5f) 25f else 0f))
        }
    },
)
