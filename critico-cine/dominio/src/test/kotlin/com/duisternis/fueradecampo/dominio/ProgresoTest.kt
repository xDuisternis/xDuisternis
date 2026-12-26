package com.duisternis.fueradecampo.dominio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ProgresoTest {
    private val hoy = 20_000L

    private fun termino(id: String) = Termino(id, id, id, Categoria.ENCUADRE, Nivel.FUNDAMENTOS, "d", "f", "p", "e", "x", emptyList())
    private fun caso(id: String, area: Area = Area.CAMARA, terminos: List<String> = listOf("t1")) = Caso(
        id, TipoCaso.OPCION, area, Nivel.FUNDAMENTOS, id, "e", "p", "x", terminos,
        opciones = listOf(Opcion("sí", "a", true), Opcion("no", "b")),
    )
    private fun modulo(id: String, previos: List<String>, casos: List<String>) =
        Modulo(id, Nivel.FUNDAMENTOS, id, "o", 5, previos, emptyList(), "w", listOf("t1"), casos)

    private val contenido = Contenido(listOf(termino("t1")), listOf(caso("c1"), caso("c2")), listOf(modulo("m1", emptyList(), listOf("c1")), modulo("m2", listOf("m1"), listOf("c2"))))
    private val calculadora = CalculadoraDominio(contenido)
    private fun intento(dia: Long, acierto: Boolean, orden: Long = 0) = Intento("c1", dia, acierto, if (acierto) 1.0 else 0.0, orden)

    @Test fun `la racha cuenta dias consecutivos y sobrevive hasta el final de hoy`() {
        val dias = listOf(hoy - 6, hoy - 5, hoy - 4, hoy - 3, hoy - 1).map { ActividadDia(it, casos = 1) }
        assertEquals(Racha(1, 4, false), calcularRacha(dias, hoy))
        assertEquals(Racha(2, 4, true), calcularRacha(dias + ActividadDia(hoy, repasos = 2), hoy))
        assertEquals(Racha(0, 4, false), calcularRacha(dias, hoy + 1))
        assertEquals(Racha(0, 0, false), calcularRacha(listOf(ActividadDia(hoy)), hoy))
    }

    @Test fun `un modulo se desbloquea al alcanzar el umbral de su prerrequisito`() {
        val vacio = calculadora.niveles(emptyMap(), emptyMap(), emptySet()).first().modulos
        assertTrue(vacio[0].desbloqueado)
        assertFalse(vacio[1].desbloqueado)
        assertEquals(0, vacio[0].porcentaje)

        val ficha = PlanificadorRepaso.calificar("t1", null, Calificacion.BIEN, hoy)
        val lleno = calculadora.niveles(mapOf("t1" to ficha), mapOf("c1" to listOf(intento(hoy, true))), setOf("m1")).first().modulos
        assertEquals(80, lleno[0].porcentaje)
        assertTrue(lleno[1].desbloqueado)
    }

    @Test fun `corregir un caso el mismo dia vale menos que acertarlo otro dia`() {
        assertEquals(1.0, calculadora.dominioCaso(listOf(intento(hoy, true))), 0.0)
        assertEquals(0.7, calculadora.dominioCaso(listOf(intento(hoy, false, 1), intento(hoy, true, 2))), 0.0)
        assertEquals(1.0, calculadora.dominioCaso(listOf(intento(hoy - 1, false, 1), intento(hoy, true, 2))), 0.0)
        assertEquals(0.0, calculadora.dominioCaso(listOf(intento(hoy, true, 1), intento(hoy, false, 2))), 0.0)
    }

    @Test fun `el orden de argumentos puntua los pares bien colocados`() {
        assertEquals(ResultadoCaso(true, 1.0), EvaluadorCasos.evaluarOrden(listOf(0, 1, 2, 3)))
        assertEquals(ResultadoCaso(false, 0.0), EvaluadorCasos.evaluarOrden(listOf(3, 2, 1, 0)))
        assertEquals(5.0 / 6, EvaluadorCasos.evaluarOrden(listOf(1, 0, 2, 3)).puntuacion, 1e-9)
    }

    @Test fun `barajar conserva las piezas y nunca entrega el orden resuelto`() {
        for (semilla in 0..500) {
            val mezcla = EvaluadorCasos.barajar(4, semilla, evitarResuelto = true)
            assertEquals(listOf(0, 1, 2, 3), mezcla.sorted())
            assertNotEquals(listOf(0, 1, 2, 3), mezcla)
        }
    }

    @Test fun `la serie intercala areas y recupera los casos con conceptos debiles`() {
        val casos = (1..6).map { caso("cam$it") } + (1..6).map { caso("son$it", Area.SONIDO, listOf("t$it")) }
        val serie = elegirSerie(casos, emptyMap(), setOf("t4"), emptySet(), hoy, 4)
        assertEquals(4, serie.size)
        assertTrue(serie.any { it.id == "son4" })
        assertTrue(serie.zipWithNext().all { (a, b) -> a.area != b.area })
        assertEquals(serie, elegirSerie(casos, emptyMap(), setOf("t4"), emptySet(), hoy, 4))
    }

    @Test fun `la sesion del dia avanza y termina`() {
        val niveles = calculadora.niveles(emptyMap(), emptyMap(), emptySet())
        val inicio = planificarSesion(niveles, 0, ActividadDia(hoy))
        assertEquals(listOf(TipoPaso.LECCION, TipoPaso.PARTIDA, TipoPaso.CASOS, TipoPaso.ESCRITURA), inicio.pasos.map { it.tipo })
        assertEquals("m1", inicio.modulo?.id)

        val conRepaso = planificarSesion(niveles, 7, ActividadDia(hoy, lecciones = 1, casos = 3))
        assertEquals(TipoPaso.REPASO, conRepaso.siguiente?.tipo)
        assertTrue(planificarSesion(niveles, 0, ActividadDia(hoy, 7, 3, 1, 1, 1)).completa)
    }
}
