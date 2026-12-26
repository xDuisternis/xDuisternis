package com.duisternis.fueradecampo.ui.inicio

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.ProgresoModulo
import com.duisternis.fueradecampo.dominio.ProgresoNivel
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Miniatura
import com.duisternis.fueradecampo.ui.juegos.Estrellas
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas

/** Lámina que representa a cada módulo en la ruta. */
internal val PortadaModulo = mapOf(
    "mirar" to "encuadre", "camara" to "travelling", "escena" to "puesta-en-escena", "corte" to "corte-en-movimiento", "luz" to "contraluz", "escuchar" to "sonido-diegetico",
    "contar" to "conflicto", "primera-resena" to "arco-de-personaje", "optica" to "gran-angular", "duracion" to "toma-larga", "comparar" to "montaje-paralelo", "atmosfera" to "clave-baja",
    "mezcla" to "mezcla", "digital" to "captura-de-interpretacion", "secuencia" to "plano-secuencia", "sentido" to "subtexto", "contexto" to "genero", "audiovision" to "valor-anadido",
    "hibridos" to "metraje-encontrado", "juicio" to "tono", "festival" to "autoria",
)

private const val IZQUIERDA = 0.18f
private const val DERECHA = 0.82f

/** Los módulos de un nivel sobre una cinta de película que serpentea; el tramo recorrido se ilumina. */
@Composable
internal fun Camino(nivel: ProgresoNivel, datos: EstadoAprendizaje, abrir: (String) -> Unit) {
    val actual = datos.sesion.modulo?.id
    Column(Modifier.padding(horizontal = Margen).padding(bottom = 18.dp)) {
        nivel.modulos.forEachIndexed { i, m ->
            val x = if (i % 2 == 0) IZQUIERDA else DERECHA
            Parada(m, datos.estrellas(m.modulo.id), m.modulo.id == actual, x, primera = i == 0, ultima = i == nivel.modulos.lastIndex, siguienteAbierta = nivel.modulos.getOrNull(i + 1)?.desbloqueado == true) { abrir(m.modulo.id) }
        }
    }
}

@Composable
private fun Parada(p: ProgresoModulo, estrellas: Int, actual: Boolean, x: Float, primera: Boolean, ultima: Boolean, siguienteAbierta: Boolean, abrir: () -> Unit) {
    val m = p.modulo
    val izquierda = x < 0.5f
    Row(
        Modifier.fillMaxWidth().clip(FormaBase).clickable(role = Role.Button, onClick = abrir)
            .drawBehind {
                val centro = Offset(size.width * x, size.height / 2)
                val medio = size.width / 2
                fun cinta(camino: Path, viva: Boolean) {
                    drawPath(camino, if (viva) Paleta.Acento.copy(alpha = 0.55f) else Paleta.Borde, style = Stroke(16.dp.toPx(), cap = StrokeCap.Butt))
                    // Perforaciones
                    drawPath(camino, Paleta.Fondo, style = Stroke(6.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(6.dp.toPx(), 6.dp.toPx()))))
                }
                if (!primera) cinta(Path().apply { moveTo(medio, 0f); quadraticTo(centro.x, 0f, centro.x, centro.y) }, p.desbloqueado)
                if (!ultima) cinta(Path().apply { moveTo(centro.x, centro.y); quadraticTo(centro.x, size.height, medio, size.height) }, siguienteAbierta)
            }
            .heightIn(min = 132.dp).padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (izquierda) { Medallon(p, actual); Spacer(Modifier.width(16.dp)) }
        Column(Modifier.weight(1f), horizontalAlignment = if (izquierda) Alignment.Start else Alignment.End) {
            if (actual) Text("Estás aquí", Modifier.padding(bottom = 4.dp).background(Paleta.Acento, FormaBase).padding(horizontal = 8.dp, vertical = 3.dp), style = MaterialTheme.typography.labelSmall, color = Paleta.Fondo)
            val alinea = if (izquierda) TextAlign.Start else TextAlign.End
            Text(m.titulo, style = MaterialTheme.typography.titleMedium, color = if (p.desbloqueado) Paleta.Texto else Paleta.Secundario, textAlign = alinea)
            Text(
                if (p.desbloqueado) "${p.porcentaje} % de dominio" else "Requiere ${p.faltan.joinToString(" y ") { "«${it.titulo}»" }}",
                style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario, textAlign = alinea,
            )
            if (estrellas > 0) Estrellas(estrellas, 16, Modifier.padding(top = 6.dp))
        }
        if (!izquierda) { Spacer(Modifier.width(16.dp)); Medallon(p, actual) }
    }
}

@Composable
private fun Medallon(p: ProgresoModulo, actual: Boolean) {
    Box(Modifier.size(96.dp).background(Paleta.Fondo, CircleShape), Alignment.Center) {
        val lamina = Laminas[PortadaModulo[p.modulo.id] ?: p.modulo.terminos.first()]
        if (lamina != null) Miniatura(lamina, Modifier.size(80.dp).clip(CircleShape), apagada = !p.desbloqueado)
        Canvas(Modifier.fillMaxSize().semantics { contentDescription = "${p.porcentaje} por ciento" }) {
            val g = 5.dp.toPx()
            val lado = Size(size.width - g, size.height - g)
            drawArc(Paleta.Borde, 0f, 360f, false, Offset(g / 2, g / 2), lado, style = Stroke(g))
            if (p.porcentaje > 0) drawArc(Paleta.Acento, -90f, 3.6f * p.porcentaje, false, Offset(g / 2, g / 2), lado, style = Stroke(g, cap = StrokeCap.Round))
            if (actual && p.porcentaje == 0) drawArc(Paleta.Acento, 0f, 360f, false, Offset(g / 2, g / 2), lado, style = Stroke(1.6.dp.toPx()))
        }
        if (!p.desbloqueado) Icon(Iconos.Bloqueado, "Bloqueado", Modifier.size(24.dp), tint = Paleta.Texto)
        else if (p.porcentaje >= 100) Box(Modifier.align(Alignment.BottomEnd).size(26.dp).background(Paleta.Acento, CircleShape), Alignment.Center) { Icon(Iconos.Hecho, null, Modifier.size(16.dp), tint = Paleta.Fondo) }
    }
}
