package com.duisternis.fueradecampo.ui

import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.createSavedStateHandle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.ui.biblioteca.PantallaBiblioteca
import com.duisternis.fueradecampo.ui.biblioteca.PantallaTermino
import com.duisternis.fueradecampo.ui.cuaderno.EditorViewModel
import com.duisternis.fueradecampo.ui.cuaderno.PantallaCuaderno
import com.duisternis.fueradecampo.ui.cuaderno.PantallaEditor
import com.duisternis.fueradecampo.ui.cuaderno.PantallaExportar
import com.duisternis.fueradecampo.ui.cuaderno.PantallaVersiones
import com.duisternis.fueradecampo.ui.inicio.PantallaInicio
import com.duisternis.fueradecampo.ui.inicio.PantallaModulo
import com.duisternis.fueradecampo.ui.inicio.PantallaRepaso
import com.duisternis.fueradecampo.ui.inicio.PantallaTrayectoria
import com.duisternis.fueradecampo.ui.inicio.RepasoViewModel
import com.duisternis.fueradecampo.ui.juegos.PantallaPartida
import com.duisternis.fueradecampo.ui.juegos.PartidaViewModel
import com.duisternis.fueradecampo.ui.laboratorio.DiagnosticoViewModel
import com.duisternis.fueradecampo.ui.laboratorio.PantallaDiagnostico
import com.duisternis.fueradecampo.ui.laboratorio.PantallaLaboratorio
import com.duisternis.fueradecampo.ui.laboratorio.PantallaPractica
import com.duisternis.fueradecampo.ui.laboratorio.PracticaViewModel
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta

private enum class Pestana(val ruta: String, val titulo: String, val icono: ImageVector) {
    INICIO("inicio", "Inicio", Iconos.Inicio),
    BIBLIOTECA("biblioteca", "Biblioteca", Iconos.Biblioteca),
    LABORATORIO("laboratorio", "Laboratorio", Iconos.Laboratorio),
    CUADERNO("cuaderno", "Cuaderno", Iconos.Cuaderno),
}

/** Destinos de la app. Las pantallas reciben este objeto y no conocen las rutas. */
class Navegador(private val nav: NavHostController) {
    fun volver() { nav.popBackStack() }
    fun modulo(id: String) = nav.navigate("modulo/$id")
    fun repaso(debiles: Boolean = false) = nav.navigate("repaso?debiles=$debiles")
    fun termino(id: String) = nav.navigate("termino/$id")
    fun practica(ids: List<String>) = nav.navigate("practica/${ids.joinToString(",")}")
    fun diagnostico(criticaId: Long = 0) = nav.navigate("diagnostico?critica=$criticaId")
    fun critica(id: Long) = nav.navigate("critica/$id")
    fun nuevaCritica(plantilla: Plantilla) = nav.navigate("critica/0?plantilla=${plantilla.name}")
    fun versiones(id: Long) = nav.navigate("versiones/$id")
    fun exportar(id: Long) = nav.navigate("exportar/$id")
    fun partida(modo: Modo, moduloId: String? = null) = nav.navigate("partida/${modo.name}?modulo=${moduloId.orEmpty()}") { launchSingleTop = true }
    fun trayectoria() = nav.navigate("trayectoria") { launchSingleTop = true }
    fun biblioteca() = pestana(Pestana.BIBLIOTECA.ruta)
    fun cuaderno() = pestana(Pestana.CUADERNO.ruta)

    fun pestana(ruta: String) = nav.navigate(ruta) {
        popUpTo(nav.graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }

    fun raiz(ruta: String) { nav.popBackStack(ruta, inclusive = false) }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AppFueraDeCampo(contenedor: Contenedor) {
    val nav = rememberNavController()
    val navegador = remember(nav) { Navegador(nav) }
    // Se pasa el State, no su valor: si el grafo capturase los datos, se reconstruiría con cada progreso.
    val estado = contenedor.aprendizaje.collectAsStateWithLifecycle()
    val cargado by remember { derivedStateOf { estado.value != null } }
    var actual by rememberSaveable { mutableStateOf(Pestana.INICIO) }
    val entrada by nav.currentBackStackEntryAsState()
    LaunchedEffect(entrada) { Pestana.entries.firstOrNull { it.ruta == entrada?.destination?.route }?.let { actual = it } }

    val ajustes by contenedor.preferencias.ajustes.collectAsStateWithLifecycle()
    CompositionLocalProvider(LocalAjustes provides ajustes, LocalEfectos provides contenedor.efectos) { Column(Modifier.fillMaxSize().background(Paleta.Fondo)) {
        Box(Modifier.weight(1f).fillMaxWidth().imePadding()) {
            if (!cargado) {
                Cargando()
            } else {
                NavHost(nav, Pestana.INICIO.ruta, enterTransition = { fadeIn() }, exitTransition = { fadeOut() }) {
                    composable(Pestana.INICIO.ruta) { PantallaInicio(estado.value!!, navegador) }
                    composable("modulo/{id}") { PantallaModulo(it.arguments?.getString("id").orEmpty(), estado.value!!, contenedor, navegador) }
                    composable("repaso?debiles={debiles}", listOf(navArgument("debiles") { type = NavType.BoolType; defaultValue = false })) {
                        PantallaRepaso(viewModel { RepasoViewModel(contenedor, createSavedStateHandle()) }, navegador)
                    }
                    composable("partida/{modo}?modulo={modulo}", listOf(navArgument("modulo") { defaultValue = "" })) {
                        PantallaPartida(viewModel { PartidaViewModel(contenedor, createSavedStateHandle()) }, estado.value!!, contenedor, navegador)
                    }
                    composable("trayectoria") { PantallaTrayectoria(estado.value!!, contenedor, navegador) }
                    composable(Pestana.BIBLIOTECA.ruta) { PantallaBiblioteca(estado.value!!, navegador) }
                    composable("termino/{id}") { PantallaTermino(it.arguments?.getString("id").orEmpty(), estado.value!!, contenedor, navegador) }
                    composable(Pestana.LABORATORIO.ruta) { PantallaLaboratorio(estado.value!!, navegador) }
                    composable("practica/{ids}") { PantallaPractica(viewModel { PracticaViewModel(contenedor, createSavedStateHandle()) }, estado.value!!, navegador) }
                    composable("diagnostico?critica={critica}", listOf(navArgument("critica") { type = NavType.LongType; defaultValue = 0L })) {
                        PantallaDiagnostico(viewModel { DiagnosticoViewModel(contenedor, createSavedStateHandle()) }, estado.value!!, navegador)
                    }
                    composable(Pestana.CUADERNO.ruta) { PantallaCuaderno(contenedor, navegador) }
                    composable(
                        "critica/{id}?plantilla={plantilla}",
                        listOf(navArgument("id") { type = NavType.LongType }, navArgument("plantilla") { defaultValue = Plantilla.RESENA.name }),
                    ) { PantallaEditor(viewModel { EditorViewModel(contenedor, createSavedStateHandle()) }, navegador) }
                    composable("versiones/{id}", listOf(navArgument("id") { type = NavType.LongType })) {
                        PantallaVersiones(it.arguments?.getLong("id") ?: 0, contenedor, navegador)
                    }
                    composable("exportar/{id}", listOf(navArgument("id") { type = NavType.LongType })) {
                        PantallaExportar(it.arguments?.getLong("id") ?: 0, contenedor, navegador)
                    }
                }
            }
        }
        // Con el teclado abierto la barra cedería al texto la mitad del espacio útil: se retira hasta que se cierra.
        // Durante una partida, un toque perdido en la barra costaría los puntos: también se retira.
        val jugando = entrada?.destination?.route?.startsWith("partida/") == true
        if (!WindowInsets.isImeVisible && !jugando) BarraInferior(actual) { if (it == actual) navegador.raiz(it.ruta) else navegador.pestana(it.ruta) }
    } }
}

@Composable
private fun BarraInferior(actual: Pestana, elegir: (Pestana) -> Unit) {
    // Cuatro columnas fijas: por encima de esta escala, «Laboratorio» no cabe en un móvil estrecho y se cortaría.
    val densidad = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(densidad.density, densidad.fontScale.coerceAtMost(1.15f))) {
        Pestanas(actual, elegir)
    }
}

@Composable
private fun Pestanas(actual: Pestana, elegir: (Pestana) -> Unit) {
    Column(Modifier.background(Paleta.Fondo)) {
        Separador()
        Row(Modifier.fillMaxWidth().navigationBarsPadding().height(62.dp).selectableGroup()) {
            Pestana.entries.forEach { p ->
                val color = if (p == actual) Paleta.Acento else Paleta.Secundario
                Column(
                    Modifier.weight(1f).fillMaxSize().selectable(p == actual, role = Role.Tab) { elegir(p) },
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(3.dp, Alignment.CenterVertically),
                ) {
                    Icon(p.icono, null, Modifier.size(23.dp), tint = color)
                    Text(p.titulo, style = MaterialTheme.typography.labelSmall, color = color, maxLines = 1)
                }
            }
        }
    }
}
