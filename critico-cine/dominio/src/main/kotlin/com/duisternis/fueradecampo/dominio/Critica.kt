package com.duisternis.fueradecampo.dominio

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
enum class Plantilla(val titulo: String, val descripcion: String, val extension: String) {
    RESENA("Reseña breve", "Una tesis, dos pruebas formales y un veredicto. Para publicación diaria o web.", "350–600 palabras"),
    PUESTA_EN_ESCENA("Análisis de puesta en escena", "Una secuencia leída plano a plano como clave de la película entera.", "900–1.500 palabras"),
    FESTIVAL("Crítica de festival / comparativa", "Varias películas unidas por un problema común, no por el calendario.", "800–1.400 palabras"),
}

enum class Campo(val titulo: String) {
    CORPUS("Películas cubiertas"),
    TESIS("Tesis central"),
    PUESTA("Puesta en escena"),
    GUION_RITMO("Guion y ritmo"),
    FOTO_SONIDO("Fotografía y sonido"),
    CONTEXTO("Contexto y autoría"),
    LIMITES("Puntos ciegos o limitaciones"),
    VEREDICTO("Veredicto"),
}

data class Seccion(val campo: Campo, val guia: String, val palabras: Int)

/** Cada plantilla decide qué campos muestra, en qué orden y con qué consigna. */
fun Plantilla.secciones(): List<Seccion> = when (this) {
    Plantilla.RESENA -> listOf(
        Seccion(Campo.TESIS, "Una frase que alguien pueda discutirte: qué hace la película y mediante qué decisión formal.", 40),
        Seccion(Campo.PUESTA, "Una escena concreta. Di qué se ve, dónde está la cámara y qué cambia gracias a ello.", 120),
        Seccion(Campo.GUION_RITMO, "Cómo administra la información y el tiempo. El argumento, en dos líneas como máximo.", 90),
        Seccion(Campo.FOTO_SONIDO, "Una decisión de luz, color o sonido que apoye la tesis. Si no la apoya, no la incluyas.", 80),
        Seccion(Campo.CONTEXTO, "El dato de contexto que cambia la lectura; no la filmografía completa.", 60),
        Seccion(Campo.LIMITES, "Lo que la película no resuelve, o lo que tu propia lectura deja fuera.", 50),
        Seccion(Campo.VEREDICTO, "Vuelve a la tesis con lo que ya has demostrado. Evita el resumen de adjetivos.", 40),
    )
    Plantilla.PUESTA_EN_ESCENA -> listOf(
        Seccion(Campo.TESIS, "Qué revela esta secuencia sobre el sistema formal de la película.", 60),
        Seccion(Campo.PUESTA, "Delimita la secuencia (inicio, final, duración) y descríbela por planos: escala, altura, movimiento, posición de los cuerpos.", 400),
        Seccion(Campo.FOTO_SONIDO, "Dirección y calidad de la luz, paleta, fuentes del sonido, silencios. Señala dónde imagen y sonido se separan.", 250),
        Seccion(Campo.GUION_RITMO, "Duración de los planos, punto de corte, posición de la secuencia en el arco dramático.", 200),
        Seccion(Campo.CONTEXTO, "Dónde reaparece este procedimiento: en la película, en la obra del cineasta, en su tradición.", 200),
        Seccion(Campo.LIMITES, "Qué lectura alternativa admite la misma evidencia y por qué prefieres la tuya.", 120),
        Seccion(Campo.VEREDICTO, "Qué permite entender de la película completa lo que has visto en esta secuencia.", 80),
    )
    Plantilla.FESTIVAL -> listOf(
        Seccion(Campo.CORPUS, "Una película por línea: título, dirección y sección. Tres o cuatro bastan.", 40),
        Seccion(Campo.TESIS, "El problema que comparten: una forma, una pregunta política, un modo de producción.", 70),
        Seccion(Campo.CONTEXTO, "Qué dice la selección: sección, programadores, ausencias. Evita la anécdota de pasillo.", 150),
        Seccion(Campo.PUESTA, "Compara la misma operación en dos películas: qué hace cada una con ella y qué se juega en la diferencia.", 350),
        Seccion(Campo.GUION_RITMO, "Contrasta estructuras y duraciones. ¿Cuál justifica su tiempo?", 150),
        Seccion(Campo.FOTO_SONIDO, "Un contraste técnico verificable entre las películas.", 150),
        Seccion(Campo.LIMITES, "Condiciones de visionado, títulos que no viste, juicios que piden una segunda vez.", 80),
        Seccion(Campo.VEREDICTO, "Cuál seguirá importando fuera del festival y por qué.", 80),
    )
}

@Serializable
data class Critica(
    val id: Long = 0,
    val plantilla: Plantilla = Plantilla.RESENA,
    val titulo: String = "",
    val anio: String = "",
    val direccion: String = "",
    val guion: String = "",
    val fotografia: String = "",
    val montaje: String = "",
    val duracion: String = "",
    val corpus: String = "",
    val tesis: String = "",
    val puestaEnEscena: String = "",
    val guionYRitmo: String = "",
    val fotografiaYSonido: String = "",
    val contexto: String = "",
    val limitaciones: String = "",
    val veredicto: String = "",
    /** Puntuación en medios puntos (0–20) para evitar errores de coma flotante; nulo si no se puntúa. */
    val medios: Int? = null,
    val etiquetas: List<String> = emptyList(),
    val terminada: Boolean = false,
    val creada: Long = 0,
    val actualizada: Long = 0,
) {
    val puntuacion: String? get() = medios?.let(::formatearPuntuacion)
    val tituloVisible: String get() = titulo.ifBlank { "Sin título" }
    val palabras: Int get() = Campo.entries.filter { it != Campo.CORPUS }.sumOf { contarPalabras(texto(it)) }

    fun texto(campo: Campo): String = when (campo) {
        Campo.CORPUS -> corpus
        Campo.TESIS -> tesis
        Campo.PUESTA -> puestaEnEscena
        Campo.GUION_RITMO -> guionYRitmo
        Campo.FOTO_SONIDO -> fotografiaYSonido
        Campo.CONTEXTO -> contexto
        Campo.LIMITES -> limitaciones
        Campo.VEREDICTO -> veredicto
    }

    fun con(campo: Campo, valor: String): Critica = when (campo) {
        Campo.CORPUS -> copy(corpus = valor)
        Campo.TESIS -> copy(tesis = valor)
        Campo.PUESTA -> copy(puestaEnEscena = valor)
        Campo.GUION_RITMO -> copy(guionYRitmo = valor)
        Campo.FOTO_SONIDO -> copy(fotografiaYSonido = valor)
        Campo.CONTEXTO -> copy(contexto = valor)
        Campo.LIMITES -> copy(limitaciones = valor)
        Campo.VEREDICTO -> copy(veredicto = valor)
    }

    /** Secciones con texto, en el orden de la plantilla. Al cambiar de plantilla no se pierde ningún campo. */
    fun seccionesEscritas(): List<Pair<Campo, String>> {
        val orden = plantilla.secciones().map { it.campo }
        return (orden + Campo.entries.filterNot { it in orden })
            .map { it to texto(it).trim() }
            .filter { it.second.isNotEmpty() }
    }

    fun cuerpo(): String = seccionesEscritas().filter { it.first != Campo.CORPUS }.joinToString("\n\n") { it.second }

    fun indice(): String = normalizar(
        listOf(titulo, anio, direccion, guion, fotografia, montaje, corpus, tesis, puestaEnEscena, guionYRitmo, fotografiaYSonido, contexto, limitaciones, veredicto)
            .plus(etiquetas).joinToString(" "),
    )

    /** Igualdad de contenido, sin fechas ni identificador: decide si hace falta una versión nueva. */
    fun mismoContenido(otra: Critica): Boolean =
        copy(id = 0, creada = 0, actualizada = 0, terminada = false) == otra.copy(id = 0, creada = 0, actualizada = 0, terminada = false)

    companion object {
        private val json = Json { ignoreUnknownKeys = true }
        fun codificar(critica: Critica): String = json.encodeToString(serializer(), critica)
        fun decodificar(texto: String): Critica = json.decodeFromString(serializer(), texto)
    }
}

fun formatearPuntuacion(medios: Int): String = if (medios % 2 == 0) "${medios / 2}" else "${medios / 2},5"

data class VersionCritica(val id: Long, val criticaId: Long, val numero: Int, val fecha: Long, val motivo: String, val critica: Critica)

fun limpiarEtiqueta(texto: String): String = texto.trim().trimStart('#').replace(Regex("\\s+"), " ").lowercase().take(30)
