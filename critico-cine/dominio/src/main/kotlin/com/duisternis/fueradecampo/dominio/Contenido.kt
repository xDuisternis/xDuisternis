package com.duisternis.fueradecampo.dominio

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Contenido didáctico inmutable: se distribuye con la app y nunca se escribe en la base de datos. */

@Serializable
enum class Nivel(val numero: Int, val titulo: String, val lema: String) {
    @SerialName("fundamentos") FUNDAMENTOS(1, "Fundamentos", "Describir con exactitud lo que está en pantalla."),
    @SerialName("analisis") ANALISIS(2, "Análisis técnico", "Explicar qué función cumple cada decisión formal."),
    @SerialName("autoria") AUTORIA(3, "Crítica de autor y subtexto", "Interpretar, situar en contexto y juzgar con criterios."),
}

@Serializable
enum class Categoria(val titulo: String, val breve: String) {
    @SerialName("encuadre") ENCUADRE("Encuadre y óptica", "Encuadre"),
    @SerialName("movimiento") MOVIMIENTO("Movimientos y puesta en escena", "Puesta en escena"),
    @SerialName("montaje") MONTAJE("Montaje y ritmo", "Montaje"),
    @SerialName("luz") LUZ("Iluminación y color", "Luz y color"),
    @SerialName("sonido") SONIDO("Sonido y música", "Sonido"),
    @SerialName("narrativa") NARRATIVA("Narrativa y dramaturgia", "Narrativa"),
    @SerialName("contemporaneo") CONTEMPORANEO("Recursos contemporáneos", "Contemporáneo"),
}

@Serializable
data class Termino(
    val id: String,
    val nombre: String,
    /** Nombre en inglés, tal como aparece en la bibliografía y en los rodajes. */
    val ingles: String,
    val categoria: Categoria,
    val nivel: Nivel,
    val definicion: String,
    val funcion: String,
    val pelicula: String,
    val ejemplo: String,
    val error: String,
    val relacionados: List<String>,
    /** Otras formas de nombrarlo; las usan el buscador y el diagnóstico de borradores. */
    val formas: List<String> = emptyList(),
)

@Serializable
enum class TipoCaso(val titulo: String, val instruccion: String) {
    @SerialName("opcion") OPCION("Decisión formal", "Elige la lectura mejor fundada."),
    @SerialName("falacia") FALACIA("Falacia crítica", "Localiza el fallo del razonamiento."),
    @SerialName("orden") ORDEN("Orden de argumentos", "Ordena las piezas de la más temprana a la última."),
}

@Serializable
enum class Area(val titulo: String) {
    @SerialName("camara") CAMARA("Cámara y luz"),
    @SerialName("montaje") MONTAJE("Montaje"),
    @SerialName("sonido") SONIDO("Sonido"),
    @SerialName("ritmo") RITMO("Ritmo"),
    @SerialName("subtexto") SUBTEXTO("Subtexto"),
    @SerialName("argumentacion") ARGUMENTACION("Argumentación"),
}

@Serializable
data class Opcion(val texto: String, val porque: String, val correcta: Boolean = false)

/** Pieza de un caso de orden. El orden correcto es el de aparición en el archivo de contenido. */
@Serializable
data class Pieza(val texto: String, val porque: String)

@Serializable
data class Caso(
    val id: String,
    val tipo: TipoCaso,
    val area: Area,
    val nivel: Nivel,
    val titulo: String,
    val escena: String,
    val pregunta: String,
    val explicacion: String,
    val terminos: List<String>,
    val opciones: List<Opcion> = emptyList(),
    val piezas: List<Pieza> = emptyList(),
)

@Serializable
data class Apartado(val titulo: String, val texto: String)

@Serializable
data class Modulo(
    val id: String,
    val nivel: Nivel,
    val titulo: String,
    val objetivo: String,
    val minutos: Int,
    val prerrequisitos: List<String>,
    val leccion: List<Apartado>,
    /** Consigna de práctica fuera de la app: ver algo concreto y escribir sobre ello. */
    val ejercicio: String,
    val terminos: List<String>,
    val casos: List<String>,
)

/** Todo el contenido ya indexado. El orden de las listas es el orden editorial. */
class Contenido(
    val terminos: List<Termino>,
    val casos: List<Caso>,
    val modulos: List<Modulo>,
) {
    val terminoPorId: Map<String, Termino> = terminos.associateBy { it.id }
    val casoPorId: Map<String, Caso> = casos.associateBy { it.id }
    val moduloPorId: Map<String, Modulo> = modulos.associateBy { it.id }

    fun casosDeTermino(id: String): List<Caso> = casos.filter { id in it.terminos }
}
