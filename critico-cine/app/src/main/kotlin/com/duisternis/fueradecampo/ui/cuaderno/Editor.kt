package com.duisternis.fueradecampo.ui.cuaderno

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.viewModelScope
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.dominio.Campo
import com.duisternis.fueradecampo.dominio.Critica
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.dominio.contarPalabras
import com.duisternis.fueradecampo.dominio.formatearPuntuacion
import com.duisternis.fueradecampo.dominio.limpiarEtiqueta
import com.duisternis.fueradecampo.dominio.secciones
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonIcono
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.CampoTexto
import com.duisternis.fueradecampo.ui.Confirmacion
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.fechaHora
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import kotlin.math.roundToInt
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

class EditorViewModel(private val contenedor: Contenedor, private val guardado: SavedStateHandle) : ViewModel() {
    var critica by mutableStateOf<Critica?>(null)
        private set
    var guardadoEn by mutableStateOf<Long?>(null)
        private set
    var aviso by mutableStateOf<String?>(null)
        private set

    private var espera: Job? = null
    private val candado = Mutex()
    private var sinGuardar = false
    private var eliminada = false
    private var palabrasIniciales = 0

    init { cargar() }

    private fun cargar() = viewModelScope.launch {
        val id: Long = guardado["id"] ?: 0
        val existente = if (id != 0L) contenedor.cuaderno.obtener(id) else null
        val inicial = existente ?: Critica(plantilla = Plantilla.entries.firstOrNull { it.name == guardado.get<String>("plantilla") } ?: Plantilla.RESENA)
        palabrasIniciales = inicial.palabras
        guardadoEn = existente?.actualizada
        critica = inicial
    }

    /** Al volver del historial, el texto puede haber sido restaurado: se relee si no hay cambios pendientes. */
    fun refrescar() {
        val id = critica?.id ?: return
        if (id == 0L || sinGuardar || eliminada) return
        viewModelScope.launch { contenedor.cuaderno.obtener(id)?.let { if (!sinGuardar) { critica = it; guardadoEn = it.actualizada } } }
    }

    fun cambiar(transformar: (Critica) -> Critica) {
        val actual = critica ?: return
        val nueva = transformar(actual)
        if (nueva == actual) return
        critica = nueva
        sinGuardar = true
        aviso = null
        espera?.cancel()
        espera = viewModelScope.launch { delay(700); guardarAhora() }
    }

    /** Se lanza en el ámbito de la app: salir de la pantalla no interrumpe la escritura. */
    fun guardarAhora(despues: suspend (Critica) -> Unit = {}): Job {
        espera?.cancel()
        return contenedor.ambito.launch(kotlinx.coroutines.Dispatchers.Main.immediate) {
            candado.withLock {
                val texto = critica ?: return@withLock
                if (eliminada) return@withLock
                if (sinGuardar) {
                    val ahora = contenedor.ahora()
                    sinGuardar = false
                    val id = contenedor.cuaderno.guardar(texto, ahora)
                    guardado["id"] = id
                    critica = critica?.copy(id = id, creada = if (texto.creada == 0L) ahora else texto.creada)
                    guardadoEn = ahora
                    if (texto.palabras - palabrasIniciales >= PALABRAS_PARA_CONTAR) contenedor.progreso.registrarEscritura(contenedor.hoy.value)
                }
                val vigente = critica
                if (vigente != null && vigente.id != 0L) despues(vigente)
            }
        }
    }

    fun guardarVersion() = guardarAhora { c ->
        val creada = contenedor.cuaderno.guardarVersion(c, "Guardada a mano", contenedor.ahora())
        aviso = if (creada) "Versión guardada" else "No hay cambios desde la última versión"
    }

    fun alternarTerminada() {
        val terminar = critica?.terminada == false
        cambiar { it.copy(terminada = terminar) }
        guardarAhora { c -> if (terminar) contenedor.cuaderno.guardarVersion(c, "Marcada como terminada", contenedor.ahora()) }
    }

    fun eliminar(despues: () -> Unit) {
        eliminada = true
        espera?.cancel()
        val id = critica?.id ?: 0
        contenedor.ambito.launch { candado.withLock { val definitivo = guardado.get<Long>("id") ?: id; if (definitivo != 0L) contenedor.cuaderno.eliminar(definitivo) } }
        despues()
    }

    override fun onCleared() { if (sinGuardar) guardarAhora() }

    private companion object { const val PALABRAS_PARA_CONTAR = 25 }
}

@Composable
fun PantallaEditor(vm: EditorViewModel, ir: Navegador) {
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { vm.guardarAhora() }
    LifecycleEventEffect(Lifecycle.Event.ON_START) { vm.refrescar() }
    val c = vm.critica
    var borrar by rememberSaveable { mutableStateOf(false) }
    var plantilla by rememberSaveable { mutableStateOf(false) }

    Column {
        BarraSuperior(vm.guardadoEn?.let { "Guardado, ${fechaHora(it, "HH:mm")}" } ?: "Sin guardar", ir::volver) {
            val existe = c != null && c.id != 0L
            BotonIcono(Iconos.Versiones, "Historial de versiones", { vm.guardarAhora { ir.versiones(it.id) } }, existe)
            BotonIcono(Iconos.Exportar, "Exportar", { vm.guardarAhora { ir.exportar(it.id) } }, existe)
            BotonIcono(Iconos.Eliminar, "Eliminar crítica", { borrar = true }, existe)
        }
        if (c == null) return@Column
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = Margen).padding(top = 8.dp, bottom = 40.dp)) {
            CampoTexto(c.titulo, { v -> vm.cambiar { it.copy(titulo = v.replace("\n", " ")) } }, "Título de la película", Modifier.fillMaxWidth(), MaterialTheme.typography.displaySmall, teclado = frases)
            Spacer(Modifier.height(8.dp))
            Row(Modifier.clickable(role = Role.Button) { plantilla = true }.heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("${c.plantilla.titulo}, ${c.plantilla.extension}", style = MaterialTheme.typography.labelMedium, color = Paleta.Acento)
                Icon(Iconos.Desplegar, "Cambiar plantilla", Modifier.padding(start = 6.dp).size(16.dp), tint = Paleta.Acento)
            }
            FichaTecnica(c, vm)
            c.plantilla.secciones().forEach { s ->
                Spacer(Modifier.height(30.dp))
                val texto = c.texto(s.campo)
                val palabras = contarPalabras(texto)
                TituloSeccion(s.campo.titulo, detalle = if (s.campo == Campo.CORPUS) null else "$palabras de ${s.palabras}")
                Spacer(Modifier.height(4.dp))
                Text(s.guia, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                Spacer(Modifier.height(10.dp))
                Box(Modifier.fillMaxWidth().clip(FormaBase).background(Paleta.Superficie).border(1.dp, Paleta.Borde, FormaBase).padding(14.dp)) {
                    CampoTexto(texto, { v -> vm.cambiar { it.con(s.campo, v) } }, "", Modifier.fillMaxWidth().heightIn(min = if (s.palabras > 100) 140.dp else 84.dp), teclado = frases, etiqueta = s.campo.titulo)
                }
            }
            Spacer(Modifier.height(34.dp))
            Puntuacion(c, vm)
            Spacer(Modifier.height(30.dp))
            Etiquetas(c, vm)
            Spacer(Modifier.height(30.dp))
            Text("${c.palabras} palabras en total. Rodea una palabra con *asteriscos* para marcar énfasis en el guion de voz.", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            Spacer(Modifier.height(16.dp))
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                BotonPrincipal(if (c.terminada) "Volver a borrador" else "Marcar como terminada", vm::alternarTerminada, Modifier.fillMaxWidth(), activo = c.palabras > 0)
                BotonSecundario("Guardar versión", { vm.guardarVersion() }, Modifier.fillMaxWidth())
                BotonSecundario("Diagnosticar el texto", { vm.guardarAhora { ir.diagnostico(it.id) } }, Modifier.fillMaxWidth())
            }
            val mensaje = vm.aviso ?: if (c.terminada) "Terminada. Se ha archivado una versión." else null
            if (mensaje != null) Text(mensaje, Modifier.padding(top = 12.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Acento)
        }
    }
    if (borrar) Confirmacion("¿Eliminar esta crítica?", "Se borrarán también sus versiones y etiquetas. No se puede deshacer.", "Eliminar", { borrar = false; vm.eliminar(ir::volver) }, { borrar = false })
    if (plantilla) SelectorPlantilla("Cambiar plantilla", { plantilla = false }) { p -> plantilla = false; vm.cambiar { it.copy(plantilla = p) } }
}

private val frases = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences)
private val nombres = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Next)
private val numeros = KeyboardOptions(keyboardType = KeyboardType.Number, imeAction = ImeAction.Next)

@Composable
private fun FichaTecnica(c: Critica, vm: EditorViewModel) {
    Column {
        Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
            CampoFicha("Año", c.anio, Modifier.weight(1f), numeros) { v -> vm.cambiar { it.copy(anio = v.filter(Char::isDigit).take(4)) } }
            CampoFicha("Duración (min)", c.duracion, Modifier.weight(1f), numeros) { v -> vm.cambiar { it.copy(duracion = v.filter(Char::isDigit).take(4)) } }
        }
        CampoFicha("Dirección", c.direccion) { v -> vm.cambiar { it.copy(direccion = v) } }
        CampoFicha("Guion", c.guion) { v -> vm.cambiar { it.copy(guion = v) } }
        CampoFicha("Fotografía", c.fotografia) { v -> vm.cambiar { it.copy(fotografia = v) } }
        CampoFicha("Montaje", c.montaje) { v -> vm.cambiar { it.copy(montaje = v) } }
    }
}

@Composable
private fun CampoFicha(etiqueta: String, valor: String, modifier: Modifier = Modifier, teclado: KeyboardOptions = nombres, alCambiar: (String) -> Unit) {
    Column(modifier) {
        BasicTextField(
            valor, alCambiar, Modifier.fillMaxWidth().semantics { contentDescription = etiqueta }, textStyle = MaterialTheme.typography.bodyMedium.copy(color = Paleta.Texto),
            singleLine = true, keyboardOptions = teclado, cursorBrush = SolidColor(Paleta.Acento),
            decorationBox = { campo ->
                Row(Modifier.heightIn(min = 48.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(etiqueta, Modifier.width(if (etiqueta.length > 11) 104.dp else 84.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                    Box(Modifier.weight(1f)) { campo() }
                }
            },
        )
        Separador()
    }
}

@Composable
private fun Puntuacion(c: Critica, vm: EditorViewModel) {
    TituloSeccion("Puntuación", detalle = c.puntuacion?.let { "$it / 10" } ?: "Sin puntuar")
    Text("Es opcional. Si la nota dice algo que el texto no argumenta, falta texto.", Modifier.padding(top = 4.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
    Slider(
        value = (c.medios ?: 0).toFloat(), onValueChange = { v -> vm.cambiar { it.copy(medios = v.roundToInt()) } }, valueRange = 0f..20f, steps = 19,
        modifier = Modifier.semantics { contentDescription = "Puntuación"; stateDescription = c.medios?.let { "${formatearPuntuacion(it)} sobre 10" } ?: "Sin puntuar" },
        colors = SliderDefaults.colors(
            thumbColor = if (c.medios == null) Paleta.Secundario else Paleta.Acento, activeTrackColor = Paleta.Acento, inactiveTrackColor = Paleta.Borde,
            activeTickColor = Paleta.Fondo, inactiveTickColor = Paleta.Secundario,
        ),
    )
    if (c.medios != null) TextButton({ vm.cambiar { it.copy(medios = null) } }) { Text("Quitar puntuación", style = MaterialTheme.typography.labelMedium) }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Etiquetas(c: Critica, vm: EditorViewModel) {
    var nueva by rememberSaveable { mutableStateOf("") }
    val foco = LocalFocusManager.current
    val anadir = {
        val limpia = limpiarEtiqueta(nueva)
        if (limpia.isNotEmpty()) vm.cambiar { if (limpia in it.etiquetas) it else it.copy(etiquetas = it.etiquetas + limpia) }
        nueva = ""
    }
    TituloSeccion("Etiquetas")
    FlowRow(Modifier.padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        c.etiquetas.forEach { e ->
            Row(
                Modifier.heightIn(min = 48.dp).padding(vertical = 5.dp).clip(FormaBase).border(1.dp, Paleta.Borde, FormaBase)
                    .clickable(role = Role.Button, onClickLabel = "Quitar") { vm.cambiar { it.copy(etiquetas = it.etiquetas - e) } }.padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("#$e", style = MaterialTheme.typography.labelMedium)
                Icon(Iconos.Cerrar, "Quitar", Modifier.padding(start = 6.dp).size(14.dp), tint = Paleta.Secundario)
            }
        }
    }
    Row(verticalAlignment = Alignment.CenterVertically) {
        BasicTextField(
            nueva, { if (it.endsWith(",")) { nueva = it.dropLast(1); anadir() } else nueva = it },
            Modifier.weight(1f).semantics { contentDescription = "Nueva etiqueta" }, textStyle = MaterialTheme.typography.bodyMedium.copy(color = Paleta.Texto),
            singleLine = true, cursorBrush = SolidColor(Paleta.Acento), keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
            keyboardActions = KeyboardActions(onDone = { if (nueva.isBlank()) foco.clearFocus() else anadir() }),
            decorationBox = { campo ->
                Box(Modifier.heightIn(min = 48.dp), Alignment.CenterStart) {
                    if (nueva.isEmpty()) Text("Añadir etiqueta", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                    campo()
                }
            },
        )
        BotonIcono(Iconos.Anadir, "Añadir etiqueta", anadir, nueva.isNotBlank(), Paleta.Acento)
    }
    Separador()
}
