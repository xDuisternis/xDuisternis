package com.duisternis.fueradecampo

import android.app.Application
import android.content.Context
import com.duisternis.fueradecampo.datos.BaseDatos
import com.duisternis.fueradecampo.datos.ContenidoLocal
import com.duisternis.fueradecampo.datos.CuadernoRoom
import com.duisternis.fueradecampo.datos.DiagnosticoRoom
import com.duisternis.fueradecampo.datos.ProgresoRoom
import com.duisternis.fueradecampo.dominio.ActividadDia
import com.duisternis.fueradecampo.dominio.CalculadoraDominio
import com.duisternis.fueradecampo.dominio.Contenido
import com.duisternis.fueradecampo.dominio.CuadernoRepositorio
import com.duisternis.fueradecampo.dominio.DiagnosticadorBorrador
import com.duisternis.fueradecampo.dominio.DiagnosticoRepositorio
import com.duisternis.fueradecampo.dominio.EstadoDominio
import com.duisternis.fueradecampo.dominio.FichaRepaso
import com.duisternis.fueradecampo.dominio.Intento
import com.duisternis.fueradecampo.dominio.PlanificadorRepaso
import com.duisternis.fueradecampo.dominio.ProgresoNivel
import com.duisternis.fueradecampo.dominio.ProgresoRepositorio
import com.duisternis.fueradecampo.dominio.Racha
import com.duisternis.fueradecampo.dominio.SesionDelDia
import com.duisternis.fueradecampo.dominio.calcularRacha
import com.duisternis.fueradecampo.dominio.planificarSesion
import java.time.LocalDate
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.flow

/** Fotografía coherente del aprendizaje: la comparten Inicio, Biblioteca y Laboratorio. */
class EstadoAprendizaje(
    val contenido: Contenido,
    val fichas: Map<String, FichaRepaso>,
    val intentos: Map<String, List<Intento>>,
    val lecciones: Set<String>,
    val actividad: List<ActividadDia>,
    val hoy: Long,
) {
    val niveles: List<ProgresoNivel> = CalculadoraDominio(contenido).niveles(fichas, intentos, lecciones)
    val racha: Racha = calcularRacha(actividad, hoy)
    val pendientes: List<FichaRepaso> = PlanificadorRepaso.pendientes(fichas.values, hoy)
    val debiles: List<FichaRepaso> = PlanificadorRepaso.debiles(fichas.values)
    val sesion: SesionDelDia = planificarSesion(niveles, pendientes.size, actividad.firstOrNull { it.dia == hoy } ?: ActividadDia(hoy))

    fun estado(terminoId: String): EstadoDominio = fichas[terminoId]?.estado ?: EstadoDominio.SIN_VER
}

/** Composición de dependencias. La interfaz solo conoce los contratos del dominio. */
class Contenedor(contexto: Context) {
    private val bd = BaseDatos.abrir(contexto)
    private val fuente = ContenidoLocal(contexto.assets)

    /** Vive tanto como el proceso: permite terminar de guardar un borrador aunque se cierre su pantalla. */
    val ambito = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    val progreso: ProgresoRepositorio = ProgresoRoom(bd)
    val cuaderno: CuadernoRepositorio = CuadernoRoom(bd)
    val diagnosticos: DiagnosticoRepositorio = DiagnosticoRoom(bd)

    val hoy = MutableStateFlow(LocalDate.now().toEpochDay())
    fun ahora(): Long = System.currentTimeMillis()

    private val contenido = flow { emit(fuente.cargar()) }

    private var motor: DiagnosticadorBorrador? = null
    suspend fun diagnosticador(): DiagnosticadorBorrador =
        motor ?: DiagnosticadorBorrador(fuente.cargar().terminos).also { motor = it }

    val aprendizaje: StateFlow<EstadoAprendizaje?> = combine(
        combine(contenido, hoy, ::Pair), progreso.fichas, progreso.intentos, progreso.lecciones, progreso.actividad,
    ) { (contenido, hoy), fichas, intentos, lecciones, actividad ->
        EstadoAprendizaje(contenido, fichas, intentos, lecciones, actividad, hoy)
    }.stateIn(ambito, SharingStarted.Eagerly, null)
}

class Aplicacion : Application() {
    lateinit var contenedor: Contenedor
        private set

    override fun onCreate() {
        super.onCreate()
        contenedor = Contenedor(this)
    }
}
