package com.duisternis.fueradecampo.ui.laboratorio

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.DiagnosticadorBorrador
import com.duisternis.fueradecampo.dominio.Dimension
import com.duisternis.fueradecampo.dominio.InformeDiagnostico
import com.duisternis.fueradecampo.dominio.RegistroDiagnostico
import com.duisternis.fueradecampo.dominio.TipoFrase
import com.duisternis.fueradecampo.dominio.contarPalabras
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonIcono
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.CampoTexto
import com.duisternis.fueradecampo.ui.EnlacesTerminos
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.fechaHora
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import kotlinx.coroutines.launch

class DiagnosticoViewModel(private val contenedor: Contenedor, private val guardado: SavedStateHandle) : ViewModel() {
    var texto by mutableStateOf(guardado["texto"] ?: "")
        private set
    var informe by mutableStateOf<InformeDiagnostico?>(null)
        private set
    val historial = contenedor.diagnosticos.historial

    init {
        val critica: Long = guardado["critica"] ?: 0
        if (critica != 0L && texto.isEmpty()) viewModelScope.launch {
            contenedor.cuaderno.obtener(critica)?.let { escribir(it.cuerpo()); if (contarPalabras(texto) >= DiagnosticadorBorrador.MINIMO_PALABRAS) analizar() }
        }
    }

    fun escribir(valor: String) { texto = valor; guardado["texto"] = valor }

    fun analizar() {
        val actual = texto
        viewModelScope.launch {
            val resultado = contenedor.diagnosticador().diagnosticar(actual) ?: return@launch
            informe = resultado
            contenedor.diagnosticos.guardar(actual, resultado, contenedor.ahora())
            contenedor.progreso.registrarEscritura(contenedor.hoy.value)
        }
    }

    fun corregir() { informe = null }
    fun recuperar(registro: RegistroDiagnostico) { escribir(registro.texto); viewModelScope.launch { informe = contenedor.diagnosticador().diagnosticar(registro.texto) } }
    fun eliminar(registro: RegistroDiagnostico) { contenedor.ambito.launch { contenedor.diagnosticos.eliminar(registro.id) } }
}

@Composable
fun PantallaDiagnostico(vm: DiagnosticoViewModel, datos: EstadoAprendizaje, ir: Navegador) {
    val historial by vm.historial.collectAsStateWithLifecycle(emptyList())
    val informe = vm.informe
    val scroll = rememberScrollState()
    LaunchedEffect(informe) { scroll.scrollTo(0) }
    Column {
        BarraSuperior("Diagnóstico de borrador", ir::volver)
        Column(Modifier.verticalScroll(scroll).padding(horizontal = Margen).padding(top = 8.dp, bottom = 40.dp)) {
            if (informe == null) Entrada(vm, historial) else Informe(vm, informe, historial, datos, ir)
        }
    }
}

@Composable
private fun Entrada(vm: DiagnosticoViewModel, historial: List<RegistroDiagnostico>) {
    val foco = LocalFocusManager.current
    val palabras = contarPalabras(vm.texto)
    val minimo = DiagnosticadorBorrador.MINIMO_PALABRAS
    Text("Pega un párrafo de crítica", style = MaterialTheme.typography.headlineMedium)
    Spacer(Modifier.height(16.dp))
    Box(Modifier.fillMaxWidth().clip(FormaBase).background(Paleta.Superficie).border(1.dp, Paleta.Borde, FormaBase).padding(16.dp)) {
        CampoTexto(
            vm.texto, vm::escribir, "Escribe o pega aquí tu texto", Modifier.fillMaxWidth().heightIn(min = 220.dp),
            teclado = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        )
    }
    Spacer(Modifier.height(8.dp))
    Text(
        if (palabras < minimo) "$palabras palabras. Hacen falta al menos $minimo para valorar una argumentación." else "$palabras palabras",
        style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario,
    )
    Spacer(Modifier.height(16.dp))
    BotonPrincipal("Analizar", { foco.clearFocus(); vm.analizar() }, Modifier.fillMaxWidth(), activo = palabras >= minimo)
    Spacer(Modifier.height(20.dp))
    Text(
        "El análisis funciona por reglas y sin conexión: reconoce vocabulario, estructura de frases y lugares comunes. No ha visto la película, así que no puede decirte si tu lectura es acertada. " +
            "Tu texto no sale del dispositivo.",
        style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario,
    )
    if (historial.isNotEmpty()) {
        Spacer(Modifier.height(32.dp))
        TituloSeccion("Análisis anteriores")
        Spacer(Modifier.height(8.dp))
        historial.forEach { r ->
            Separador()
            Row(Modifier.fillMaxWidth().clickable(role = Role.Button) { vm.recuperar(r) }.padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("${r.puntuaciones.values.average().toInt()}", Modifier.width(44.dp), style = MaterialTheme.typography.headlineSmall, color = Paleta.Acento)
                Column(Modifier.weight(1f)) {
                    Text(r.texto, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(fechaHora(r.fecha), style = MaterialTheme.typography.labelSmall, color = Paleta.Secundario)
                }
                BotonIcono(Iconos.Eliminar, "Eliminar análisis", { vm.eliminar(r) }, color = Paleta.Secundario)
            }
        }
    }
}

@Composable
private fun Informe(vm: DiagnosticoViewModel, informe: InformeDiagnostico, historial: List<RegistroDiagnostico>, datos: EstadoAprendizaje, ir: Navegador) {
    Row(verticalAlignment = Alignment.Bottom) {
        Text("${informe.global}", style = MaterialTheme.typography.displaySmall.copy(fontSize = MaterialTheme.typography.displaySmall.fontSize * 1.6f, lineHeight = MaterialTheme.typography.displaySmall.lineHeight * 1.6f), color = Paleta.Acento)
        Column(Modifier.padding(start = 14.dp, bottom = 12.dp)) {
            Text("sobre 100", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            val anterior = historial.firstOrNull { it.texto != vm.texto }?.puntuaciones?.values?.average()?.toInt()
            if (anterior != null) Text("Tu análisis anterior: $anterior", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        }
    }
    Spacer(Modifier.height(16.dp))
    Panel {
        Text("Empieza por aquí: ${informe.prioridad.dimension.titulo.replaceFirstChar { it.lowercase() }}", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(6.dp))
        Text(informe.prioridad.accion, style = MaterialTheme.typography.bodyLarge)
    }

    Spacer(Modifier.height(32.dp))
    TituloSeccion("Rúbrica")
    informe.dimensiones.forEach { d ->
        Spacer(Modifier.height(20.dp))
        Row {
            Text(d.dimension.titulo, Modifier.weight(1f).alignByBaseline(), style = MaterialTheme.typography.titleMedium)
            Text("${d.puntos}, ${d.grado.titulo.lowercase()}", Modifier.alignByBaseline(), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        }
        Spacer(Modifier.height(8.dp))
        Barra(d.puntos)
        Spacer(Modifier.height(10.dp))
        Text(d.explicacion, style = MaterialTheme.typography.bodyMedium)
        if (d != informe.prioridad) Text(d.accion, Modifier.padding(top = 4.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        if (d.dimension == Dimension.TESIS && informe.tesis != null) {
            Text("Frase que mejor funciona como tesis: «${informe.tesis}»", Modifier.padding(top = 8.dp), style = MaterialTheme.typography.bodyMedium.copy(fontStyle = FontStyle.Italic))
        }
    }

    if (informe.hallazgos.isNotEmpty()) {
        Spacer(Modifier.height(36.dp))
        TituloSeccion("Correcciones", detalle = "${informe.hallazgos.size}")
        informe.hallazgos.forEach { h ->
            Spacer(Modifier.height(14.dp))
            Separador()
            Spacer(Modifier.height(14.dp))
            Text("«${h.fragmento}»", style = MaterialTheme.typography.titleMedium, maxLines = 4, overflow = TextOverflow.Ellipsis)
            Text(h.problema, Modifier.padding(top = 4.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
            Text(h.propuesta, Modifier.padding(top = 4.dp), style = MaterialTheme.typography.bodyMedium)
        }
    }

    Spacer(Modifier.height(36.dp))
    TituloSeccion("Tu texto, frase a frase", detalle = "${informe.porcentajeSinopsis} % de sinopsis")
    Spacer(Modifier.height(8.dp))
    informe.frases.forEach { f ->
        val formal = f.tipo == TipoFrase.FORMAL || f.tipo == TipoFrase.ARGUMENTO
        Column(Modifier.padding(vertical = 8.dp)) {
            Text(f.tipo.titulo, style = MaterialTheme.typography.labelSmall, color = if (formal) Paleta.Acento else Paleta.Secundario)
            Text(f.texto, style = MaterialTheme.typography.bodyLarge, color = if (formal) Paleta.Texto else Paleta.Secundario)
        }
    }

    if (informe.terminos.isNotEmpty()) {
        Spacer(Modifier.height(24.dp))
        TituloSeccion("Términos que has usado")
        Spacer(Modifier.height(8.dp))
        EnlacesTerminos(informe.terminos.map { it to datos.contenido.terminoPorId.getValue(it).nombre }, datos::estado, ir::termino)
    }
    Spacer(Modifier.height(28.dp))
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        BotonPrincipal("Corregir el texto", vm::corregir, Modifier.fillMaxWidth())
        BotonSecundario("Volver", ir::volver, Modifier.fillMaxWidth())
    }
}
