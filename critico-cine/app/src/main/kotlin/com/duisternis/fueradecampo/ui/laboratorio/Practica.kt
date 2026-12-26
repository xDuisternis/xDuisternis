package com.duisternis.fueradecampo.ui.laboratorio

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.Caso
import com.duisternis.fueradecampo.dominio.EvaluadorCasos
import com.duisternis.fueradecampo.dominio.ResultadoCaso
import com.duisternis.fueradecampo.dominio.TipoCaso
import com.duisternis.fueradecampo.ui.Apartado
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonIcono
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.EnlacesTerminos
import com.duisternis.fueradecampo.ui.LaminaComentada
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.Vacio
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas
import kotlin.math.roundToInt
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

data class EstadoPractica(
    val caso: Caso,
    /** Índices originales de opciones o piezas, en el orden en que se muestran. */
    val orden: List<Int>,
    val elegida: Int? = null,
    val resultado: ResultadoCaso? = null,
)

class PracticaViewModel(private val contenedor: Contenedor, private val guardado: SavedStateHandle) : ViewModel() {
    private val ids: List<String> = guardado.get<String>("ids").orEmpty().split(",").filter { it.isNotBlank() }
    val total get() = ids.size
    var posicion by mutableStateOf(guardado["posicion"] ?: 0)
        private set
    var aciertos by mutableStateOf(guardado["aciertos"] ?: 0)
        private set
    var estado by mutableStateOf<EstadoPractica?>(null)
        private set
    val terminada get() = posicion >= ids.size

    init { preparar() }

    private fun preparar() {
        if (terminada) { estado = null; return }
        viewModelScope.launch {
            val datos = contenedor.aprendizaje.filterNotNull().first()
            val caso = datos.contenido.casoPorId[ids[posicion]] ?: return@launch
            val semilla = caso.id.hashCode() + datos.intentos[caso.id].orEmpty().size
            val esOrden = caso.tipo == TipoCaso.ORDEN
            estado = EstadoPractica(caso, EvaluadorCasos.barajar(if (esOrden) caso.piezas.size else caso.opciones.size, semilla, esOrden))
        }
    }

    fun elegir(indice: Int) { estado = estado?.takeIf { it.resultado == null }?.copy(elegida = indice) ?: estado }

    fun mover(desde: Int, hasta: Int) {
        val e = estado ?: return
        if (e.resultado != null || hasta !in e.orden.indices) return
        estado = e.copy(orden = e.orden.toMutableList().apply { add(hasta, removeAt(desde)) })
    }

    fun comprobar() {
        val e = estado ?: return
        if (e.resultado != null) return
        val resultado = if (e.caso.tipo == TipoCaso.ORDEN) EvaluadorCasos.evaluarOrden(e.orden) else EvaluadorCasos.evaluarOpcion(e.caso, e.elegida ?: return)
        estado = e.copy(resultado = resultado)
        if (resultado.acierto) { aciertos++; guardado["aciertos"] = aciertos }
        contenedor.ambito.launch { contenedor.progreso.registrarCaso(e.caso, resultado, contenedor.hoy.value) }
    }

    fun siguiente() {
        posicion++
        guardado["posicion"] = posicion
        preparar()
    }
}

@Composable
fun PantallaPractica(vm: PracticaViewModel, datos: EstadoAprendizaje, ir: Navegador) {
    val e = vm.estado
    Column {
        BarraSuperior(e?.caso?.tipo?.titulo ?: "Práctica", ir::volver) {
            if (vm.total > 1 && !vm.terminada) Text("${vm.posicion + 1} de ${vm.total}", Modifier.padding(end = 16.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        }
        if (vm.total > 1) Barra(100 * vm.posicion / vm.total)
        if (vm.terminada) {
            Vacio(
                "${vm.aciertos} de ${vm.total} a la primera",
                if (vm.aciertos == vm.total) "Los conceptos que has usado volverán en el repaso cuando toque recordarlos."
                else "Los conceptos de los casos fallados pasan a tu lista de débiles y volverán mañana en el repaso.",
            ) { BotonPrincipal("Terminar", ir::volver) }
            return@Column
        }
        if (e == null) return@Column
        val scroll = rememberScrollState()
        var altoVeredicto by remember { mutableIntStateOf(0) }
        LaunchedEffect(e.caso.id, vm.posicion) { scroll.scrollTo(0) }
        // La respuesta se pulsa desde abajo, pero el veredicto se lee arriba: la pantalla sube hasta él.
        LaunchedEffect(e.resultado) { if (e.resultado != null) scroll.animateScrollTo((altoVeredicto - 40).coerceAtLeast(0)) }
        Column(Modifier.weight(1f).verticalScroll(scroll).padding(horizontal = Margen).padding(top = 12.dp, bottom = 28.dp)) {
            Text(e.caso.titulo, style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(14.dp))
            Text(e.caso.escena, style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(22.dp))
            Text(e.caso.pregunta, style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(4.dp))
            Text(e.caso.tipo.instruccion, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
            Spacer(Modifier.height(16.dp))
            Spacer(Modifier.onGloballyPositioned { altoVeredicto = it.positionInParent().y.roundToInt() })
            if (e.resultado != null) { Veredicto(e); Spacer(Modifier.height(16.dp)) }
            if (e.caso.tipo == TipoCaso.ORDEN) Piezas(e, vm) else Opciones(e, vm)
            if (e.resultado != null) {
                Spacer(Modifier.height(28.dp))
                Apartado("Explicación", e.caso.explicacion)
                e.caso.terminos.firstOrNull { it in Laminas.todas }?.let { id ->
                    Spacer(Modifier.height(26.dp))
                    LaminaComentada(Laminas[id]!!, titulo = datos.contenido.terminoPorId.getValue(id).nombre)
                }
                Spacer(Modifier.height(26.dp))
                TituloSeccion("En la Biblioteca")
                Spacer(Modifier.height(8.dp))
                EnlacesTerminos(e.caso.terminos.map { it to datos.contenido.terminoPorId.getValue(it).nombre }, datos::estado, ir::termino)
            }
        }
        Column(Modifier.padding(horizontal = Margen).padding(top = 8.dp, bottom = 14.dp)) {
            when {
                e.resultado == null -> BotonPrincipal("Comprobar", vm::comprobar, Modifier.fillMaxWidth(), activo = e.caso.tipo == TipoCaso.ORDEN || e.elegida != null)
                vm.total == 1 -> BotonSecundario("Volver", ir::volver, Modifier.fillMaxWidth())
                else -> BotonPrincipal(if (vm.posicion + 1 == vm.total) "Ver resultado" else "Siguiente caso", vm::siguiente, Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun Veredicto(e: EstadoPractica) {
    val r = e.resultado ?: return
    Text(
        when {
            r.acierto -> "Bien razonado"
            e.caso.tipo == TipoCaso.ORDEN -> "${(r.puntuacion * 100).toInt()} % de las relaciones de orden son correctas"
            else -> "Hay una lectura mejor fundada"
        },
        Modifier.semantics { liveRegion = LiveRegionMode.Polite },
        style = MaterialTheme.typography.headlineSmall, color = if (r.acierto) Paleta.Acento else Paleta.Texto,
    )
}

@Composable
private fun Opciones(e: EstadoPractica, vm: PracticaViewModel) {
    Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        e.orden.forEach { indice ->
            val opcion = e.caso.opciones[indice]
            val elegida = e.elegida == indice
            val resuelta = e.resultado != null
            val destacada = if (resuelta) opcion.correcta else elegida
            Column(
                Modifier.fillMaxWidth().clip(FormaBase).background(Paleta.Superficie).border(if (destacada) 1.5.dp else 1.dp, if (destacada) Paleta.Acento else Paleta.Borde, FormaBase)
                    .selectable(elegida, enabled = !resuelta, role = Role.RadioButton) { vm.elegir(indice) }.padding(16.dp),
            ) {
                Row(verticalAlignment = Alignment.Top) {
                    Marcador(resuelta, opcion.correcta, elegida)
                    Spacer(Modifier.width(12.dp))
                    Text(opcion.texto, style = MaterialTheme.typography.bodyMedium.copy(fontSize = MaterialTheme.typography.labelLarge.fontSize), color = if (resuelta && !opcion.correcta) Paleta.Secundario else Paleta.Texto)
                }
                if (resuelta) {
                    Spacer(Modifier.height(10.dp))
                    val etiqueta = when { opcion.correcta -> "La mejor opción"; elegida -> "Tu respuesta"; else -> "Por qué es más débil" }
                    Text(etiqueta, Modifier.padding(start = 32.dp), style = MaterialTheme.typography.labelSmall, color = if (opcion.correcta) Paleta.Acento else Paleta.Secundario)
                    Text(opcion.porque, Modifier.padding(start = 32.dp, top = 2.dp), style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
    }
}

@Composable
private fun Marcador(resuelta: Boolean, correcta: Boolean, elegida: Boolean) {
    Box(Modifier.size(20.dp), Alignment.Center) {
        when {
            resuelta && correcta -> Icon(Iconos.Hecho, "Correcta", tint = Paleta.Acento)
            resuelta && elegida -> Icon(Iconos.Cerrar, "Incorrecta", tint = Paleta.Texto)
            else -> {
                Box(Modifier.size(18.dp).border(1.4.dp, if (elegida) Paleta.Acento else Paleta.Secundario, CircleShape))
                if (elegida) Box(Modifier.size(9.dp).background(Paleta.Acento, CircleShape))
            }
        }
    }
}

@Composable
private fun Piezas(e: EstadoPractica, vm: PracticaViewModel) {
    val resuelta = e.resultado != null
    // Tras comprobar se muestra la secuencia correcta, con la posición que ocupaba cada pieza en la propuesta.
    val visibles = if (resuelta) e.orden.sorted() else e.orden
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        visibles.forEachIndexed { posicion, indice ->
            val pieza = e.caso.piezas[indice]
            val propuesta = e.orden.indexOf(indice)
            Column(Modifier.fillMaxWidth().clip(FormaBase).background(Paleta.Superficie).border(1.dp, if (resuelta && propuesta == posicion) Paleta.Acento else Paleta.Borde, FormaBase)) {
                Row(Modifier.padding(start = 16.dp, top = 6.dp, bottom = 6.dp, end = if (resuelta) 16.dp else 2.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("${posicion + 1}", Modifier.width(24.dp), style = MaterialTheme.typography.headlineSmall, color = Paleta.Acento)
                    Text(pieza.texto, Modifier.weight(1f).padding(vertical = 8.dp), style = MaterialTheme.typography.bodyMedium)
                    if (!resuelta) Column {
                        BotonIcono(Iconos.Subir, "Subir pieza ${posicion + 1}", { vm.mover(posicion, posicion - 1) }, posicion > 0)
                        BotonIcono(Iconos.Bajar, "Bajar pieza ${posicion + 1}", { vm.mover(posicion, posicion + 1) }, posicion < visibles.lastIndex)
                    }
                }
                if (resuelta) {
                    Column(Modifier.padding(start = 40.dp, end = 16.dp, bottom = 14.dp)) {
                        Text(
                            if (propuesta == posicion) "En su sitio" else "La habías puesto en la posición ${propuesta + 1}",
                            style = MaterialTheme.typography.labelSmall, color = if (propuesta == posicion) Paleta.Acento else Paleta.Secundario,
                        )
                        Text(pieza.porque, Modifier.padding(top = 2.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                    }
                }
            }
        }
    }
}
