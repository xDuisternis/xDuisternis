package com.duisternis.fueradecampo.dominio

/** Peldaños de la trayectoria. Los puntos salen de cualquier trabajo, no solo de jugar. */
enum class Rango(val titulo: String, val desde: Int, val lema: String) {
    BUTACA("Última fila", 0, "Entrar, sentarse y mirar."),
    BARRIO("Cine de barrio", 150, "Empiezas a ver los cortes."),
    CINECLUB("Cineclub", 450, "Ya discutes con argumentos."),
    CRONICA("Crónica local", 1000, "Tus frases señalan planos concretos."),
    FIRMA("Firma habitual", 2000, "Se reconoce tu manera de mirar."),
    CABECERA("Crítica de cabecera", 3500, "Tu juicio cambia cómo ven los demás."),
    JURADO("Jurado de festival", 6000, "Sabes comparar sin aplanar."),
    MAESTRIA("Maestría", 10000, "Enseñas a mirar."),
    ;

    val siguiente: Rango? get() = entries.getOrNull(ordinal + 1)

    companion object {
        fun de(puntos: Int): Rango = entries.last { puntos >= it.desde }
    }
}

/** Situación dentro del rango actual. [avance] va de 0 a 1. */
data class Trayectoria(val puntos: Int) {
    val rango = Rango.de(puntos)
    val faltan: Int? = rango.siguiente?.let { it.desde - puntos }
    val avance: Float = rango.siguiente?.let { (puntos - rango.desde).toFloat() / (it.desde - rango.desde) } ?: 1f
}

/** Datos acumulados de los que dependen los logros. */
data class Estadisticas(
    val partidas: Int, val perfectas: Int, val mejorCombo: Int, val recordReloj: Int, val lecciones: Int, val casos: Int,
    val dominados: Int, val mejorRacha: Int, val terminadas: Int, val puntos: Int, val modosJugados: Int,
)

data class Logro(val id: String, val nombre: String, val detalle: String, val valor: Int, val meta: Int) {
    val conseguido get() = valor >= meta
    val avance get() = (valor.toFloat() / meta).coerceIn(0f, 1f)
}

fun calcularLogros(e: Estadisticas): List<Logro> = listOf(
    Logro("primera", "Se apagan las luces", "Termina tu primera partida", e.partidas, 1),
    Logro("perfecta", "Toma buena", "Termina una partida sin fallos", e.perfectas, 1),
    Logro("perfectas", "Sin repetir toma", "Diez partidas sin fallos", e.perfectas, 10),
    Logro("combo", "En racha", "Encadena 8 aciertos", e.mejorCombo, 8),
    Logro("reloj", "24 por segundo", "15 aciertos en contrarreloj", e.recordReloj, 15),
    Logro("modos", "Equipo completo", "Juega a los siete modos", e.modosJugados, Modo.entries.size),
    Logro("partidas", "Sesión continua", "Termina 25 partidas", e.partidas, 25),
    Logro("racha3", "Tres días seguidos", "Practica tres días seguidos", e.mejorRacha, 3),
    Logro("racha7", "Abono semanal", "Practica siete días seguidos", e.mejorRacha, 7),
    Logro("racha30", "Un mes en cartel", "Practica treinta días seguidos", e.mejorRacha, 30),
    Logro("lecciones", "Aula propia", "Lee diez lecciones", e.lecciones, 10),
    Logro("casos", "Ojo clínico", "Resuelve 20 casos", e.casos, 20),
    Logro("dominio25", "Vocabulario de base", "Domina 25 conceptos", e.dominados, 25),
    Logro("dominio75", "Hablar con precisión", "Domina 75 conceptos", e.dominados, 75),
    Logro("critica", "Primera firma", "Termina una crítica", e.terminadas, 1),
    Logro("criticas", "Columna fija", "Termina cinco críticas", e.terminadas, 5),
)

/** Objetivo diario de puntos. */
enum class MetaDiaria(val titulo: String, val puntos: Int) {
    TRANQUILA("Tranquila", 40), CONSTANTE("Constante", 80), INTENSA("Intensa", 150)
}
