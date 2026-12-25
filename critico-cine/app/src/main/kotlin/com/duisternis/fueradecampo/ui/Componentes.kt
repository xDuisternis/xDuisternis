package com.duisternis.fueradecampo.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.dominio.Categoria
import com.duisternis.fueradecampo.dominio.EstadoDominio
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

val Margen = 20.dp
private val espanol = Locale.forLanguageTag("es")

fun fecha(epochDia: Long, patron: String): String = LocalDate.ofEpochDay(epochDia).format(DateTimeFormatter.ofPattern(patron, espanol))
fun fechaHora(milis: Long, patron: String = "d MMM yyyy, HH:mm"): String =
    Instant.ofEpochMilli(milis).atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern(patron, espanol))

fun plural(n: Int, uno: String, varios: String) = if (n == 1) "1 $uno" else "$n $varios"

/** Cabecera de las pantallas de detalle. */
@Composable
fun BarraSuperior(titulo: String, volver: () -> Unit, acciones: @Composable RowScope.() -> Unit = {}) {
    Row(
        Modifier.fillMaxWidth().background(Paleta.Fondo).statusBarsPadding().height(56.dp).padding(horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        BotonIcono(Iconos.Volver, "Volver", volver)
        Text(titulo, Modifier.weight(1f).padding(horizontal = 4.dp), style = MaterialTheme.typography.labelLarge, color = Paleta.Secundario, maxLines = 1, overflow = TextOverflow.Ellipsis)
        acciones()
    }
}

/** Cabecera de las cuatro pestañas. */
@Composable
fun CabeceraPestana(titulo: String, accion: @Composable () -> Unit = {}) {
    Row(
        Modifier.fillMaxWidth().statusBarsPadding().padding(start = Margen, end = 8.dp, top = 20.dp, bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(titulo, Modifier.weight(1f).semantics { heading() }, style = MaterialTheme.typography.displaySmall)
        accion()
    }
}

@Composable
fun BotonIcono(icono: ImageVector, descripcion: String, alPulsar: () -> Unit, activo: Boolean = true, color: Color = Paleta.Texto) {
    IconButton(alPulsar, enabled = activo) {
        Icon(icono, descripcion, Modifier.size(22.dp), tint = if (activo) color else Paleta.Borde)
    }
}

@Composable
fun BotonPrincipal(texto: String, alPulsar: () -> Unit, modifier: Modifier = Modifier, activo: Boolean = true) {
    Button(
        alPulsar, modifier.heightIn(min = 50.dp), enabled = activo, shape = FormaBase,
        colors = ButtonDefaults.buttonColors(Paleta.Acento, Paleta.Fondo, Paleta.Borde, Paleta.Secundario),
    ) { Text(texto, style = MaterialTheme.typography.labelLarge) }
}

@Composable
fun BotonSecundario(texto: String, alPulsar: () -> Unit, modifier: Modifier = Modifier) {
    OutlinedButton(
        alPulsar, modifier.heightIn(min = 50.dp), shape = FormaBase, border = BorderStroke(1.dp, Paleta.Borde),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = Paleta.Texto),
    ) { Text(texto, style = MaterialTheme.typography.labelLarge) }
}

@Composable
fun Panel(modifier: Modifier = Modifier, alPulsar: (() -> Unit)? = null, contenido: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier.fillMaxWidth().clip(FormaBase).background(Paleta.Superficie).border(1.dp, Paleta.Borde, FormaBase)
            .then(if (alPulsar != null) Modifier.clickable(role = Role.Button, onClick = alPulsar) else Modifier)
            .padding(18.dp),
        content = contenido,
    )
}

@Composable
fun Separador(modifier: Modifier = Modifier) = HorizontalDivider(modifier, 1.dp, Paleta.Borde)

@Composable
fun TituloSeccion(texto: String, modifier: Modifier = Modifier, detalle: String? = null) {
    Row(modifier.fillMaxWidth()) {
        Text(texto, Modifier.weight(1f).alignByBaseline().semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
        if (detalle != null) Text(detalle, Modifier.alignByBaseline(), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
    }
}

/** Bloque de lectura con encabezado: la unidad básica de fichas, lecciones e informes. */
@Composable
fun Apartado(titulo: String, texto: String, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth()) {
        Text(titulo, Modifier.semantics { heading() }, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        Spacer(Modifier.height(8.dp))
        Text(texto, style = MaterialTheme.typography.bodyLarge)
    }
}

@Composable
fun Barra(porcentaje: Int, modifier: Modifier = Modifier) {
    val avance by animateFloatAsState(porcentaje / 100f, label = "avance")
    Canvas(modifier.fillMaxWidth().height(3.dp).semantics { contentDescription = "$porcentaje por ciento" }) {
        drawRect(Paleta.Borde)
        drawRect(Paleta.Acento, size = Size(size.width * avance, size.height))
    }
}

@Composable
fun FiltroChip(texto: String, activo: Boolean, alCambiar: () -> Unit) {
    Box(
        Modifier.heightIn(min = 48.dp).toggleable(activo, role = Role.Checkbox) { alCambiar() },
        contentAlignment = Alignment.Center,
    ) {
        Text(
            texto,
            Modifier.clip(FormaBase).background(if (activo) Paleta.Acento else Paleta.Superficie)
                .border(1.dp, if (activo) Paleta.Acento else Paleta.Borde, FormaBase).padding(horizontal = 12.dp, vertical = 8.dp),
            style = MaterialTheme.typography.labelMedium, color = if (activo) Paleta.Fondo else Paleta.Texto, maxLines = 1,
        )
    }
}

@Composable
fun FilaFiltros(modifier: Modifier = Modifier, contenido: @Composable RowScope.() -> Unit) {
    Row(
        modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = Margen),
        horizontalArrangement = Arrangement.spacedBy(8.dp), content = contenido,
    )
}

@Composable
fun CampoBusqueda(valor: String, alCambiar: (String) -> Unit, indicacion: String, modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().padding(horizontal = Margen).clip(FormaBase).background(Paleta.Superficie).border(1.dp, Paleta.Borde, FormaBase)
            .heightIn(min = 50.dp).padding(start = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Iconos.Buscar, null, Modifier.size(20.dp), tint = Paleta.Secundario)
        CampoTexto(valor, alCambiar, indicacion, Modifier.weight(1f).padding(horizontal = 12.dp), MaterialTheme.typography.bodyMedium, unaLinea = true)
        if (valor.isNotEmpty()) BotonIcono(Iconos.Cerrar, "Borrar búsqueda", { alCambiar("") }, color = Paleta.Secundario)
    }
}

@Composable
fun CampoTexto(
    valor: String, alCambiar: (String) -> Unit, indicacion: String, modifier: Modifier = Modifier,
    estilo: TextStyle = MaterialTheme.typography.bodyLarge, unaLinea: Boolean = false, teclado: KeyboardOptions = KeyboardOptions.Default,
    etiqueta: String = indicacion,
) {
    BasicTextField(
        valor, alCambiar, modifier.semantics { contentDescription = etiqueta },
        textStyle = estilo.copy(color = Paleta.Texto), cursorBrush = SolidColor(Paleta.Acento), singleLine = unaLinea, keyboardOptions = teclado,
        decorationBox = { campo ->
            Box {
                if (valor.isEmpty() && indicacion.isNotEmpty()) Text(indicacion, Modifier.clearAndSetSemantics {}, style = estilo, color = Paleta.Secundario, maxLines = if (unaLinea) 1 else Int.MAX_VALUE, overflow = TextOverflow.Ellipsis)
                campo()
            }
        },
    )
}

/** Círculo vacío, medio o lleno: el estado se distingue por forma, no solo por color. */
@Composable
fun MarcaDominio(estado: EstadoDominio, modifier: Modifier = Modifier) {
    Canvas(modifier.size(12.dp).semantics { contentDescription = estado.titulo }) {
        val trazo = 1.4.dp.toPx()
        val radio = size.minDimension / 2 - trazo / 2
        when (estado) {
            EstadoDominio.SIN_VER -> drawCircle(Paleta.Secundario, radio, style = Stroke(trazo))
            EstadoDominio.EN_PRACTICA -> {
                drawArc(Paleta.Acento, 90f, 180f, true)
                drawCircle(Paleta.Acento, radio, style = Stroke(trazo))
            }
            EstadoDominio.DOMINADO -> drawCircle(Paleta.Acento)
        }
    }
}

/** Un fotograma esquemático por categoría: muestra la idea en lugar de decorarla. */
@Composable
fun GlifoCategoria(categoria: Categoria, modifier: Modifier = Modifier) {
    Canvas(modifier.size(36.dp, 24.dp)) {
        val fino = Stroke(1.2.dp.toPx())
        fun marco(x: Float, y: Float, w: Float, h: Float, color: Color = Paleta.Secundario) = drawRect(color, Offset(x * size.width, y * size.height), Size(w * size.width, h * size.height), style = fino)
        fun linea(x1: Float, y1: Float, x2: Float, y2: Float, color: Color = Paleta.Acento) = drawLine(color, Offset(x1 * size.width, y1 * size.height), Offset(x2 * size.width, y2 * size.height), fino.width)
        fun punto(x: Float, y: Float, r: Float, color: Color = Paleta.Acento) = drawCircle(color, r * size.height, Offset(x * size.width, y * size.height))
        if (categoria != Categoria.MONTAJE) marco(0.02f, 0.03f, 0.96f, 0.94f)
        when (categoria) {
            Categoria.ENCUADRE -> { marco(0.3f, 0.25f, 0.4f, 0.5f, Paleta.Acento) }
            Categoria.MOVIMIENTO -> { punto(0.25f, 0.5f, 0.1f, Paleta.Secundario); linea(0.4f, 0.5f, 0.8f, 0.5f); linea(0.68f, 0.32f, 0.8f, 0.5f); linea(0.68f, 0.68f, 0.8f, 0.5f) }
            Categoria.MONTAJE -> { marco(0.02f, 0.15f, 0.42f, 0.7f); marco(0.56f, 0.15f, 0.42f, 0.7f); linea(0.5f, 0f, 0.5f, 1f) }
            Categoria.LUZ -> luzLateral()
            Categoria.SONIDO -> listOf(0.2f, 0.5f, 0.3f, 0.7f, 0.4f, 0.15f).forEachIndexed { i, h -> val x = 0.2f + i * 0.12f; linea(x, 0.5f - h / 2, x, 0.5f + h / 2) }
            Categoria.NARRATIVA -> { linea(0.15f, 0.75f, 0.4f, 0.55f); linea(0.4f, 0.55f, 0.68f, 0.22f); linea(0.68f, 0.22f, 0.85f, 0.7f) }
            Categoria.CONTEMPORANEO -> for (f in 0..2) for (c in 0..4) if ((f + c) % 2 == 0) {
                drawRoundRect(Paleta.Acento, Offset((0.2f + c * 0.125f) * size.width, (0.2f + f * 0.21f) * size.height), Size(0.1f * size.width, 0.17f * size.height), CornerRadius.Zero)
            }
        }
    }
}

private fun DrawScope.luzLateral() {
    val centro = Offset(size.width / 2, size.height / 2)
    val r = size.height * 0.3f
    drawArc(Paleta.Acento, 90f, 180f, true, Offset(centro.x - r, centro.y - r), Size(2 * r, 2 * r))
    drawCircle(Paleta.Secundario, r, centro, style = Stroke(1.2.dp.toPx()))
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EnlacesTerminos(terminos: List<Pair<String, String>>, estado: (String) -> EstadoDominio, abrir: (String) -> Unit) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        terminos.forEach { (id, nombre) ->
            Row(
                Modifier.heightIn(min = 48.dp).padding(vertical = 5.dp).clip(FormaBase).border(1.dp, Paleta.Borde, FormaBase)
                    .clickable(role = Role.Button) { abrir(id) }.padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                MarcaDominio(estado(id))
                Text(nombre, style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

@Composable
fun Vacio(titulo: String, texto: String, modifier: Modifier = Modifier, accion: @Composable () -> Unit = {}) {
    Column(modifier.fillMaxWidth().padding(horizontal = Margen, vertical = 40.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(titulo, style = MaterialTheme.typography.headlineSmall)
        Text(texto, Modifier.widthIn(max = 480.dp), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        Spacer(Modifier.height(4.dp))
        accion()
    }
}

@Composable
fun Confirmacion(titulo: String, texto: String, accion: String, confirmar: () -> Unit, cancelar: () -> Unit) {
    AlertDialog(
        onDismissRequest = cancelar, shape = FormaBase, containerColor = Paleta.Superficie,
        title = { Text(titulo, style = MaterialTheme.typography.headlineSmall) },
        text = { Text(texto, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario) },
        confirmButton = { TextButton(confirmar) { Text(accion, style = MaterialTheme.typography.labelLarge) } },
        dismissButton = { TextButton(cancelar) { Text("Cancelar", style = MaterialTheme.typography.labelLarge, color = Paleta.Texto) } },
    )
}

val RellenoLista = PaddingValues(bottom = 32.dp)

@Composable
fun Cargando() = Box(Modifier.fillMaxSize().background(Paleta.Fondo))
