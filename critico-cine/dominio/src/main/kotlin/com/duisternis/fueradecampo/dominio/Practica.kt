package com.duisternis.fueradecampo.dominio

import kotlin.random.Random

data class ResultadoCaso(val acierto: Boolean, val puntuacion: Double)

object EvaluadorCasos {
    fun evaluarOpcion(caso: Caso, indiceOriginal: Int): ResultadoCaso {
        val acierto = caso.opciones[indiceOriginal].correcta
        return ResultadoCaso(acierto, if (acierto) 1.0 else 0.0)
    }

    /** [orden] contiene los índices originales en la secuencia propuesta. Puntúa la proporción de pares bien ordenados. */
    fun evaluarOrden(orden: List<Int>): ResultadoCaso {
        val pares = orden.size * (orden.size - 1) / 2
        if (pares == 0) return ResultadoCaso(true, 1.0)
        var bien = 0
        for (i in orden.indices) for (j in i + 1 until orden.size) if (orden[i] < orden[j]) bien++
        return ResultadoCaso(bien == pares, bien.toDouble() / pares)
    }

    /** Presentación barajada y estable para una semilla. Una pieza de orden nunca aparece ya resuelta. */
    fun barajar(cantidad: Int, semilla: Int, evitarResuelto: Boolean): List<Int> {
        val original = (0 until cantidad).toList()
        val mezcla = original.shuffled(Random(semilla))
        return if (evitarResuelto && cantidad > 1 && mezcla == original) mezcla.reversed() else mezcla
    }
}

/** Elige casos para una serie intercalada: prioriza lo débil y evita repetir área en casos consecutivos. */
fun elegirSerie(
    casos: List<Caso>,
    intentos: Map<String, List<Intento>>,
    debiles: Set<String>,
    prioritarios: Set<String>,
    hoy: Long,
    cantidad: Int,
): List<Caso> {
    fun prioridad(c: Caso): Int {
        val previos = intentos[c.id].orEmpty()
        val ultimo = previos.maxWithOrNull(compareBy({ it.dia }, { it.orden }))
        var p = 0
        if (c.id in prioritarios) p += 3
        if (c.terminos.any { it in debiles }) p += 3
        if (ultimo == null) p += 2
        if (ultimo != null && !ultimo.acierto) p += if (ultimo.dia < hoy) 4 else -4
        if (ultimo != null && ultimo.acierto) p -= if (hoy - ultimo.dia < 7) 6 else 1
        return p
    }
    val azar = Random(hoy.toInt())
    val restantes = casos.shuffled(azar).sortedByDescending(::prioridad).take(cantidad * 3).toMutableList()
    val serie = mutableListOf<Caso>()
    while (serie.size < cantidad && restantes.isNotEmpty()) {
        val siguiente = restantes.firstOrNull { it.area != serie.lastOrNull()?.area } ?: restantes.first()
        serie += siguiente
        restantes -= siguiente
    }
    return serie
}

enum class TipoPaso { REPASO, LECCION, PARTIDA, CASOS, ESCRITURA }

data class PasoSesion(val tipo: TipoPaso, val titulo: String, val detalle: String, val minutos: Int, val hecho: Boolean)

data class SesionDelDia(val pasos: List<PasoSesion>, val modulo: Modulo?) {
    val siguiente: PasoSesion? get() = pasos.firstOrNull { !it.hecho }
    val completa: Boolean get() = siguiente == null
    val minutosRestantes: Int get() = pasos.filterNot { it.hecho }.sumOf { it.minutos }
}

const val CASOS_POR_SESION = 3

/** La sesión del día: recordar, aprender, jugar, aplicar y escribir, en ese orden. */
fun planificarSesion(
    niveles: List<ProgresoNivel>,
    pendientes: Int,
    actividadHoy: ActividadDia,
): SesionDelDia {
    val modulos = niveles.flatMap { it.modulos }.filter { it.desbloqueado }
    val actual = modulos.firstOrNull { !it.leccionLeida } ?: modulos.minByOrNull { it.porcentaje }
    val pasos = buildList {
        if (pendientes > 0 || actividadHoy.repasos > 0) {
            val hecho = pendientes == 0
            val detalle = when {
                hecho -> "Repaso de hoy terminado"
                pendientes == 1 -> "1 concepto por recordar"
                else -> "$pendientes conceptos por recordar"
            }
            add(PasoSesion(TipoPaso.REPASO, "Repaso espaciado", detalle, (pendientes / 2).coerceIn(1, 10), hecho))
        }
        val leccionHecha = actividadHoy.lecciones > 0
        if (actual != null && (!actual.leccionLeida || leccionHecha)) {
            add(
                PasoSesion(
                    TipoPaso.LECCION, "Lección",
                    if (leccionHecha) "Lección de hoy leída" else actual.modulo.titulo,
                    actual.modulo.minutos, leccionHecha,
                ),
            )
        }
        val jugada = actividadHoy.partidas > 0
        add(PasoSesion(TipoPaso.PARTIDA, "Partida", if (jugada) "Hoy ya has jugado" else "Diez retos sobre lo aprendido", 4, jugada))
        val casos = actividadHoy.casos.coerceAtMost(CASOS_POR_SESION)
        add(PasoSesion(TipoPaso.CASOS, "Casos prácticos", "$casos de $CASOS_POR_SESION resueltos", (CASOS_POR_SESION - casos) * 2, casos >= CASOS_POR_SESION))
        add(
            PasoSesion(
                TipoPaso.ESCRITURA, "Escritura",
                if (actividadHoy.escrituras > 0) "Hoy ya has escrito" else "Un párrafo con tesis y evidencia",
                10, actividadHoy.escrituras > 0,
            ),
        )
    }
    return SesionDelDia(pasos, actual?.modulo)
}
