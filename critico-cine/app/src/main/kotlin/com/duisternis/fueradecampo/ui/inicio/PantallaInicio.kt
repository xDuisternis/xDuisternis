package com.duisternis.fueradecampo.ui.inicio

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.CASOS_POR_SESION
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.PasoSesion
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.dominio.ProgresoModulo
import com.duisternis.fueradecampo.dominio.ProgresoNivel
import com.duisternis.fueradecampo.dominio.TipoPaso
import com.duisternis.fueradecampo.dominio.elegirSerie
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BotonIcono
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.CabeceraPestana
import com.duisternis.fueradecampo.ui.EnlacesTerminos
import com.duisternis.fueradecampo.ui.LocalAjustes
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.Separador
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.fecha
import com.duisternis.fueradecampo.ui.plural
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta

@Composable
fun PantallaInicio(datos: EstadoAprendizaje, ir: Navegador) {
    Column(Modifier.verticalScroll(rememberScrollState()).padding(bottom = 32.dp)) {
        CabeceraPestana("Fuera de campo") { BotonIcono(Iconos.Ajustes, "Trayectoria y ajustes", ir::trayectoria) }
        Text(
            fecha(datos.hoy, "EEEE, d 'de' MMMM").replaceFirstChar { it.uppercase() },
            Modifier.padding(horizontal = Margen), style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario,
        )
        Spacer(Modifier.height(20.dp))
        Racha(datos)
        Spacer(Modifier.height(18.dp))
        Marcador(datos, ir)
        Spacer(Modifier.height(12.dp))
        Sesion(datos, ir)
        if (datos.debiles.isNotEmpty()) {
            Spacer(Modifier.height(36.dp))
            Debiles(datos, ir)
        }
        Spacer(Modifier.height(36.dp))
        Ruta(datos, ir)
    }
}

@Composable
private fun Racha(datos: EstadoAprendizaje) {
    val racha = datos.racha
    val activos = datos.actividad.filter { it.activa }.map { it.dia }.toSet()
    Row(Modifier.fillMaxWidth().padding(horizontal = Margen), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(if (racha.actual == 0) "Sin racha" else plural(racha.actual, "día seguido", "días seguidos"), style = MaterialTheme.typography.titleMedium)
            Text(
                when {
                    racha.actual == 0 && racha.mejor == 0 -> "Empieza hoy"
                    racha.actual == 0 -> "Tu mejor marca: ${plural(racha.mejor, "día", "días")}"
                    !racha.activaHoy -> "Practica hoy para mantenerla"
                    else -> "Mejor marca: ${plural(racha.mejor, "día", "días")}"
                },
                style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario,
            )
        }
        Row(
            Modifier.clearAndSetSemantics { contentDescription = "Últimos siete días: ${(0..6).count { datos.hoy - it in activos }} con práctica" },
            horizontalArrangement = Arrangement.spacedBy(5.dp),
        ) {
            for (dia in datos.hoy - 6..datos.hoy) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Box(
                        Modifier.size(22.dp, 15.dp).background(if (dia in activos) Paleta.Acento else Paleta.Superficie)
                            .border(1.dp, if (dia in activos || dia == datos.hoy) Paleta.Acento else Paleta.Borde),
                    )
                    Text(fecha(dia, "EEEEE").uppercase(), style = MaterialTheme.typography.labelSmall, color = Paleta.Secundario)
                }
            }
        }
    }
}

/** Objetivo del día y rango, en una sola fila. */
@Composable
private fun Marcador(datos: EstadoAprendizaje, ir: Navegador) {
    val meta = LocalAjustes.current.meta.puntos
    val hoy = datos.actividadHoy.puntos
    val t = datos.trayectoria
    Panel(Modifier.padding(horizontal = Margen), ir::trayectoria) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(58.dp).clearAndSetSemantics { contentDescription = "Objetivo de hoy: $hoy de $meta puntos" }, Alignment.Center) {
                Canvas(Modifier.fillMaxSize()) {
                    val g = 5.dp.toPx()
                    val lado = Size(size.width - g, size.height - g)
                    drawArc(Paleta.Borde, 0f, 360f, false, Offset(g / 2, g / 2), lado, style = Stroke(g))
                    drawArc(Paleta.Acento, -90f, 360f * (hoy.toFloat() / meta).coerceAtMost(1f), false, Offset(g / 2, g / 2), lado, style = Stroke(g, cap = StrokeCap.Round))
                }
                if (hoy >= meta) Icon(Iconos.Hecho, null, Modifier.size(22.dp), tint = Paleta.Acento) else Text("$hoy", style = MaterialTheme.typography.labelLarge)
            }
            Column(Modifier.weight(1f).padding(horizontal = 16.dp)) {
                Text(t.rango.titulo, style = MaterialTheme.typography.titleMedium)
                Text(
                    if (hoy >= meta) "Objetivo de hoy cumplido. ${t.puntos} puntos en total" else "Hoy, $hoy de $meta puntos",
                    style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario,
                )
            }
            Icon(Iconos.Avanzar, null, Modifier.size(20.dp), tint = Paleta.Secundario)
        }
    }
}

@Composable
private fun Sesion(datos: EstadoAprendizaje, ir: Navegador) {
    val sesion = datos.sesion
    val abrir: (PasoSesion) -> Unit = { paso ->
        when (paso.tipo) {
            TipoPaso.REPASO -> ir.repaso()
            TipoPaso.LECCION -> sesion.modulo?.let { ir.modulo(it.id) }
            TipoPaso.CASOS -> {
                val hechos = datos.actividad.firstOrNull { it.dia == datos.hoy }?.casos ?: 0
                val serie = elegirSerie(
                    datos.contenido.casos, datos.intentos, datos.debiles.map { it.terminoId }.toSet(),
                    sesion.modulo?.casos.orEmpty().toSet(), datos.hoy, (CASOS_POR_SESION - hechos).coerceAtLeast(1),
                )
                ir.practica(serie.map { it.id })
            }
            TipoPaso.PARTIDA -> ir.partida(Modo.RAPIDA)
            TipoPaso.ESCRITURA -> ir.nuevaCritica(Plantilla.RESENA)
        }
    }
    Panel(Modifier.padding(horizontal = Margen)) {
        TituloSeccion(if (sesion.completa) "Sesión completa" else "Sesión de hoy", detalle = if (sesion.completa) null else "${sesion.minutosRestantes} min")
        Spacer(Modifier.height(10.dp))
        sesion.pasos.forEach { paso ->
            Row(
                Modifier.fillMaxWidth().clickable(enabled = !paso.hecho, role = Role.Button) { abrir(paso) }.heightIn(min = 56.dp).padding(vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    Modifier.size(20.dp).border(1.4.dp, if (paso.hecho || paso == sesion.siguiente) Paleta.Acento else Paleta.Borde, FormaBase)
                        .background(if (paso.hecho) Paleta.Acento else Paleta.Superficie, FormaBase),
                    Alignment.Center,
                ) { if (paso.hecho) Icon(Iconos.Hecho, "Hecho", Modifier.size(14.dp), tint = Paleta.Fondo) }
                Column(Modifier.weight(1f).padding(horizontal = 14.dp)) {
                    Text(paso.titulo, style = MaterialTheme.typography.labelLarge, color = if (paso.hecho) Paleta.Secundario else Paleta.Texto)
                    Text(paso.detalle, style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
                }
                if (!paso.hecho) Text("${paso.minutos} min", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            }
        }
        Spacer(Modifier.height(10.dp))
        val siguiente = sesion.siguiente
        if (siguiente == null) {
            Text("Mañana habrá conceptos nuevos que recordar. Si te queda tiempo, sigue con la ruta.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        } else {
            BotonPrincipal(if (sesion.pasos.any { it.hecho }) "Continuar" else "Empezar", { abrir(siguiente) }, Modifier.fillMaxWidth())
        }
    }
}

@Composable
private fun Debiles(datos: EstadoAprendizaje, ir: Navegador) {
    Column(Modifier.padding(horizontal = Margen)) {
        TituloSeccion("Conceptos débiles")
        Spacer(Modifier.height(4.dp))
        Text("Los has fallado y aún no los has recordado tres veces seguidas.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        Spacer(Modifier.height(8.dp))
        EnlacesTerminos(datos.debiles.take(8).map { it.terminoId to datos.contenido.terminoPorId.getValue(it.terminoId).nombre }, datos::estado, ir::termino)
        Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
            TextButton({ ir.partida(Modo.DEBILES) }, contentPadding = PaddingValues(0.dp)) { Text("Jugar con ellos", style = MaterialTheme.typography.labelLarge) }
            TextButton({ ir.repaso(debiles = true) }, contentPadding = PaddingValues(0.dp)) { Text("Repasar fichas", style = MaterialTheme.typography.labelLarge) }
        }
    }
}

@Composable
private fun Ruta(datos: EstadoAprendizaje, ir: Navegador) {
    Column {
        TituloSeccion("Ruta de aprendizaje", Modifier.padding(horizontal = Margen), "${datos.niveles.map { it.porcentaje }.average().toInt()} %")
        Spacer(Modifier.height(12.dp))
        val enCurso = datos.sesion.modulo?.nivel
        datos.niveles.forEach { nivel ->
            var abierto by rememberSaveable(nivel.nivel) { mutableStateOf(nivel.nivel == enCurso) }
            CabeceraNivel(nivel, abierto) { abierto = !abierto }
            AnimatedVisibility(abierto) {
                Camino(nivel, datos, ir::modulo)
            }
        }
        Separador()
    }
}

@Composable
private fun CabeceraNivel(progreso: ProgresoNivel, abierto: Boolean, alternar: () -> Unit) {
    Separador()
    Row(
        Modifier.fillMaxWidth().clickable(role = Role.Button, onClickLabel = if (abierto) "Contraer" else "Desplegar", onClick = alternar).padding(horizontal = Margen, vertical = 18.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Text("${progreso.nivel.numero}", Modifier.width(34.dp), style = MaterialTheme.typography.headlineMedium, color = Paleta.Acento)
        Column(Modifier.weight(1f)) {
            Text(progreso.nivel.titulo, style = MaterialTheme.typography.headlineSmall)
            Text(progreso.nivel.lema, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
            Spacer(Modifier.height(12.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Barra(progreso.porcentaje, Modifier.weight(1f))
                Text("${progreso.porcentaje} %", Modifier.padding(start = 12.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            }
        }
        Icon(Iconos.Desplegar, null, Modifier.padding(start = 12.dp, top = 4.dp).size(20.dp).rotate(if (abierto) 180f else 0f), tint = Paleta.Secundario)
    }
}
