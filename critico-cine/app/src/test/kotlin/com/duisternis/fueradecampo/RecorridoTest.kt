package com.duisternis.fueradecampo

import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.duisternis.fueradecampo.dominio.Calificacion
import com.duisternis.fueradecampo.dominio.Critica
import com.duisternis.fueradecampo.dominio.Plantilla
import com.github.takahirom.roborazzi.captureRoboImage
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/** Recorridos completos sobre la actividad real, con base de datos y contenido reales. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34], qualifiers = "es-rES-w400dp-h860dp-xhdpi")
class RecorridoTest {
    @get:Rule(order = 0) val quietud = Quietud()
    @get:Rule(order = 1) val regla = createAndroidComposeRule<ActividadPrincipal>()

    private val contenedor get() = (regla.activity.application as Aplicacion).contenedor

    private fun esperar(texto: String) = regla.waitUntil(20_000) { regla.onAllNodesWithText(texto, substring = true).fetchSemanticsNodes().isNotEmpty() }
    private fun foto(nombre: String) { regla.waitForIdle(); Thread.sleep(350); regla.waitForIdle(); regla.onRoot().captureRoboImage("build/capturas/$nombre.png") }
    private fun pulsar(texto: String) = regla.onAllNodesWithText(texto).onFirst().performClick()
    private fun abrirCaso(titulo: String) {
        regla.onNode(hasScrollToNodeAction()).performScrollToNode(hasText(titulo))
        pulsar(titulo)
    }
    private fun atras() = regla.runOnUiThread { regla.activity.onBackPressedDispatcher.onBackPressed() }

    @Test
    fun `la sesion del dia abre la leccion y leerla cuenta para la racha`() {
        esperar("Sesión de hoy")
        foto("01_inicio")
        esperar("Sin racha")
        pulsar("Empezar")
        esperar("Marcar lección como leída")
        foto("02_modulo")
        regla.onNodeWithText("Marcar lección como leída").performScrollTo().performClick()
        esperar("Lección leída")
        atras()
        esperar("1 día seguido")
        foto("03_inicio_en_curso")
        pulsar("Continuar")
        esperar("Comprobar")
    }

    @Test
    fun `un modulo bloqueado explica que falta`() {
        esperar("Ruta de aprendizaje")
        regla.onNodeWithText("Crítica de autor y subtexto", substring = true).performScrollTo().performClick()
        regla.waitForIdle()
        foto("04_ruta")
        val ultimo = runBlocking { contenedor.aprendizaje.value!!.niveles.last().modulos.first { !it.desbloqueado } }
        regla.onNodeWithText(ultimo.modulo.titulo).performScrollTo().performClick()
        esperar("Módulo bloqueado")
        foto("05_bloqueado")
    }

    @Test
    fun `buscar en la biblioteca, abrir un termino y dominarlo`() {
        esperar("Sesión de hoy")
        pulsar("Biblioteca")
        esperar("145 términos")
        foto("06_biblioteca")
        regla.onNode(hasSetTextAction()).performTextInput("elipsis")
        esperar("Elipsis")
        foto("07_busqueda")
        regla.onAllNodesWithText("Elipsis").onFirst().performClick()
        esperar("Definición técnica")
        foto("08_termino")
        regla.onNodeWithText("Ya lo domino").performScrollTo().performClick()
        esperar("Volver a practicarlo")
        foto("09_termino_final")
        atras()
        esperar("Elipsis")
        regla.onNodeWithContentDescription("Dominado", substring = true).assertIsDisplayed()
    }

    @Test
    fun `resolver un caso de opcion da explicacion y enlaces`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        esperar("Partida rápida")
        foto("10_laboratorio")
        val caso = contenedor.aprendizaje.value!!.contenido.casos.first { it.opciones.isNotEmpty() }
        abrirCaso(caso.titulo)
        esperar("Comprobar")
        foto("11_caso")
        regla.onNodeWithText(caso.opciones.first { !it.correcta }.texto).performScrollTo().performClick()
        regla.onNodeWithText("Comprobar").performClick()
        esperar("Hay una lectura mejor fundada")
        regla.onNodeWithText("Hay una lectura mejor fundada").assertIsDisplayed()
        foto("12_caso_resuelto")
        regla.onNodeWithText("En la Biblioteca").performScrollTo()
        foto("13_caso_final")
        regla.waitUntil(20_000) { contenedor.aprendizaje.value!!.intentos[caso.id]?.size == 1 }
    }

    @Test
    fun `ordenar un argumento`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        esperar("Partida rápida")
        val caso = contenedor.aprendizaje.value!!.contenido.casos.first { it.piezas.isNotEmpty() }
        abrirCaso(caso.titulo)
        esperar("Comprobar")
        regla.onNodeWithContentDescription("Bajar pieza 1").performScrollTo().performClick()
        foto("14_orden")
        pulsar("Comprobar")
        regla.waitUntil(20_000) { regla.onAllNodesWithText("Explicación").fetchSemanticsNodes().isNotEmpty() }
        foto("15_orden_resuelto")
    }

    @Test
    fun `diagnosticar un borrador`() {
        esperar("Sesión de hoy")
        pulsar("Laboratorio")
        esperar("Partida rápida")
        abrirCaso("Diagnóstico de borrador")
        esperar("Pega un párrafo de crítica")
        foto("16_diagnostico")
        regla.onNode(hasSetTextAction()).performTextInput(
            "La película es una obra maestra que no deja indiferente a nadie. El protagonista llega al pueblo y conoce a una mujer que le cambia la vida. " +
                "Los planos fijos y frontales convierten la casa en una prisión, porque la cámara nunca acompaña a quien intenta salir. La fotografía es bonita.",
        )
        regla.onNodeWithText("Analizar").performScrollTo().performClick()
        esperar("Rúbrica")
        foto("17_informe")
        regla.onNodeWithText("Correcciones").performScrollTo()
        foto("18_correcciones")
        regla.onNodeWithText("Tu texto, frase a frase").performScrollTo()
        foto("19_frases")
    }

    @Test
    fun `escribir una critica se guarda sola, se versiona y se exporta`() {
        esperar("Sesión de hoy")
        pulsar("Cuaderno")
        esperar("Tu primera crítica")
        foto("20_cuaderno_vacio")
        pulsar("Elegir plantilla")
        esperar("Nueva crítica")
        regla.waitForIdle()
        pulsar(Plantilla.PUESTA_EN_ESCENA.titulo)
        esperar("Sin guardar")
        val campos = regla.onAllNodes(hasSetTextAction())
        campos[0].performTextInput("La ciénaga")
        campos[1].performTextInput("2001")
        regla.waitUntil(20_000) { runBlocking { contenedor.cuaderno.buscar("").first().size == 1 } }
        esperar("Guardado")
        foto("21_editor")
        val guardada = runBlocking { contenedor.cuaderno.buscar("ciénaga").first().single() }
        assertEquals("2001", guardada.anio)
        assertEquals(Plantilla.PUESTA_EN_ESCENA, guardada.plantilla)
        regla.onNodeWithText("Puntuación").performScrollTo()
        foto("22_editor_final")
        regla.onNodeWithText("Guardar versión").performScrollTo().performClick()
        esperar("Versión guardada")
        regla.onNodeWithContentDescription("Historial de versiones").performClick()
        esperar("Versión 1")
        atras()
        regla.onNodeWithContentDescription("Exportar").performClick()
        esperar("Compartir")
        foto("23_exportar")
        atras(); atras()
        esperar("Borrador,")
        foto("24_cuaderno")
        regla.onAllNodesWithText("La ciénaga").assertCountEquals(1)
    }

    @Test
    fun `salir de inmediato no pierde lo escrito`() {
        esperar("Sesión de hoy")
        pulsar("Cuaderno")
        esperar("Elegir plantilla")
        pulsar("Elegir plantilla")
        esperar("Nueva crítica")
        pulsar(Plantilla.RESENA.titulo)
        esperar("Sin guardar")
        regla.onAllNodes(hasSetTextAction())[0].performTextInput("Zama")
        atras()
        esperar("Borrador,")
        esperar("Zama")
        assertEquals(1, runBlocking { contenedor.cuaderno.buscar("").first().size })
    }

    @Test
    fun `escribir mientras se autoguarda no pierde ni duplica nada`() {
        esperar("Sesión de hoy")
        pulsar("Cuaderno")
        esperar("Elegir plantilla")
        pulsar("Elegir plantilla")
        esperar("Nueva crítica")
        pulsar(Plantilla.RESENA.titulo)
        esperar("Sin guardar")
        val frase = "Una casa que se pudre mientras la familia finge no oírla. ".repeat(3)
        val campo = regla.onAllNodes(hasSetTextAction())[7]
        campo.performScrollTo()
        frase.forEachIndexed { i, letra ->
            campo.performTextInput(letra.toString())
            // Pausas irregulares: unas dejan vencer el autoguardado y otras escriben durante él.
            if (i % 9 == 0) regla.mainClock.advanceTimeBy(690L + i % 4 * 10)
        }
        regla.waitUntil(20_000) { runBlocking { contenedor.cuaderno.buscar("").first().singleOrNull()?.tesis == frase } }
        campo.assertTextContains(frase)
    }

    @Test
    fun `eliminar pide confirmacion y no resucita la critica`() {
        esperar("Sesión de hoy")
        runBlocking { contenedor.cuaderno.guardar(Critica(titulo = "Aurora", tesis = "Una ciudad hecha de luz."), contenedor.ahora()) }
        pulsar("Cuaderno")
        esperar("Aurora")
        pulsar("Aurora")
        esperar("Guardado")
        regla.onAllNodes(hasSetTextAction())[0].performTextInput("X")
        regla.onNodeWithContentDescription("Eliminar crítica").performClick()
        esperar("¿Eliminar esta crítica?")
        pulsar("Eliminar")
        esperar("Tu primera crítica")
        regla.mainClock.advanceTimeBy(2_000)
        regla.waitForIdle()
        assertTrue(runBlocking { contenedor.cuaderno.buscar("").first().isEmpty() })
    }

    @Test
    fun `el repaso pide recordar, revela y programa la siguiente fecha`() {
        esperar("Sesión de hoy")
        val hoy = contenedor.hoy.value
        val terminos = contenedor.aprendizaje.value!!.contenido.terminos.take(2)
        runBlocking {
            contenedor.progreso.registrarVista(terminos[0].id, hoy - 3)
            contenedor.progreso.calificar(terminos[1].id, Calificacion.BIEN, hoy - 5)
        }
        esperar("Repas")
        regla.waitUntil(20_000) { contenedor.aprendizaje.value!!.pendientes.size == 2 }
        pulsar("Empezar")
        esperar("Mostrar respuesta")
        foto("25_repaso")
        pulsar("Mostrar respuesta")
        esperar("¿Cómo lo has recordado?")
        foto("26_repaso_respuesta")
        pulsar("Bien")
        esperar("1 de 2")
        foto("27_repaso_inverso")
        pulsar("Mostrar respuesta")
        pulsar("Otra vez")
        pulsar("Mostrar respuesta")
        pulsar("Ahora sí")
        esperar("Repaso terminado")
        foto("28_repaso_fin")
        regla.waitUntil(20_000) { contenedor.aprendizaje.value!!.pendientes.isEmpty() }
    }
}
