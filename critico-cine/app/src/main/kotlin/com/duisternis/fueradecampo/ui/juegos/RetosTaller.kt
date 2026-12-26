package com.duisternis.fueradecampo.ui.juegos

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.dominio.Ejercicio
import com.duisternis.fueradecampo.dominio.Mando
import com.duisternis.fueradecampo.dominio.MomentoCorte
import com.duisternis.fueradecampo.ui.Efecto
import com.duisternis.fueradecampo.ui.LocalEfectos
import com.duisternis.fueradecampo.ui.Miniatura
import com.duisternis.fueradecampo.ui.Proyector
import com.duisternis.fueradecampo.ui.VistaEscena
import com.duisternis.fueradecampo.ui.VistaLamina
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Entrada
import com.duisternis.fueradecampo.visual.Lamina
import com.duisternis.fueradecampo.visual.Taller
import com.duisternis.fueradecampo.visual.lamina

/** Monta la escena: se tocan las viñetas en el orden en que deberían verse y al final se proyecta el resultado. */
@Composable
internal fun Montar(turno: Turno, r: Ejercicio.Montar) {
    val orden = remember(r) { mutableStateListOf<Int>() }
    val vinetas = Taller.montajes.getValue(r.escena.id)
    val resuelto = turno.resuelto != null
    val efectos = LocalEfectos.current
    val vista = LocalView.current
    Marco(turno, r.escena.consigna, orden.size == r.orden.size, alComprobar = { turno.responder(orden.toList() == orden.sorted(), null, null) }) {
        if (resuelto) {
            VistaLamina(remember(r) { proyeccion(r.escena.id, vinetas) }, Modifier.fillMaxWidth(), rotulos = false, descripcion = "La escena montada")
            Spacer(Modifier.height(16.dp))
        } else {
            Text("Toca las viñetas en el orden en que se verían.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
            Spacer(Modifier.height(14.dp))
        }
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // Al resolver se muestran en el orden correcto, con el número que les había dado quien juega.
            (if (resuelto) r.orden.sorted() else r.orden).chunked(2).forEach { par ->
                Row(Modifier.height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    par.forEach { indice ->
                        val puesto = orden.indexOf(indice)
                        val m = when { !resuelto -> if (puesto >= 0) Marca.ELEGIDA else Marca.NADA; puesto == indice -> Marca.BIEN; else -> Marca.MAL }
                        Column(
                            Modifier.weight(1f).fillMaxHeight().ficha(m).selectable(puesto >= 0, enabled = !resuelto, role = Role.Checkbox) {
                                if (puesto >= 0) orden.remove(indice) else orden += indice
                                efectos?.lanzar(Efecto.TOQUE, vista)
                            }.semantics { if (puesto >= 0) stateDescription = "En la posición ${puesto + 1}" },
                        ) {
                            Box(Modifier.padding(5.dp)) {
                                Miniatura(vinetas[indice], Modifier.fillMaxWidth().aspectRatio(16f / 9f))
                                if (puesto >= 0) Box(Modifier.padding(6.dp).size(28.dp).background(if (m == Marca.MAL) Paleta.Fallo else Paleta.Acento, CircleShape), Alignment.Center) {
                                    Text("${puesto + 1}", style = MaterialTheme.typography.labelLarge, color = Paleta.Fondo)
                                }
                            }
                            Text(r.escena.pasos[indice], Modifier.padding(start = 10.dp, end = 10.dp, top = 2.dp, bottom = 10.dp), style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }
            }
        }
    }
}

private fun proyeccion(id: String, vinetas: List<Lamina>) =
    lamina("$id-montada", "") { vinetas.forEach { v -> toma(1.9f, entrada = Entrada.CORTE, montar = v.tomas.first().montar) } }

private enum class Rodaje { ESPERA, RUEDA, CORTADO }

/** ¡Corten!: la toma corre y hay que pararla en el instante justo. Después se ve el montaje que resulta. */
@Composable
internal fun Cortar(turno: Turno, r: Ejercicio.Cortar) {
    val k = r.corte
    val toma = Taller.cortes.getValue(k.id)
    var fase by remember(r) { mutableStateOf(Rodaje.ESPERA) }
    var corte by remember(r) { mutableStateOf(0f) }
    var intento by remember(r) { mutableIntStateOf(0) }
    val rodaje = remember(r) { lamina(k.id, "") { toma(k.duracion, montar = toma.antes) } }
    val proyector = remember(r, intento) { Proyector(corriendo = false) }
    val efectos = LocalEfectos.current
    val vista = LocalView.current

    fun cortar(en: Float) {
        if (fase != Rodaje.RUEDA) return
        fase = Rodaje.CORTADO; corte = en; proyector.corriendo = false
        efectos?.lanzar(Efecto.CORTE, vista)
        val momento = k.evaluar(en)
        turno.responder(momento == MomentoCorte.JUSTO, null, when (momento) { MomentoCorte.JUSTO -> k.justo; MomentoCorte.PRONTO -> k.pronto; MomentoCorte.TARDE -> k.tarde })
    }

    Marco(turno, "¡Corten!", boton = null) {
        Text(k.consigna, style = MaterialTheme.typography.bodyLarge)
        Spacer(Modifier.height(16.dp))
        if (turno.resuelto == null || fase != Rodaje.CORTADO) {
            VistaLamina(rodaje, Modifier.fillMaxWidth(), rotulos = false, interactiva = false, bucle = false, forzada = true, descripcion = "La toma", proyector = proyector, alAcabar = { cortar(k.duracion) })
            Spacer(Modifier.height(22.dp))
            Button(
                { if (fase == Rodaje.ESPERA) { fase = Rodaje.RUEDA; proyector.corriendo = true; efectos?.lanzar(Efecto.TOQUE, vista) } else cortar(proyector.instante) },
                Modifier.fillMaxWidth().heightIn(min = 84.dp), shape = FormaBase,
                colors = ButtonDefaults.buttonColors(if (fase == Rodaje.RUEDA) Paleta.Acento else Paleta.Superficie, if (fase == Rodaje.RUEDA) Paleta.Fondo else Paleta.Texto),
            ) {
                Icon(if (fase == Rodaje.RUEDA) Iconos.Tijeras else Iconos.Reproducir, null, Modifier.size(24.dp))
                Text(if (fase == Rodaje.RUEDA) "¡Corten!" else "¡Acción!", Modifier.padding(start = 12.dp), style = MaterialTheme.typography.headlineSmall)
            }
            if (fase == Rodaje.ESPERA) Text("La toma dura ${k.duracion.toInt()} segundos y solo se rueda una vez.", Modifier.padding(top = 12.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        } else {
            VistaLamina(remember(corte) { toma.montada(k.id, corte) }, Modifier.fillMaxWidth(), rotulos = false, forzada = true, descripcion = "Tu montaje")
            Spacer(Modifier.height(20.dp))
            Text("Tu corte y la zona buena", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            Canvas(Modifier.padding(top = 8.dp).fillMaxWidth().height(34.dp).semantics { contentDescription = "Has cortado en el segundo ${"%.1f".format(corte)}; la zona buena va de ${"%.1f".format(k.desde)} a ${"%.1f".format(k.hasta)}" }) {
                fun x(t: Float) = size.width * (t / k.duracion).coerceIn(0f, 1f)
                drawRect(Paleta.Superficie, Offset(0f, size.height * 0.25f), Size(size.width, size.height * 0.5f))
                drawRect(Paleta.Acento.copy(alpha = 0.45f), Offset(x(k.desde), size.height * 0.25f), Size(x(k.hasta) - x(k.desde), size.height * 0.5f))
                drawLine(if (turno.resuelto == true) Paleta.Acento else Paleta.Fallo, Offset(x(corte), 0f), Offset(x(corte), size.height), 3.dp.toPx())
            }
        }
    }
}

/** Dirige el plano: cada mando mueve la cámara o la luz de verdad y dice cómo se llama lo que haces. */
@Composable
internal fun Dirigir(turno: Turno, r: Ejercicio.Dirigir) {
    val reto = r.reto
    val valores = remember(r) { mutableStateMapOf<Mando, Float>().apply { putAll(reto.inicio) } }
    val montar = Taller.planos.getValue(reto.id)
    val resuelto = turno.resuelto != null
    Marco(
        turno, reto.consigna, activo = true, boton = "Rodar",
        alComprobar = {
            val notas = reto.evaluar(valores)
            turno.responder(notas.all { it.second }, null, notas.joinToString("\n") { (o, bien) -> "${o.mando.titulo}: ${if (bien) o.porque else o.fallo}" })
        },
    ) {
        val foto = valores.toMap()
        VistaEscena(r, Modifier.fillMaxWidth().semantics { contentDescription = foto.entries.joinToString { (m, x) -> "${m.titulo}: ${m.describir(x)}" } }, repintar = foto) { t -> montar(t, valores) }
        Spacer(Modifier.height(14.dp))
        Mando.entries.filter { it in reto.inicio }.forEach { m ->
            val valor = valores.getValue(m)
            val objetivo = reto.objetivos.firstOrNull { it.mando == m }
            val color = when { !resuelto || objetivo == null -> Paleta.Acento; objetivo.cumple(valor) -> Paleta.Acento; else -> Paleta.Fallo }
            Column(Modifier.padding(top = 8.dp)) {
                Row {
                    Text(m.titulo, Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                    Text(m.describir(valor), style = MaterialTheme.typography.labelLarge, color = color)
                }
                Slider(
                    valor, { valores[m] = it }, Modifier.heightIn(min = 44.dp).semantics { contentDescription = m.titulo; stateDescription = m.describir(valor) }, enabled = !resuelto,
                    colors = SliderDefaults.colors(thumbColor = Paleta.Acento, activeTrackColor = Paleta.Acento, inactiveTrackColor = Paleta.Borde, disabledThumbColor = color, disabledActiveTrackColor = color, disabledInactiveTrackColor = Paleta.Borde),
                )
                Row {
                    Text(m.minimo, Modifier.weight(1f), style = MaterialTheme.typography.labelSmall, color = Paleta.Secundario)
                    Text(m.maximo, style = MaterialTheme.typography.labelSmall, color = Paleta.Secundario)
                }
            }
        }
    }
}
