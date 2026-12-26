package com.duisternis.fueradecampo.ui

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.runtime.staticCompositionLocalOf
import com.duisternis.fueradecampo.Ajustes
import com.duisternis.fueradecampo.Preferencias
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

val LocalAjustes = staticCompositionLocalOf { Ajustes() }
val LocalEfectos = staticCompositionLocalOf<Efectos?> { null }

enum class Efecto { TOQUE, ACIERTO, FALLO, CORTE, FINAL }

/** Sonidos sintetizados, sin archivos de audio: una nota por cada cosa que ocurre en una partida. */
class Efectos(contexto: Context, private val preferencias: Preferencias, private val ambito: CoroutineScope) {
    private val audio = contexto.getSystemService(AudioManager::class.java)
    private val pistas = HashMap<Efecto, AudioTrack>()
    private val candado = Mutex()

    fun lanzar(efecto: Efecto, vista: View) {
        val a = preferencias.ajustes.value
        if (a.vibracion) vibrar(efecto, vista)
        // Con el teléfono en silencio, la app también calla.
        if (a.sonido && audio?.ringerMode == AudioManager.RINGER_MODE_NORMAL) ambito.launch(Dispatchers.IO) { sonar(efecto) }
    }

    private fun vibrar(efecto: Efecto, vista: View) {
        val moderno = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
        vista.performHapticFeedback(
            when (efecto) {
                Efecto.TOQUE -> HapticFeedbackConstants.CLOCK_TICK
                Efecto.ACIERTO, Efecto.FINAL -> if (moderno) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
                Efecto.FALLO -> if (moderno) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS
                Efecto.CORTE -> HapticFeedbackConstants.LONG_PRESS
            },
        )
    }

    private suspend fun sonar(efecto: Efecto) = candado.withLock {
        // Un teléfono sin salida de audio disponible no debe interrumpir la partida.
        runCatching {
            val pista = pistas.getOrPut(efecto) { crear(onda(efecto)) }
            if (pista.playState == AudioTrack.PLAYSTATE_PLAYING) pista.stop()
            pista.reloadStaticData()
            pista.play()
        }
        Unit
    }

    private fun crear(muestras: ShortArray): AudioTrack = AudioTrack.Builder()
        .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
        .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(FRECUENCIA).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
        .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(muestras.size * 2).build()
        .apply { write(muestras, 0, muestras.size) }

    companion object {
        private const val FRECUENCIA = 22_050

        internal fun onda(efecto: Efecto): ShortArray = when (efecto) {
            Efecto.TOQUE -> notas(0.05f, 0.18f, 880.0 to 0f)
            Efecto.ACIERTO -> notas(0.38f, 0.34f, 659.25 to 0f, 987.77 to 0.09f)
            Efecto.FALLO -> notas(0.36f, 0.3f, 233.08 to 0f, 174.61 to 0.12f)
            Efecto.FINAL -> notas(1.1f, 0.34f, 523.25 to 0f, 659.25 to 0.12f, 783.99 to 0.24f, 1046.5 to 0.36f)
            // Una claqueta: dos golpes de ruido muy cortos.
            Efecto.CORTE -> { val r = Random(7); ShortArray((FRECUENCIA * 0.16f).toInt()) { i -> val t = i / FRECUENCIA.toFloat(); val g = exp(-t * 90) + if (t > 0.028f) 0.8f * exp(-(t - 0.028f) * 60) else 0f; ((r.nextFloat() * 2 - 1) * g * 0.42f * Short.MAX_VALUE).toInt().toShort() } }
        }

        private fun notas(dura: Float, volumen: Float, vararg notas: Pair<Double, Float>) = ShortArray((FRECUENCIA * dura).toInt()) { i ->
            val t = i / FRECUENCIA.toDouble()
            var s = 0.0
            for ((hz, desde) in notas) {
                val u = t - desde
                if (u < 0) continue
                val envolvente = minOf(1.0, u / 0.006) * exp(-u * 6.5)
                s += envolvente * (sin(2 * PI * hz * u) + 0.28 * sin(4 * PI * hz * u) + 0.1 * sin(6 * PI * hz * u))
            }
            // Los últimos milisegundos se cierran a cero para que no haya chasquido.
            val cierre = minOf(1.0, (dura - t) / 0.012)
            (s * volumen * cierre * Short.MAX_VALUE / 1.4).toInt().coerceIn(-32767, 32767).toShort()
        }
    }
}
