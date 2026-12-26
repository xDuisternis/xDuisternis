package com.duisternis.fueradecampo.ui.juegos

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.Ejercicio
import com.duisternis.fueradecampo.dominio.Juegos
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.Efecto
import com.duisternis.fueradecampo.ui.LocalEfectos
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.VistaLamina
import com.duisternis.fueradecampo.ui.inicio.ocultarNombre
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas
import kotlinx.coroutines.delay

/** Armazón común de un reto: consigna arriba, contenido que se desplaza y, si hace falta, el botón de comprobar abajo. */
@Composable
internal fun Marco(turno: Turno, consigna: String, activo: Boolean = false, boton: String? = "Comprobar", alComprobar: () -> Unit = {}, contenido: @Composable ColumnScope.() -> Unit) {
    Column {
        Column(Modifier.weight(1f, fill = true).verticalScroll(rememberScrollState()).padding(horizontal = Margen).padding(top = 18.dp, bottom = 20.dp)) {
            Text(consigna, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
            Spacer(Modifier.height(18.dp))
            contenido()
        }
        if (turno.resuelto == null && boton != null) {
            BotonPrincipal(boton, alComprobar, Modifier.fillMaxWidth().padding(horizontal = Margen).padding(top = 8.dp, bottom = 16.dp), activo)
        }
    }
}

/** Fondo y borde de una respuesta según lo que ha pasado con ella. */
internal enum class Marca(val borde: Color, val fondo: Color) {
    NADA(Paleta.Borde, Paleta.Superficie),
    ELEGIDA(Paleta.Acento, Paleta.Acento.copy(alpha = 0.1f)),
    BIEN(Paleta.Acento, Paleta.Acento.copy(alpha = 0.18f)),
    MAL(Paleta.Fallo, Paleta.Fallo.copy(alpha = 0.14f)),
}

internal fun Modifier.ficha(m: Marca): Modifier = clip(FormaBase).background(Paleta.Superficie).background(m.fondo).border(if (m == Marca.NADA) 1.dp else 1.6.dp, m.borde, FormaBase)

private fun marca(opcion: String, elegida: String?, correcta: String, resuelto: Boolean) = when {
    !resuelto -> if (opcion == elegida) Marca.ELEGIDA else Marca.NADA
    opcion == correcta -> Marca.BIEN
    opcion == elegida -> Marca.MAL
    else -> Marca.NADA
}

@Composable
internal fun RetoDe(turno: Turno, datos: EstadoAprendizaje, juegos: Juegos) {
    fun nombre(id: String) = datos.contenido.terminoPorId.getValue(id).nombre
    when (val r = turno.reto) {
        is Ejercicio.VerLamina -> Elegir(turno, "¿Qué estás viendo?", r.termino, r.opciones, ::nombre) {
            val lamina = Laminas[r.termino]!!
            // Resuelto el reto, la lámina se muestra completa, con sus rótulos y sus planos de contraste.
            if (turno.resuelto == null) VistaLamina(lamina.pregunta, Modifier.fillMaxWidth(), rotulos = false, descripcion = "Lámina del reto") else VistaLamina(lamina, Modifier.fillMaxWidth())
        }
        is Ejercicio.Definicion -> Elegir(turno, "¿Qué término es?", r.termino, r.opciones, ::nombre) {
            val t = datos.contenido.terminoPorId.getValue(r.termino)
            Text(if (turno.rapido) juegos.pistas.getValue(r.termino) else ocultarNombre(t, t.definicion), style = MaterialTheme.typography.bodyLarge)
        }
        is Ejercicio.ElegirLamina -> ElegirLamina(turno, r, nombre(r.termino))
        is Ejercicio.Verdadero -> Verdadero(turno, r)
        is Ejercicio.Parejas -> Parejas(turno, r, ::nombre) { juegos.pistas.getValue(it) }
        is Ejercicio.Completar -> Completar(turno, r)
        is Ejercicio.Cazar -> Cazar(turno, r)
        is Ejercicio.Montar -> Montar(turno, r)
        is Ejercicio.Cortar -> Cortar(turno, r)
        is Ejercicio.Dirigir -> Dirigir(turno, r)
    }
}

@Composable
private fun Elegir(turno: Turno, consigna: String, correcta: String, opciones: List<String>, nombre: (String) -> String, muestra: @Composable () -> Unit) {
    var elegida by remember(turno.reto) { mutableStateOf<String?>(null) }
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    Marco(turno, consigna, elegida != null, if (turno.rapido) null else "Comprobar", { turno.responder(elegida == correcta, null, null) }) {
        muestra()
        Spacer(Modifier.height(18.dp))
        Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            opciones.forEach { o ->
                val m = marca(o, elegida, correcta, turno.resuelto != null)
                Row(
                    Modifier.fillMaxWidth().ficha(m).selectable(o == elegida, enabled = turno.resuelto == null, role = Role.RadioButton) {
                        elegida = o
                        if (turno.rapido) turno.responder(o == correcta, null, null) else efectos?.lanzar(Efecto.TOQUE, vista)
                    }.heightIn(min = 52.dp).padding(horizontal = 16.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(nombre(o), Modifier.weight(1f), style = MaterialTheme.typography.labelLarge)
                    Senal(m)
                }
            }
        }
    }
}

@Composable
private fun Senal(m: Marca) = when (m) {
    Marca.BIEN -> Icon(Iconos.Hecho, "Correcta", Modifier.size(20.dp), tint = Paleta.Acento)
    Marca.MAL -> Icon(Iconos.Cerrar, "Incorrecta", Modifier.size(20.dp), tint = Paleta.Fallo)
    else -> Unit
}

@Composable
private fun ElegirLamina(turno: Turno, r: Ejercicio.ElegirLamina, nombre: String) {
    var elegida by remember(r) { mutableStateOf<String?>(null) }
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    Marco(turno, "¿Qué lámina corresponde a «$nombre»?", elegida != null, alComprobar = { turno.responder(elegida == r.termino, null, null) }) {
        Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            r.opciones.chunked(2).forEachIndexed { fila, par ->
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    par.forEachIndexed { i, o ->
                        val m = marca(o, elegida, r.termino, turno.resuelto != null)
                        Box(
                            Modifier.weight(1f).ficha(m).selectable(o == elegida, enabled = turno.resuelto == null, role = Role.RadioButton) { elegida = o; efectos?.lanzar(Efecto.TOQUE, vista) }
                                .semantics { contentDescription = "Lámina ${fila * 2 + i + 1}" }.padding(5.dp),
                        ) {
                            VistaLamina(Laminas[o]!!.pregunta, Modifier.fillMaxWidth(), rotulos = false, ancho = 420, interactiva = false, descripcion = "")
                            Box(Modifier.align(Alignment.TopEnd).padding(6.dp).clip(FormaBase).background(Paleta.Fondo.copy(alpha = 0.75f))) { Senal(m) }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun Verdadero(turno: Turno, r: Ejercicio.Verdadero) {
    var dicho by remember(r) { mutableStateOf<Boolean?>(null) }
    Marco(turno, "¿Verdadero o falso?", boton = null) {
        Text(r.afirmacion.texto, Modifier.padding(vertical = 22.dp), style = MaterialTheme.typography.headlineMedium)
        Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            for (valor in listOf(true, false)) {
                val m = when { turno.resuelto == null -> Marca.NADA; valor == r.afirmacion.verdadera -> Marca.BIEN; valor == dicho -> Marca.MAL; else -> Marca.NADA }
                Box(
                    Modifier.weight(1f).fillMaxHeight().ficha(m).clickable(enabled = turno.resuelto == null, role = Role.Button) { dicho = valor; turno.responder(valor == r.afirmacion.verdadera, null, null) }.heightIn(min = 72.dp).padding(12.dp),
                    Alignment.Center,
                ) { Text(if (valor) "Verdadero" else "Falso", style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center) }
            }
        }
    }
}

@Composable
private fun Parejas(turno: Turno, r: Ejercicio.Parejas, nombre: (String) -> String, pista: (String) -> String) {
    var izquierda by remember(r) { mutableStateOf<String?>(null) }
    var derecha by remember(r) { mutableStateOf<String?>(null) }
    val hechas = remember(r) { mutableStateListOf<String>() }
    val errados = remember(r) { mutableStateMapOf<String, Int>() }
    var fallo by remember(r) { mutableStateOf<Pair<String, String>?>(null) }
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    LaunchedEffect(fallo) { if (fallo != null) { delay(650); fallo = null; izquierda = null; derecha = null } }

    fun probar() {
        val i = izquierda ?: return
        val d = derecha ?: return
        if (i == d) {
            hechas += i; izquierda = null; derecha = null
            if (hechas.size == r.izquierda.size) {
                // Un despiste no estropea el reto, pero el concepto confundido vuelve al repaso.
                val n = errados.values.sum()
                turno.responder(n <= 1, errados.keys.toSet(), if (n == 0) "Cuatro de cuatro, sin dudar." else "Has confundido ${errados.keys.joinToString(" y ") { nombre(it).lowercase() }}. Vuelve a leer su ficha con calma.")
            } else efectos?.lanzar(Efecto.TOQUE, vista)
        } else { errados[i] = (errados[i] ?: 0) + 1; fallo = i to d; efectos?.lanzar(Efecto.FALLO, vista) }
    }

    @Composable
    fun Pieza(id: String, texto: String, esNombre: Boolean, modifier: Modifier) {
        val elegida = if (esNombre) izquierda == id else derecha == id
        val m = when { id in hechas -> Marca.BIEN; fallo != null && (if (esNombre) fallo?.first else fallo?.second) == id -> Marca.MAL; elegida -> Marca.ELEGIDA; else -> Marca.NADA }
        Box(
            modifier.fillMaxHeight().ficha(m).selectable(elegida, enabled = id !in hechas && fallo == null && turno.resuelto == null, role = Role.RadioButton) {
                if (esNombre) izquierda = id else derecha = id
                if (izquierda != null && derecha != null) probar() else efectos?.lanzar(Efecto.TOQUE, vista)
            }.heightIn(min = 72.dp).padding(horizontal = 12.dp, vertical = 10.dp),
            Alignment.CenterStart,
        ) { Text(texto, style = if (esNombre) MaterialTheme.typography.labelLarge else MaterialTheme.typography.labelMedium, color = if (id in hechas) Paleta.Secundario else Paleta.Texto) }
    }
    Marco(turno, "Empareja cada término con su idea", boton = null) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            r.izquierda.zip(r.derecha).forEach { (i, d) ->
                Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Pieza(i, nombre(i), true, Modifier.weight(0.44f))
                    Pieza(d, pista(d), false, Modifier.weight(0.56f))
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Completar(turno: Turno, r: Ejercicio.Completar) {
    val puestas = remember(r) { mutableStateListOf<String>() }
    val huecos = r.frase.respuestas.size
    val resuelto = turno.resuelto != null
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    Marco(turno, "Completa la crítica", puestas.size == huecos, alComprobar = { turno.responder(puestas.toList() == r.frase.respuestas, null, if (puestas.toList() == r.frase.respuestas) null else "Era: ${r.frase.respuestas.joinToString(", ")}. ${r.frase.explicacion}") }) {
        val texto = buildAnnotatedString {
            r.frase.trozos.forEachIndexed { i, trozo ->
                append(trozo)
                if (i < huecos) {
                    val p = puestas.getOrNull(i)
                    val c = if (resuelto && p != r.frase.respuestas[i]) Paleta.Fallo else Paleta.Acento
                    withStyle(SpanStyle(color = if (p == null) Paleta.Secundario else c, fontWeight = FontWeight(600), textDecoration = TextDecoration.Underline)) { append(p ?: "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0") }
                }
            }
        }
        Text(texto, Modifier.fillMaxWidth().ficha(Marca.NADA).padding(18.dp), style = MaterialTheme.typography.bodyLarge)
        Spacer(Modifier.height(22.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            r.fichas.forEach { f ->
                val puesta = f in puestas
                Box(
                    Modifier.ficha(if (puesta) Marca.ELEGIDA else Marca.NADA).selectable(puesta, enabled = !resuelto && (puesta || puestas.size < huecos), role = Role.Checkbox) {
                        if (puesta) puestas -= f else puestas += f
                        efectos?.lanzar(Efecto.TOQUE, vista)
                    }.heightIn(min = 48.dp).padding(horizontal = 16.dp),
                    Alignment.Center,
                ) { Text(f, style = MaterialTheme.typography.labelLarge, color = if (puesta) Paleta.Acento else Paleta.Texto) }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Cazar(turno: Turno, r: Ejercicio.Cazar) {
    var elegido by remember(r) { mutableStateOf<Int?>(null) }
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    Marco(turno, "Toca el fragmento que falla", elegido != null, alComprobar = { turno.responder(elegido == r.fragmento.fallo, null, null) }) {
        Text("Una de estas partes confunde un término o no se sostiene.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        Spacer(Modifier.height(16.dp))
        FlowRow(Modifier.selectableGroup(), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            r.fragmento.fragmentos.forEachIndexed { i, f ->
                val m = when { turno.resuelto == null -> if (i == elegido) Marca.ELEGIDA else Marca.NADA; i == r.fragmento.fallo -> Marca.BIEN; i == elegido -> Marca.MAL; else -> Marca.NADA }
                Text(
                    f, Modifier.ficha(m).selectable(i == elegido, enabled = turno.resuelto == null, role = Role.RadioButton) { elegido = i; efectos?.lanzar(Efecto.TOQUE, vista) }.padding(horizontal = 10.dp, vertical = 10.dp),
                    style = MaterialTheme.typography.bodyLarge,
                )
            }
        }
    }
}
