package com.duisternis.fueradecampo.ui.inicio

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.duisternis.fueradecampo.Contenedor
import com.duisternis.fueradecampo.dominio.Calificacion
import com.duisternis.fueradecampo.dominio.FichaRepaso
import com.duisternis.fueradecampo.dominio.PlanificadorRepaso
import com.duisternis.fueradecampo.dominio.Termino
import com.duisternis.fueradecampo.ui.Apartado
import com.duisternis.fueradecampo.ui.Barra
import com.duisternis.fueradecampo.ui.BarraSuperior
import com.duisternis.fueradecampo.ui.BotonPrincipal
import com.duisternis.fueradecampo.ui.BotonSecundario
import com.duisternis.fueradecampo.ui.LaminaComentada
import com.duisternis.fueradecampo.ui.Margen
import com.duisternis.fueradecampo.ui.Navegador
import com.duisternis.fueradecampo.ui.Vacio
import com.duisternis.fueradecampo.ui.VistaLamina
import com.duisternis.fueradecampo.ui.plural
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Laminas
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

data class Tarjeta(
    val termino: Termino,
    val ficha: FichaRepaso,
    /** Alterna la dirección del recuerdo: del nombre a la definición y de la función al nombre. */
    val pedirNombre: Boolean,
    val repetida: Boolean = false,
)

data class EstadoRepaso(
    val cola: List<Tarjeta> = emptyList(),
    val hechas: Int = 0,
    val total: Int = 0,
    val falladas: Int = 0,
    val revelada: Boolean = false,
    val listo: Boolean = false,
)

class RepasoViewModel(private val contenedor: Contenedor, guardado: SavedStateHandle) : ViewModel() {
    val soloDebiles: Boolean = guardado["debiles"] ?: false
    val hoy = contenedor.hoy.value
    var estado by mutableStateOf(EstadoRepaso())
        private set

    init {
        viewModelScope.launch {
            val datos = contenedor.aprendizaje.filterNotNull().first()
            val fichas = if (soloDebiles) datos.debiles else datos.pendientes
            val cola = fichas.take(MAXIMO).map { Tarjeta(datos.contenido.terminoPorId.getValue(it.terminoId), it, pedirNombre = it.repeticiones % 2 == 1) }
            estado = EstadoRepaso(cola = cola, total = cola.size, listo = true)
        }
    }

    fun revelar() { estado = estado.copy(revelada = true) }

    fun calificar(calificacion: Calificacion) {
        val tarjeta = estado.cola.firstOrNull() ?: return
        if (!estado.revelada) return
        // La repetición dentro de la sesión refuerza, pero solo la primera respuesta modifica el calendario.
        if (!tarjeta.repetida) contenedor.ambito.launch { contenedor.progreso.calificar(tarjeta.termino.id, calificacion, hoy) }
        val fallo = calificacion == Calificacion.OTRA_VEZ
        val resto = estado.cola.drop(1)
        estado = estado.copy(
            cola = if (fallo) resto + tarjeta.copy(repetida = true) else resto,
            hechas = if (fallo) estado.hechas else estado.hechas + 1,
            falladas = if (fallo && !tarjeta.repetida) estado.falladas + 1 else estado.falladas,
            revelada = false,
        )
    }

    fun plazo(tarjeta: Tarjeta, calificacion: Calificacion): String {
        if (tarjeta.repetida) return if (calificacion == Calificacion.OTRA_VEZ) "ahora" else "listo"
        if (calificacion == Calificacion.OTRA_VEZ) return "ahora"
        val dias = PlanificadorRepaso.calificar(tarjeta.termino.id, tarjeta.ficha, calificacion, hoy).vence - hoy
        return if (dias < 60) plural(dias.toInt(), "día", "días") else "${dias / 30} meses"
    }

    private companion object { const val MAXIMO = 20 }
}

@Composable
fun PantallaRepaso(vm: RepasoViewModel, ir: Navegador) {
    val e = vm.estado
    Column {
        BarraSuperior(if (vm.soloDebiles) "Conceptos débiles" else "Repaso espaciado", ir::volver) {
            if (e.total > 0) Text("${e.hechas} de ${e.total}", Modifier.padding(end = 16.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        }
        val tarjeta = e.cola.firstOrNull()
        when {
            !e.listo -> Unit
            e.total == 0 -> Vacio(
                "Nada que repasar hoy",
                "Los conceptos vuelven aquí cuando están a punto de olvidarse. Abre fichas nuevas en la Biblioteca y mañana empezarán a aparecer.",
            ) { BotonPrincipal("Abrir la Biblioteca", ir::biblioteca) }
            tarjeta == null -> Vacio(
                "Repaso terminado",
                if (e.falladas == 0) "Has recordado ${plural(e.total, "concepto", "conceptos")} a la primera."
                else "Has fallado ${plural(e.falladas, "concepto", "conceptos")} en el primer intento. El repaso de mañana insistirá en ${if (e.falladas == 1) "él" else "ellos"}.",
            ) { BotonPrincipal("Volver", ir::volver) }
            else -> {
                Barra(100 * e.hechas / e.total)
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = Margen, vertical = 28.dp)) { Contenido(tarjeta, e.revelada) }
                Column(Modifier.padding(horizontal = Margen).padding(top = 8.dp, bottom = 14.dp)) {
                    if (e.revelada) Calificaciones(vm, tarjeta) else BotonPrincipal("Mostrar respuesta", vm::revelar, Modifier.fillMaxWidth())
                }
            }
        }
    }
}

@Composable
private fun Contenido(tarjeta: Tarjeta, revelada: Boolean) {
    val t = tarjeta.termino
    Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
        if (tarjeta.pedirNombre) {
            Text("¿Qué término es?", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
            if (!revelada) {
                Laminas[t.id]?.takeIf { it.identificable }?.let { VistaLamina(it.pregunta, Modifier.fillMaxWidth(), rotulos = false, descripcion = "Lámina del término") }
                Apartado("Función expresiva", ocultarNombre(t, t.funcion))
                Apartado("Ejemplo: ${t.pelicula}", ocultarNombre(t, t.ejemplo))
            }
        } else {
            Text("Defínelo y di qué efecto produce", style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
        }
        if (!tarjeta.pedirNombre || revelada) Text(t.nombre, style = MaterialTheme.typography.displaySmall)
        if (revelada) Laminas[t.id]?.let { LaminaComentada(it) }
        if (!revelada) {
            Text("Respóndelo en voz alta antes de mirar: el esfuerzo de recordar es lo que fija el concepto.", style = MaterialTheme.typography.bodyMedium, color = Paleta.Secundario)
        } else {
            Apartado("Definición técnica", t.definicion)
            Apartado("Función expresiva", t.funcion)
            Apartado("Error habitual", t.error)
        }
    }
}

private const val HUECO = "[…]"
private val VOCALES = "aá eé ií oó uúü".split(' ').flatMap { grupo -> grupo.map { it to "[$grupo]" } }.toMap()

/** La pista no debe regalar la respuesta: se tapan el nombre, sus variantes y sus palabras significativas. */
internal fun ocultarNombre(t: Termino, texto: String): String {
    val palabras = t.nombre.split(' ', '/', '(', ')', ',').filter { it.length > 4 }
    val claves = (t.formas + palabras + t.nombre).distinct().sortedByDescending { it.length }
    return claves.fold(texto) { previo, clave ->
        // Las variantes se guardan sin tildes: cada vocal admite también su forma acentuada.
        val patron = clave.map { VOCALES[it.lowercaseChar()] ?: Regex.escape(it.toString()) }.joinToString("")
        previo.replace(Regex("(?<!\\p{L})$patron(?:s|es)?(?!\\p{L})", RegexOption.IGNORE_CASE), HUECO)
    }
}

@Composable
private fun Calificaciones(vm: RepasoViewModel, tarjeta: Tarjeta) {
    Text("¿Cómo lo has recordado?", Modifier.padding(bottom = 10.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Secundario)
    if (tarjeta.repetida) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BotonSecundario("Otra vez", { vm.calificar(Calificacion.OTRA_VEZ) }, Modifier.weight(1f))
            BotonPrincipal("Ahora sí", { vm.calificar(Calificacion.BIEN) }, Modifier.weight(1f))
        }
        return
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Calificacion.entries.forEach { c ->
            Column(
                Modifier.weight(1f).heightIn(min = 58.dp).clip(FormaBase).border(1.dp, if (c == Calificacion.BIEN) Paleta.Acento else Paleta.Borde, FormaBase)
                    .clickable(role = Role.Button) { vm.calificar(c) }.padding(vertical = 9.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(c.titulo, style = MaterialTheme.typography.labelMedium, textAlign = TextAlign.Center)
                Spacer(Modifier.height(2.dp))
                Text(vm.plazo(tarjeta, c), style = MaterialTheme.typography.labelSmall, color = Paleta.Secundario)
            }
        }
    }
}
