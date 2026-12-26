package com.duisternis.fueradecampo

import androidx.activity.ComponentActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.duisternis.fueradecampo.dominio.Ejercicio
import com.duisternis.fueradecampo.dominio.Juegos
import com.duisternis.fueradecampo.ui.LocalAjustes
import com.duisternis.fueradecampo.ui.juegos.RetoDe
import com.duisternis.fueradecampo.ui.juegos.Turno
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.ui.tema.TemaFueraDeCampo
import com.github.takahirom.roborazzi.captureRoboImage
import java.time.Duration
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowSystemClock

/** Cada tipo de reto se resuelve tocando la pantalla, como lo haría quien juega. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34], qualifiers = "es-rES-w400dp-h860dp-xhdpi")
class RetosTest {
    @get:Rule(order = 0) val quietud = Quietud()
    @get:Rule(order = 1) val regla = createAndroidComposeRule<ComponentActivity>()

    private val contenedor = ApplicationProvider.getApplicationContext<Aplicacion>().contenedor
    private val datos: EstadoAprendizaje = runBlocking { contenedor.aprendizaje.filterNotNull().first() }
    private val juegos: Juegos = runBlocking { contenedor.juegos() }
    private var respuesta by mutableStateOf<Boolean?>(null)
    private var errados: Set<String>? = null
    private var detalle: String? = null

    private fun nombre(id: String) = datos.contenido.terminoPorId.getValue(id).nombre
    private fun foto(n: String) { regla.waitForIdle(); Thread.sleep(400); regla.waitForIdle(); regla.onRoot().captureRoboImage("build/capturas/reto_$n.png") }
    private fun tocar(texto: String) = regla.onAllNodesWithText(texto).onFirst().performScrollTo().performClick()
    private fun comprobar(boton: String = "Comprobar") = regla.onNodeWithText(boton).performClick()

    private fun montar(reto: Ejercicio, rapido: Boolean = false) = regla.setContent {
        TemaFueraDeCampo {
            CompositionLocalProvider(LocalAjustes provides Ajustes(movimiento = false)) {
                Box(Modifier.fillMaxSize().background(Paleta.Fondo)) { RetoDe(Turno(reto, respuesta, rapido) { a, e, d -> respuesta = a; errados = e; detalle = d }, datos, juegos) }
            }
        }
    }

    @Test fun `ver una lamina y nombrarla`() {
        montar(Ejercicio.VerLamina("contrapicado", listOf("picado", "contrapicado", "plano-cenital", "plano-holandes")))
        regla.onNodeWithText("Comprobar").assertIsNotEnabled()
        tocar(nombre("picado"))
        foto("ver")
        comprobar()
        assertEquals(false, respuesta)
        foto("ver_resuelto")
        regla.onNodeWithContentDescription("Correcta").assertIsDisplayed()
        regla.onNodeWithContentDescription("Incorrecta").assertIsDisplayed()
    }

    @Test fun `en contrarreloj basta un toque`() {
        montar(Ejercicio.Definicion("elipsis", listOf("elipsis", "raccord", "ritmo", "inserto")), rapido = true)
        foto("rapido")
        tocar(nombre("elipsis"))
        assertEquals(true, respuesta)
    }

    @Test fun `elegir entre cuatro laminas`() {
        montar(Ejercicio.ElegirLamina("picado", listOf("contrapicado", "plano-cenital", "picado", "plano-holandes")))
        regla.onNodeWithContentDescription("Lámina 3").performClick()
        foto("cual")
        comprobar()
        assertEquals(true, respuesta)
    }

    @Test fun `verdadero o falso`() {
        val a = juegos.afirmaciones.first { !it.verdadera }
        montar(Ejercicio.Verdadero(a))
        foto("verdadero")
        tocar("Falso")
        assertEquals(true, respuesta)
    }

    @Test fun `emparejar guarda solo lo que se ha confundido`() {
        val ids = listOf("picado", "elipsis", "foley", "suspense")
        montar(Ejercicio.Parejas(ids, listOf("foley", "suspense", "picado", "elipsis")))
        tocar(nombre("picado")); tocar(juegos.pistas.getValue("foley"))
        regla.waitForIdle()
        regla.mainClock.advanceTimeBy(800)
        regla.waitForIdle()
        tocar(nombre("picado")); tocar(juegos.pistas.getValue("picado"))
        tocar(nombre("elipsis"))
        foto("parejas")
        tocar(juegos.pistas.getValue("elipsis"))
        assertNull(respuesta)
        tocar(juegos.pistas.getValue("foley")); tocar(nombre("foley"))
        tocar(nombre("suspense")); tocar(juegos.pistas.getValue("suspense"))
        assertEquals(true, respuesta)
        assertEquals(setOf("picado"), errados)
    }

    @Test fun `completar una critica con fichas`() {
        val f = juegos.frases[0]
        montar(Ejercicio.Completar(f, f.sobrantes + f.respuestas))
        tocar(f.respuestas[1])
        tocar(f.respuestas[1])
        f.respuestas.forEach(::tocar)
        foto("completar")
        comprobar()
        assertEquals(true, respuesta)
    }

    @Test fun `cazar el error`() {
        val c = juegos.fragmentos[0]
        montar(Ejercicio.Cazar(c))
        tocar(c.fragmentos[c.fallo])
        foto("cazar")
        comprobar()
        assertEquals(true, respuesta)
    }

    @Test fun `montar una escena y proyectarla`() {
        val m = juegos.montajes[0]
        montar(Ejercicio.Montar(m, listOf(2, 0, 3, 1)))
        m.pasos.forEach(::tocar)
        foto("montar")
        comprobar()
        assertEquals(true, respuesta)
        foto("montar_resuelto")
    }

    @Test fun `dirigir un plano da notas concretas y se corrige con los mandos`() {
        val p = juegos.planos[0]
        montar(Ejercicio.Dirigir(p))
        foto("dirigir")
        p.objetivos.forEach { o ->
            regla.onNodeWithContentDescription(o.mando.titulo).performScrollTo().performSemanticsAction(SemanticsActions.SetProgress) { it((o.min + o.max) / 2) }
        }
        foto("dirigir_bien")
        comprobar("Rodar")
        assertEquals(true, respuesta)
        assertTrue(detalle!!, p.objetivos.all { it.porque in detalle!! })
    }

    @Test fun `cortar a tiempo`() {
        val k = juegos.cortes.first { it.id == "corte-sentarse" }
        montar(Ejercicio.Cortar(k))
        foto("cortar")
        tocar("¡Acción!")
        regla.waitForIdle()
        // La toma se proyecta fuera del hilo principal con el reloj del sistema, que Robolectric deja quieto: se adelanta a pasos.
        repeat(((k.desde + k.hasta) / 2 * 1000 / 50).toInt()) { ShadowSystemClock.advanceBy(Duration.ofMillis(50)); Thread.sleep(25) }
        Thread.sleep(150)
        regla.onAllNodesWithText("¡Corten!")[1].performClick()
        regla.waitForIdle()
        assertEquals(detalle, true, respuesta)
        foto("cortar_resuelto")
        regla.onNodeWithText("Tu corte y la zona buena").assertIsDisplayed()
    }
}
