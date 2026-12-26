package com.duisternis.fueradecampo.ui.juegos

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Miniatura
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.plural
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas

private val Portada = mapOf(
    Modo.CONTRARRELOJ to "in-medias-res", Modo.DIRECCION to "grua", Modo.MONTAJE to "montaje-paralelo", Modo.REDACCION to "autoria",
)

@Composable
fun SeccionJuegos(datos: EstadoAprendizaje, ir: Navegador) {
    val terminadas = datos.partidas.count { it.completada }
    Column(Modifier.padding(horizontal = Margen).padding(top = 10.dp)) {
        TituloSeccion("Juegos", detalle = if (terminadas == 0) null else plural(terminadas, "partida terminada", "partidas terminadas"))
        Spacer(Modifier.height(14.dp))
        Panel {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Lumi(Humor.ALEGRE, Modifier.size(92.dp))
                Column(Modifier.weight(1f).padding(start = 16.dp)) {
                    Text(Modo.RAPIDA.titulo, style = MaterialTheme.typography.headlineSmall)
                    Text("Diez retos con lo que ya has visto y algo nuevo. Cinco vidas.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
                }
            }
            Spacer(Modifier.height(16.dp))
            BotonPrincipal("Jugar", { ir.partida(Modo.RAPIDA) }, Modifier.fillMaxWidth())
        }
        Spacer(Modifier.height(12.dp))
        Portada.keys.chunked(2).forEach { par ->
            Row(Modifier.height(IntrinsicSize.Min).padding(bottom = 12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                par.forEach { modo -> Tarjeta(modo, datos, Modifier.weight(1f)) { ir.partida(modo) } }
            }
        }
    }
}

@Composable
private fun Tarjeta(modo: Modo, datos: EstadoAprendizaje, modifier: Modifier, jugar: () -> Unit) {
    Column(modifier.fillMaxHeight().clip(FormaBase).background(Paleta.Superficie).border(1.dp, Paleta.Borde, FormaBase).clickable(role = Role.Button, onClick = jugar)) {
        Miniatura(Laminas[Portada.getValue(modo)]!!, Modifier.fillMaxWidth().aspectRatio(16f / 9f))
        Column(Modifier.padding(12.dp)) {
            Text(modo.titulo, style = MaterialTheme.typography.titleMedium)
            Text(modo.detalle, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            val record = datos.record(modo)
            if (record > 0) Text(if (modo == Modo.CONTRARRELOJ) "Récord: $record" else "Mejor: ${plural(record, "acierto", "aciertos")}", Modifier.padding(top = 6.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Acento)
        }
    }
}
