package com.duisternis.fueradecampo.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.os.SystemClock
import android.util.LruCache
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.core.content.res.ResourcesCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.duisternis.fueradecampo.R
import com.duisternis.fueradecampo.ui.tema.FormaBase
import com.duisternis.fueradecampo.ui.tema.Iconos
import com.duisternis.fueradecampo.ui.tema.Paleta
import com.duisternis.fueradecampo.visual.Escena
import com.duisternis.fueradecampo.visual.Lamina
import com.duisternis.fueradecampo.visual.Tipografia
import kotlin.math.max
import kotlin.math.roundToInt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext

/** Las láminas rotulan con las mismas letras que la interfaz. */
fun prepararTipografia(contexto: Context) {
    fun letra(recurso: Int, peso: Int, cuerpo: Int): Typeface? = runCatching {
        val base = ResourcesCompat.getFont(contexto, recurso) ?: return null
        Paint().apply { typeface = base; fontVariationSettings = "'wght' $peso, 'opsz' $cuerpo" }.typeface
    }.getOrNull()
    letra(R.font.inter, 600, 14)?.let { Tipografia.interfaz = it }
    letra(R.font.newsreader, 500, 24)?.let { Tipografia.serifa = it }
    letra(R.font.newsreader_cursiva, 500, 24)?.let { Tipografia.cursiva = it }
}

/** Mando de una proyección: por dónde va y si está en marcha. */
@Stable
class Proyector(corriendo: Boolean = true, instante: Float = 0f) {
    var corriendo by mutableStateOf(corriendo)
    /** Segundo que se ve en este momento, no el que se está dibujando. */
    var instante by mutableFloatStateOf(instante)
        internal set
    internal var salto: Float? = null

    fun ir(a: Float) { salto = a; instante = a }
}

@OptIn(ExperimentalCoroutinesApi::class)
private val cabina = Dispatchers.Default.limitedParallelism(3)
private const val PASO_MS = 41L

/**
 * Proyecta a 24 imágenes por segundo lo que pinta [dibujar]. El fotograma se compone fuera del hilo principal: la interfaz
 * nunca espera a la imagen, y la resolución baja sola en los teléfonos que no llegan.
 */
@Composable
private fun Pantalla(clave: Any, proyector: Proyector, ancho: Int, movimiento: Boolean, repintar: Any?, dibujar: (Canvas, Float, Float, Float) -> Unit, modifier: Modifier) {
    var imagen by remember(clave) { mutableStateOf<ImageBitmap?>(null) }
    val pintor by rememberUpdatedState(dibujar)
    val vida = LocalLifecycleOwner.current
    // En marcha, el bucle ya repinta por sí solo; en pausa hay que hacerlo cuando cambia algo.
    val enMarcha = movimiento && proyector.corriendo
    LaunchedEffect(clave, enMarcha, if (enMarcha) null else repintar, if (enMarcha) 0f else proyector.instante) {
        vida.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            withContext(cabina) {
                var w = ancho
                var pantallas = List(3) { Bitmap.createBitmap(w, w * 9 / 16, Bitmap.Config.ARGB_8888) }
                var i = 0
                var origen = SystemClock.uptimeMillis() - (proyector.instante * 1000).toLong()
                var media = 0f
                while (isActive) {
                    val inicio = SystemClock.uptimeMillis()
                    proyector.salto?.let { origen = inicio - (it * 1000).toLong(); proyector.salto = null }
                    val t = if (enMarcha) (inicio - origen) / 1000f else proyector.instante
                    val b = pantallas[i]
                    pintor(Canvas(b), b.width.toFloat(), b.height.toFloat(), t)
                    if (!isActive) break
                    imagen = b.asImageBitmap()
                    if (!enMarcha) break
                    if (proyector.salto == null) proyector.instante = t
                    i = (i + 1) % pantallas.size
                    val coste = SystemClock.uptimeMillis() - inicio
                    media = if (media == 0f) coste.toFloat() else media * 0.9f + coste * 0.1f
                    if (media > 34 && w > MINIMO) {
                        w = max(MINIMO, w * 3 / 4); media = 0f
                        pantallas = List(3) { Bitmap.createBitmap(w, w * 9 / 16, Bitmap.Config.ARGB_8888) }
                        i = 0
                    }
                    delay(max(1, PASO_MS - coste))
                }
            }
        }
    }
    Canvas(modifier.aspectRatio(16f / 9f)) {
        drawRect(Paleta.Superficie)
        imagen?.let { drawImage(it, dstSize = IntSize(size.width.roundToInt(), size.height.roundToInt()), filterQuality = FilterQuality.Medium) }
    }
}

private const val MINIMO = 400

/** Un set sin principio ni fin: lo usan los retos en los que quien juega mueve la cámara. */
@Composable
fun VistaEscena(clave: Any, modifier: Modifier = Modifier, repintar: Any? = null, montar: Escena.(Float) -> Unit) {
    val proyector = remember(clave) { Proyector() }
    Pantalla(clave, proyector, 720, LocalAjustes.current.movimiento, repintar, { lz, w, h, t -> Escena().apply { total = t; montar(t) }.pintar(lz, w, h) }, modifier.clip(FormaBase))
}

/**
 * Lámina animada con sus planos marcados abajo. Tocarla la detiene; si las animaciones están desactivadas, pasa al plano siguiente.
 * [forzada] ignora ese ajuste cuando el movimiento es la propia pregunta.
 */
@Composable
fun VistaLamina(
    lamina: Lamina, modifier: Modifier = Modifier, rotulos: Boolean = true, ancho: Int = 800, interactiva: Boolean = true, bucle: Boolean = true, forzada: Boolean = false,
    descripcion: String = lamina.pie, proyector: Proyector = remember(lamina) { Proyector() }, alAcabar: () -> Unit = {},
) {
    val movimiento = forzada || LocalAjustes.current.movimiento
    LaunchedEffect(lamina, movimiento) { if (!movimiento) proyector.ir(lamina.momento) }
    val fin by rememberUpdatedState(alAcabar)
    if (!bucle) LaunchedEffect(lamina) { snapshotFlow { proyector.instante >= lamina.duracion }.first { it }; proyector.corriendo = false; fin() }
    val pulsar = {
        if (movimiento) proyector.corriendo = !proyector.corriendo
        else { val i = tomaEn(lamina, proyector.instante); val s = (i + 1) % lamina.tomas.size; proyector.ir(lamina.inicio(s) + lamina.tomas[s].dura * 0.6f) }
    }
    Column(modifier) {
        Box(contentAlignment = Alignment.Center) {
            Pantalla(
                lamina, proyector, ancho, movimiento, null,
                { lz, w, h, t -> lamina.pintar(lz, w, h, if (bucle) t else t.coerceAtMost(lamina.duracion - 0.01f), rotulos) },
                Modifier.fillMaxWidth().clip(FormaBase).semantics { if (descripcion.isNotEmpty()) contentDescription = descripcion }
                    .then(if (interactiva) Modifier.clickable(role = Role.Button, onClickLabel = if (movimiento) "Pausar o seguir" else "Ver el plano siguiente") { pulsar() } else Modifier),
            )
            if (interactiva && movimiento && !proyector.corriendo) {
                Box(Modifier.size(52.dp).background(Paleta.Fondo.copy(alpha = 0.7f), CircleShape), Alignment.Center) { Icon(Iconos.Reproducir, null, Modifier.size(24.dp), tint = Paleta.Texto) }
            }
        }
        if (interactiva && lamina.tomas.size > 1) Tomas(lamina, proyector, Modifier.padding(top = 8.dp))
    }
}

private fun tomaEn(l: Lamina, instante: Float): Int { val t = instante % l.duracion; return l.tomas.indices.last { t >= l.inicio(it) - 0.001f } }

/** Un segmento por plano, proporcional a su duración: el propio montaje, a la vista. */
@Composable
private fun Tomas(l: Lamina, proyector: Proyector, modifier: Modifier) = Canvas(modifier.fillMaxWidth().height(3.dp)) {
    val hueco = 4.dp.toPx()
    val util = size.width - hueco * (l.tomas.size - 1)
    val t = proyector.instante % l.duracion
    var x = 0f
    l.tomas.forEachIndexed { i, toma ->
        val w = util * toma.dura / l.duracion
        val k = ((t - l.inicio(i)) / toma.dura).coerceIn(0f, 1f)
        drawRect(Paleta.Borde, Offset(x, 0f), Size(w, size.height))
        if (k > 0) drawRect(Paleta.Acento, Offset(x, 0f), Size(w * k, size.height))
        x += w + hueco
    }
}

/** Lámina con su comentario: la forma en que aparece en fichas, lecciones y casos resueltos. */
@Composable
fun LaminaComentada(lamina: Lamina, modifier: Modifier = Modifier, titulo: String = "Qué mirar") = Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
    VistaLamina(lamina, Modifier.fillMaxWidth())
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Icon(Iconos.Ojo, null, Modifier.padding(top = 1.dp).size(20.dp), tint = Paleta.Acento)
        Column {
            Text(titulo, Modifier.padding(bottom = 3.dp), style = MaterialTheme.typography.labelMedium, color = Paleta.Acento)
            Text(lamina.pie, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

private object Miniaturas {
    private val guardadas = LruCache<String, ImageBitmap>(70)
    fun tiene(l: Lamina): ImageBitmap? = guardadas[l.id]
    suspend fun de(l: Lamina): ImageBitmap = tiene(l) ?: withContext(cabina) {
        val b = Bitmap.createBitmap(320, 180, Bitmap.Config.ARGB_8888)
        l.pintar(Canvas(b), 320f, 180f, l.momento, false)
        b.asImageBitmap().also { guardadas.put(l.id, it) }
    }
}

/** Fotograma más representativo de una lámina. Decorativa: el texto que la acompaña ya la nombra. */
@Composable
fun Miniatura(lamina: Lamina, modifier: Modifier = Modifier, apagada: Boolean = false) {
    val imagen by produceState(Miniaturas.tiene(lamina), lamina.id) { value = Miniaturas.de(lamina) }
    Canvas(modifier.background(Paleta.Superficie)) {
        val m = imagen ?: return@Canvas
        // Llena el hueco sin deformar: recorta lo que sobra a los lados o por arriba.
        val escala = max(size.width / m.width, size.height / m.height)
        val w = m.width * escala
        val h = m.height * escala
        drawContext.canvas.save()
        drawContext.canvas.clipRect(0f, 0f, size.width, size.height)
        drawImage(m, dstOffset = androidx.compose.ui.unit.IntOffset(((size.width - w) / 2).roundToInt(), ((size.height - h) / 2).roundToInt()), dstSize = IntSize(w.roundToInt(), h.roundToInt()), filterQuality = FilterQuality.Medium)
        if (apagada) drawRect(Paleta.Fondo.copy(alpha = 0.72f))
        drawContext.canvas.restore()
    }
}
