package com.duisternis.fueradecampo.ui.juegos

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.dominio.Ejercicio
import com.duisternis.fueradecampo.dominio.GeneradorPartidas
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.Partida
import com.duisternis.fueradecampo.dominio.ResultadoPartida
import com.duisternis.fueradecampo.dominio.elegirTerminos
import com.duisternis.fueradecampo.visual.Laminas
import kotlin.random.Random
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/** Situación antes de jugar, para contar al final qué ha cambiado. */
class Antes(val puntos: Int, val puntosHoy: Int, val logros: Set<String>)

class PartidaViewModel(private val contenedor: Contenedor, guardado: SavedStateHandle) : ViewModel() {
    val modo: Modo = Modo.entries.firstOrNull { it.name == guardado.get<String>("modo") } ?: Modo.RAPIDA
    val moduloId: String? = guardado.get<String>("modulo")?.takeIf { it.isNotBlank() }

    var partida by mutableStateOf<Partida?>(null)
        private set
    var resultado by mutableStateOf<ResultadoPartida?>(null)
        private set
    /** Explicación propia de la última respuesta; si es nula, vale la general del reto. */
    var detalle by mutableStateOf<String?>(null)
        private set
    var restante by mutableFloatStateOf(Partida.SEGUNDOS.toFloat())
        private set
    var antes: Antes? = null
        private set
    /** El reloj solo corre con la partida a la vista y sin diálogos encima. */
    var pausada by mutableStateOf(false)
    private var semilla = guardado["semilla"] ?: Random.nextInt().also { guardado["semilla"] = it }

    init { empezar() }

    private fun empezar() {
        viewModelScope.launch {
            val datos = contenedor.aprendizaje.filterNotNull().first()
            antes = Antes(datos.trayectoria.puntos, datos.actividadHoy.puntos, datos.logros.filter { it.conseguido }.map { it.id }.toSet())
            val azar = Random(semilla)
            val terminos = elegirTerminos(
                modo, moduloId?.let(datos.contenido.moduloPorId::get), datos.sesion.modulo, datos.pendientes.map { it.terminoId }, datos.debiles.map { it.terminoId }, datos.fichas.keys.sorted(), azar,
            )
            val generador = GeneradorPartidas(datos.contenido, contenedor.juegos(), Laminas.todas.mapValues { it.value.trampas })
            partida = Partida(modo, moduloId, generador.crear(modo, terminos, azar))
            if (modo == Modo.CONTRARRELOJ) contar()
        }
    }

    private suspend fun contar() {
        while (restante > 0 && resultado == null) {
            delay(100)
            // El tiempo de leer la respuesta no se descuenta.
            if (!pausada && partida?.respuesta == null) restante = (restante - 0.1f).coerceAtLeast(0f)
        }
        terminar()
    }

    fun responder(acierto: Boolean, errados: Set<String>? = null, detalle: String? = null): Boolean {
        val p = partida ?: return false
        if (p.respuesta != null || resultado != null || p.actual == null) return false
        this.detalle = detalle
        partida = p.responder(acierto, errados)
        return true
    }

    fun continuar() {
        val p = partida?.avanzar() ?: return
        partida = p
        detalle = null
        if (p.terminada) terminar()
    }

    private fun terminar() {
        val r = partida?.resultado() ?: return
        if (resultado != null) return
        resultado = r
        contenedor.ambito.launch { contenedor.progreso.registrarPartida(r, contenedor.hoy.value) }
    }

    fun otra() {
        semilla = Random.nextInt()
        partida = null; resultado = null; detalle = null; restante = Partida.SEGUNDOS.toFloat()
        empezar()
    }
}

/** Dirección de un reto a su pantalla: qué se ve, si ya está resuelto y cómo se contesta. */
class Turno(
    val reto: Ejercicio,
    val resuelto: Boolean?,
    /** Contrarreloj: se contesta con un toque, sin botón de comprobar. */
    val rapido: Boolean,
    val responder: (acierto: Boolean, errados: Set<String>?, detalle: String?) -> Unit,
)
