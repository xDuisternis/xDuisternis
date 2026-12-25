package com.duisternis.fueradecampo.dominio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CriticaTest {
    private val critica = Critica(
        id = 1, titulo = "La ciénaga", anio = "2001", direccion = "Lucrecia Martel", duracion = "103",
        tesis = "Martel filma el peligro como un *ruido* que nadie atiende.",
        puestaEnEscena = "Los cuerpos ocupan el cuadro sin mirarse, tumbados junto a una piscina estancada, y la cámara evita señalar quién va a caer primero.\n\nSin embargo, todo avisa.",
        medios = 17, etiquetas = listOf("cine argentino", "sonido"),
    )

    @Test fun `cada plantilla incluye todos los campos comunes`() {
        val comunes = Campo.entries - Campo.CORPUS
        Plantilla.entries.forEach { p -> assertTrue(p.secciones().map { it.campo }.containsAll(comunes)) }
        assertTrue(Plantilla.FESTIVAL.secciones().any { it.campo == Campo.CORPUS })
    }

    @Test fun `cambiar de plantilla no oculta texto ya escrito`() {
        val festival = critica.copy(plantilla = Plantilla.FESTIVAL, corpus = "Una, Dos, Tres")
        assertTrue(festival.copy(plantilla = Plantilla.RESENA).seccionesEscritas().any { it.first == Campo.CORPUS })
    }

    @Test fun `texto plano sin marcas`() {
        val t = Exportador.exportar(critica, FormatoExportacion.TEXTO)
        assertTrue(t.startsWith("LA CIÉNAGA\nDirección: Lucrecia Martel\n"))
        assertTrue("Duración: 103 min" in t)
        assertTrue("un ruido que nadie" in t)
        assertTrue("PUNTUACIÓN: 8,5/10" in t)
        assertFalse("CONTEXTO" in t)
    }

    @Test fun `markdown con encabezados, cita de tesis y etiquetas`() {
        val t = Exportador.exportar(critica, FormatoExportacion.MARKDOWN)
        assertTrue(t.startsWith("# La ciénaga (2001)\n\n- **Dirección:** Lucrecia Martel\n"))
        assertTrue("\n> Martel filma el peligro como un *ruido* que nadie atiende.\n" in t)
        assertTrue("\n## Puesta en escena\n\n" in t)
        assertTrue("#cine-argentino #sonido" in t)
    }

    @Test fun `guion con pausas, enfasis y minutaje`() {
        val t = Exportador.exportar(critica, FormatoExportacion.GUION)
        assertTrue("[00:00 · ENTRADA]\n**La ciénaga**, de Lucrecia Martel, 2001. //" in t)
        assertTrue("un **ruido** que" in t)
        assertTrue("sin mirarse, tumbados" in t || "sin mirarse, / tumbados" in t)
        assertTrue("estancada, / y la cámara" in t)
        assertTrue("[PAUSA]\n**Sin embargo**, todo avisa. //" in t)
        assertTrue("**ocho y medio sobre diez**" in t)
        assertEquals(3, Regex("\\[PAUSA LARGA]\n").findAll(t).count())
    }

    @Test fun `las frases breves no llevan respiraciones`() {
        assertEquals("Entra, mira y sale.", Exportador.marcarFrase("Entra, mira y sale."))
    }

    @Test fun `nombre de archivo portable`() {
        assertEquals("la-cienaga.md", Exportador.nombreArchivo(critica, FormatoExportacion.MARKDOWN))
        assertEquals("sin-titulo.txt", Exportador.nombreArchivo(Critica(titulo = " "), FormatoExportacion.TEXTO))
        assertEquals("critica.txt", Exportador.nombreArchivo(Critica(titulo = "¿?"), FormatoExportacion.TEXTO))
    }

    @Test fun `la instantanea json conserva la critica`() = assertEquals(critica, Critica.decodificar(Critica.codificar(critica)))

    @Test fun `etiquetas normalizadas`() = assertEquals("cine negro", limpiarEtiqueta("  #Cine   Negro "))

    @Test fun `buscador sin tildes, con filtros y prioridad al nombre`() {
        fun t(id: String, n: String, d: String, c: Categoria) = Termino(id, n, "", c, Nivel.FUNDAMENTOS, d, "", "", "", "", emptyList())
        val lista = listOf(
            t("a", "Encuadre", "La panorámica no lo define", Categoria.ENCUADRE), t("b", "Panorámica", "Giro", Categoria.MOVIMIENTO),
        )
        val buscador = BuscadorBiblioteca(lista)
        val estado: (String) -> EstadoDominio = { if (it == "a") EstadoDominio.DOMINADO else EstadoDominio.SIN_VER }
        assertEquals(listOf("b", "a"), buscador.buscar(FiltroBiblioteca("PANORAMICA"), estado).map { it.id })
        assertEquals(listOf("a"), buscador.buscar(FiltroBiblioteca("panorámica", estados = setOf(EstadoDominio.DOMINADO)), estado).map { it.id })
        assertEquals(emptyList<Termino>(), buscador.buscar(FiltroBiblioteca("giro", categorias = setOf(Categoria.ENCUADRE)), estado))
    }
}
