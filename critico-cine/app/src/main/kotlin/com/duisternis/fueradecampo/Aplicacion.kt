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
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.distinctUntilChanged
import com.duisternis.fueradecampo.ui.prepararTipografia
import com.duisternis.fueradecampo.ui.Efectos
import com.duisternis.fueradecampo.dominio.calcularLogros
import com.duisternis.fueradecampo.dominio.Trayectoria
import com.duisternis.fueradecampo.dominio.PartidaJugada
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.Logro
import com.duisternis.fueradecampo.dominio.Juegos
import com.duisternis.fueradecampo.dominio.Estadisticas

/** Fotografía coherente del aprendizaje: la comparten Inicio, Biblioteca y Laboratorio. */
class EstadoAprendizaje(
    val contenido: Contenido,
    val fichas: Map<String, FichaRepaso>,
    val intentos: Map<String, List<Intento>>,
    val lecciones: Set<String>,
    val actividad: List<ActividadDia>,
    val partidas: List<PartidaJugada>,
    val criticasTerminadas: Int,
    val hoy: Long,
) {
    val niveles: List<ProgresoNivel> = CalculadoraDominio(contenido).niveles(fichas, intentos, lecciones)
    val racha: Racha = calcularRacha(actividad, hoy)
    val pendientes: List<FichaRepaso> = PlanificadorRepaso.pendientes(fichas.values, hoy)
    val debiles: List<FichaRepaso> = PlanificadorRepaso.debiles(fichas.values)
    val sesion: SesionDelDia = planificarSesion(niveles, pendientes.size, actividad.firstOrNull { it.dia == hoy } ?: ActividadDia(hoy))

    val actividadHoy: ActividadDia = actividad.firstOrNull { it.dia == hoy } ?: ActividadDia(hoy)
    val trayectoria = Trayectoria(actividad.sumOf { it.puntos })
    val logros: List<Logro> = calcularLogros(
        partidas.filter { it.completada }.let { p ->
            Estadisticas(
                partidas = p.size, perfectas = p.count { it.estrellas == 3 && it.modo != Modo.CONTRARRELOJ }, mejorCombo = p.maxOfOrNull { it.mejorCombo } ?: 0,
                recordReloj = record(Modo.CONTRARRELOJ), lecciones = lecciones.size, casos = intentos.values.count { l -> l.any { it.acierto } },
                dominados = fichas.values.count { it.estado == EstadoDominio.DOMINADO }, mejorRacha = racha.mejor, terminadas = criticasTerminadas,
                puntos = trayectoria.puntos, modosJugados = p.map { it.modo }.toSet().size,
            )
        },
    )

    fun record(modo: Modo): Int = partidas.filter { it.modo == modo }.maxOfOrNull { it.aciertos } ?: 0
    fun estrellas(moduloId: String): Int = partidas.filter { it.moduloId == moduloId }.maxOfOrNull { it.estrellas } ?: 0

    fun estado(terminoId: String): EstadoDominio = fichas[terminoId]?.estado ?: EstadoDominio.SIN_VER
}

/** Composición de dependencias. La interfaz solo conoce los contratos del dominio. */
class Contenedor(contexto: Context) {
    private val bd = BaseDatos.abrir(contexto)
    private val fuente = ContenidoLocal(contexto.assets)
    val preferencias = Preferencias(contexto)

    /** Vive tanto como el proceso: permite terminar de guardar un borrador aunque se cierre su pantalla. */
    val ambito = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    val progreso: ProgresoRepositorio = ProgresoRoom(bd)
    val cuaderno: CuadernoRepositorio = CuadernoRoom(bd)
    val diagnosticos: DiagnosticoRepositorio = DiagnosticoRoom(bd)

    val efectos = Efectos(contexto, preferencias, ambito)
    suspend fun juegos(): Juegos = fuente.juegos()

    val hoy = MutableStateFlow(LocalDate.now().toEpochDay())
    fun ahora(): Long = System.currentTimeMillis()

    private val contenido = flow { emit(fuente.cargar()) }

    private var motor: DiagnosticadorBorrador? = null
    suspend fun diagnosticador(): DiagnosticadorBorrador =
        motor ?: DiagnosticadorBorrador(fuente.cargar().terminos).also { motor = it }

    val aprendizaje: StateFlow<EstadoAprendizaje?> = combine(
        combine(contenido, hoy, ::Pair), progreso.fichas, combine(progreso.intentos, progreso.lecciones, ::Pair), combine(progreso.actividad, progreso.partidas, ::Pair),
        cuaderno.buscar("").map { l -> l.count { it.terminada } }.distinctUntilChanged(),
    ) { (contenido, hoy), fichas, (intentos, lecciones), (actividad, partidas), terminadas ->
        EstadoAprendizaje(contenido, fichas, intentos, lecciones, actividad, partidas, terminadas, hoy)
    }.stateIn(ambito, SharingStarted.Eagerly, null)
}

class Aplicacion : Application() {
    lateinit var contenedor: Contenedor
        private set

    override fun onCreate() {
        super.onCreate()
        prepararTipografia(this)
        contenedor = Contenedor(this)
    }
}
