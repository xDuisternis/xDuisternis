package com.duisternis.fueradecampo.ui.biblioteca

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.BuscadorBiblioteca
import com.duisternis.fueradecampo.dominio.Categoria
import com.duisternis.fueradecampo.dominio.EstadoDominio
import com.duisternis.fueradecampo.dominio.FiltroBiblioteca
import com.duisternis.fueradecampo.dominio.Nivel
import com.duisternis.fueradecampo.dominio.Termino
import com.duisternis.fueradecampo.ui.Apartado
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.CabeceraPestana
import com.duisternis.fueradecampo.ui.CampoBusqueda
import com.duisternis.fueradecampo.ui.EnlacesTerminos
import com.duisternis.fueradecampo.ui.FilaFiltros
import com.duisternis.fueradecampo.ui.FiltroChip
import com.duisternis.fueradecampo.ui.GlifoCategoria
import com.duisternis.fueradecampo.ui.LaminaComentada
import com.duisternis.fueradecampo.ui.MarcaDominio
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Miniatura
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.RellenoLista
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.Vacio
import com.duisternis.fueradecampo.ui.fecha
import com.duisternis.fueradecampo.ui.plural
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas
import kotlinx.coroutines.launch

private val GuardadorFiltro = listSaver<FiltroBiblioteca, List<String>>(
    save = { f -> listOf(listOf(f.consulta), f.categorias.map { it.name }, f.niveles.map { it.name }, f.estados.map { it.name }) },
    restore = { (c, cat, niv, est) ->
        FiltroBiblioteca(c.first(), cat.map(Categoria::valueOf).toSet(), niv.map(Nivel::valueOf).toSet(), est.map(EstadoDominio::valueOf).toSet())
    },
)

internal fun <T> Set<T>.alternar(valor: T): Set<T> = if (valor in this) this - valor else this + valor

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun PantallaBiblioteca(datos: EstadoAprendizaje, ir: Navegador) {
    var filtro by rememberSaveable(stateSaver = GuardadorFiltro) { mutableStateOf(FiltroBiblioteca()) }
    val buscador = remember(datos.contenido) { BuscadorBiblioteca(datos.contenido.terminos) }
    val resultado = remember(filtro, datos.fichas) { buscador.buscar(filtro, datos::estado) }
    val lista = rememberLazyListState()
    // Al cambiar el filtro se vuelve arriba; al regresar de una ficha se conserva la posición.
    var ultimo by rememberSaveable { mutableStateOf(filtro.hashCode()) }
    LaunchedEffect(filtro) { if (ultimo != filtro.hashCode()) { ultimo = filtro.hashCode(); lista.scrollToItem(0) } }

    Column {
        CabeceraPestana("Biblioteca")
        CampoBusqueda(filtro.consulta, { filtro = filtro.copy(consulta = it) }, "Buscar término, película o idea")
        Spacer(Modifier.height(4.dp))
        FilaFiltros { Categoria.entries.forEach { c -> FiltroChip(c.breve, c in filtro.categorias) { filtro = filtro.copy(categorias = filtro.categorias.alternar(c)) } } }
        FilaFiltros {
            EstadoDominio.entries.forEach { e -> FiltroChip(e.titulo, e in filtro.estados) { filtro = filtro.copy(estados = filtro.estados.alternar(e)) } }
            Nivel.entries.forEach { n -> FiltroChip("Nivel ${n.numero}", n in filtro.niveles) { filtro = filtro.copy(niveles = filtro.niveles.alternar(n)) } }
        }
        Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).padding(horizontal = Margen), verticalAlignment = Alignment.CenterVertically) {
            Text(plural(resultado.size, "término", "términos"), Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            if (filtro.activos > 0) TextButton({ filtro = FiltroBiblioteca(filtro.consulta) }) { Text("Quitar filtros", style = MaterialTheme.typography.labelMedium) }
        }
        Separador()
        if (resultado.isEmpty()) {
            Vacio("Sin resultados", "Ningún término cumple a la vez la búsqueda y los filtros activos.") {
                BotonSecundario("Empezar de nuevo", { filtro = FiltroBiblioteca() })
            }
            return@Column
        }
        LazyColumn(state = lista, contentPadding = RellenoLista) {
            if (filtro.consulta.isBlank()) {
                resultado.groupBy { it.categoria }.forEach { (categoria, terminos) ->
                    stickyHeader(key = categoria.name, contentType = "categoria") { CabeceraCategoria(categoria, terminos.size) }
                    items(terminos, key = { it.id }, contentType = { "termino" }) { FilaTermino(it, datos.estado(it.id), ir) }
                }
            } else {
                items(resultado, key = { it.id }, contentType = { "termino" }) { FilaTermino(it, datos.estado(it.id), ir) }
            }
        }
    }
}

@Composable
private fun CabeceraCategoria(categoria: Categoria, cantidad: Int) {
    Row(
        Modifier.fillMaxWidth().background(Paleta.Fondo).padding(horizontal = Margen, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        GlifoCategoria(categoria)
        Text(categoria.titulo, Modifier.weight(1f), style = MaterialTheme.typography.headlineSmall)
        Text("$cantidad", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
    }
}

@Composable
private fun FilaTermino(t: Termino, estado: EstadoDominio, ir: Navegador) {
    Column(Modifier.clickable(role = Role.Button) { ir.termino(t.id) }) {
        Row(Modifier.fillMaxWidth().padding(horizontal = Margen, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
            Laminas[t.id]?.let { Miniatura(it, Modifier.padding(end = 14.dp).size(92.dp, 52.dp).clip(FormaBase)) }
            Column(Modifier.weight(1f).padding(end = 16.dp)) {
                Text(t.nombre, style = MaterialTheme.typography.titleMedium)
                Text(t.pelicula, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario, maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
            }
            MarcaDominio(estado)
        }
        Separador(Modifier.padding(horizontal = Margen))
    }
}

@Composable
fun PantallaTermino(id: String, datos: EstadoAprendizaje, contenedor: Contenedor, ir: Navegador) {
    val t = datos.contenido.terminoPorId.getValue(id)
    LaunchedEffect(id) { contenedor.progreso.registrarVista(id, contenedor.hoy.value) }
    val ficha = datos.fichas[id]
    val estado = datos.estado(id)

    Column {
        BarraSuperior(t.categoria.titulo, ir::volver)
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = Margen).padding(top = 8.dp, bottom = 40.dp)) {
            Text(t.nombre, style = MaterialTheme.typography.displaySmall)
            Spacer(Modifier.height(4.dp))
            Text(t.ingles, style = MaterialTheme.typography.bodyLarge.copy(fontStyle = FontStyle.Italic), color = Paleta.Secundario)
            Spacer(Modifier.height(14.dp))
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MarcaDominio(estado)
                Text(
                    estado.titulo + (ficha?.let { if (it.vence <= datos.hoy) ". Toca repasarlo hoy" else ". Próximo repaso: ${fecha(it.vence, "d 'de' MMMM")}" } ?: ""),
                    style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario,
                )
            }
            Spacer(Modifier.height(20.dp))
            Laminas[id]?.let { LaminaComentada(it) }
            Spacer(Modifier.height(28.dp))
            Column(verticalArrangement = Arrangement.spacedBy(26.dp)) {
                Apartado("Definición técnica", t.definicion)
                Apartado("Función expresiva y narrativa", t.funcion)
                Column {
                    Text("Ejemplo", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                    Spacer(Modifier.height(6.dp))
                    Text(t.pelicula, style = MaterialTheme.typography.titleMedium, color = Paleta.Acento)
                    Spacer(Modifier.height(4.dp))
                    Text(t.ejemplo, style = MaterialTheme.typography.bodyLarge)
                }
                Apartado("Error habitual al comentarlo", t.error)
            }
            Spacer(Modifier.height(30.dp))
            TituloSeccion("Términos relacionados")
            Spacer(Modifier.height(8.dp))
            EnlacesTerminos(t.relacionados.map { it to datos.contenido.terminoPorId.getValue(it).nombre }, datos::estado, ir::termino)
            Spacer(Modifier.height(28.dp))
            val casos = datos.contenido.casosDeTermino(id)
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (casos.isNotEmpty()) {
                    BotonPrincipal("Practicar en ${plural(casos.size, "caso", "casos")}", { ir.practica(casos.map { it.id }) }, Modifier.fillMaxWidth())
                }
                val hoy = datos.hoy
                if (estado == EstadoDominio.DOMINADO) {
                    BotonSecundario("Volver a practicarlo", { contenedor.ambito.launch { contenedor.progreso.volverAPracticar(id, hoy) } }, Modifier.fillMaxWidth())
                } else {
                    BotonSecundario("Ya lo domino", { contenedor.ambito.launch { contenedor.progreso.marcarDominado(id, hoy) } }, Modifier.fillMaxWidth())
                }
            }
        }
    }
}
