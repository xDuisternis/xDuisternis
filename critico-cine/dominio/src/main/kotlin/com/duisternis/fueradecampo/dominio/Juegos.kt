package com.duisternis.fueradecampo.dominio

import kotlin.math.exp
import kotlin.math.ln
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Retos escritos a mano. Los de reconocimiento se generan a partir del glosario y las láminas. */

@Serializable
data class Afirmacion(val id: String, val texto: String, val verdadera: Boolean, val explicacion: String, val terminos: List<String>)

/** Los huecos se marcan con «{0}», «{1}»… y se rellenan, en orden, con [respuestas]. */
@Serializable
data class FraseIncompleta(val id: String, val texto: String, val respuestas: List<String>, val sobrantes: List<String>, val explicacion: String, val terminos: List<String>) {
    /** Trozos de texto alrededor de los huecos: siempre hay uno más que respuestas. */
    val trozos: List<String> get() = texto.split(HUECO)

    companion object { val HUECO = Regex("""\{\d\}""") }
}

@Serializable
data class FragmentoFallido(val id: String, val fragmentos: List<String>, val fallo: Int, val explicacion: String, val terminos: List<String>)

/** [pasos] describe cada viñeta en el orden correcto. */
@Serializable
data class EscenaPorMontar(val id: String, val consigna: String, val pasos: List<String>, val explicacion: String, val terminos: List<String>)

enum class MomentoCorte { PRONTO, JUSTO, TARDE }

@Serializable
data class CorteExacto(
    val id: String, val consigna: String, val duracion: Float, val desde: Float, val hasta: Float,
    val justo: String, val pronto: String, val tarde: String, val terminos: List<String>,
) {
    fun evaluar(instante: Float): MomentoCorte = when {
        instante < desde -> MomentoCorte.PRONTO
        instante > hasta -> MomentoCorte.TARDE
        else -> MomentoCorte.JUSTO
    }
}

@Serializable
enum class Mando(val titulo: String, val minimo: String, val maximo: String) {
    @SerialName("escala") ESCALA("Tamaño del plano", "Cerca", "Lejos"),
    @SerialName("altura") ALTURA("Altura de cámara", "Desde abajo", "Desde arriba"),
    @SerialName("luz") LUZ("Luz", "Sombra", "Claridad"),
    @SerialName("foco") FOCO("Fondo", "Nítido", "Borroso"),
    @SerialName("giro") GIRO("Nivel", "A la izquierda", "A la derecha"),
    @SerialName("aire") AIRE("Lugar en el cuadro", "Izquierda", "Derecha"),
    ;

    /** Nombre técnico de lo que se está haciendo con el mando en [valor] (0..1). */
    fun describir(valor: Float): String = when (this) {
        ESCALA -> when {
            valor < 0.125f -> "Primerísimo primer plano"
            valor < 0.296f -> "Primer plano"
            valor < 0.431f -> "Plano medio"
            valor < 0.5f -> "Plano americano"
            valor < 0.624f -> "Plano entero"
            valor < 0.81f -> "Plano general"
            else -> "Gran plano general"
        }
        ALTURA -> when {
            valor < 0.36f -> "Contrapicado"
            valor < 0.52f -> "A la altura de los ojos"
            valor < 0.88f -> "Picado"
            else -> "Casi cenital"
        }
        LUZ -> if (valor < 0.33f) "Clave baja" else if (valor < 0.67f) "Contraste medio" else "Clave alta"
        FOCO -> if (valor < 0.3f) "Gran profundidad de campo" else if (valor < 0.6f) "Fondo algo suave" else "Foco selectivo"
        GIRO -> if (valor in 0.42f..0.58f) "Cámara nivelada" else "Plano holandés"
        AIRE -> if (valor < 0.4f) "Figura a la izquierda" else if (valor <= 0.6f) "Figura centrada" else "Figura a la derecha"
    }

    companion object {
        private const val CERCA = 0.16f
        private const val LEJOS = 14f

        /** Metros de escena que caben a lo alto del cuadro. La escala es logarítmica, como la percibe el ojo. */
        fun altoDeCuadro(valor: Float): Float = CERCA * exp(valor.coerceIn(0f, 1f) * ln(LEJOS / CERCA))
        fun grados(altura: Float): Float = -45f + 120f * altura.coerceIn(0f, 1f)
    }
}

@Serializable
data class Objetivo(val mando: Mando, val min: Float, val max: Float, val porque: String, val fallo: String) {
    fun cumple(valor: Float) = valor in min..max
}

@Serializable
data class RetoPlano(val id: String, val consigna: String, val inicio: Map<Mando, Float>, val objetivos: List<Objetivo>, val terminos: List<String>) {
    fun evaluar(valores: Map<Mando, Float>): List<Pair<Objetivo, Boolean>> = objetivos.map { it to it.cumple(valores.getValue(it.mando)) }
}

@Serializable
data class Juegos(
    /** Una frase corta por término, sin nombrarlo. */
    val pistas: Map<String, String>,
    val afirmaciones: List<Afirmacion>,
    val frases: List<FraseIncompleta>,
    val fragmentos: List<FragmentoFallido>,
    val montajes: List<EscenaPorMontar>,
    val cortes: List<CorteExacto>,
    val planos: List<RetoPlano>,
)

/** Un reto dentro de una partida. [clave] lo identifica aunque se repita; [terminos] son los conceptos que ejercita. */
sealed interface Ejercicio {
    val clave: String
    val terminos: List<String>

    /** ¿Qué ves? Una lámina animada y varios nombres. */
    data class VerLamina(val termino: String, val opciones: List<String>) : Ejercicio { override val clave get() = "ver:$termino"; override val terminos get() = listOf(termino) }
    /** ¿Cuál es? Un nombre y varias láminas. */
    data class ElegirLamina(val termino: String, val opciones: List<String>) : Ejercicio { override val clave get() = "cual:$termino"; override val terminos get() = listOf(termino) }
    data class Definicion(val termino: String, val opciones: List<String>) : Ejercicio { override val clave get() = "definicion:$termino"; override val terminos get() = listOf(termino) }
    /** [derecha] es el mismo conjunto en otro orden. */
    data class Parejas(val izquierda: List<String>, val derecha: List<String>) : Ejercicio { override val clave get() = "parejas:" + izquierda.sorted().joinToString("+"); override val terminos get() = izquierda }
    data class Verdadero(val afirmacion: Afirmacion) : Ejercicio { override val clave get() = afirmacion.id; override val terminos get() = afirmacion.terminos }
    /** [fichas] mezcla las respuestas con las sobrantes. */
    data class Completar(val frase: FraseIncompleta, val fichas: List<String>) : Ejercicio { override val clave get() = frase.id; override val terminos get() = frase.terminos }
    data class Cazar(val fragmento: FragmentoFallido) : Ejercicio { override val clave get() = fragmento.id; override val terminos get() = fragmento.terminos }
    /** [orden] son los índices correctos, barajados. */
    data class Montar(val escena: EscenaPorMontar, val orden: List<Int>) : Ejercicio { override val clave get() = escena.id; override val terminos get() = escena.terminos }
    data class Cortar(val corte: CorteExacto) : Ejercicio { override val clave get() = corte.id; override val terminos get() = corte.terminos }
    data class Dirigir(val reto: RetoPlano) : Ejercicio { override val clave get() = reto.id; override val terminos get() = reto.terminos }
}

enum class Modo(val titulo: String, val detalle: String) {
    RAPIDA("Partida rápida", "Diez retos variados con lo que ya has empezado"),
    MODULO("Partida del módulo", "Diez retos sobre un módulo"),
    CONTRARRELOJ("Contrarreloj", "Sesenta segundos. Cuantos más, mejor"),
    DIRECCION("Dirige el plano", "Coloca la cámara y la luz para contar algo"),
    MONTAJE("Sala de montaje", "Ordena planos y corta en el instante justo"),
    REDACCION("Mesa de redacción", "Completa críticas y caza sus errores"),
    DEBILES("Puntos débiles", "Solo lo que más se te resiste"),
}
