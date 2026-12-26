package com.duisternis.fueradecampo.ui.inicio

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.BuildConfig
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.Logro
import com.duisternis.fueradecampo.dominio.MetaDiaria
import com.duisternis.fueradecampo.dominio.Rango
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.FiltroChip
import com.duisternis.fueradecampo.ui.LocalAjustes
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.fecha
import com.duisternis.fueradecampo.ui.juegos.Humor
import com.duisternis.fueradecampo.ui.juegos.Lumi
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta

/** Rango, semana, logros y ajustes: todo lo que habla de quien aprende y no del contenido. */
@Composable
fun PantallaTrayectoria(datos: EstadoAprendizaje, contenedor: Contenedor, ir: Navegador) {
    val t = datos.trayectoria
    val ajustes = LocalAjustes.current
    Column {
        BarraSuperior("Tu trayectoria", ir::volver)
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = Margen).padding(top = 4.dp, bottom = 40.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Lumi(if (datos.actividadHoy.activa) Humor.ALEGRE else Humor.NEUTRO, Modifier.size(104.dp))
                Column(Modifier.padding(start = 16.dp)) {
                    Text("Rango ${t.rango.ordinal + 1} de ${Rango.entries.size}", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                    Spacer(Modifier.height(6.dp))
                    Text(t.rango.titulo, style = MaterialTheme.typography.headlineMedium)
                    Text(t.rango.lema, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                }
            }
            Spacer(Modifier.height(16.dp))
            Barra((t.avance * 100).toInt())
            Spacer(Modifier.height(8.dp))
            Text(t.faltan?.let { "${t.puntos} puntos. Te faltan $it para «${t.rango.siguiente?.titulo}»." } ?: "${t.puntos} puntos. Has llegado al último rango.", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)

            Spacer(Modifier.height(34.dp))
            TituloSeccion("Esta semana", detalle = "Objetivo: ${ajustes.meta.puntos} al día")
            Spacer(Modifier.height(16.dp))
            Semana(datos, ajustes.meta)

            Spacer(Modifier.height(34.dp))
            TituloSeccion("Logros", detalle = "${datos.logros.count { it.conseguido }} de ${datos.logros.size}")
            Spacer(Modifier.height(6.dp))
            datos.logros.sortedByDescending { it.avance }.forEach { FilaLogro(it) }

            Spacer(Modifier.height(34.dp))
            TituloSeccion("Ajustes")
            Spacer(Modifier.height(10.dp))
            Text("Objetivo diario", style = MaterialTheme.typography.labelLarge)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MetaDiaria.entries.forEach { m -> FiltroChip("${m.titulo}, ${m.puntos}", m == ajustes.meta) { contenedor.preferencias.cambiar(ajustes.copy(meta = m)) } }
            }
            Interruptor("Sonidos", "Callan también con el teléfono en silencio.", ajustes.sonido) { contenedor.preferencias.cambiar(ajustes.copy(sonido = it)) }
            Interruptor("Vibración", "Un toque al acertar, fallar o cortar.", ajustes.vibracion) { contenedor.preferencias.cambiar(ajustes.copy(vibracion = it)) }
            Interruptor("Láminas en movimiento", "Si lo apagas, cada lámina avanza plano a plano al tocarla.", ajustes.movimiento) { contenedor.preferencias.cambiar(ajustes.copy(movimiento = it)) }

            Spacer(Modifier.height(24.dp))
            Text(
                "Versión ${BuildConfig.VERSION_NAME}. Las láminas son ilustraciones originales hechas para enseñar cada recurso; no reproducen fotogramas de las películas citadas. Todo se guarda en este teléfono.",
                style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario,
            )
        }
    }
}

@Composable
private fun Semana(datos: EstadoAprendizaje, meta: MetaDiaria) {
    val puntos = datos.actividad.associate { it.dia to it.puntos }
    val dias = (datos.hoy - 6..datos.hoy).map { it to (puntos[it] ?: 0) }
    val techo = maxOf(meta.puntos * 1.25f, dias.maxOf { it.second }.toFloat())
    Row(
        Modifier.fillMaxWidth().clearAndSetSemantics { contentDescription = "Puntos por día: " + dias.joinToString { (d, p) -> "${fecha(d, "EEEE")}, $p" } },
        horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Bottom,
    ) {
        dias.forEach { (d, p) ->
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(if (p > 0) "$p" else "", style = MaterialTheme.typography.labelSmall, color = if (p >= meta.puntos) Paleta.Acento else Paleta.Secundario, maxLines = 1)
                Canvas(Modifier.padding(vertical = 4.dp).fillMaxWidth().height(96.dp)) {
                    drawRect(Paleta.Superficie)
                    val h = size.height * p / techo
                    drawRect(if (p >= meta.puntos) Paleta.Acento else Paleta.Acento.copy(alpha = 0.45f), Offset(0f, size.height - h), Size(size.width, h))
                    val y = size.height * (1 - meta.puntos / techo)
                    drawLine(Paleta.Secundario, Offset(0f, y), Offset(size.width, y), 1.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(4.dp.toPx(), 3.dp.toPx())))
                }
                Text(fecha(d, "EEEEE").uppercase(), style = MaterialTheme.typography.labelSmall, color = if (d == datos.hoy) Paleta.Texto else Paleta.Secundario)
            }
        }
    }
}

@Composable
private fun FilaLogro(l: Logro) {
    Row(Modifier.fillMaxWidth().heightIn(min = 68.dp).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(44.dp).background(if (l.conseguido) Paleta.Acento else Paleta.Superficie, CircleShape), Alignment.Center) {
            Icon(if (l.conseguido) Iconos.Estrella else Iconos.Copa, if (l.conseguido) "Conseguido" else null, Modifier.size(22.dp), tint = if (l.conseguido) Paleta.Fondo else Paleta.Secundario)
        }
        Column(Modifier.weight(1f).padding(start = 16.dp)) {
            Text(l.nombre, style = MaterialTheme.typography.titleMedium, color = if (l.conseguido) Paleta.Texto else Paleta.Secundario)
            Text(l.detalle, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            if (!l.conseguido && l.meta > 1) { Spacer(Modifier.height(7.dp)); Barra((l.avance * 100).toInt()) }
        }
        if (!l.conseguido && l.meta > 1) Text("${l.valor}/${l.meta}", Modifier.padding(start = 14.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
    }
    Separador()
}

@Composable
private fun Interruptor(titulo: String, detalle: String, activo: Boolean, cambiar: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().toggleable(activo, role = Role.Switch, onValueChange = cambiar).heightIn(min = 64.dp).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f).padding(end = 16.dp)) {
            Text(titulo, style = MaterialTheme.typography.labelLarge)
            Text(detalle, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        }
        Switch(
            activo, null,
            colors = SwitchDefaults.colors(checkedThumbColor = Paleta.Fondo, checkedTrackColor = Paleta.Acento, uncheckedThumbColor = Paleta.Secundario, uncheckedTrackColor = Paleta.Superficie, uncheckedBorderColor = Paleta.Borde),
        )
    }
}
