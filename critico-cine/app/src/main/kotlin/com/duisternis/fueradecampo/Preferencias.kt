package com.duisternis.fueradecampo

import android.content.Context
import android.provider.Settings
import androidx.core.content.edit
import com.duisternis.fueradecampo.dominio.MetaDiaria
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class Ajustes(
    val sonido: Boolean = true,
    val vibracion: Boolean = true,
    /** Láminas animadas. Sin ellas, cada lámina se recorre plano a plano al tocarla. */
    val movimiento: Boolean = true,
    val meta: MetaDiaria = MetaDiaria.TRANQUILA,
)

class Preferencias(contexto: Context) {
    private val tienda = contexto.getSharedPreferences("ajustes", Context.MODE_PRIVATE)

    /** Quien desactiva las animaciones del sistema no debería tener que repetirlo aquí. */
    private val movimientoDelSistema = Settings.Global.getFloat(contexto.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f

    private val estado = MutableStateFlow(
        Ajustes(
            tienda.getBoolean("sonido", true), tienda.getBoolean("vibracion", true), tienda.getBoolean("movimiento", movimientoDelSistema),
            MetaDiaria.entries.firstOrNull { it.name == tienda.getString("meta", null) } ?: MetaDiaria.TRANQUILA,
        ),
    )
    val ajustes: StateFlow<Ajustes> = estado

    fun cambiar(nuevos: Ajustes) {
        estado.value = nuevos
        tienda.edit { putBoolean("sonido", nuevos.sonido); putBoolean("vibracion", nuevos.vibracion); putBoolean("movimiento", nuevos.movimiento); putString("meta", nuevos.meta.name) }
    }
}
