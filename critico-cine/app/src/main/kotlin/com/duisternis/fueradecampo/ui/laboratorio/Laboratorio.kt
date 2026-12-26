package com.duisternis.fueradecampo.ui.laboratorio

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.Area
import com.duisternis.fueradecampo.dominio.Caso
import com.duisternis.fueradecampo.dominio.TipoCaso
import com.duisternis.fueradecampo.dominio.elegirSerie
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.CabeceraPestana
import com.duisternis.fueradecampo.ui.FilaFiltros
import com.duisternis.fueradecampo.ui.FiltroChip
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.RellenoLista
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.Vacio
import com.duisternis.fueradecampo.ui.biblioteca.alternar
import com.duisternis.fueradecampo.ui.juegos.SeccionJuegos
import com.duisternis.fueradecampo.ui.plural
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta

private enum class Resultado(val titulo: String) { PENDIENTE("Sin resolver"), FALLADO("Por revisar"), ACERTADO("Acertados") }

private const val CASOS_SERIE = 5

@Composable
fun PantallaLaboratorio(datos: EstadoAprendizaje, ir: Navegador) {
    var tipos by rememberSaveable { mutableStateOf(emptySet<TipoCaso>()) }
    var areas by rememberSaveable { mutableStateOf(emptySet<Area>()) }
    var resultados by rememberSaveable { mutableStateOf(emptySet<Resultado>()) }

    fun resultado(c: Caso) = when (datos.intentos[c.id]?.lastOrNull()?.acierto) {
        null -> Resultado.PENDIENTE
        true -> Resultado.ACERTADO
        false -> Resultado.FALLADO
    }
    val casos = datos.contenido.casos.filter {
        (tipos.isEmpty() || it.tipo in tipos) && (areas.isEmpty() || it.area in areas) && (resultados.isEmpty() || resultado(it) in resultados)
    }

    LazyColumn(contentPadding = RellenoLista) {
        item { CabeceraPestana("Laboratorio") }
        item { SeccionJuegos(datos, ir) }
        item { TituloSeccion("Casos prácticos", Modifier.padding(start = Margen, end = Margen, top = 34.dp, bottom = 14.dp)) }
        item {
            Panel(Modifier.padding(horizontal = Margen)) {
                Text("Serie de práctica", style = MaterialTheme.typography.headlineSmall)
                Spacer(Modifier.height(4.dp))
                Text("Cinco casos mezclados. Da prioridad a lo que has fallado y a lo que aún no has visto.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                Spacer(Modifier.height(16.dp))
                BotonPrincipal("Empezar serie", {
                    ir.practica(elegirSerie(datos.contenido.casos, datos.intentos, datos.debiles.map { it.terminoId }.toSet(), emptySet(), datos.hoy, CASOS_SERIE).map { it.id })
                }, Modifier.fillMaxWidth())
            }
        }
        item {
            Row(
                Modifier.padding(top = 12.dp).fillMaxWidth().clickable(role = Role.Button) { ir.diagnostico() }.padding(horizontal = Margen, vertical = 18.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Iconos.Diagnostico, null, Modifier.size(24.dp), tint = Paleta.Acento)
                Column(Modifier.weight(1f).padding(horizontal = 16.dp)) {
                    Text("Diagnóstico de borrador", style = MaterialTheme.typography.titleMedium)
                    Text("Pega un párrafo tuyo y recibe una rúbrica con correcciones.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                }
                Icon(Iconos.Avanzar, null, Modifier.size(20.dp), tint = Paleta.Secundario)
            }
        }
        item {
            val acertados = datos.contenido.casos.count { resultado(it) == Resultado.ACERTADO }
            TituloSeccion("Todos los casos", Modifier.padding(start = Margen, end = Margen, top = 20.dp, bottom = 8.dp), "$acertados de ${datos.contenido.casos.size} acertados")
            FilaFiltros { TipoCaso.entries.forEach { t -> FiltroChip(t.titulo, t in tipos) { tipos = tipos.alternar(t) } } }
            FilaFiltros { Area.entries.forEach { a -> FiltroChip(a.titulo, a in areas) { areas = areas.alternar(a) } } }
            FilaFiltros { Resultado.entries.forEach { r -> FiltroChip(r.titulo, r in resultados) { resultados = resultados.alternar(r) } } }
            Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).padding(horizontal = Margen), verticalAlignment = Alignment.CenterVertically) {
                Text(plural(casos.size, "caso", "casos"), Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                if (tipos.isNotEmpty() || areas.isNotEmpty() || resultados.isNotEmpty()) {
                    TextButton({ tipos = emptySet(); areas = emptySet(); resultados = emptySet() }) { Text("Quitar filtros", style = MaterialTheme.typography.labelMedium) }
                }
            }
            Separador()
        }
        if (casos.isEmpty()) item { Vacio("Ningún caso coincide", "Quita algún filtro para ampliar la lista.") }
        items(casos, key = { it.id }) { c ->
            Column(Modifier.clickable(role = Role.Button) { ir.practica(listOf(c.id)) }) {
                Row(Modifier.fillMaxWidth().heightIn(min = 64.dp).padding(horizontal = Margen, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f).padding(end = 12.dp)) {
                        Text(c.titulo, style = MaterialTheme.typography.titleMedium)
                        Text("${c.tipo.titulo}, ${c.area.titulo.lowercase()}, nivel ${c.nivel.numero}", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                    }
                    when (resultado(c)) {
                        Resultado.ACERTADO -> Icon(Iconos.Hecho, "Acertado", Modifier.size(20.dp), tint = Paleta.Acento)
                        Resultado.FALLADO -> Text("Revisar", style = MaterialTheme.typography.labelMedium, color = Paleta.Texto)
                        Resultado.PENDIENTE -> Unit
                    }
                }
                Separador(Modifier.padding(horizontal = Margen))
            }
        }
    }
}
