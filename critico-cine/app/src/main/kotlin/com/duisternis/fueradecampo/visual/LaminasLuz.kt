package com.duisternis.fueradecampo.visual

private fun Escena.muestra(x: Float, colores: List<Int>) { colores.forEachIndexed { i, c -> recuadro(x + i * 0.085f, 0.83f, 0.08f, 0.12f, c, relleno = true) } }

private fun Escena.regla(nombre: String, k: Float, izq: String, der: String) {
    velo(NEGRO, 0f)
    recuadro(0f, 0.84f, 1f, 0.16f, conAlfa(color(0x0D0D0F), 0.82f), relleno = true)
    linea(0.24f, 0.92f, 0.76f, 0.92f, conAlfa(BLANCO, 0.4f)); disco(0.24f + 0.52f * k, 0.92f, 0.028f, ORO)
    texto(0.12f, 0.92f, izq, cuerpo = 0.052f); texto(0.88f, 0.92f, der, cuerpo = 0.052f)
}

internal val laminasLuz = listOf(
    lamina("iluminacion-de-tres-puntos", "Clave: da la forma. Relleno: abre las sombras. Contra: separa del fondo. Obsérvalas encenderse una a una.", "luz-natural claroscuro luz-practica", 7f) {
        val set: Escena.(Float, Float, Float) -> Unit = { a, b, c ->
            encuadra(0f, 1.42f, 0.95f, 50f, lado = 6f)
            luz = Luz(v(-2.6, 2.2, -2.4), 0.8f * a, 0.05f + 0.33f * b, contra = c, dureza = 0.6f, sombra = 0.3f)
            cieloAbajo = color(0x1A1C24); cieloArriba = color(0x101117); suelo(color(0x1C1E26)); actor(ANA, 0f, 0f, 0f)
            if (a > 0.5f) destello(v(-0.88, 1.8, 0.2), 0.03f, color(0xFFE0A8)); if (b > 0.5f) destello(v(0.86, 1.55, 0.2), 0.02f, color(0xBFD0FF)); if (c > 0.5f) destello(v(0.5, 1.92, 0.6), 0.022f, color(0xFFE9C4))
        }
        toma(2.4f, "1 · Clave") { t -> set(suave(t, 0.4f, 0.7f), 0f, 0f) }
        toma(2.4f, "2 · Relleno") { t -> set(1f, suave(t, 0.4f, 0.9f), 0f) }
        toma(3.4f, "3 · Contra") { t -> set(1f, 1f, suave(t, 0.4f, 0.7f)) }
    },
    lamina("clave-alta", "Casi no hay sombras y dominan los tonos claros. Comedia, musical, publicidad… o una limpieza que inquieta.", "clave-baja claroscuro contraluz", 2f) {
        toma(5f) { t -> encuadra(0f, 1.15f, 1.9f, 35f); luz = Luz(v(-1, 3, -3), 0.55f, 0.68f, dureza = 0f, sombra = 0.12f, ambiente = color(0xF2F6FF)); grado = Grado(vineta = 0f, exposicion = 1.08f); habitacion(color(0xEDEBE4), color(0xD9CDBB), cuadro = false); mesa(0.9f, 1f, c = color(0xE5D9C8)); lampara(0.9f, 1f, 0.5f, base = 0.74f); actor(ELENA, -0.45f, 0.3f, 20f, Poses.saludar(t), Gesto.alegre); actor(NICO, 0.45f, 0.1f, -30f, gesto = Gesto.alegre) }
    },
    lamina("clave-baja", "Predomina la oscuridad y la luz se raciona: solo se ve lo que la escena quiere que veas.", "clave-alta luz-natural intermedio-digital", 2f) {
        toma(6f) { t -> encuadra(0f, 1.2f, 1.8f, 40f); luz = Luz(v(-3, 1.2, -0.6), 0.72f, 0.045f, contra = 0.35f, dureza = 0.75f, sombra = 0.7f, color = color(0xFFD9A8)); habitacion(color(0x4E5464), color(0x3A2E26), ventana = null, cuadro = false); lampara(-1.05f, 0.9f, 1.3f); actor(LEO, 0.1f, 0.5f, -48f, Pose(giroCabeza = 8f * onda(t, 5f)), Gesto(cejas = 0.5f, ojos = 0.8f)) }
    },
    lamina("claroscuro", "Media cara iluminada y media perdida en negro. El contraste dibuja a la persona dividida.", "clave-alta luz-natural saturacion", 2f) {
        toma(6f) { t -> val a = 20f * onda(t, 6f); encuadra(0f, 1.55f, 0.55f, 70f); luz = Luz(v(-3, 0.9, 0.35 + a / 60), 0.95f, 0.03f, dureza = 0.95f, color = color(0xFFDDB0), sombra = 0f); cieloAbajo = color(0x0A0A0C); cieloArriba = cieloAbajo; actor(ELENA, 0f, 0f, 0f, Pose(giroCabeza = a)) }
    },
    lamina("luz-dura", "Una fuente pequeña recorta sombras de borde nítido. Si se hace grande o se difunde, el borde se deshace.", "contraluz clave-alta temperatura-de-color", 1.5f) {
        val set: Escena.(Float) -> Unit = { d -> encuadra(0.35f, 1.2f, 1.8f, 38f); luz = Luz(v(-2.4, 1.5, -2.4), if (d > 0.5f) 0.9f else 0.6f, if (d > 0.5f) 0.16f else 0.42f, dureza = d, sombra = if (d > 0.5f) 0.72f else 0.26f); sombraPared = 2.2f; habitacion(color(0x9A978F), z = 2.2f, ventana = null, cuadro = false); actor(LEO, -0.35f, 1.2f, 55f, Poses.senalar()) }
        toma(3f, "Luz dura") { set(1f) }
        toma(3f, "Luz suave", clave = false) { set(0f) }
    },
    lamina("contraluz", "La fuente está detrás: la figura se vuelve silueta con un filo encendido. Se pierde la cara y se gana la forma.", "clave-alta iluminacion-de-tres-puntos luz-practica", 2f) {
        toma(6f) { t -> camara = Camara(v(0, 1.1, -5), v(0.2, 1.3, 0), 40f); luz = Luz(v(1.4, 1, 3), 0.1f, 0.12f, contra = 1f, sombra = 0.4f); campo(atardecer = true, arboles = false); arbol(-7f, 18f, 5f); arbol(6f, 24f, 5f); actor(ANA, -0.35f, 0f, 60f); actor(NICO, 0.55f, 0f, -70f, Poses.saludar(t)) }
    },
    lamina("luz-motivada", "La lámpara justifica la luz de la cara, aunque la haga un foco que no vemos. Al apagarla, la escena entera obedece.", "contraluz clave-alta codigo-cromatico", 1.2f) {
        toma(6f) { t -> val k = 1 - suave(t, 3f, 3.15f); encuadra(0.1f, 1.2f, 1.6f, 38f); luz = Luz(v(2.6, 0.7, -1), 0.1f + 0.75f * k, 0.2f + 0.04f * k, color = if (k > 0.5f) color(0xFFC987) else color(0x7FA0E0), sombra = 0.2f + 0.3f * k); habitacion(ventana = color(0x22365C)); mesa(1.0f, 1f, 0.7f); lampara(1.0f, 1f, 0.55f, encendida = k > 0.5f, base = 0.74f); actor(ELENA, -0.1f, 0.6f, 38f, Pose(manoI = v(0.45, 1.05, 0.4))); if (k > 0.5f) flecha(0.7f, 0.5f, 0.55f, 0.4f) }
    },
    lamina("luz-practica", "La fuente forma parte del decorado y se ve en cuadro: lámparas, velas, letreros, pantallas. Aquí ilumina de verdad.", "contraluz luz-natural clave-alta", 2f) {
        toma(6f) { t -> val f = 1 + 0.05f * temblor(t * 1.6f); encuadra(0f, 1.1f, 1.7f, 36f); luz = Luz(v(-1.2, 0.5, -0.5), 0.8f * f, 0.09f, color = color(0xFFC074), sombra = 0.55f, dureza = 0.7f); habitacion(color(0x5B606E), color(0x54402F), ventana = color(0x1B2A4A), cuadro = false); mesa(-0.4f, 0.7f, 1.1f); lampara(-0.55f, 0.7f, 0.5f, base = 0.74f); television(1.7f, 2f); lampara(2.5f, 1.9f); actor(MARTA, 0.35f, 0.9f, -40f, Poses.sentada); senala(v(-0.55, 1.2, 0.7), 0.24f); senala(v(1.7, 0.9, 1.8), 0.5f) }
    },
    lamina("luz-natural", "El sol manda: cambia de altura, de color y de dureza. Rodar con él obliga a elegir la hora como se elige una lente.", "luz-practica iluminacion-de-tres-puntos clave-baja", 1f) {
        listOf(Triple("Mediodía", false, v(-1, 4, -1)), Triple("Última hora", true, v(-4, 0.9, -0.5))).forEach { (n, a, d) ->
            toma(3.4f, n) { t -> encuadra(0f, 1.25f, 2.1f, 32f); luz = Luz(d, if (a) 0.8f else 0.85f, if (a) 0.26f else 0.32f, color = if (a) color(0xFFB366) else color(0xFFF8E8), dureza = if (a) 0.45f else 0.9f, ambiente = if (a) color(0xA9A5E8) else color(0xCFE2FF)); campo(atardecer = a, sol = !a); actor(ANA, 0f, 0f, -30f, Pose(giroCabeza = 10f * onda(t, 4f)), Gesto.alegre) }
        }
    },
    lamina("exposicion", "Poca luz en el sensor y se cierran las sombras; demasiada y se queman los claros. No hay una «correcta»: hay una elegida.", "saturacion temperatura-de-color contraluz", 0.6f) {
        toma(7f) { t -> val k = 0.5f - 0.5f * kotlin.math.cos(t / 7f * 2 * Math.PI.toFloat()); encuadra(0f, 1.25f, 1.6f, 38f); grado = Grado(exposicion = entre(0.28f, 2.7f, k * k * 0.6f + k * 0.4f)); salon(); actor(LEO, -0.1f, 0.2f, 15f); regla("", k, "Sub", "Sobre") }
    },
    lamina("temperatura-de-color", "Dentro, luz cálida de lámpara; fuera, azul de anochecer. Verlas juntas en el mismo cuadro las hace hablar.", "exposicion saturacion grano", 1.5f) {
        toma(3.4f, "Cálida contra fría") { encuadra(-0.35f, 1.35f, 1.9f, 35f); luz = Luz(v(2.4, 1.3, -1), 0.85f, 0.26f, color = color(0xFFB765), ambiente = color(0x7FA6F0)); habitacion(ventana = color(0x3D74C9)); lampara(1.0f, 1.3f, 1.4f); actor(ELENA, -0.35f, 0.6f, 25f) }
        toma(4f, "Del cálido al frío") { t -> val k = suave(t, 0.5f, 3.4f); encuadra(-0.35f, 1.35f, 1.9f, 35f); grado = Grado(tinte = mezcla(color(0xFFC98A), color(0x9CC0FF), k)); salon(); actor(ELENA, -0.35f, 0.6f, 25f); regla("", k, "3200 K", "6500 K") }
    },
    lamina("paleta", "Pocos colores, repetidos con intención: el set se mueve entre verdes apagados y Ana es la única nota cálida.", "exposicion grano luz-dura", 2f) {
        toma(6f) { encuadra(0f, 1.1f, 2f, 34f); habitacion(color(0x5E8C84), color(0x3F5C58), cuadro = false, ventana = color(0xA9D3C4)); mesa(0.95f, 1.1f, c = color(0x2F4B49)); lampara(0.95f, 1.1f, 0.5f, encendida = false, base = 0.74f); actor(ANA, -0.2f, 0.4f, 10f); muestra(0.29f, listOf(color(0x2F4B49), color(0x3F5C58), color(0x5E8C84), color(0xA9D3C4), color(0xD9A62E))) }
    },
    lamina("codigo-cromatico", "Todo es gris azulado salvo un rojo que vuelve: abrigo, coche, puerta. La película enseña a leerlo por repetición.", "blanco-y-negro etalonaje grano", 1f) {
        val gris = color(0x6D7684)
        toma(2.2f, "El abrigo") { encuadra(0f, 1.2f, 1.8f, 38f); calle(); actor(ELENA.copia(abrigo = color(0xC8262C)), 0f, 0f, 20f); actor(extra(gris), -1f, 2f, 180f); actor(extra(gris), 1f, 3f, 180f) }
        toma(2.2f, "El coche") { t -> encuadra(0f, 0.9f, 2.4f, 34f); calle(); coche(-3f + t * 2f, 1f, color(0xC8262C)); actor(extra(gris), 1.4f, 2.6f, 180f) }
        toma(2.4f, "La puerta") { t -> encuadra(0f, 1.1f, 2.4f, 34f); habitacion(color(0x5B6472), color(0x474D58), cuadro = false, ventana = null); puerta(0.6f, 2.6f, 0.35f * suave(t, 0.8f, 2f), color(0xC8262C)); actor(NICO.copia(abrigo = gris), -0.7f, 0.6f, 150f) }
    },
    lamina("saturacion", "La intensidad del color, no el color en sí. Al bajarla, la escena envejece o se entristece; al subirla, se vuelve de cuento.", "exposicion grano temperatura-de-color", 5.6f) {
        toma(7f) { t -> val k = 0.5f - 0.5f * kotlin.math.cos(t / 7f * 2 * Math.PI.toFloat() + 0.6f); encuadra(0f, 1.15f, 2f, 34f); grado = Grado(saturacion = entre(0.12f, 1.9f, k)); campo(); actor(ANA, -0.5f, 0f, 20f); actor(NICO, 0.4f, 0f, -20f, gesto = Gesto.alegre); regla("", k, "Baja", "Alta") }
    },
    lamina("blanco-y-negro", "Sin color, manda el contraste: el abrigo y la pared se distinguen por su gris, y la luz pasa a ser el tema.", "clave-alta temperatura-de-color codigo-cromatico", 3f) {
        toma(6f) { t -> encuadra(0.2f, 1.25f, 1.7f, 38f); grado = Grado(saturacion = 0f, contraste = 1.22f, exposicion = 1.05f, grano = 0.25f); luz = Luz(v(-2.4, 1.4, -2), 0.95f, 0.14f, dureza = 0.9f, sombra = 0.7f); sombraPared = 2.4f; habitacion(color(0x9A9A9A), z = 2.4f, ventana = null, cuadro = false); actor(BRUNO, -0.3f, 1f, -25f, Pose(giroCabeza = 14f * onda(t, 6f))) }
    },
    lamina("etalonaje", "Un solo plano, tres acabados. La sala de color no corrige: decide el clima, la época y hasta el género.", "grano contraluz luz-practica", 3.4f) {
        val set: Escena.() -> Unit = { encuadra(0f, 1.25f, 1.7f, 38f); calle(); farola(-1.9f, 3f); actor(LEO, 0f, 0f, 15f) }
        toma(2.4f, "Material sin tratar", clave = false) { set(); grado = Grado(0.45f, 1.15f, 0.65f, vineta = 0f) }
        toma(2.4f, "Azul y naranja") { set(); luz = Luz(color = color(0xFFB87A), ambiente = color(0x5FA0E8)); grado = Grado(1.12f, 1.08f, 1.12f, color(0xFFF8F0)) }
        toma(2.4f, "Verde enfermizo") { set(); grado = Grado(0.6f, 1.1f, 1.25f, color(0xD3F2B8)) }
        toma(2.4f, "Dorado de época") { set(); grado = Grado(0.7f, 1.12f, 1.02f, color(0xFFDDA0), grano = 0.35f) }
    },
    lamina("grano", "La textura viva del fotoquímico: puntos que cambian en cada fotograma. Hoy muchas películas digitales la añaden.", "saturacion temperatura-de-color luz-dura", 1.5f) {
        toma(3.4f, "Con grano") { t -> encuadra(0f, 1.5f, 0.75f, 60f, lado = 10f); grado = Grado(0.75f, 1f, 1.1f, color(0xFFEED2), grano = 1.6f); salon(true); actor(ANA, 0f, 0f, 20f, Pose(giroCabeza = 12f * onda(t, 5f))) }
        toma(2.6f, "Sin grano", clave = false) { t -> encuadra(0f, 1.5f, 0.75f, 60f, lado = 10f); grado = Grado(0.75f, 1f, 1.1f, color(0xFFEED2)); salon(true); actor(ANA, 0f, 0f, 20f, Pose(giroCabeza = 12f * onda(t, 5f))) }
    },
)
