package com.duisternis.fueradecampo

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.duisternis.fueradecampo.datos.ContenidoLocal
import com.duisternis.fueradecampo.dominio.Categoria
import com.duisternis.fueradecampo.ui.inicio.PortadaModulo
import com.duisternis.fueradecampo.ui.inicio.LaminasDeLeccion
import com.duisternis.fueradecampo.visual.Escena
import com.duisternis.fueradecampo.visual.Lamina
import com.duisternis.fueradecampo.visual.Laminas
import com.duisternis.fueradecampo.visual.Taller
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/** Las láminas también son contenido: ninguna puede faltar, quedar en blanco ni admitir dos respuestas en un juego. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class LaminasTest {
    private val fuente = ContenidoLocal(ApplicationProvider.getApplicationContext<Context>().assets)
    private val contenido = runBlocking { fuente.cargar() }
    private val juegos = runBlocking { fuente.juegos() }

    private fun colores(pintar: (Canvas) -> Unit): Int {
        val b = Bitmap.createBitmap(160, 90, Bitmap.Config.ARGB_8888)
        pintar(Canvas(b))
        val pixeles = IntArray(160 * 90).also { b.getPixels(it, 0, 160, 0, 0, 160, 90) }
        return pixeles.toSet().size
    }

    @Test fun `cada termino tiene su lamina con comentario`() {
        assertEquals(contenido.terminoPorId.keys, Laminas.todas.keys)
        Laminas.todas.values.forEach { l ->
            assertTrue("${l.id}: ${l.pie}", l.pie.length in 60..190 && l.pie.last() in ".?")
            assertTrue("${l.id} dura ${l.duracion}", l.duracion in 4f..16f)
            assertTrue(l.id, l.momento in 0f..l.duracion && l.tomas.any { it.clave })
        }
    }

    @Test fun `todas se dibujan en cada plano y no quedan en blanco`() = Laminas.todas.values.forEach { l ->
        l.tomas.indices.forEach { i ->
            val t = l.inicio(i) + l.tomas[i].dura * 0.6f
            val n = colores { l.pintar(it, 160f, 90f, t, true) }
            // Un plano puede ser solo un rótulo o un fundido, pero la miniatura siempre muestra una imagen.
            assertTrue("${l.id}, plano $i: $n colores", n >= 2)
        }
        assertTrue("miniatura de ${l.id}", colores { l.pintar(it, 160f, 90f, l.momento, false) } > 60)
    }

    @Test fun `las respuestas falsas existen y nunca son la verdadera`() {
        Laminas.todas.values.forEach { l ->
            assertEquals(l.id, l.trampas.size, l.trampas.toSet().size)
            assertTrue(l.id, l.id !in l.trampas && l.trampas.all { it in contenido.terminoPorId })
            assertTrue(l.id, l.pregunta.tomas.all { it.clave })
        }
        assertTrue(Laminas.todas.values.count { it.identificable } >= 100)
        Categoria.entries.forEach { c -> assertTrue("$c", contenido.terminos.count { it.categoria == c && Laminas[it.id]!!.identificable } >= 10) }
    }

    @Test fun `cada reto de taller tiene su plato, sus vinetas y su toma`() {
        assertEquals(juegos.montajes.map { it.id }.toSet(), Taller.montajes.keys)
        assertEquals(juegos.cortes.map { it.id }.toSet(), Taller.cortes.keys)
        assertEquals(juegos.planos.map { it.id }.toSet(), Taller.planos.keys)
        juegos.montajes.forEach { m ->
            val v: List<Lamina> = Taller.montajes.getValue(m.id)
            assertEquals(m.id, m.pasos.size, v.size)
            v.forEach { l -> assertTrue(l.id, colores { l.pintar(it, 160f, 90f, l.momento, false) } > 60) }
        }
        juegos.planos.forEach { p ->
            for (extremo in listOf(0f, 0.5f, 1f)) colores { Escena().apply { Taller.planos.getValue(p.id)(this, 1f, p.inicio.mapValues { extremo }) }.pintar(it, 160f, 90f) }
        }
        juegos.cortes.forEach { k -> assertTrue(k.id, Taller.cortes.getValue(k.id).montada(k.id, 0f).duracion > 2f) }
    }

    @Test fun `cada modulo tiene portada y sus lecciones, ilustraciones`() {
        assertEquals(contenido.moduloPorId.keys, PortadaModulo.keys)
        assertTrue(PortadaModulo.values.all { it in Laminas.todas })
        contenido.modulos.forEach { m ->
            val elegidas = LaminasDeLeccion.getValue(m.id)
            assertEquals(m.id, m.leccion.size, elegidas.size)
            val ids = elegidas.filterNotNull()
            assertTrue(m.id, ids.isNotEmpty() && ids.toSet().size == ids.size && ids.all { it in Laminas.todas })
        }
    }
}
