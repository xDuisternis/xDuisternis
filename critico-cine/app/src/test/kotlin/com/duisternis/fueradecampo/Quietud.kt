package com.duisternis.fueradecampo

import android.provider.Settings
import androidx.test.core.app.ApplicationProvider
import org.junit.rules.ExternalResource

/** Desactiva las animaciones del sistema antes de crear la app: las láminas quedan fijas y las capturas son repetibles. */
class Quietud : ExternalResource() {
    override fun before() {
        val app = ApplicationProvider.getApplicationContext<Aplicacion>()
        Settings.Global.putFloat(app.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 0f)
        app.contenedor.preferencias.cambiar(app.contenedor.preferencias.ajustes.value.copy(movimiento = false))
    }
}
