package com.duisternis.fueradecampo

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/** Arranque y navegación en la versión mínima, en la de destino y en un móvil estrecho con letra grande. */
@RunWith(AndroidJUnit4::class)
class CompatibilidadTest {
    @get:Rule(order = 0) val quietud = Quietud()
    @get:Rule(order = 1) val regla = createAndroidComposeRule<ActividadPrincipal>()

    private fun esperar(texto: String) = regla.waitUntil(20_000) { regla.onAllNodesWithText(texto, substring = true).fetchSemanticsNodes().isNotEmpty() }

    private fun recorrer(sufijo: String) {
        val paradas = listOf("Inicio" to "Sesión de hoy", "Biblioteca" to "145 términos", "Laboratorio" to "Partida rápida", "Cuaderno" to "Tu primera crítica")
        esperar("Sesión de hoy")
        paradas.forEach { (pestana, señal) ->
            regla.onAllNodesWithText(pestana).onFirst().performClick()
            esperar(señal)
            regla.waitForIdle(); Thread.sleep(400); regla.waitForIdle()
            regla.onRoot().captureRoboImage("build/capturas/compat_${sufijo}_$pestana.png")
        }
        regla.onNodeWithText("Elegir plantilla").performClick()
        esperar("Nueva crítica")
    }

    @Test @Config(sdk = [26], qualifiers = "es-w360dp-h640dp-xhdpi") fun `Android 8`() = recorrer("26")

    @Test @Config(sdk = [36], qualifiers = "es-w411dp-h914dp-xhdpi") fun `Android 16`() = recorrer("36")

    @Test @Config(sdk = [34], qualifiers = "es-w320dp-h640dp-xhdpi", fontScale = 1.5f) fun `letra grande en pantalla estrecha`() = recorrer("grande")
}
