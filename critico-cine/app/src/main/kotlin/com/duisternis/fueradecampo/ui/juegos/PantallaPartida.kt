package com.duisternis.fueradecampo.ui.juegos

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.Ejercicio
import com.duisternis.fueradecampo.dominio.Juegos
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.Partida
import com.duisternis.fueradecampo.dominio.Rango
import com.duisternis.fueradecampo.dominio.ResultadoPartida
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BotonIcono
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.Confirmacion
import com.duisternis.fueradecampo.ui.Efecto
import com.duisternis.fueradecampo.ui.EnlacesTerminos
import com.duisternis.fueradecampo.ui.LocalAjustes
import com.duisternis.fueradecampo.ui.LocalEfectos
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas
import kotlin.math.ceil
import kotlin.math.sin
import kotlinx.coroutines.delay

@Composable
fun PantallaPartida(vm: PartidaViewModel, datos: EstadoAprendizaje, contenedor: Contenedor, ir: Navegador) {
    val juegos by produceState<Juegos?>(null) { value = contenedor.juegos() }
    val partida = vm.partida
    val resultado = vm.resultado
    var salir by remember { mutableStateOf(false) }
    val enJuego = partida != null && resultado == null
    BackHandler(enJuego && (partida?.indice ?: 0) > 0) { salir = true }
    DisposableEffect(salir) { vm.pausada = salir; onDispose { } }
    LifecycleResumeEffect(vm) { vm.pausada = salir; onPauseOrDispose { vm.pausada = true } }
    if (salir) Confirmacion("¿Dejar la partida?", "Perderás los puntos de esta partida. El resto de tu progreso sigue intacto.", "Dejarla", { salir = false; ir.volver() }, { salir = false })

    Box(Modifier.fillMaxSize().background(Paleta.Fondo).navigationBarsPadding()) {
        val j = juegos
        when {
            resultado != null -> Resultado(resultado, vm, datos, ir)
            partida == null || j == null -> Unit
            else -> Column {
                Cabecera(vm, partida) { if (partida.indice > 0 || partida.respuesta != null) salir = true else ir.volver() }
                Tablero(vm, partida, datos, j, Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun Cabecera(vm: PartidaViewModel, p: Partida, cerrar: () -> Unit) {
    Row(Modifier.fillMaxWidth().statusBarsPadding().heightIn(min = 60.dp).padding(start = 4.dp, end = 20.dp), verticalAlignment = Alignment.CenterVertically) {
        BotonIcono(Iconos.Cerrar, "Dejar la partida", cerrar, color = Paleta.Secundario)
        val avance by animateFloatAsState(if (p.conReloj) vm.restante / Partida.SEGUNDOS else p.avance, label = "avance")
        val apuro = p.conReloj && vm.restante < 10
        Canvas(Modifier.weight(1f).padding(horizontal = 6.dp).height(12.dp).semantics { contentDescription = if (p.conReloj) "Tiempo restante" else "Reto ${(p.indice + 1).coerceAtMost(p.cola.size)} de ${p.cola.size}" }) {
            val r = CornerRadius(size.height / 2)
            drawRoundRect(Paleta.Borde, cornerRadius = r)
            if (avance > 0) {
                val w = maxOf(size.height, size.width * avance)
                drawRoundRect(if (apuro) Paleta.Fallo else Paleta.Acento, size = Size(w, size.height), cornerRadius = r)
                drawRoundRect(Color.White.copy(alpha = 0.25f), Offset(size.height / 2, size.height * 0.24f), Size((w - size.height).coerceAtLeast(0f), size.height * 0.2f), r)
            }
        }
        Spacer(Modifier.size(10.dp))
        if (p.conReloj) {
            Icon(Iconos.Reloj, null, Modifier.size(20.dp), tint = if (apuro) Paleta.Fallo else Paleta.Acento)
            Text("${ceil(vm.restante).toInt()}", Modifier.padding(start = 6.dp), style = MaterialTheme.typography.labelLarge, color = if (apuro) Paleta.Fallo else Paleta.Texto)
        } else Row(Modifier.clearAndSetSemantics { contentDescription = if (p.vidas == 1) "Queda 1 vida" else "Quedan ${p.vidas} vidas" }, verticalAlignment = Alignment.CenterVertically) {
            Icon(Iconos.Vida, null, Modifier.size(22.dp), tint = Paleta.Fallo)
            Text("${p.vidas}", Modifier.padding(start = 6.dp), style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
private fun Tablero(vm: PartidaViewModel, p: Partida, datos: EstadoAprendizaje, juegos: Juegos, modifier: Modifier) {
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    val reto = p.actual ?: return
    // En contrarreloj no hay panel: se ve la respuesta un instante y se sigue.
    if (p.conReloj) LaunchedEffect(p.indice, p.respuesta) { if (p.respuesta != null) { delay(if (p.respuesta == true) 380 else 1300); vm.continuar() } }
    Column(modifier) {
        AnimatedContent(
            p.indice, Modifier.weight(1f), label = "reto",
            transitionSpec = { (slideInHorizontally { it / 3 } + fadeIn()) togetherWith fadeOut() },
        ) { indice ->
            val actual = p.cola.getOrNull(indice) ?: reto
            val vigente = indice == p.indice
            Column {
                Row(Modifier.fillMaxWidth().padding(horizontal = Margen).padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    val aviso = when { p.esRepeticion && vigente -> "Otra toma"; p.combo >= 3 -> "${p.combo} seguidas"; else -> null }
                    if (aviso != null) Text(aviso, style = MaterialTheme.typography.labelMedium, color = Paleta.Acento)
                }
                key(indice) {
                    RetoDe(
                        Turno(actual, if (vigente) p.respuesta else true, p.conReloj) { acierto, errados, detalle ->
                            if (vm.responder(acierto, errados, detalle)) efectos?.lanzar(if (acierto) Efecto.ACIERTO else Efecto.FALLO, vista)
                        },
                        datos, juegos,
                    )
                }
            }
        }
        AnimatedVisibility(p.respuesta != null && !p.conReloj, enter = slideInVertically { it } + fadeIn(), exit = fadeOut()) {
            Correccion(p, vm.detalle ?: explicacion(reto, datos), vm::continuar)
        }
    }
}

private val Aciertos = listOf("¡Toma buena!", "Bien visto", "Buen ojo", "Eso es", "¡Se queda en el montaje!")
private val Fallos = listOf("No del todo", "Mira otra vez", "Casi")

@Composable
private fun Correccion(p: Partida, texto: String, seguir: () -> Unit) {
    val bien = p.respuesta == true
    val color = if (bien) Paleta.Acento else Paleta.Fallo
    val turno = remember { p.indice }
    Column(Modifier.fillMaxWidth().background(Paleta.Superficie)) {
        Box(Modifier.fillMaxWidth().height(3.dp).background(color))
        Row(Modifier.padding(start = 12.dp, end = Margen, top = 12.dp), verticalAlignment = Alignment.Top) {
            Lumi(if (bien) Humor.ALEGRE else Humor.TRISTE, Modifier.size(72.dp))
            Column(Modifier.weight(1f).padding(start = 10.dp).heightIn(max = 210.dp).verticalScroll(rememberScrollState()).semantics { liveRegion = LiveRegionMode.Polite }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(if (bien) Aciertos[turno % Aciertos.size] else Fallos[turno % Fallos.size], Modifier.weight(1f), style = MaterialTheme.typography.titleMedium, color = color)
                    if (p.ganados > 0) Text("+${p.ganados}", style = MaterialTheme.typography.labelLarge, color = Paleta.Acento)
                }
                Spacer(Modifier.height(4.dp))
                Text(texto, style = MaterialTheme.typography.bodyMedium)
            }
        }
        BotonPrincipal(if (p.sinVidas) "Ver resultado" else "Continuar", seguir, Modifier.fillMaxWidth().padding(horizontal = Margen).padding(top = 14.dp, bottom = 16.dp))
    }
}

private fun explicacion(r: Ejercicio, datos: EstadoAprendizaje): String {
    fun t(id: String) = datos.contenido.terminoPorId.getValue(id)
    return when (r) {
        is Ejercicio.VerLamina -> "${t(r.termino).nombre}. ${Laminas[r.termino]?.pie.orEmpty()}"
        is Ejercicio.ElegirLamina -> Laminas[r.termino]?.pie.orEmpty()
        is Ejercicio.Definicion -> "${t(r.termino).nombre}. ${t(r.termino).funcion}"
        is Ejercicio.Parejas -> ""
        is Ejercicio.Verdadero -> (if (r.afirmacion.verdadera) "Es verdadero. " else "Es falso. ") + r.afirmacion.explicacion
        is Ejercicio.Completar -> r.frase.explicacion
        is Ejercicio.Cazar -> r.fragmento.explicacion
        is Ejercicio.Montar -> r.escena.explicacion
        is Ejercicio.Cortar, is Ejercicio.Dirigir -> ""
    }
}

@Composable
private fun Resultado(r: ResultadoPartida, vm: PartidaViewModel, datos: EstadoAprendizaje, ir: Navegador) {
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    LaunchedEffect(r) { if (r.completada) efectos?.lanzar(Efecto.FINAL, vista) }
    BackHandler { ir.volver() }
    val antes = vm.antes
    val total = (antes?.puntos ?: 0) + r.puntos
    val hoy = (antes?.puntosHoy ?: 0) + r.puntos
    val meta = LocalAjustes.current.meta
    val rango = Rango.de(total)
    val subida = antes != null && rango != Rango.de(antes.puntos)
    val logros = if (antes == null) emptyList() else datos.logros.filter { it.conseguido && it.id !in antes.logros }
    Box {
        Column(Modifier.fillMaxSize().statusBarsPadding()) {
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Margen).padding(top = 28.dp, bottom = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Lumi(if (r.completada) Humor.ALEGRE else Humor.TRISTE, Modifier.size(148.dp))
                Spacer(Modifier.height(10.dp))
                Text(
                    when { !r.completada && r.modo == Modo.CONTRARRELOJ -> "Se acabó el tiempo"; !r.completada -> "Sin vidas"; r.estrellas == 3 -> "¡Toma perfecta!"; r.estrellas == 2 -> "Muy buena toma"; else -> "Partida terminada" },
                    Modifier.semantics { heading() }, style = MaterialTheme.typography.displaySmall, textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(14.dp))
                Estrellas(r.estrellas, 40)
                Spacer(Modifier.height(22.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Dato("${r.puntos}", "puntos", Modifier.weight(1f))
                    Dato("${r.aciertos}/${r.total}", "a la primera", Modifier.weight(1f))
                    Dato("${r.mejorCombo}", "seguidas", Modifier.weight(1f))
                }
                Spacer(Modifier.height(16.dp))
                Panel {
                    Row {
                        Text("Objetivo de hoy", Modifier.weight(1f), style = MaterialTheme.typography.labelLarge)
                        Text(if (hoy >= meta.puntos) "Cumplido" else "$hoy de ${meta.puntos}", style = MaterialTheme.typography.labelMedium, color = if (hoy >= meta.puntos) Paleta.Acento else Paleta.Secundario)
                    }
                    Spacer(Modifier.height(10.dp))
                    Barra((100 * hoy / meta.puntos).coerceAtMost(100))
                }
                if (subida) Novedad(Iconos.Copa, "Nuevo rango: ${rango.titulo}", rango.lema)
                logros.forEach { Novedad(Iconos.Estrella, "Logro: ${it.nombre}", it.detalle) }
                if (r.terminosMal.isNotEmpty()) {
                    Spacer(Modifier.height(28.dp))
                    TituloSeccion("Para volver a mirar")
                    Spacer(Modifier.height(4.dp))
                    Text("Volverán en el repaso de mañana. Si quieres, abre ahora su ficha.", Modifier.fillMaxWidth(), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                    Spacer(Modifier.height(8.dp))
                    Box(Modifier.fillMaxWidth()) { EnlacesTerminos(r.terminosMal.take(8).map { it to datos.contenido.terminoPorId.getValue(it).nombre }, datos::estado, ir::termino) }
                }
            }
            Column(Modifier.padding(horizontal = Margen).padding(top = 8.dp, bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                BotonPrincipal("Terminar", ir::volver, Modifier.fillMaxWidth())
                BotonSecundario(if (r.completada) "Otra partida" else "Volver a intentarlo", vm::otra, Modifier.fillMaxWidth())
            }
        }
        if (r.completada && LocalAjustes.current.movimiento) Confeti(Modifier.fillMaxSize())
    }
}

@Composable
private fun Dato(valor: String, nombre: String, modifier: Modifier) = Column(modifier.background(Paleta.Superficie, FormaBase).padding(vertical = 14.dp, horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
    Text(valor, style = MaterialTheme.typography.headlineMedium, color = Paleta.Acento)
    Text(nombre, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario, textAlign = TextAlign.Center)
}

@Composable
private fun Novedad(icono: androidx.compose.ui.graphics.vector.ImageVector, titulo: String, texto: String) {
    Spacer(Modifier.height(10.dp))
    Panel {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(icono, null, Modifier.size(30.dp), tint = Paleta.Acento)
            Column(Modifier.padding(start = 16.dp)) {
                Text(titulo, style = MaterialTheme.typography.titleMedium)
                Text(texto, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
            }
        }
    }
}

@Composable
fun Estrellas(cuantas: Int, lado: Int, modifier: Modifier = Modifier) = Row(modifier.clearAndSetSemantics { contentDescription = if (cuantas == 1) "1 estrella de 3" else "$cuantas estrellas de 3" }, horizontalArrangement = Arrangement.spacedBy((lado / 6).dp)) {
    for (i in 1..3) Icon(Iconos.Estrella, null, Modifier.size(lado.dp), tint = if (i <= cuantas) Paleta.Acento else Paleta.Borde)
}

/** Trocitos de celuloide que caen una sola vez. */
@Composable
private fun Confeti(modifier: Modifier) {
    var t by remember { mutableFloatStateOf(0f) }
    LaunchedEffect(Unit) { val inicio = withFrameNanos { it }; while (t < 3.6f) withFrameNanos { t = (it - inicio) / 1e9f } }
    if (t >= 3.6f) return
    Canvas(modifier) {
        val s = 7.dp.toPx()
        repeat(46) { i ->
            val cae = (t - (i % 9) * 0.09f).coerceAtLeast(0f)
            val x = size.width * ((i * 0.618034f) % 1f) + sin(t * 2.4f + i) * s * 2.4f
            val y = -s * 3 + size.height * (cae * (0.28f + 0.16f * ((i * 0.37f) % 1f)) + 0.05f * cae * cae)
            val c = when (i % 3) { 0 -> Paleta.Acento; 1 -> Color(0xFFF4F1E8); else -> Color(0xFF8A7126) }.copy(alpha = ((3.6f - t) / 0.8f).coerceIn(0f, 1f))
            rotate(t * 160 * (if (i % 2 == 0) 1 else -1) + i * 40f, Offset(x, y)) {
                drawRect(c, Offset(x - s, y - s * 0.7f), Size(s * 2, s * 1.4f))
                drawRect(Paleta.Fondo.copy(alpha = c.alpha), Offset(x - s * 0.55f, y - s * 0.38f), Size(s * 1.1f, s * 0.76f))
            }
        }
    }
}
