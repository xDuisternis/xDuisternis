package com.duisternis.fueradecampo.ui.inicio

/** Lámina elegida para cada parte de cada lección; nula cuando una imagen distraería más que ayudar. */
internal val LaminasDeLeccion: Map<String, List<String?>> = mapOf(
    "mirar" to listOf("encuadre", "primer-plano", "escala-de-plano"),
    "camara" to listOf("plano-cenital", "travelling", "picado"),
    "escena" to listOf("puesta-en-escena", "bloqueo", "fuera-de-campo", "subtexto"),
    "corte" to listOf("montaje-en-continuidad", "plano-de-reaccion", "elipsis"),
    "luz" to listOf("luz-dura", "luz-practica", "paleta"),
    "escuchar" to listOf("sonido-diegetico", "sonido-fuera-de-campo", "silencio", "voz-en-off"),
    "contar" to listOf("historia-y-relato", "suspense", "tres-actos", "tema"),
    "primera-resena" to listOf(null, "primerisimo-primer-plano", "incidente-desencadenante", null, "tono"),
    "optica" to listOf("distancia-focal", "composicion-en-profundidad", "focalizacion"),
    "duracion" to listOf("ritmo", "duracion-media-de-plano", "corte-por-analogia", "plano-secuencia"),
    "comparar" to listOf("montaje-alterno", "efecto-kuleshov", "narrador-no-fiable", "registro-interpretativo"),
    "atmosfera" to listOf("luz-motivada", "exposicion", "intermedio-digital", "codigo-cromatico"),
    "mezcla" to listOf("mezcla", "punto-de-escucha", "contrapunto-sonoro", null),
    "digital" to listOf("efectos-practicos", "efectos-visuales", "produccion-virtual", "captura-de-interpretacion"),
    "secuencia" to listOf("fundido-a-negro", "duracion-media-de-plano", "motivo", null),
    "sentido" to listOf(null, "motivo", "significado-sintomatico", null),
    "contexto" to listOf("autoria", null, "genero", null),
    "audiovision" to listOf("valor-anadido", "sincresis", "sonido-acusmatico", "musica-anempatica"),
    "hibridos" to listOf("metraje-encontrado", "cine-hibrido", "video-de-baja-definicion", "imagen-generativa"),
    "juicio" to listOf(null, "plantar-y-recoger", null, null),
    "festival" to listOf("tema", "espacio-escenico", null, null),
)
