package com.duisternis.fueradecampo.ui.inicio

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.EstadoAprendizaje
import com.duisternis.fueradecampo.dominio.CalculadoraDominio
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.ui.Apartado
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.EnlacesTerminos
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Panel
import com.duisternis.fueradecampo.ui.TituloSeccion
import com.duisternis.fueradecampo.ui.plural
import com.duisternis.fueradecampo.ui.tema.Paleta
import kotlinx.coroutines.launch

@Composable
fun PantallaModulo(id: String, datos: EstadoAprendizaje, contenedor: Contenedor, ir: Navegador) {
    val progreso = datos.niveles.flatMap { it.modulos }.first { it.modulo.id == id }
    val m = progreso.modulo
    Column {
        BarraSuperior("Nivel ${m.nivel.numero}: ${m.nivel.titulo}", ir::volver)
        Column(Modifier.verticalScroll(rememberScrollState()).padding(horizontal = Margen).padding(top = 8.dp, bottom = 40.dp)) {
            Text(m.titulo, style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(8.dp))
            Text(m.objetivo, style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
            Spacer(Modifier.height(18.dp))
            Barra(progreso.porcentaje)
            Spacer(Modifier.height(8.dp))
            Text(
                "${progreso.porcentaje} % de dominio. ${progreso.casosResueltos} de ${plural(m.casos.size, "caso acertado", "casos acertados")}, " +
                    "${progreso.terminosVistos} de ${plural(m.terminos.size, "término visto", "términos vistos")}.",
                style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario,
            )
            Spacer(Modifier.height(28.dp))

            if (!progreso.desbloqueado) {
                Panel {
                    Text("Módulo bloqueado", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(6.dp))
                    Text(
                        "Alcanza un ${CalculadoraDominio.UMBRAL} % de dominio en ${progreso.faltan.joinToString(" y ") { "«${it.titulo}»" }} para abrir la lección. " +
                            "Sus términos ya se pueden consultar en la Biblioteca y sus casos, en el Laboratorio.",
                        style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario,
                    )
                    Spacer(Modifier.height(14.dp))
                    BotonPrincipal("Ir a «${progreso.faltan.first().titulo}»", { ir.modulo(progreso.faltan.first().id) }, Modifier.fillMaxWidth())
                }
                return@Column
            }

            Column(verticalArrangement = Arrangement.spacedBy(26.dp)) {
                m.leccion.forEach { ParteLeccion(it.titulo, it.texto) }
            }
            Spacer(Modifier.height(24.dp))
            if (progreso.leccionLeida) {
                Text("Lección leída", style = MaterialTheme.typography.labelMedium, color = Paleta.Acento)
            } else {
                BotonPrincipal("Marcar lección como leída", { contenedor.ambito.launch { contenedor.progreso.registrarLeccion(m.id, datos.hoy) } }, Modifier.fillMaxWidth())
            }

            Spacer(Modifier.height(36.dp))
            TituloSeccion("Términos del módulo")
            Spacer(Modifier.height(8.dp))
            EnlacesTerminos(m.terminos.map { it to datos.contenido.terminoPorId.getValue(it).nombre }, datos::estado, ir::termino)

            Spacer(Modifier.height(32.dp))
            TituloSeccion("Práctica")
            Spacer(Modifier.height(12.dp))
            BotonPrincipal("Resolver ${plural(m.casos.size, "caso", "casos")}", { ir.practica(m.casos) }, Modifier.fillMaxWidth())

            Spacer(Modifier.height(32.dp))
            Panel {
                Apartado("Fuera de la app", m.ejercicio)
                Spacer(Modifier.height(16.dp))
                val plantilla = when (m.id) {
                    "secuencia" -> Plantilla.PUESTA_EN_ESCENA
                    "festival" -> Plantilla.FESTIVAL
                    else -> Plantilla.RESENA
                }
                BotonSecundario("Escribir en el Cuaderno", { ir.nuevaCritica(plantilla) }, Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun ParteLeccion(titulo: String, texto: String) = Column {
    Text(titulo, style = MaterialTheme.typography.headlineSmall)
    Spacer(Modifier.height(8.dp))
    Text(texto, style = MaterialTheme.typography.bodyLarge)
}
