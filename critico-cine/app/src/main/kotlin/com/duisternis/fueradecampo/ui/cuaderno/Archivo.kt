package com.duisternis.fueradecampo.ui.cuaderno

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.dominio.Critica
import com.duisternis.fueradecampo.dominio.Exportador
import com.duisternis.fueradecampo.dominio.FormatoExportacion
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.FilaFiltros
import com.duisternis.fueradecampo.ui.FiltroChip
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.RellenoLista
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.Vacio
import com.duisternis.fueradecampo.ui.fechaHora
import com.duisternis.fueradecampo.ui.tema.Paleta
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun PantallaVersiones(id: Long, contenedor: Contenedor, ir: Navegador) {
    val versiones by remember(id) { contenedor.cuaderno.versiones(id) }.collectAsStateWithLifecycle(null)
    var abierta by rememberSaveable { mutableStateOf<Long?>(null) }
    val ambito = rememberCoroutineScope()
    Column {
        BarraSuperior("Historial de versiones", ir::volver)
        val lista = versiones ?: return@Column
        if (lista.isEmpty()) {
            Vacio("Todavía no hay versiones", "Guarda una antes de reescribir a fondo. También se crea una automáticamente cuando marcas la crítica como terminada.")
            return@Column
        }
        LazyColumn(contentPadding = RellenoLista) {
            items(lista, key = { it.id }) { v ->
                Column(Modifier.clickable(role = Role.Button, onClickLabel = "Ver contenido") { abierta = if (abierta == v.id) null else v.id }.padding(horizontal = Margen, vertical = 14.dp)) {
                    Text("Versión ${v.numero}", style = MaterialTheme.typography.titleMedium)
                    Text(v.motivo, style = MaterialTheme.typography.bodyMedium)
                    Text("${fechaHora(v.fecha)}, ${v.critica.palabras} palabras", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                    if (abierta == v.id) {
                        Spacer(Modifier.height(14.dp))
                        Panel {
                            v.critica.seccionesEscritas().forEach { (campo, texto) ->
                                Text(campo.titulo, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                                Text(texto, Modifier.padding(top = 4.dp, bottom = 16.dp), style = MaterialTheme.typography.bodyLarge)
                            }
                            BotonPrincipal("Restaurar esta versión", { ambito.launch { contenedor.cuaderno.restaurar(v, contenedor.ahora()); ir.volver() } }, Modifier.fillMaxWidth())
                            Text("El texto actual se archivará como versión nueva.", Modifier.padding(top = 8.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                        }
                    }
                }
                Separador(Modifier.padding(horizontal = Margen))
            }
        }
    }
}

@Composable
fun PantallaExportar(id: Long, contenedor: Contenedor, ir: Navegador) {
    val contexto = LocalContext.current
    val ambito = rememberCoroutineScope()
    val critica by produceState<Critica?>(null, id) { value = contenedor.cuaderno.obtener(id) }
    var formato by rememberSaveable { mutableStateOf(FormatoExportacion.TEXTO) }
    var aviso by remember { mutableStateOf<String?>(null) }
    val texto = remember(critica, formato) { critica?.let { Exportador.exportar(it, formato) }.orEmpty() }

    val guardar = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument(formato.mime)) { destino ->
        if (destino != null) ambito.launch {
            aviso = try {
                withContext(Dispatchers.IO) { (contexto.contentResolver.openOutputStream(destino, "wt") ?: throw IOException()).use { it.write(texto.toByteArray()) } }
                "Archivo guardado"
            } catch (e: IOException) {
                "No se ha podido escribir el archivo. Prueba con otra carpeta."
            }
        }
    }

    Column {
        BarraSuperior("Exportar", ir::volver)
        FilaFiltros { FormatoExportacion.entries.forEach { f -> FiltroChip(f.titulo, f == formato) { formato = f; aviso = null } } }
        Text(formato.descripcion, Modifier.padding(horizontal = Margen, vertical = 6.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Margen, vertical = 8.dp)) {
            Panel { SelectionContainer { Text(texto, style = MaterialTheme.typography.bodyMedium) } }
        }
        Column(Modifier.padding(horizontal = Margen, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            aviso?.let { Text(it, style = MaterialTheme.typography.labelMedium, color = Paleta.Acento) }
            BotonPrincipal("Compartir", { compartir(contexto, critica?.tituloVisible.orEmpty(), texto) }, Modifier.fillMaxWidth(), activo = critica != null)
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                BotonSecundario("Copiar", { copiar(contexto, texto); aviso = "Texto copiado" }, Modifier.weight(1f))
                BotonSecundario("Guardar archivo", {
                    try {
                        critica?.let { guardar.launch(Exportador.nombreArchivo(it, formato)) }
                    } catch (e: ActivityNotFoundException) {
                        aviso = "Este dispositivo no tiene gestor de archivos. Usa Compartir o Copiar."
                    }
                }, Modifier.weight(1f))
            }
        }
    }
}

private fun compartir(contexto: Context, titulo: String, texto: String) {
    val envio = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, titulo).putExtra(Intent.EXTRA_TEXT, texto)
    contexto.startActivity(Intent.createChooser(envio, "Compartir crítica"))
}

private fun copiar(contexto: Context, texto: String) {
    contexto.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Crítica", texto))
}
