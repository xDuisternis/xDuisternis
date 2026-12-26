package com.duisternis.fueradecampo.ui.juegos

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.withTransform
import com.duisternis.fueradecampo.ui.LocalAjustes
import com.duisternis.fueradecampo.ui.tema.Paleta
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

enum class Humor { NEUTRO, ALEGRE, PIENSA, TRISTE }

private val Laton = Paleta.Acento
private val LatonOscuro = Color(0xFFA9862A)
private val Hierro = Color(0xFF3B3C47)
private val HierroClaro = Color(0xFF6B6D7D)
private val Caja = Color(0xFF50525F)
private val Hueso = Color(0xFFF4F1E8)

/** Lumi: un proyector con un solo ojo. Acompaña las partidas; nunca habla en lugar del contenido. */
@Composable
fun Lumi(humor: Humor, modifier: Modifier = Modifier) {
    val vivo = LocalAjustes.current.movimiento
    val reloj = if (vivo) rememberInfiniteTransition(label = "lumi").animateFloat(0f, 1f, infiniteRepeatable(tween(4000, easing = LinearEasing), RepeatMode.Restart), label = "t") else remember { mutableFloatStateOf(0.1f) }
    Canvas(modifier.aspectRatio(1f)) {
        val t by reloj
        val s = size.width / 100f
        withTransform({ scale(s, s, Offset.Zero) }) { proyector(humor, t) }
    }
}

private fun DrawScope.proyector(humor: Humor, t: Float) {
    val vaiven = sin(t * 4 * PI).toFloat()
    val salto = if (humor == Humor.ALEGRE) -4f * kotlin.math.abs(sin(t * 6 * PI).toFloat()) else 0.7f * vaiven
    val decae = if (humor == Humor.TRISTE) 3f else 0f
    drawOval(Color.Black.copy(alpha = 0.3f), Offset(27f, 93f), Size(46f, 5f))
    withTransform({ translate(0f, salto + decae) }) {
        // Patas
        val pata = Stroke(3.4f, cap = StrokeCap.Round)
        for (x in listOf(38f, 62f)) drawPath(Path().apply { moveTo(x, 78f); lineTo(x + (x - 50f) * 0.25f, 94f - salto - decae); lineTo(x + (x - 50f) * 0.25f + (if (x < 50) -4f else 4f), 94f - salto - decae) }, Hierro, style = pata)
        // Brazos
        fun brazo(lado: Float) {
            val h = Offset(50f + lado * 33f, 60f)
            val (codo, mano) = when (humor) {
                Humor.ALEGRE -> Offset(50f + lado * 43f, 52f) to Offset(50f + lado * (44f + 2f * vaiven), 34f)
                Humor.TRISTE -> Offset(50f + lado * 40f, 70f) to Offset(50f + lado * 37f, 81f)
                Humor.PIENSA -> if (lado > 0) Offset(92f, 72f) to Offset(73f, 76f) else Offset(8f, 68f) to Offset(14f, 78f)
                Humor.NEUTRO -> Offset(50f + lado * 42f, 68f) to Offset(50f + lado * 40f, 78f)
            }
            drawPath(Path().apply { moveTo(h.x, h.y); quadraticTo(codo.x, codo.y, mano.x, mano.y) }, HierroClaro, style = pata)
            drawCircle(Laton, 3.6f, mano)
        }
        brazo(-1f); brazo(1f)
        // Bobinas, con giro de proyección
        bobina(Offset(35f, 23f), 17f, t * 360f)
        bobina(Offset(68f, 27f), 12.5f, t * 360f + 20f)
        // Cuerpo
        val cuerpo = Path().apply { addRoundRect(RoundRect(Rect(17f, 37f, 83f, 82f), CornerRadius(13f))) }
        drawPath(cuerpo, Caja)
        clipPath(cuerpo) { drawRect(Hierro, Offset(17f, 71f), Size(66f, 12f)); drawRect(Color.White.copy(alpha = 0.12f), Offset(17f, 37f), Size(66f, 4f)) }
        for (y in listOf(47f, 52f, 57f)) drawLine(Laton, Offset(74f, y), Offset(79f, y), 1.8f, StrokeCap.Round)
        // Ojo
        val centro = Offset(47f, 56f)
        drawCircle(Laton, 17f, centro); drawCircle(LatonOscuro, 15.2f, centro)
        drawCircle(Hueso, 13.6f, centro)
        val mirada = when (humor) { Humor.PIENSA -> Offset(4.4f, -4.6f); Humor.TRISTE -> Offset(0f, 4f); else -> Offset(1.6f * vaiven, 0f) }
        drawCircle(Color(0xFF3A2C12), 7.2f, centro + mirada); drawCircle(Color(0xFF17171C), 4.6f, centro + mirada)
        drawCircle(Color.White, 1.9f, centro + mirada + Offset(-2.4f, -2.6f))
        val parpadea = (t * 4f) % 2f < 0.05f
        val caido = when { parpadea -> 1f; humor == Humor.TRISTE -> 0.42f; humor == Humor.PIENSA -> 0.24f; else -> 0f }
        if (caido > 0) clipPath(Path().apply { addOval(Rect(centro, 14f)) }) { rotate(if (humor == Humor.TRISTE) -12f else 0f, centro) { drawRect(Caja, Offset(centro.x - 18f, centro.y - 18f), Size(36f, 4f + 28f * caido)) } }
        // Boca
        val boca = Path().apply {
            when (humor) {
                Humor.ALEGRE -> { moveTo(41f, 75f); quadraticTo(47f, 82f, 53f, 75f); close() }
                Humor.TRISTE -> { moveTo(42f, 79f); quadraticTo(47f, 75f, 52f, 79f) }
                Humor.PIENSA -> { moveTo(43f, 77f); lineTo(50f, 76f) }
                Humor.NEUTRO -> { moveTo(42f, 76f); quadraticTo(47f, 79.5f, 52f, 76f) }
            }
        }
        if (humor == Humor.ALEGRE) drawPath(boca, Hueso) else drawPath(boca, Hueso, style = Stroke(1.9f, cap = StrokeCap.Round))
    }
}

private fun DrawScope.bobina(c: Offset, r: Float, giro: Float) {
    drawCircle(Laton, r, c)
    drawCircle(LatonOscuro, r - 1f, c, style = Stroke(2f))
    for (i in 0..4) { val a = (giro + i * 72f) * PI / 180; drawCircle(Color(0xFF17171C), r * 0.23f, c + Offset((cos(a) * r * 0.58f).toFloat(), (sin(a) * r * 0.58f).toFloat())) }
    drawCircle(Hierro, r * 0.16f, c)
}
