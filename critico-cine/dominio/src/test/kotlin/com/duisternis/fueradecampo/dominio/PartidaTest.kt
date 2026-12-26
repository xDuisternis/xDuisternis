package com.duisternis.fueradecampo.dominio

import kotlin.random.Random
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PartidaTest {
    private fun termino(i: Int, c: Categoria) = Termino("t$i", "T$i", "t", c, Nivel.FUNDAMENTOS, "d", "f", "p", "e", "x", listOf("t${(i + 1) % 24}", "t${(i + 2) % 24}"))
    private val terminos = (0 until 24).map { termino(it, if (it < 12) Categoria.ENCUADRE else Categoria.MONTAJE) }
    private val contenido = Contenido(terminos, emptyList(), listOf(Modulo("m", Nivel.FUNDAMENTOS, "m", "o", 1, emptyList(), emptyList(), "e", terminos.map { it.id }, emptyList())))
    private val juegos = Juegos(
        terminos.associate { it.id to "pista" },
        (0 until 12).map { Afirmacion("a$it", "x", it % 2 == 0, "e", listOf("t$it")) },
        (0 until 8).map { FraseIncompleta("f$it", "a {0} b {1}", listOf("u", "v"), listOf("w"), "e", listOf("t$it")) },
        (0 until 8).map { FragmentoFallido("c$it", listOf("a", "b", "c"), 1, "e", listOf("t$it")) },
        (0 until 4).map { EscenaPorMontar("m$it", "c", listOf("1", "2", "3", "4"), "e", listOf("t$it")) },
        (0 until 4).map { CorteExacto("k$it", "c", 4f, 1f, 2f, "j", "p", "t", listOf("t$it")) },
        (0 until 6).map { RetoPlano("p$it", "c", mapOf(Mando.ESCALA to 0.5f), listOf(Objetivo(Mando.ESCALA, 0f, 0.2f, "p", "f")), listOf("t$it")) },
    )
    private val trampas = terminos.associate { t -> val i = t.id.drop(1).toInt(); t.id to if (i == 0) emptyList() else (3..6).map { "t${(i + it) % 24}" } }
    private val generador = GeneradorPartidas(contenido, juegos, trampas)
    private fun retos(n: Int): List<Ejercicio> = (0 until n).map { Ejercicio.Verdadero(juegos.afirmaciones[it]) }
    private fun Partida.jugar(acierto: Boolean) = responder(acierto).avanzar()

    @Test fun `una partida variada tiene diez retos distintos y mezcla tipos`() = repeat(200) { semilla ->
        val p = generador.crear(Modo.RAPIDA, listOf("t1", "t2", "t3", "t4", "t5", "t6", "t7"), Random(semilla))
        assertEquals(10, p.size)
        assertEquals(10, p.map { it.clave }.toSet().size)
        assertTrue("${p.map { it::class.simpleName }}", p.map { it::class }.toSet().size >= 6)
        assertTrue(p.zipWithNext().count { (a, b) -> a::class == b::class } <= 1)
    }

    @Test fun `ninguna pregunta admite dos soluciones`() = repeat(100) { semilla ->
        Modo.entries.flatMap { generador.crear(it, terminos.map { t -> t.id }, Random(semilla)) }.forEach { e ->
            when (e) {
                is Ejercicio.VerLamina -> { assertEquals(4, e.opciones.toSet().size); assertTrue((e.opciones - e.termino).all { it in trampas.getValue(e.termino) }) }
                is Ejercicio.ElegirLamina -> { assertEquals(4, e.opciones.toSet().size); assertTrue((e.opciones - e.termino).all { e.termino in trampas.getValue(it) }) }
                is Ejercicio.Definicion -> { assertEquals(4, e.opciones.toSet().size); assertTrue(e.termino in e.opciones) }
                is Ejercicio.Parejas -> { assertEquals(e.izquierda.toSet(), e.derecha.toSet()); assertFalse(e.izquierda == e.derecha) }
                is Ejercicio.Montar -> assertFalse(e.orden == e.orden.sorted())
                is Ejercicio.Completar -> assertEquals((e.frase.respuestas + e.frase.sobrantes).sorted(), e.fichas.sorted())
                else -> Unit
            }
        }
    }

    @Test fun `con un solo concepto conocido tambien hay partida completa`() {
        assertEquals(10, generador.crear(Modo.DEBILES, listOf("t0"), Random(1)).size)
        assertEquals(10, generador.crear(Modo.RAPIDA, emptyList(), Random(1)).size)
    }

    @Test fun `cada modo ofrece solo lo suyo`() {
        val todos = terminos.map { it.id }
        assertTrue(generador.crear(Modo.DIRECCION, todos, Random(3)).all { it is Ejercicio.Dirigir })
        assertTrue(generador.crear(Modo.REDACCION, todos, Random(3)).all { it is Ejercicio.Completar || it is Ejercicio.Cazar })
        assertTrue(generador.crear(Modo.CONTRARRELOJ, todos, Random(3)).size > 20)
        assertTrue(generador.crear(Modo.MONTAJE, todos, Random(3)).any { it is Ejercicio.Cortar })
    }

    @Test fun `el combo suma mas, fallar lo rompe y lo fallado vuelve al final`() {
        var p = Partida(Modo.RAPIDA, null, retos(4)).jugar(true).jugar(true)
        assertEquals(10 + 12, p.puntos)
        p = p.responder(false)
        assertEquals(listOf(0, 4, 5, 2), listOf(p.combo, p.vidas, p.cola.size, p.mejorCombo))
        assertEquals("a2", p.cola.last().clave)
        p = p.avanzar().jugar(true)
        assertTrue(p.esRepeticion)
        p = p.jugar(true)
        assertTrue(p.terminada)
        val r = p.resultado()
        assertEquals(listOf(3, 4, 1), listOf(r.aciertos, r.total, r.estrellas))
        assertEquals(setOf("t2"), r.terminosMal)
        assertEquals(setOf("t0", "t1", "t3"), r.terminosBien)
        assertTrue(r.completada)
    }

    @Test fun `una respuesta no se puede dar dos veces ni saltarse`() {
        val p = Partida(Modo.RAPIDA, null, retos(3))
        assertEquals(p, p.avanzar())
        val una = p.responder(false)
        assertEquals(una, una.responder(true))
    }

    @Test fun `un reto repetido que se falla no vuelve sin fin`() {
        var p = Partida(Modo.RAPIDA, null, retos(1))
        p = p.jugar(false).jugar(false)
        assertTrue(p.terminada)
        assertEquals(1, p.resultado().estrellas)
        assertEquals(0, p.resultado().aciertos)
    }

    @Test fun `sin vidas la partida acaba tras leer la explicacion`() {
        var p = Partida(Modo.RAPIDA, null, retos(8))
        repeat(4) { p = p.jugar(false) }
        p = p.responder(false)
        assertFalse(p.terminada)
        p = p.avanzar()
        assertTrue(p.terminada)
        assertEquals(0 to false, p.resultado().let { it.estrellas to it.completada })
    }

    @Test fun `el contrarreloj no quita vidas ni repite`() {
        var p = Partida(Modo.CONTRARRELOJ, null, retos(12))
        repeat(9) { p = p.jugar(true) }
        repeat(2) { p = p.jugar(false) }
        assertEquals(12, p.cola.size)
        assertEquals(listOf(9, 11, 2), p.resultado().let { listOf(it.aciertos, it.total, it.estrellas) })
        assertTrue(p.resultado().completada)
        assertFalse(Partida(Modo.CONTRARRELOJ, null, retos(3)).resultado().completada)
    }

    @Test fun `en parejas solo se debilita lo que se confunde`() {
        val p = Partida(Modo.RAPIDA, null, listOf(Ejercicio.Parejas(listOf("t1", "t2", "t3", "t4"), listOf("t2", "t1", "t4", "t3")))).responder(true, setOf("t1", "t2")).avanzar()
        assertEquals(setOf("t1", "t2"), p.resultado().terminosMal)
        assertEquals(setOf("t3", "t4"), p.resultado().terminosBien)
    }

    @Test fun `el corte y la camara se evaluan en sus limites`() {
        val k = juegos.cortes[0]
        assertEquals(listOf(MomentoCorte.PRONTO, MomentoCorte.JUSTO, MomentoCorte.JUSTO, MomentoCorte.TARDE), listOf(0.99f, 1f, 2f, 2.01f).map(k::evaluar))
        assertEquals("Primerísimo primer plano", Mando.ESCALA.describir(0f))
        assertEquals("Gran plano general", Mando.ESCALA.describir(1f))
        assertEquals("A la altura de los ojos", Mando.ALTURA.describir(0.4f))
        assertTrue(Mando.altoDeCuadro(0f) < 0.2f && Mando.altoDeCuadro(1f) > 13f)
        assertTrue(juegos.planos[0].evaluar(mapOf(Mando.ESCALA to 0.1f)).single().second)
        assertEquals(listOf("a ", " b ", ""), juegos.frases[0].trozos)
    }

    @Test fun `los rangos crecen y el ultimo no tiene siguiente`() {
        assertEquals(Rango.BUTACA, Trayectoria(149).rango)
        assertEquals(Rango.BARRIO, Trayectoria(150).rango)
        assertEquals(150, Trayectoria(0).faltan)
        assertNull(Trayectoria(50_000).faltan)
        assertEquals(1f, Trayectoria(50_000).avance)
        assertTrue(Rango.entries.zipWithNext().all { (a, b) -> a.desde < b.desde })
    }

    @Test fun `los puntos del dia suman todo el trabajo y los logros se cumplen al llegar a la meta`() {
        assertEquals(3 * 2 + 2 * 8 + 15 + 15 + 90, ActividadDia(1, 3, 2, 1, 1, 1, 90).puntos)
        val e = Estadisticas(1, 0, 8, 0, 0, 0, 24, 2, 0, 90, 1)
        assertEquals(setOf("primera", "combo"), calcularLogros(e).filter { it.conseguido }.map { it.id }.toSet())
        assertEquals(calcularLogros(e).size, calcularLogros(e).map { it.id }.toSet().size)
    }

    @Test fun `la partida rapida mezcla lo urgente, lo visto y algo nuevo`() {
        val modulo = contenido.modulos[0].copy(terminos = listOf("t20", "t21", "t22", "t23"))
        val vistos = (0..12).map { "t$it" }
        val e = elegirTerminos(Modo.RAPIDA, null, modulo, listOf("t1", "t2"), listOf("t3"), vistos, Random(1))
        assertEquals(9, e.toSet().size)
        assertTrue(e.containsAll(listOf("t1", "t2", "t3", "t20", "t21", "t22")))
        assertEquals(modulo.terminos, elegirTerminos(Modo.RAPIDA, null, modulo, emptyList(), emptyList(), emptyList(), Random(1)))
        assertEquals(modulo.terminos, elegirTerminos(Modo.MODULO, modulo, null, listOf("t1"), emptyList(), vistos, Random(1)))
    }
}
