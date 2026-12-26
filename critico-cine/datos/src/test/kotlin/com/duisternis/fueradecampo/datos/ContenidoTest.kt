package com.duisternis.fueradecampo.datos

import com.duisternis.fueradecampo.dominio.Categoria
import com.duisternis.fueradecampo.dominio.DiagnosticadorBorrador
import com.duisternis.fueradecampo.dominio.Nivel
import com.duisternis.fueradecampo.dominio.TipoCaso
import com.duisternis.fueradecampo.dominio.contarPalabras
import com.duisternis.fueradecampo.dominio.normalizar
import java.io.File
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** El contenido es parte del producto: estos tests impiden publicar enlaces rotos, fichas vacías o casos adivinables. */
class ContenidoTest {
    private val contenido = runBlocking { ContenidoLocal { File("src/main/assets/$it").readText() }.cargar() }

    @Test fun `cantidades minimas e identificadores unicos`() {
        assertTrue(contenido.terminos.size >= 140)
        assertTrue(contenido.casos.size >= 40)
        assertEquals(contenido.terminos.size, contenido.terminoPorId.size)
        assertEquals(contenido.casos.size, contenido.casoPorId.size)
        assertEquals(contenido.modulos.size, contenido.moduloPorId.size)
        Categoria.entries.forEach { c -> assertTrue("$c", contenido.terminos.count { it.categoria == c } >= 15) }
        Nivel.entries.forEach { n -> assertTrue("$n", contenido.modulos.count { it.nivel == n } >= 5) }
        TipoCaso.entries.forEach { t -> assertTrue("$t", contenido.casos.count { it.tipo == t } >= 8) }
    }

    @Test fun `todas las fichas estan completas`() = contenido.terminos.forEach { t ->
        listOf(t.definicion, t.funcion, t.ejemplo, t.error).forEach { assertTrue("${t.id}: $it", contarPalabras(it) >= 10) }
        assertTrue(t.id, Regex(""".+ \(.+, \d{4}\)""").matches(t.pelicula))
        assertTrue(t.id, t.relacionados.size >= 2 && t.id !in t.relacionados)
    }

    @Test fun `ningun enlace esta roto`() {
        contenido.terminos.forEach { t -> t.relacionados.forEach { assertTrue("${t.id} -> $it", it in contenido.terminoPorId) } }
        contenido.casos.forEach { c -> assertTrue(c.id, c.terminos.isNotEmpty() && c.terminos.all { it in contenido.terminoPorId }) }
        contenido.modulos.forEach { m ->
            assertTrue(m.id, m.terminos.all { it in contenido.terminoPorId } && m.casos.all { it in contenido.casoPorId })
        }
    }

    @Test fun `cada caso es resoluble y explica sus alternativas`() = contenido.casos.forEach { c ->
        if (c.tipo == TipoCaso.ORDEN) {
            assertTrue(c.id, c.piezas.size >= 4 && c.opciones.isEmpty())
            c.piezas.forEach { assertTrue(c.id, it.porque.isNotBlank()) }
        } else {
            assertEquals(c.id, 4, c.opciones.size)
            assertEquals(c.id, 1, c.opciones.count { it.correcta })
            c.opciones.forEach { assertTrue("${c.id}: ${it.texto}", contarPalabras(it.porque) >= 5) }
        }
    }

    @Test fun `la respuesta correcta no se delata por ser la mas larga`() {
        val casos = contenido.casos.filter { it.opciones.isNotEmpty() }
        val delatadas = casos.count { c -> c.opciones.maxBy { it.texto.length }.correcta }
        assertTrue("$delatadas de ${casos.size}", delatadas <= casos.size / 3)
    }

    @Test fun `la ruta no tiene ciclos y cubre todo el contenido`() {
        val vistos = mutableSetOf<String>()
        contenido.modulos.forEach { m ->
            assertTrue("${m.id} depende de un módulo posterior", vistos.containsAll(m.prerrequisitos))
            assertTrue(m.id, m.leccion.size >= 3)
            vistos += m.id
        }
        assertEquals(contenido.terminoPorId.keys, contenido.modulos.flatMap { it.terminos }.toSet())
        assertEquals(contenido.casos.map { it.id }.sorted(), contenido.modulos.flatMap { it.casos }.sorted())
    }

    @Test fun `no quedan textos de relleno`() {
        val todo = normalizar(File("src/main/assets/contenido").listFiles()!!.joinToString { it.readText() })
        listOf("lorem", "ipsum", "todo:", "placeholder", "xxx", "pendiente de").forEach { assertTrue(it, it !in todo) }
    }

    @Test fun `el diagnostico reconoce el vocabulario real de la biblioteca`() {
        val motor = DiagnosticadorBorrador(contenido.terminos)
        val informe = motor.diagnosticar(
            "La película convierte el salón en una celda porque nunca lo abandona. En la escena de la cena, un plano secuencia sigue a la criada mientras el sonido fuera de campo " +
                "de la fiesta anuncia lo que nadie dice. Al evitar el contraplano de los señores, el montaje impide que compartamos su versión.",
        )!!
        assertTrue(informe.terminos.toString(), informe.terminos.containsAll(listOf("plano-secuencia", "sonido-fuera-de-campo", "plano-contraplano")))
        assertTrue(informe.dimensiones.toString(), informe.dimensiones.all { it.puntos >= 65 })
    }

    private val juegos = runBlocking { ContenidoLocal { File("src/main/assets/$it").readText() }.juegos() }

    @Test fun `los juegos enlazan terminos reales y no repiten identificadores`() {
        assertEquals(contenido.terminoPorId.keys, juegos.pistas.keys)
        val retos = juegos.afirmaciones.map { it.id to it.terminos } + juegos.frases.map { it.id to it.terminos } + juegos.fragmentos.map { it.id to it.terminos } +
            juegos.montajes.map { it.id to it.terminos } + juegos.cortes.map { it.id to it.terminos } + juegos.planos.map { it.id to it.terminos }
        assertEquals(retos.size, retos.map { it.first }.toSet().size)
        retos.forEach { (id, terminos) -> assertTrue(id, terminos.isNotEmpty() && terminos.all { it in contenido.terminoPorId }) }
    }

    @Test fun `cada reto escrito tiene solucion y no empieza resuelto`() {
        juegos.frases.forEach { f -> assertEquals(f.id, f.respuestas.size + 1, f.trozos.size); assertEquals(f.id, 0, f.respuestas.intersect(f.sobrantes.toSet()).size) }
        juegos.fragmentos.forEach { assertTrue(it.id, it.fallo in it.fragmentos.indices && it.fragmentos.size >= 4) }
        juegos.montajes.forEach { assertEquals(it.id, 4, it.pasos.size) }
        juegos.cortes.forEach { assertTrue(it.id, 0 < it.desde && it.desde + 0.5f <= it.hasta && it.hasta < it.duracion) }
        juegos.planos.forEach { p ->
            assertTrue(p.id, p.inicio.keys.containsAll(p.objetivos.map { it.mando }))
            assertFalse(p.id, p.evaluar(p.inicio).all { it.second })
            p.objetivos.forEach { assertTrue("${p.id} ${it.mando}", it.min in 0f..1f && it.max in 0f..1f && it.max - it.min >= 0.1f) }
        }
        val verdaderas = juegos.afirmaciones.count { it.verdadera }.toDouble() / juegos.afirmaciones.size
        assertTrue("$verdaderas", verdaderas in 0.35..0.65)
    }
}
