package com.duisternis.fueradecampo.dominio

import kotlin.math.max
import kotlin.math.roundToInt

enum class EstadoDominio(val titulo: String) {
    SIN_VER("Sin ver"),
    EN_PRACTICA("En práctica"),
    DOMINADO("Dominado"),
}

enum class Calificacion(val titulo: String) {
    OTRA_VEZ("Otra vez"),
    DIFICIL("Difícil"),
    BIEN("Bien"),
    FACIL("Fácil"),
}

/** Memoria de un término. Las fechas son días epoch locales. */
data class FichaRepaso(
    val terminoId: String,
    val repeticiones: Int = 0,
    val intervalo: Int = 1,
    val facilidad: Double = FACILIDAD_INICIAL,
    val fallos: Int = 0,
    val vence: Long,
    val ultimoRepaso: Long,
) {
    val estado: EstadoDominio
        get() = if (repeticiones >= 3 && intervalo >= INTERVALO_DOMINIO) EstadoDominio.DOMINADO else EstadoDominio.EN_PRACTICA

    /** Un concepto deja de ser débil cuando se recuerda tres veces seguidas después del último fallo. */
    val debil: Boolean get() = fallos > 0 && repeticiones < 3

    companion object {
        const val FACILIDAD_INICIAL = 2.5
        const val INTERVALO_DOMINIO = 14
    }
}

/**
 * Repetición espaciada derivada de SM-2, con dos cambios:
 *  - acertar antes de la fecha prevista no alarga el intervalo (la práctica masiva no cuenta como espaciada);
 *  - fallar siempre devuelve la ficha al principio, venza cuando venza.
 */
object PlanificadorRepaso {
    private const val FACILIDAD_MINIMA = 1.3

    fun ver(terminoId: String, hoy: Long) = FichaRepaso(terminoId = terminoId, vence = hoy + 1, ultimoRepaso = hoy)

    fun marcarDominado(terminoId: String, previa: FichaRepaso?, hoy: Long): FichaRepaso {
        val base = previa ?: ver(terminoId, hoy)
        return base.copy(repeticiones = max(3, base.repeticiones), intervalo = max(21, base.intervalo), vence = hoy + max(21, base.intervalo), ultimoRepaso = hoy)
    }

    fun volverAPracticar(ficha: FichaRepaso, hoy: Long) = ficha.copy(repeticiones = 0, intervalo = 1, vence = hoy, ultimoRepaso = hoy)

    fun calificar(terminoId: String, previa: FichaRepaso?, calificacion: Calificacion, hoy: Long): FichaRepaso {
        val ficha = previa ?: ver(terminoId, hoy)
        if (calificacion == Calificacion.OTRA_VEZ) {
            return ficha.copy(
                repeticiones = 0,
                intervalo = 1,
                facilidad = max(FACILIDAD_MINIMA, ficha.facilidad - 0.2),
                fallos = ficha.fallos + 1,
                vence = hoy + 1,
                ultimoRepaso = hoy,
            )
        }
        val anticipado = ficha.repeticiones > 0 && hoy < ficha.vence
        if (anticipado) return ficha.copy(ultimoRepaso = hoy)

        val facilidad = when (calificacion) {
            Calificacion.DIFICIL -> max(FACILIDAD_MINIMA, ficha.facilidad - 0.15)
            Calificacion.FACIL -> ficha.facilidad + 0.1
            else -> ficha.facilidad
        }
        val intervalo = when (calificacion) {
            Calificacion.DIFICIL -> max(1, (ficha.intervalo * 1.2).roundToInt())
            Calificacion.BIEN -> when (ficha.repeticiones) {
                0 -> 1
                1 -> 4
                else -> max(ficha.intervalo + 1, (ficha.intervalo * facilidad).roundToInt())
            }
            else -> when (ficha.repeticiones) {
                0 -> 3
                1 -> 7
                else -> max(ficha.intervalo + 1, (ficha.intervalo * facilidad * 1.3).roundToInt())
            }
        }
        return ficha.copy(
            repeticiones = ficha.repeticiones + 1,
            intervalo = intervalo,
            facilidad = facilidad,
            vence = hoy + intervalo,
            ultimoRepaso = hoy,
        )
    }

    /** Pendientes de hoy: primero lo más atrasado y, a igualdad, lo que más se ha fallado. */
    fun pendientes(fichas: Collection<FichaRepaso>, hoy: Long): List<FichaRepaso> =
        fichas.filter { it.vence <= hoy }
            .sortedWith(compareBy<FichaRepaso> { it.vence }.thenByDescending { it.fallos }.thenBy { it.terminoId })

    fun debiles(fichas: Collection<FichaRepaso>): List<FichaRepaso> =
        fichas.filter { it.debil }
            .sortedWith(compareByDescending<FichaRepaso> { it.fallos }.thenBy { it.facilidad }.thenBy { it.terminoId })
}
