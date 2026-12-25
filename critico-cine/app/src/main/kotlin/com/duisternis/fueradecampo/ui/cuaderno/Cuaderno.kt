package com.duisternis.fueradecampo.ui.cuaderno

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.dominio.Critica
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.ui.BotonIcono
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.CabeceraPestana
import com.duisternis.fueradecampo.ui.CampoBusqueda
import com.duisternis.fueradecampo.ui.FilaFiltros
import com.duisternis.fueradecampo.ui.FiltroChip
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.RellenoLista
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.Vacio
import com.duisternis.fueradecampo.ui.biblioteca.alternar
import com.duisternis.fueradecampo.ui.fechaHora
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta

@Composable
fun PantallaCuaderno(contenedor: Contenedor, ir: Navegador) {
    var consulta by rememberSaveable { mutableStateOf("") }
    var etiquetasActivas by rememberSaveable { mutableStateOf(emptySet<String>()) }
    var terminadas by rememberSaveable { mutableStateOf<Boolean?>(null) }
    var eligiendo by rememberSaveable { mutableStateOf(false) }
    val encontradas by remember(consulta) { contenedor.cuaderno.buscar(consulta) }.collectAsStateWithLifecycle(null)
    val etiquetas by contenedor.cuaderno.etiquetas.collectAsStateWithLifecycle(emptyList())
    val criticas = encontradas?.filter { c -> (terminadas == null || c.terminada == terminadas) && c.etiquetas.containsAll(etiquetasActivas) }

    Column {
        CabeceraPestana("Cuaderno") { BotonIcono(Iconos.Anadir, "Nueva crítica", { eligiendo = true }, color = Paleta.Acento) }
        CampoBusqueda(consulta, { consulta = it }, "Buscar en tus críticas")
        Spacer(Modifier.height(4.dp))
        FilaFiltros {
            FiltroChip("Borradores", terminadas == false) { terminadas = if (terminadas == false) null else false }
            FiltroChip("Terminadas", terminadas == true) { terminadas = if (terminadas == true) null else true }
            etiquetas.forEach { e -> FiltroChip("#$e", e in etiquetasActivas) { etiquetasActivas = etiquetasActivas.alternar(e) } }
        }
        Spacer(Modifier.height(4.dp))
        Separador()
        when {
            criticas == null -> Unit
            criticas.isEmpty() && consulta.isBlank() && terminadas == null && etiquetasActivas.isEmpty() -> Vacio(
                "Tu primera crítica",
                "Elige una plantilla y empieza por la tesis: una frase que alguien pueda discutirte. Todo se guarda solo, en este dispositivo.",
            ) { BotonPrincipal("Elegir plantilla", { eligiendo = true }) }
            criticas.isEmpty() -> Vacio("Sin coincidencias", "Ninguna crítica cumple la búsqueda y los filtros activos.")
            else -> LazyColumn(contentPadding = RellenoLista) { items(criticas, key = { it.id }) { FilaCritica(it) { ir.critica(it.id) } } }
        }
    }
    if (eligiendo) SelectorPlantilla("Nueva crítica", { eligiendo = false }) { eligiendo = false; ir.nuevaCritica(it) }
}

@Composable
private fun FilaCritica(c: Critica, abrir: () -> Unit) {
    Column(Modifier.clickable(role = Role.Button, onClick = abrir)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = Margen, vertical = 16.dp), verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f).padding(end = 16.dp)) {
                Text(c.tituloVisible, style = MaterialTheme.typography.headlineSmall)
                val ficha = listOf(c.direccion, c.anio).filter { it.isNotBlank() }.joinToString(", ")
                if (ficha.isNotEmpty()) Text(ficha, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                if (c.tesis.isNotBlank()) Text(c.tesis, Modifier.padding(top = 6.dp), style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(
                    "${if (c.terminada) "Terminada" else "Borrador"}, ${c.palabras} palabras, ${fechaHora(c.actualizada, "d MMM yyyy")}",
                    Modifier.padding(top = 8.dp), style = MaterialTheme.typography.labelSmall, color = Paleta.Secundario,
                )
                if (c.etiquetas.isNotEmpty()) Text(c.etiquetas.joinToString("  ") { "#$it" }, Modifier.padding(top = 4.dp), style = MaterialTheme.typography.labelSmall, color = Paleta.Acento)
            }
            c.puntuacion?.let { Text(it, style = MaterialTheme.typography.headlineMedium, color = Paleta.Acento) }
        }
        Separador(Modifier.padding(horizontal = Margen))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SelectorPlantilla(titulo: String, cerrar: () -> Unit, elegir: (Plantilla) -> Unit) {
    ModalBottomSheet(cerrar, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), shape = FormaBase, containerColor = Paleta.Superficie, contentColor = Paleta.Texto) {
        Column(Modifier.verticalScroll(rememberScrollState()).navigationBarsPadding().padding(bottom = 16.dp)) {
            Text(titulo, Modifier.padding(horizontal = Margen).padding(bottom = 12.dp), style = MaterialTheme.typography.headlineMedium)
            Plantilla.entries.forEach { p ->
                Separador()
                Column(Modifier.fillMaxWidth().clickable(role = Role.Button) { elegir(p) }.padding(horizontal = Margen, vertical = 16.dp)) {
                    Text(p.titulo, style = MaterialTheme.typography.titleMedium)
                    Text(p.descripcion, Modifier.padding(top = 2.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                    Text(p.extension, Modifier.padding(top = 6.dp), style = MaterialTheme.typography.labelSmall, color = Paleta.Acento)
                }
            }
        }
    }
}
