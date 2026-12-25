package com.duisternis.fueradecampo

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.duisternis.fueradecampo.ui.AppFueraDeCampo
import com.duisternis.fueradecampo.ui.tema.TemaFueraDeCampo
import java.time.LocalDate

class ActividadPrincipal : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT))
        super.onCreate(savedInstanceState)
        setContent {
            TemaFueraDeCampo { AppFueraDeCampo((application as Aplicacion).contenedor) }
        }
    }

    override fun onResume() {
        super.onResume()
        // Si la app quedó abierta de un día para otro, la sesión y la racha se recalculan al volver.
        (application as Aplicacion).contenedor.hoy.value = LocalDate.now().toEpochDay()
    }
}
