package com.duisternis.fueradecampo

import kotlinx.coroutines.runBlocking
import com.duisternis.fueradecampo.dominio.Mando
import com.duisternis.fueradecampo.datos.ContenidoLocal
import androidx.test.core.app.ApplicationProvider
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.duisternis.fueradecampo.visual.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.io.File

/** Hoja de contactos: `-Dlaminas=encuadre` deja en build/ un fotograma central de cada toma. */
@RunWith(AndroidJUnit4::class) @Config(sdk = [34])
class HojaLaminas {
    @Test fun hoja() {
        val grupo = System.getProperty("laminas") ?: return
        if (grupo == "taller") return taller()
        if (grupo == "tiempo") return tiempo()
        val lista = when (grupo) { "encuadre" -> laminasEncuadre; "luz" -> laminasLuz; "movimiento" -> laminasMovimiento; "montaje" -> laminasMontaje; "sonido" -> laminasSonido; "narrativa" -> laminasNarrativa; "contemporaneo" -> laminasContemporaneo; else -> Laminas.todas.values.toList() }
        val celdas = lista.flatMap { l -> var t = 0f; val fs = ArrayList<Pair<Lamina, Float>>(); val una = l.tomas.size == 1; l.tomas.forEach { x -> if (una) { fs += l to x.dura * 0.15f; fs += l to l.momento; fs += l to x.dura * 0.85f } else fs += l to t + x.dura * 0.6f; t += x.dura }; fs }
        val w = 320; val h = 180; val col = 6
        celdas.chunked(48).forEachIndexed { n, parte ->
            val b = Bitmap.createBitmap(w * col, h * ((parte.size + col - 1) / col), Bitmap.Config.ARGB_8888)
            val c = Canvas(b)
            val p = Paint().apply { color = ORO; textSize = 13f }
            parte.forEachIndexed { i, (l, t) -> c.save(); c.translate((i % col) * w.toFloat(), (i / col) * h.toFloat()); l.pintar(c, w - 2f, h - 2f, t, true); c.drawText(l.id, 6f, h - 8f, p); c.restore() }
            File("build/hoja-$grupo-$n.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }

    private fun taller() {
        val w = 320; val h = 180; val col = 6
        val celdas = ArrayList<Pair<String, (Canvas) -> Unit>>()
        Taller.montajes.forEach { (id, v) -> v.forEachIndexed { i, l -> celdas += "$id $i" to { c -> l.pintar(c, w - 2f, h - 2f, l.momento, false) } } }
        while (celdas.size % col != 0) celdas += "" to { }
        val contenido = runBlocking { ContenidoLocal(ApplicationProvider.getApplicationContext<Context>().assets).juegos() }
        contenido.cortes.forEach { k ->
            val x = Taller.cortes.getValue(k.id)
            val l = lamina(k.id, "") { toma(k.duracion, montar = x.antes) }
            listOf(k.desde - 0.8f, k.desde, (k.desde + k.hasta) / 2, k.hasta, k.duracion - 0.1f).forEach { t -> celdas += "${k.id} $t" to { c -> l.pintar(c, w - 2f, h - 2f, t, false) } }
            celdas += "${k.id} después" to { c -> x.montada(k.id, 1f).pintar(c, w - 2f, h - 2f, 1.3f, false) }
        }
        contenido.planos.forEach { p ->
            val montar = Taller.planos.getValue(p.id)
            fun con(m: Map<Mando, Float>): (Canvas) -> Unit = { c -> Escena().apply { montar(this, 1f, m) }.pintar(c, w - 2f, h - 2f) }
            val bien = p.inicio + p.objetivos.associate { it.mando to (it.min + it.max) / 2 }
            celdas += "${p.id} inicio" to con(p.inicio); celdas += "${p.id} meta" to con(bien)
            celdas += "min" to con(p.inicio.mapValues { 0f }); celdas += "max" to con(p.inicio.mapValues { 1f })
            celdas += "meta min" to con(p.inicio + p.objetivos.associate { it.mando to it.min }); celdas += "meta max" to con(p.inicio + p.objetivos.associate { it.mando to it.max })
        }
        celdas.chunked(48).forEachIndexed { n, parte ->
            val b = Bitmap.createBitmap(w * col, h * ((parte.size + col - 1) / col), Bitmap.Config.ARGB_8888)
            val c = Canvas(b)
            val p = Paint().apply { color = ORO; textSize = 13f }
            parte.forEachIndexed { i, (nombre, dibujar) -> c.save(); c.translate((i % col) * w.toFloat(), (i / col) * h.toFloat()); c.clipRect(0, 0, w - 2, h - 2); dibujar(c); c.drawText(nombre, 6f, h - 8f, p); c.restore() }
            File("build/hoja-taller-$n.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }

    /** Coste de un fotograma por software: decide la resolución del visor. */
    private fun tiempo() {
        val b = Bitmap.createBitmap(854, 480, Bitmap.Config.ARGB_8888); val c = Canvas(b)
        val m = Laminas.todas.values.map { l ->
            repeat(6) { l.pintar(c, 854f, 480f, it * 0.4f, true) }
            val a = System.nanoTime(); repeat(12) { l.pintar(c, 854f, 480f, l.duracion * it / 12, true) }
            l.id to (System.nanoTime() - a) / 12e6
        }.sortedBy { it.second }
        File("build/tiempos.txt").writeText("mediana ${m[m.size / 2]}\np90 ${m[m.size * 9 / 10]}\n" + m.takeLast(12).joinToString("\n"))
    }
}
