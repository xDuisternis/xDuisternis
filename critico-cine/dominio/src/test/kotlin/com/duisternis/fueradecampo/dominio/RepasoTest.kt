package com.duisternis.fueradecampo.dominio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RepasoTest {
    private val hoy = 20_000L

    private fun acertarSeguido(veces: Int): Pair<FichaRepaso, Long> {
        var dia = hoy
        var ficha = PlanificadorRepaso.ver("raccord", dia)
        repeat(veces) {
            ficha = PlanificadorRepaso.calificar("raccord", ficha, Calificacion.BIEN, dia)
            dia = ficha.vence
        }
        return ficha to dia
    }

    @Test fun `los aciertos espaciados alargan el intervalo hasta el dominio`() {
        assertEquals(listOf(1, 4, 10, 25), (1..4).map { acertarSeguido(it).first.intervalo })
        assertEquals(EstadoDominio.EN_PRACTICA, acertarSeguido(3).first.estado)
        assertEquals(EstadoDominio.DOMINADO, acertarSeguido(4).first.estado)
    }

    @Test fun `repetir muchas veces el mismo dia no acelera el dominio`() {
        var ficha = PlanificadorRepaso.ver("raccord", hoy)
        repeat(20) { ficha = PlanificadorRepaso.calificar("raccord", ficha, Calificacion.FACIL, hoy) }
        assertEquals(1, ficha.repeticiones)
        assertEquals(EstadoDominio.EN_PRACTICA, ficha.estado)
    }

    @Test fun `un fallo reinicia la ficha y la marca como debil hasta recuperarla`() {
        val (dominada, dia) = acertarSeguido(4)
        var ficha = PlanificadorRepaso.calificar("raccord", dominada, Calificacion.OTRA_VEZ, dia - 5)
        assertEquals(EstadoDominio.EN_PRACTICA, ficha.estado)
        assertEquals(dia - 4, ficha.vence)
        assertTrue(ficha.debil)
        repeat(3) { ficha = PlanificadorRepaso.calificar("raccord", ficha, Calificacion.BIEN, ficha.vence) }
        assertFalse(ficha.debil)
    }

    @Test fun `la facilidad nunca baja del minimo`() {
        var ficha: FichaRepaso? = null
        repeat(30) { ficha = PlanificadorRepaso.calificar("raccord", ficha, Calificacion.OTRA_VEZ, hoy + it) }
        assertEquals(1.3, ficha!!.facilidad, 1e-9)
    }

    @Test fun `marcar como dominado aplaza la comprobacion y volver a practicar la adelanta`() {
        val dominada = PlanificadorRepaso.marcarDominado("raccord", null, hoy)
        assertEquals(EstadoDominio.DOMINADO, dominada.estado)
        assertEquals(hoy + 21, dominada.vence)
        val vuelta = PlanificadorRepaso.volverAPracticar(dominada, hoy)
        assertEquals(EstadoDominio.EN_PRACTICA, vuelta.estado)
        assertEquals(listOf(vuelta), PlanificadorRepaso.pendientes(listOf(vuelta), hoy))
    }

    @Test fun `la cola prioriza lo atrasado y despues lo mas fallado`() {
        fun f(id: String, vence: Long, fallos: Int) = FichaRepaso(id, vence = vence, fallos = fallos, ultimoRepaso = 0)
        val cola = PlanificadorRepaso.pendientes(listOf(f("a", hoy, 0), f("b", hoy, 3), f("c", hoy - 2, 0), f("d", hoy + 1, 9)), hoy)
        assertEquals(listOf("c", "b", "a"), cola.map { it.terminoId })
    }
}
