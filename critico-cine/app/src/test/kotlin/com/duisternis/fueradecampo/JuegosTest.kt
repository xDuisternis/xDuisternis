package com.duisternis.fueradecampo

import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.isEnabled
import androidx.compose.ui.test.isSelectable
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.duisternis.fueradecampo.dominio.MetaDiaria
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.PartidaJugada
import com.github.takahirom.roborazzi.captureRoboImage
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowLooper

/** Partidas completas en la aplicación real: quien juega aquí contesta casi a ciegas, así que también pierde vidas. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34], qualifiers = "es-rES-w400dp-h860dp-xhdpi")
class JuegosTest {
    @get:Rule(order = 0) val quietud = Quietud()
    @get:Rule(order = 1) val regla = createAndroidComposeRule<ActividadPrincipal>()

    private val contenedor get() = (regla.activity.application as Aplicacion).contenedor
    private val juegos by lazy { runBlocking { contenedor.juegos() } }
    private val nombres by lazy { contenedor.aprendizaje.value!!.contenido.terminos.associate { it.nombre to it.id } }

    private fun hay(texto: String) = regla.onAllNodesWithText(texto, substring = true).fetchSemanticsNodes().isNotEmpty()
    private fun hay(m: SemanticsMatcher) = regla.onAllNodes(m).fetchSemanticsNodes().isNotEmpty()
    private fun esperar(texto: String) = regla.waitUntil(20_000) { hay(texto) }
    private fun foto(n: String) { regla.waitForIdle(); Thread.sleep(500); regla.waitForIdle(); regla.onRoot().captureRoboImage("build/capturas/$n.png") }
    private fun pulsar(texto: String) = regla.onAllNodesWithText(texto).onFirst().performClick()
    private fun atras() = regla.runOnUiThread { regla.activity.onBackPressedDispatcher.onBackPressed() }
    private fun partidas(): List<PartidaJugada> = runBlocking { contenedor.progreso.partidas.first() }

    /** Contesta el reto que haya en pantalla, sea del tipo que sea, y devuelve de qué tipo era. */
    private fun contestar(): String {
        val opciones = isSelectable() and isEnabled()
        return when {
            hay("¿Verdadero o falso?") -> { pulsar("Verdadero"); "verdadero" }
            hay("Empareja cada término") -> {
                val aqui = nombres.keys.filter { n -> hay(hasText(n) and opciones) }
                aqui.forEach { n -> regla.onNode(hasText(n) and opciones).performScrollTo().performClick(); regla.onNode(hasText(juegos.pistas.getValue(nombres.getValue(n))) and opciones).performScrollTo().performClick() }
                "parejas"
            }
            hay("¡Acción!") -> { regla.onNodeWithText("¡Acción!").performScrollTo().performClick(); regla.waitForIdle(); regla.onNode(hasText("¡Corten!") and hasClickAction()).performClick(); "cortar" }
            hay("Rodar") -> { pulsar("Rodar"); "dirigir" }
            else -> {
                val tipo = when { hay("Completa la crítica") -> "completar"; hay("Toca las viñetas") -> "montar"; hay("Toca el fragmento") -> "cazar"; hay("¿Qué lámina") -> "cual"; hay("¿Qué estás viendo?") -> "ver"; else -> "definicion" }
                var i = 0
                while (!hay(hasText("Comprobar") and isEnabled())) { regla.onAllNodes(isSelectable())[i++].performScrollTo().performClick(); regla.waitForIdle() }
                pulsar("Comprobar"); tipo
            }
        }
    }

    private fun jugarHastaElFinal(prefijo: String? = null): Set<String> {
        val tipos = mutableSetOf<String>()
        repeat(30) {
            regla.waitUntil(20_000) { hay("Terminar") || hay(isSelectable()) || hay("Rodar") || hay("¡Acción!") || hay("¿Verdadero o falso?") }
            if (hay("Terminar")) return tipos
            val tipo = contestar()
            regla.waitUntil(20_000) { hay("Continuar") || hay("Ver resultado") }
            if (tipos.add(tipo) && prefijo != null) foto("${prefijo}_$tipo")
            pulsar(if (hay("Continuar")) "Continuar" else "Ver resultado")
            regla.waitForIdle()
        }
        error("La partida no termina: $tipos")
    }

    @Test fun `una partida rapida desde el laboratorio llega al final y se guarda una sola vez`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        esperar("Partida rápida")
        foto("30_juegos")
        pulsar("Jugar")
        esperar("¿")
        assertFalse("La barra inferior sigue visible", hay("Cuaderno"))
        val tipos = jugarHastaElFinal("31")
        foto("32_resultado")
        assertTrue("$tipos", tipos.size >= 3)
        regla.waitUntil(20_000) { partidas().size == 1 }
        val p = partidas().single()
        assertEquals(Modo.RAPIDA, p.modo)
        assertTrue("${p.puntos}", hay("${p.puntos}") && hay("${p.aciertos}/${p.total}"))
        regla.onNodeWithText("Terminar").performClick()
        esperar("Casos prácticos")
        regla.waitUntil(20_000) { contenedor.aprendizaje.value!!.partidas.size == 1 }
        assertEquals(1, partidas().size)
        assertEquals(p.puntos, contenedor.aprendizaje.value!!.trayectoria.puntos)
    }

    @Test fun `los modos de direccion, montaje y redaccion proponen solo sus retos`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        val propios = mapOf(Modo.DIRECCION to setOf("dirigir", "cortar"), Modo.MONTAJE to setOf("montar", "cortar", "ver"), Modo.REDACCION to setOf("completar", "cazar", "verdadero"))
        propios.entries.forEachIndexed { i, (modo, admitidos) ->
            esperar("Casos prácticos")
            regla.onNode(hasScrollToNodeAction()).performScrollToNode(hasText(modo.titulo))
            regla.onNodeWithText(modo.titulo).performScrollTo().performClick()
            val tipos = jugarHastaElFinal("33_${modo.name.lowercase()}")
            assertTrue("$modo: $tipos", tipos.isNotEmpty() && admitidos.containsAll(tipos))
            regla.waitUntil(20_000) { partidas().size == i + 1 }
            pulsar("Terminar")
        }
        assertEquals(propios.keys, partidas().map { it.modo }.toSet())
    }

    @Test fun `dejar una partida a medias pide confirmacion y no apunta nada`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        esperar("Partida rápida")
        pulsar("Jugar")
        esperar("¿")
        contestar()
        esperar("Continuar")
        regla.onNodeWithContentDescription("Dejar la partida").performClick()
        esperar("¿Dejar la partida?")
        foto("34_dejar")
        pulsar("Dejarla")
        esperar("Casos prácticos")
        regla.waitForIdle()
        assertTrue(partidas().isEmpty())
    }

    @Test fun `la contrarreloj avanza sola y termina con el reloj`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        esperar("Partida rápida")
        pulsar(Modo.CONTRARRELOJ.titulo)
        esperar("¿")
        foto("35_contrarreloj")
        repeat(3) {
            regla.waitUntil(20_000) { hay(isSelectable() and isEnabled()) || hay("¿Verdadero o falso?") }
            if (hay("¿Verdadero o falso?")) pulsar("Verdadero") else regla.onAllNodes(isSelectable() and isEnabled()).onFirst().performScrollTo().performClick()
            regla.waitForIdle(); regla.mainClock.advanceTimeBy(2_000); regla.waitForIdle()
        }
        ShadowLooper.idleMainLooper(75, TimeUnit.SECONDS)
        esperar("Terminar")
        foto("36_contrarreloj_fin")
        regla.waitUntil(20_000) { partidas().size == 1 }
        assertEquals(3, partidas().single().total)
    }

    @Test fun `la partida del modulo deja estrellas en la ruta`() {
        esperar("Sesión de hoy")
        pulsar("Empezar")
        esperar("Partida del módulo")
        regla.onNodeWithText("Partida del módulo").performScrollTo()
        foto("37_modulo_partida")
        regla.onNodeWithText("Jugar").performScrollTo().performClick()
        jugarHastaElFinal()
        regla.waitUntil(20_000) { partidas().size == 1 }
        assertEquals("mirar", partidas().single().moduloId)
        pulsar("Terminar")
        esperar("Partida del módulo")
    }

    @Test fun `la trayectoria guarda los ajustes`() {
        esperar("Sesión de hoy")
        regla.onNodeWithContentDescription("Trayectoria y ajustes").performClick()
        esperar("Tu trayectoria")
        foto("38_trayectoria")
        regla.onNodeWithText("Sonidos").performScrollTo().performClick()
        regla.onNodeWithText("Intensa", substring = true).performScrollTo().performClick()
        regla.waitForIdle()
        foto("39_ajustes")
        val nuevas = Preferencias(regla.activity).ajustes.value
        assertFalse(nuevas.sonido)
        assertEquals(MetaDiaria.INTENSA, nuevas.meta)
        atras()
        esperar("Hoy, 0 de 150 puntos")
    }

    @Test fun `con el movimiento activado las laminas corren y se detienen al tocarlas`() {
        contenedor.preferencias.cambiar(contenedor.preferencias.ajustes.value.copy(movimiento = true))
        esperar("Sesión de hoy")
        pulsar("Biblioteca")
        esperar("145 términos")
        regla.onNode(hasScrollToNodeAction()).performScrollToNode(hasText("Contrapicado"))
        pulsar("Contrapicado")
        esperar("Definición técnica")
        val pie = com.duisternis.fueradecampo.visual.Laminas["contrapicado"]!!.pie
        Thread.sleep(300)
        regla.onNodeWithContentDescription(pie).performClick()
        foto("40_lamina_en_pausa")
        esperar("Definición técnica")
    }
}
