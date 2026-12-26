package com.duisternis.fueradecampo.visual

/** Salón de referencia: mesa a la izquierda, lámpara y cuadro. */
internal fun Escena.salon(noche: Boolean = false, mesa: Boolean = true) {
    if (noche) { luz = Luz(v(-2.4, 1.4, -1.2), 0.75f, 0.2f, color = color(0xFFD9A0), dureza = 0.7f, sombra = 0.55f); habitacion(ventana = color(0x27406B)) } else habitacion()
    if (mesa) mesa(0f, 0.9f)
    lampara(2.6f, 2f, encendida = noche)
}

internal fun Escena.oeste(t: Float = 0f) {
    cieloArriba = color(0x5B93BD); cieloAbajo = color(0xF1DDB6); colorNiebla = color(0xE8CFA0); niebla = 0.02f
    suelo(color(0xC79A62))
    caja(v(-6, 0, 6), 5f, 4.2f, 4f, color(0x8C5C3C), sombra = false, antes = true)
    caja(v(6.4, 0, 8), 5f, 3.6f, 4f, color(0x9A6B45), sombra = false, antes = true)
    fondo(Cara(listOf(v(-4.6, 0, 3.98), v(-3.8, 0, 3.98), v(-3.8, 2, 3.98), v(-4.6, 2, 3.98)), color(0x4A2F20)))
}

internal val laminasEncuadre = listOf(
    lamina("encuadre", "El espacio no cambia; cambia lo que el rectángulo deja dentro. Con cada elección aparece una historia distinta y se pierde otra.") {
        toma(4.5f, "Todo lo que hay") { t ->
            encuadra(0f, 1.15f, 2.5f, 30f); salon(); actor(LEO, -0.85f, 0.5f, 25f, gesto = Gesto.alegre); actor(ANA, 0.95f, 0.5f, -35f, Pose(manoD = v(-0.3, 0.8, 0)), Gesto.triste); maletin(1.35f, 0f, 0.1f)
            val k = suave(t, 1.6f, 2.8f)
            recuadro(entre(0.24f, 0.60f, k), entre(0.12f, 0.6f, k), 0.2f, entre(0.36f, 0.36f, k))
        }
        toma(2.3f, "Elegir la sonrisa") { encuadra(-0.85f, 1.52f, 0.62f, 50f, 0.5f, 10f); salon(); actor(LEO, -0.85f, 0.5f, 25f, gesto = Gesto.alegre) }
        toma(2.3f, "Elegir la maleta") { encuadra(1.3f, 0.3f, 0.8f, 50f, 0.1f, eleva = 8f); salon(); actor(ANA, 0.95f, 0.5f, -35f); maletin(1.35f, 0f, 0.1f) }
    },
    lamina("escala-de-plano", "De plano en plano el cuerpo ocupa más cuadro y el lugar cuenta menos. Pregúntate cuándo decide acercarse la película.", "panoramica plano-holandes plano-subjetivo", 7f) {
        val pasos = listOf("Plano general" to (1.4f to 5.2f), "Plano entero" to (0.92f to 2.1f), "Plano medio" to (1.33f to 0.98f), "Primer plano" to (1.56f to 0.5f), "Plano detalle" to (1.56f to 0.14f))
        pasos.forEach { (n, p) -> toma(1.8f, n) { encuadra(0f, p.first, p.second, if (p.second > 1.5f) 32f else 60f, lado = 8f); calle(); farola(-2.3f, 2f); actor(ANA, 0f, 0f, 12f) } }
    },
    lamina("gran-plano-general", "La figura apenas se distingue. El paisaje manda y la persona se mide con él: soledad, viaje, escala.", "primer-plano plano-americano plano-cenital plano-subjetivo", 4f) {
        toma(7f) { t -> camara = Camara(v(0, 2.2, -21), v(1.5, 3.6, 0), 32f); desierto(); actor(LEO, -5f + t * 0.8f, 0f, 90f, Poses.andar(t)) }
    },
    lamina("plano-americano", "El corte va por encima de las rodillas: deja ver la cara y también las manos. En el wéstern, el cinturón y el arma.", "primer-plano gran-plano-general plano-cenital primerisimo-primer-plano", 2.5f) {
        toma(5f) { t ->
            encuadra(0f, 1.36f, 1.5f, 40f, eleva = -3f); oeste()
            actor(BRUNO, 0f, 0f, 0f, Pose(manoD = v(-0.31, 0.93, 0.05), manoI = v(0.31, 0.93, 0.05)), Gesto(cejas = 0.7f, ojos = 0.75f))
            linea(0.05f, 0.965f, 0.95f, 0.965f, conAlfa(ORO, 0.75f), discontinua = true)
        }
    },
    lamina("primer-plano", "El rostro llena el cuadro y el lugar desaparece. Cualquier cambio en los ojos se vuelve un acontecimiento.", "primerisimo-primer-plano plano-americano gran-plano-general", 1f) {
        toma(5f) { t -> encuadra(0f, 1.55f, 0.47f, 75f, lado = 12f, apertura = 1.4f); salon(); actor(ELENA, 0f, 0f, 14f, gesto = if (t < 2.4f) Gesto.neutro else Gesto(boca = -0.6f * suave(t, 2.4f, 3.4f), cejas = -0.8f * suave(t, 2.4f, 3.4f), lagrima = t > 3.6f)) }
    },
    lamina("primerisimo-primer-plano", "Ni siquiera cabe la cara: solo los ojos. Es una cercanía que en la vida real reservamos a muy poca gente.", "primer-plano plano-americano plano-de-situacion", 2f) {
        toma(5f) { t -> encuadra(0f, 1.712f, 0.15f, 100f); luz = Luz(v(-3, 1.5, -2), dureza = 0.7f, relleno = 0.22f); habitacion(); actor(BRUNO.copia(Pelo.CORTO), 0f, 0f, gesto = Gesto(cejas = 0.8f * suave(t, 1.5f, 2.2f), ojos = 1f - 0.35f * suave(t, 1.5f, 2.2f), iris = suave(t, 2.6f, 3f) - suave(t, 3.8f, 4.1f))) }
    },
    lamina("picado", "La cámara mira desde arriba y aplasta la figura contra el suelo. Suele empequeñecer, pero la escena decide el sentido.", "contrapicado plano-cenital plano-holandes", 5f) {
        toma(2.4f, "A su altura", clave = false) { encuadra(0f, 1f, 1.7f, 35f); salon(mesa = false); actor(NICO, 0f, 0f) }
        toma(4f, "Picado") { encuadra(0f, 0.72f, 2.0f, 26f, lado = 8f, eleva = 48f); salon(mesa = false); actor(NICO, 0f, 0f, 0f, Pose(cabeceo = -32f), Gesto.triste) }
    },
    lamina("contrapicado", "La cámara mira desde abajo: la figura crece y detrás aparece el cielo o el techo. Autoridad, amenaza o simple grandeza.", "picado plano-cenital plano-holandes", 5f) {
        toma(2.4f, "A su altura", clave = false) { encuadra(0f, 1.1f, 2.1f, 35f); calle(); actor(LEO, 0f, 0f) }
        toma(4f, "Contrapicado") { encuadra(0f, 1.35f, 1.9f, 24f, lado = -12f, eleva = -36f); calle(); actor(LEO, 0f, 0f, 0f, Pose(cabeceo = 14f), Gesto.enfado) }
    },
    lamina("plano-cenital", "El eje de la cámara cae a plomo. Las personas se vuelven dibujo: importan la forma y el recorrido, no el gesto.", "picado contrapicado gran-plano-general", 2.5f) {
        toma(6f) { t ->
            camara = Camara(v(0, 6.4, 0), v(0, 0, 0), 30f, giro = t * 5); luz = Luz(v(-2, 4, -1), relleno = 0.45f)
            habitacion(ancho = 9f, z = 4f, cuadro = false, ventana = null)
            fondo(Cara((0 until 40).map { val a = it * 2 * Math.PI / 40; v(1.9 * kotlin.math.cos(a), 0.004, 1.9 * kotlin.math.sin(a)) }, color(0x8E3B3B)))
            mesa(0f, 0f, 1.5f, 1f)
            actor(ANA, -1.15f, 0f, 90f, Poses.sentada); actor(LEO, 1.15f, 0f, -90f, Poses.sentada); actor(NICO, 0f, -1f, 180f); actor(MARTA, 0f, 1f, 0f, Poses.sentada)
        }
    },
    lamina("plano-holandes", "Las verticales dejan de serlo. El mundo parece desnivelado antes de que ocurra nada; si se usa en cada plano, deja de decir algo.", "picado plano-cenital panoramica", 4.5f) {
        toma(2.2f, "Cámara nivelada", clave = false) { encuadra(0f, 1.25f, 1.9f, 28f, z = 0f); pasillo(); actor(ELENA, 0f, 0f, 0f) }
        toma(4f, "Plano holandés") { t -> encuadra(0f, 1.25f, 1.9f, 24f, giro = 17f + t, eleva = -8f); pasillo(); actor(ELENA, 0f, 0f, 0f, Pose(giroCabeza = 30f * onda(t, 3f)), Gesto.miedo) }
    },
    lamina("distancia-focal", "Ana ocupa siempre lo mismo. Al alargar la focal y alejar la cámara, el fondo se le echa encima.", "escala-de-plano profundidad-de-campo relacion-de-aspecto", 4f) {
        listOf(18f, 35f, 85f, 200f).forEach { f -> toma(2f, "${f.toInt()} mm") { encuadra(0f, 1.25f, 1.15f, f); calle(false); niebla = 0.006f; coche(-1.6f, 9f); arbol(1.6f, 12f, 4f); actor(ANA, 0f, 0f) } }
    },
    lamina("gran-angular", "La mano parece enorme y el pasillo, interminable. Cuanto más corta es la focal, más se exageran las distancias.", "teleobjetivo plano-cenital foco-selectivo", 2.5f) {
        toma(5f) { t ->
            camara = Camara(v(0.05, 1.5, -0.95), v(0.1, 1.35, 1), 14f); pasillo()
            val k = suave(t, 0.4f, 1.8f)
            actor(LEO, 0f, 0f, 0f, Pose(manoI = entre(v(0.27, 0.86, 0.06), v(0.2, 1.42, 0.56), k)), Gesto.habla(t))
        }
    },
    lamina("teleobjetivo", "Camina hacia nosotros y parece no avanzar. La focal larga comprime la calle: coches y edificios se amontonan a su espalda.", "gran-angular plano-holandes plano-cenital", 3f) {
        toma(6f) { t -> camara = Camara(v(0, 1.6, -34), v(0, 1.25, 0), 300f, foco = 37f, apertura = 16f); calle(false); niebla = 0.004f; coche(1.1f, 16f); coche(-1.4f, 22f, color(0x35607E)); arbol(-0.9f, 27f, 4f); actor(LEO, 0f, 5f - t * 0.75f, 0f, Poses.andar(t)); actor(extra(color(0x7D8592)), -0.8f, 12f, 0f, Poses.andar(t + 0.4f)); actor(extra(color(0x8F6F62)), 0.7f, 9f, 180f, Poses.andar(t)) }
    },
    lamina("profundidad-de-campo", "Con poca profundidad solo Ana está nítida. Con mucha, también lo están la figura cercana y la del fondo: eres tú quien elige dónde mirar.", "relacion-de-aspecto plano-holandes zoom", 1.5f) {
        val set: Escena.() -> Unit = { calle(); farola(-2.1f, 7f); farola(2.1f, 11f); actor(NICO, -0.62f, -1.35f, 60f); actor(ANA, 0f, 0.4f, 0f); actor(BRUNO, 0.95f, 5f, 0f) }
        toma(3.2f, "Poca profundidad") { camara = Camara(v(0, 1.4, -3), v(0.1, 1.15, 0.4), 45f, foco = 3.4f, apertura = 3.2f); set() }
        toma(3.2f, "Mucha profundidad") { camara = Camara(v(0, 1.4, -3), v(0.1, 1.15, 0.4), 45f); set() }
    },
    lamina("foco-selectivo", "Nada se mueve salvo el foco, que pasa de Elena a quien está detrás. La nitidez funciona como un dedo que señala.", "gran-angular plano-holandes relacion-de-aspecto", 0.8f) {
        toma(6f) { t ->
            camara = Camara(v(-0.1, 1.5, -1.6), v(0.15, 1.45, 1), 55f, foco = entre(1.6f, 4.6f, suave(t, 2f, 2.8f) - suave(t, 5f, 5.7f)), apertura = 4.2f)
            calle(); farola(2.2f, 9f); farola(-2.2f, 14f); actor(ELENA, -0.3f, 0f, 38f); actor(BRUNO, 0.68f, 3f, 0f, gesto = Gesto.enfado)
        }
    },
    lamina("relacion-de-aspecto", "La misma escena en tres proporciones. La ancha reparte a la gente en horizontal; la casi cuadrada la aprieta y gana altura.", "escala-de-plano distancia-focal plano-holandes", 1f) {
        listOf("2,39:1 · Scope" to 2.39f, "1,85:1 · Panorámico" to 1.85f, "1,37:1 · Académico" to 1.37f).forEach { (n, r) ->
            toma(2.6f, n) { relacion = r; encuadra(0f, 1.2f, 2.0f, 32f); salon(); actor(ANA, -0.75f, 0.2f, 40f); actor(LEO, 0.75f, 0.2f, -40f, gesto = Gesto.alegre) }
        }
    },
    lamina("formato-variable", "El cuadro se abre cuando ella respira. El cambio de proporción dentro de la película es en sí un gesto narrativo.", "zoom fundido-a-negro sobreencuadre", 5.5f) {
        toma(7.5f) { t ->
            val k = suave(t, 2.8f, 4.4f); relacion = entre(1.15f, 2.2f, k)
            encuadra(0f, 1.3f, 1.5f, 32f); campo(); actor(ANA, 0f, 0f, 0f, Pose(manoD = entre(v(-0.27, 0.86, 0.06), v(-0.72, 1.45, 0.02), k), manoI = entre(v(0.27, 0.86, 0.06), v(0.72, 1.45, 0.02), k), cabeceo = 18f - 26f * k), if (k < 0.5f) Gesto.triste else Gesto.alegre)
        }
    },
    lamina("fuera-de-campo", "La amenaza no se ve: la construyen la mirada de Elena y una sombra que entra. Lo que falta en el cuadro pesa más que lo que hay.", "plano-subjetivo plano-contraplano sobreencuadre", 4.2f) {
        toma(6.5f) { t ->
            encuadra(0.1f, 1.3f, 1.35f, 35f); luz = Luz(v(-3, 1.6, -2.2), 0.8f, 0.2f, dureza = 0.85f, sombra = 0f); habitacion(ventana = null)
            val k = suave(t, 1.6f, 2.2f)
            actor(ELENA, 0.35f, 0.6f, entre(20f, -42f, k), Pose(manoD = entre(v(-0.27, 0.86, 0.06), v(-0.05, 1.3, 0.25), k), inclina = -4f * k), if (k > 0.5f) Gesto.miedo else Gesto.neutro)
            val s = suave(t, 2.4f, 5.4f) * 0.95f - 2.55f
            val n = conAlfa(NEGRO, 0.5f)
            fondo(Cara((0..18).map { val a = Math.PI * it / 18; v(s + 0.28 * kotlin.math.cos(a), 2.02 + 0.3 * kotlin.math.sin(a), 2.55) } + listOf(v(s - 0.28, 1.85, 2.55), v(s - 0.62, 1.55, 2.55), v(s - 0.7, 0, 2.55), v(s + 0.7, 0, 2.55), v(s + 0.62, 1.55, 2.55), v(s + 0.28, 1.85, 2.55)), n, emite = true))
        }
    },
    lamina("plano-subjetivo", "Primero vemos a Nico mirar; después vemos lo que él ve, con su altura y su paso. Por un momento ocupamos su cuerpo.", "fuera-de-campo plano-cenital plano-contraplano", 4.5f) {
        toma(2.2f, "Quién mira") { encuadra(0f, 1.05f, 0.7f, 50f, lado = 14f); salon(); actor(NICO, 0f, 0f, 0f, gesto = Gesto(ojos = 1.25f, cejas = -0.6f)) }
        toma(4.5f, "Lo que ve") { t ->
            val z = -2.6f + t * 0.42f
            camara = Camara(v(0.03 * onda(t, 1.1f), 1.05 + 0.025 * kotlin.math.abs(onda(t, 1.1f)), z), v(0.1, 1.3, 2.6), 24f, giro = 0.9f * onda(t, 1.1f)); salon(mesa = false)
            puerta(0.15f, 2.6f, 0.15f + 0.3f * suave(t, 2f, 4f), detras = color(0xF6D48A))
            val m = suave(t, 1.4f, 2.6f)
            poner(v(0.2, 0.9, z + 0.4f), listOf(Capsula(v(0.42, 0.55, z + 0.15f), v(0.36 - 0.13 * m, 0.7 + 0.25 * m, z + 0.62f), 0.05f, 0.036f, NICO.abrigo), Bola(v(0.355 - 0.135 * m, 0.72 + 0.255 * m, z + 0.67f), 0.042f, NICO.piel)), sombra = false)
        }
    },
    lamina("sobreencuadre", "Un marco dentro del marco: la puerta encierra a Marta y nos deja fuera, espiando. El cuadro útil se reduce al hueco.", "aire plano-americano picado", 2f) {
        toma(6f) { t -> camara = Camara(v(0.1 * onda(t, 12f), 1.4, -3.4), v(0, 1.1, 1), 34f); luz = Luz(v(-2, 1.6, -0.6), 0.8f, 0.24f, color = color(0xFFDDA8)); habitacion(ventana = null); mesa(0f, 1.2f, 0.95f); lampara(-0.3f, 1.25f, 0.5f, base = 0.74f); actor(MARTA, 0.12f, 1.6f, 15f, Poses.sentada, Gesto.triste); marcoPuerta(-0.9f) }
    },
    lamina("aire", "Se deja espacio por delante de la mirada. Cuando el aire queda detrás, la figura parece atrapada contra el borde.", "sobreencuadre foco-selectivo plano-holandes", 1.5f) {
        toma(3.2f, "Con aire delante") { encuadra(0.42f, 1.42f, 0.95f, 45f); calle(); actor(ANA, 0f, 0f, 88f); flecha(0.5f, 0.3f, 0.86f, 0.3f) }
        toma(3.2f, "Sin aire delante", clave = false) { encuadra(-0.5f, 1.42f, 0.95f, 45f); calle(); actor(ANA, 0f, 0f, 72f, gesto = Gesto.triste); flecha(0.88f, 0.3f, 0.97f, 0.3f, color(0xE07A5F)) }
    },
)

internal fun Actor.copia(p: Pelo = pelo, abrigo: Int = this.abrigo, pantalon: Int = this.pantalon, colorPelo: Int = this.colorPelo, piel: Int = this.piel, faldon: Boolean = this.faldon) = Actor(abrigo, pantalon, piel, p, colorPelo, altura, faldon)
