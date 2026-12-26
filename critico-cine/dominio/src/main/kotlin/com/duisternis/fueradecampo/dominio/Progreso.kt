package com.duisternis.fueradecampo.dominio

import kotlin.math.roundToInt

data class Intento(val casoId: String, val dia: Long, val acierto: Boolean, val puntuacion: Double, val orden: Long = 0)

data class ActividadDia(
    val dia: Long,
    val repasos: Int = 0,
    val casos: Int = 0,
    val lecciones: Int = 0,
    val escrituras: Int = 0,
    val partidas: Int = 0,
    /** Puntos ganados jugando; los demás se deducen del trabajo hecho. */
    val puntosJuego: Int = 0,
) {
    val activa: Boolean get() = repasos + casos + lecciones + escrituras + partidas + puntosJuego > 0
    val puntos: Int get() = repasos * 2 + casos * 8 + lecciones * 15 + escrituras * 15 + puntosJuego
}

data class Racha(val actual: Int, val mejor: Int, val activaHoy: Boolean)

fun calcularRacha(actividad: Collection<ActividadDia>, hoy: Long): Racha {
    val dias = actividad.filter { it.activa && it.dia <= hoy }.map { it.dia }.toSortedSet()
    var mejor = 0
    var corrida = 0
    var anterior: Long? = null
    for (d in dias) {
        corrida = if (anterior == d - 1) corrida + 1 else 1
        mejor = maxOf(mejor, corrida)
        anterior = d
    }
    // La racha sigue viva si el último día activo fue ayer: aún queda el día de hoy para mantenerla.
    val viva = anterior != null && anterior >= hoy - 1
    return Racha(actual = if (viva) corrida else 0, mejor = mejor, activaHoy = hoy in dias)
}

data class ProgresoModulo(
    val modulo: Modulo,
    val porcentaje: Int,
    val leccionLeida: Boolean,
    val casosResueltos: Int,
    val terminosVistos: Int,
    val faltan: List<Modulo>,
) {
    val desbloqueado: Boolean get() = faltan.isEmpty()
}

data class ProgresoNivel(val nivel: Nivel, val porcentaje: Int, val modulos: List<ProgresoModulo>)

/** Porcentaje de dominio: 20 % lección, 40 % casos y 40 % memoria de los términos del módulo. */
class CalculadoraDominio(private val contenido: Contenido) {

    fun fuerza(ficha: FichaRepaso?): Double = when {
        ficha == null -> 0.0
        ficha.estado == EstadoDominio.DOMINADO -> 1.0
        ficha.repeticiones == 0 -> 0.25
        ficha.repeticiones == 1 -> 0.5
        ficha.repeticiones == 2 -> 0.7
        else -> 0.85
    }

    /** Cuenta el último intento. Acertar el mismo día en que se falló vale menos: puede ser memoria inmediata. */
    fun dominioCaso(intentos: List<Intento>): Double {
        val ultimo = intentos.maxWithOrNull(compareBy({ it.dia }, { it.orden })) ?: return 0.0
        if (!ultimo.acierto) return ultimo.puntuacion * 0.4
        return if (intentos.any { !it.acierto && it.dia == ultimo.dia }) 0.7 else 1.0
    }

    fun niveles(
        fichas: Map<String, FichaRepaso>,
        intentos: Map<String, List<Intento>>,
        lecciones: Set<String>,
    ): List<ProgresoNivel> {
        val porcentajes = contenido.modulos.associate { m ->
            val leccion = if (m.id in lecciones) 1.0 else 0.0
            val casos = m.casos.promedio { dominioCaso(intentos[it].orEmpty()) }
            val terminos = m.terminos.promedio { fuerza(fichas[it]) }
            m.id to (100 * (0.2 * leccion + 0.4 * casos + 0.4 * terminos)).roundToInt()
        }
        return Nivel.entries.map { nivel ->
            val modulos = contenido.modulos.filter { it.nivel == nivel }.map { m ->
                ProgresoModulo(
                    modulo = m,
                    porcentaje = porcentajes.getValue(m.id),
                    leccionLeida = m.id in lecciones,
                    casosResueltos = m.casos.count { id -> intentos[id].orEmpty().any { it.acierto } },
                    terminosVistos = m.terminos.count { it in fichas },
                    faltan = m.prerrequisitos.filter { porcentajes.getValue(it) < UMBRAL }.map(contenido.moduloPorId::getValue),
                )
            }
            ProgresoNivel(nivel, if (modulos.isEmpty()) 0 else modulos.map { it.porcentaje }.average().roundToInt(), modulos)
        }
    }

    private fun List<String>.promedio(valor: (String) -> Double) = if (isEmpty()) 1.0 else sumOf(valor) / size

    companion object {
        /** Dominio mínimo de un módulo para abrir los que dependen de él. */
        const val UMBRAL = 60
    }
}
