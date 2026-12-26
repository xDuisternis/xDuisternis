package com.duisternis.fueradecampo.visual

import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

fun color(hex: Long): Int = (0xFF000000 or hex).toInt()
fun conAlfa(c: Int, a: Float) = Color.argb((Color.alpha(c) * a.coerceIn(0f, 1f)).toInt(), Color.red(c), Color.green(c), Color.blue(c))
fun mezcla(a: Int, b: Int, t: Float): Int {
    val k = t.coerceIn(0f, 1f)
    fun m(x: Int, y: Int) = (x + (y - x) * k).toInt()
    return Color.argb(m(Color.alpha(a), Color.alpha(b)), m(Color.red(a), Color.red(b)), m(Color.green(a), Color.green(b)), m(Color.blue(a), Color.blue(b)))
}

const val BLANCO = -0x1
const val NEGRO = -0x1000000
val ORO = color(0xD4AF37)

/** Esquema de luz. [desde] apunta del sujeto a la fuente; [relleno] levanta las sombras; [contra] dibuja el borde. */
class Luz(
    val desde: V3 = v(-2, 3, -3),
    val clave: Float = 0.76f,
    val relleno: Float = 0.34f,
    val contra: Float = 0f,
    val dureza: Float = 0.5f,
    val color: Int = color(0xFFF1DC),
    val ambiente: Int = color(0xBFD0FF),
    val colorContra: Int = color(0xFFE9C4),
    val sombra: Float = 0.4f,
)

/** Etalonaje: se aplica a la imagen terminada, como en una sala de color. */
class Grado(
    val saturacion: Float = 1f,
    val exposicion: Float = 1f,
    val contraste: Float = 1f,
    val tinte: Int = BLANCO,
    val grano: Float = 0f,
    val vineta: Float = 0.25f,
) {
    val neutro get() = saturacion == 1f && exposicion == 1f && contraste == 1f && tinte == BLANCO

    fun filtro(): ColorMatrixColorFilter {
        val m = ColorMatrix().apply { setSaturation(saturacion) }
        val k = exposicion * contraste
        val d = 127f * (1 - contraste)
        m.postConcat(
            ColorMatrix(
                floatArrayOf(
                    k * Color.red(tinte) / 255f, 0f, 0f, 0f, d,
                    0f, k * Color.green(tinte) / 255f, 0f, 0f, d,
                    0f, 0f, k * Color.blue(tinte) / 255f, 0f, d,
                    0f, 0f, 0f, 1f, 0f,
                ),
            ),
        )
        return ColorMatrixColorFilter(m)
    }
}

/** Todo lo que se puede colocar en el set. */
sealed class Pieza3 { abstract val centro: V3 }
class Bola(val c: V3, val r: Float, val color: Int, val emite: Boolean = false) : Pieza3() { override val centro get() = c }
class Capsula(val a: V3, val b: V3, val ra: Float, val rb: Float, val color: Int, val emite: Boolean = false) : Pieza3() { override val centro = (a + b) * 0.5f }
class Cara(val p: List<V3>, val color: Int, val emite: Boolean = false, val borde: Int? = null, /** Luz directa forzada: los ojos no se apagan por estar de canto. */ val directa: Float? = null) : Pieza3() {
    override val centro = p.fold(V3(0f, 0f, 0f)) { s, q -> s + q } * (1f / p.size)
}
/** Varios volúmenes que se funden en uno: comparten silueta y luz. El eje [a]-[b] y [r] definen el sombreado. */
class Union(val partes: List<Pieza3>, val a: V3, val b: V3, val r: Float, val color: Int) : Pieza3() { override val centro = (a + b) * 0.5f }
class Trazo(val p: List<V3>, val color: Int, val grueso: Float, val directa: Float? = null) : Pieza3() { override val centro = p[p.size / 2] }

/** Conjunto que se ordena en profundidad como una sola cosa. [antes] se dibuja al fondo: suelos y paredes. */
class Grupo(val ref: V3, val piezas: List<Pieza3>, val antes: Boolean = false, val sombra: Boolean = true, val ordenar: Boolean = true)

class Pista(val nombre: String, val color: Int, val nivel: (Float) -> Float)
class Tramo(val nombre: String, val ancho: Float, val color: Int)

/**
 * Un fotograma en construcción. Las láminas llaman a sus funciones para montar el set y colocar la cámara;
 * después [pintar] lo proyecta. No guarda nada entre fotogramas.
 */
class Escena {
    var camara = Camara(v(0, 1.5, -4), v(0, 1.4, 0))
    var luz = Luz()
    var grado = Grado()
    var relacion = 16f / 9f
    var niebla = 0f
    var colorNiebla = color(0x1B2230)
    var cieloArriba = color(0x10141F)
    var cieloAbajo = color(0x2A3345)
    /** Segundos transcurridos desde el inicio de la lámina, no de la toma. */
    var total = 0f
    /** Contorno de tinta en metros: aspecto de dibujo. */
    var tinta = 0f
    /** Si es mayor que 0, la imagen se compone con tan pocas líneas como un vídeo doméstico. */
    var pixeles = 0

    private val grupos = ArrayList<Grupo>()
    private val puntos = ArrayList<Triple<V3, Float, Int>>()
    private val encima = ArrayList<(Canvas) -> Unit>()
    var sombraPared: Float? = null

    fun poner(ref: V3, piezas: List<Pieza3>, antes: Boolean = false, sombra: Boolean = true, ordenar: Boolean = true) { grupos += Grupo(ref, piezas, antes, sombra, ordenar) }
    fun poner(p: Pieza3, sombra: Boolean = true) = poner(p.centro, listOf(p), sombra = sombra)
    fun fondo(vararg p: Pieza3) = poner(v(0, 0, 0), p.toList(), antes = true, sombra = false, ordenar = false)
    /** Fuente visible: halo y, fuera de foco, círculo de desenfoque. */
    fun destello(en: V3, radio: Float, c: Int) { puntos += Triple(en, radio, c) }
    fun sobre(dibujo: (Canvas) -> Unit) { encima += dibujo }

    // ---------- Proyección y dibujo ----------

    private var ancho = 0f
    private var alto = 0f
    private var x0 = 0f
    private var y0 = 0f
    private var esc = 0f
    private val pincel = Paint(Paint.ANTI_ALIAS_FLAG)
    private val letra = Paint(Paint.ANTI_ALIAS_FLAG)
    private val camino = Path()

    /** Proporción de cuadro que ocupa el fotograma dentro de la lámina: las relaciones de aspecto se ven como bandas. */
    var cuadro = RectF(); private set
    private var lienzo = RectF()

    fun proyectar(p: V3): Triple<Float, Float, Float>? {
        val q = camara.aCamara(p)
        if (q.z < Camara.CERCA) return null
        return Triple(x0 + q.x / q.z * esc, y0 - q.y / q.z * esc, q.z)
    }

    fun pintar(lz: Canvas, w: Float, h: Float) {
        if (pixeles > 0) {
            val alto = pixeles
            pixeles = 0
            val mapa = android.graphics.Bitmap.createBitmap((alto * w / h).toInt(), alto, android.graphics.Bitmap.Config.ARGB_8888)
            pintar(Canvas(mapa), mapa.width.toFloat(), alto.toFloat())
            lz.drawBitmap(mapa, null, RectF(0f, 0f, w, h), Paint().apply { isFilterBitmap = false })
            return
        }
        lienzo = RectF(0f, 0f, w, h)
        val real = w / h
        cuadro = if (relacion >= real) RectF(0f, (h - w / relacion) / 2, w, (h + w / relacion) / 2) else RectF((w - h * relacion) / 2, 0f, (w + h * relacion) / 2, h)
        ancho = cuadro.width(); alto = cuadro.height()
        x0 = cuadro.centerX(); y0 = cuadro.centerY()
        esc = camara.escala(if (relacion >= 1f) w / (16f / 9f) else alto * 0.72f)

        lz.save()
        lz.clipRect(lienzo)
        lz.drawColor(NEGRO)
        val conFiltro = !grado.neutro
        lz.save()
        lz.clipRect(cuadro)
        if (conFiltro) lz.saveLayer(cuadro, Paint().apply { colorFilter = grado.filtro() })
        cielo(lz)
        grupos.filter { it.antes }.forEach { g -> dibujarGrupo(lz, g) }
        sombras(lz)
        val sueltos = grupos.filterNot { it.antes }.map { it to camara.aCamara(it.ref).z }.sortedByDescending { it.second }
        val luces = puntos.map { it to camara.aCamara(it.first).z }.sortedByDescending { it.second }
        var i = 0
        for ((g, z) in sueltos) {
            while (i < luces.size && luces[i].second >= z) halo(lz, luces[i++].first)
            dibujarGrupo(lz, g)
        }
        while (i < luces.size) halo(lz, luces[i++].first)
        if (conFiltro) lz.restore()
        acabado(lz)
        lz.restore()
        encima.forEach { it(lz) }
        lz.restore()
    }

    private fun cielo(lz: Canvas) {
        // El horizonte está donde se proyecta una dirección horizontal lejana: sube y baja con la inclinación.
        val f = camara.frente
        val plano = V3(f.x, 0f, f.z)
        if (plano.largo < 0.15f) { lz.drawColor(cieloAbajo); return }
        val lejos = camara.direccion(plano.unidad())
        val yh = if (lejos.z > 0.02f) y0 - lejos.y / lejos.z * esc else if (f.y > 0) cuadro.bottom + alto else cuadro.top - alto
        pincel.reset(); pincel.isAntiAlias = true
        pincel.shader = LinearGradient(0f, yh - alto * 1.1f, 0f, yh, cieloArriba, cieloAbajo, Shader.TileMode.CLAMP)
        lz.drawRect(cuadro, pincel)
        pincel.shader = null
    }

    private fun desenfoque(z: Float): Float =
        if (camara.apertura <= 0f) 0f else min(alto * 0.09f, camara.apertura * abs(1 / max(z, 0.1f) - 1 / max(camara.foco, 0.1f)) * alto * 0.16f)

    /** Un personaje está entero a foco o fuera de él: su distancia es la del grupo, no la de cada pieza. */
    private var zGrupo: Float? = null

    private fun preparar(z: Float) {
        pincel.reset(); pincel.isAntiAlias = true
        val r = desenfoque(zGrupo ?: z)
        if (r > 0.8f) pincel.maskFilter = BlurMaskFilter(r, BlurMaskFilter.Blur.NORMAL)
    }

    private fun lejania(c: Int, z: Float) = if (niebla <= 0f) c else mezcla(c, colorNiebla, 1 - exp(-niebla * max(0f, z)))

    private fun iluminar(base: Int, directa: Float): Int {
        val l = luz
        fun canal(b: Int, k: Int, a: Int) = (b * (l.clave * directa * k / 255f + l.relleno * a / 255f)).toInt().coerceIn(0, 255)
        return Color.argb(
            Color.alpha(base), canal(Color.red(base), Color.red(l.color), Color.red(l.ambiente)),
            canal(Color.green(base), Color.green(l.color), Color.green(l.ambiente)), canal(Color.blue(base), Color.blue(l.color), Color.blue(l.ambiente)),
        )
    }

    private fun dibujarGrupo(lz: Canvas, g: Grupo) {
        zGrupo = if (g.antes) null else camara.aCamara(g.ref).z
        val partes = if (g.ordenar && g.piezas.size > 1) g.piezas.sortedByDescending { camara.aCamara(it.centro).z } else g.piezas
        if (luz.contra > 0f && !g.antes) {
            // Contraluz: la silueta, desplazada hacia la fuente, asoma por detrás como un filo de luz.
            val c = conAlfa(luz.colorContra, luz.contra)
            val d = camara.direccion(luz.desde.unidad())
            val lado = if (d.z > 0) d.x else -d.x
            val filo = (camara.derecha * lado + camara.arriba * 0.8f).unidad() * 0.013f
            partes.forEach { silueta(lz, it, c, 0.003f, filo) }
        }
        if (tinta > 0f && !g.antes) partes.forEach { silueta(lz, it, NEGRO, tinta, V3(0f, 0f, 0f)) }
        partes.forEach { dibujar(lz, it) }
        zGrupo = null
    }

    private fun silueta(lz: Canvas, p: Pieza3, c: Int, mas: Float, filo: V3) {
        when (p) {
            is Bola -> { val q = proyectar(p.c + filo) ?: return; preparar(q.third); pincel.color = c; lz.drawCircle(q.first, q.second, (p.r + mas) * esc / q.third, pincel) }
            is Capsula -> { val z = trazarCapsula(p.a + filo, p.b + filo, p.ra + mas, p.rb + mas) ?: return; preparar(z); pincel.color = c; lz.drawPath(camino, pincel) }
            is Union -> p.partes.forEach { silueta(lz, it, c, mas, filo) }
            else -> Unit
        }
    }

    private fun dibujar(lz: Canvas, p: Pieza3) {
        when (p) {
            is Bola -> bola(lz, p)
            is Capsula -> capsula(lz, p)
            is Cara -> cara(lz, p)
            is Union -> union(lz, p)
            is Trazo -> {
                val q = p.p.map { proyectar(it) ?: return }
                camino.rewind(); q.forEachIndexed { i, (x, y, _) -> if (i == 0) camino.moveTo(x, y) else camino.lineTo(x, y) }
                val z = q[q.size / 2].third
                preparar(z)
                pincel.style = Paint.Style.STROKE; pincel.strokeCap = Paint.Cap.ROUND; pincel.strokeJoin = Paint.Join.ROUND
                pincel.strokeWidth = max(1f, p.grueso * esc / z); pincel.color = lejania(p.directa?.let { iluminar(p.color, it) } ?: p.color, z)
                lz.drawPath(camino, pincel)
            }
        }
    }

    /** Dirección de la luz vista desde la cámara: x derecha, y arriba, z hacia el espectador. */
    private fun luzVista(): V3 { val d = camara.direccion(luz.desde.unidad()); return V3(d.x, d.y, -d.z) }

    private fun paradas(terminador: Float): FloatArray {
        val m = entre(0.34f, 0.03f, luz.dureza)
        val c = terminador.coerceIn(0.05f, 0.95f)
        return floatArrayOf(0f, (c - m).coerceIn(0.01f, 0.97f), (c + m).coerceIn(0.03f, 0.99f), 1f)
    }

    private fun bola(lz: Canvas, p: Bola) {
        val (x, y, z) = proyectar(p.c) ?: return
        val r = p.r * esc / z
        preparar(z)
        if (p.emite) { pincel.color = lejania(p.color, z); lz.drawCircle(x, y, r, pincel); return }
        sombrearBola(x, y, r, z, p.color)
        lz.drawCircle(x, y, r, pincel)
    }

    private fun sombrearBola(x: Float, y: Float, r: Float, z: Float, c: Int) {
        val l = luzVista()
        val clara = lejania(iluminar(c, 1f), z)
        val oscura = lejania(iluminar(c, 0f), z)
        val k = hypot(l.x, l.y)
        // Con la fuente delante, el centro del degradado se acerca a ella; con la fuente detrás, solo queda un filo.
        val foco = if (l.z >= 0) 0.75f * k else 0.95f
        val fx = if (k < 0.01f) 0f else l.x / k
        val fy = if (k < 0.01f) 0f else -l.y / k
        pincel.shader = RadialGradient(
            x + fx * r * foco, y + fy * r * foco, r * (1 + foco),
            intArrayOf(clara, clara, oscura, oscura), paradas(0.36f + 0.5f * l.z), Shader.TileMode.CLAMP,
        )
    }

    private val suma = Path()

    private fun union(lz: Canvas, p: Union) {
        suma.rewind()
        p.partes.forEach { q ->
            when (q) {
                is Bola -> { val (x, y, z) = proyectar(q.c) ?: return; suma.addCircle(x, y, q.r * esc / z, Path.Direction.CW) }
                is Capsula -> { trazarCapsula(q.a, q.b, q.ra, q.rb) ?: return; suma.addPath(camino) }
                else -> Unit
            }
        }
        val (x, y, z) = proyectar(p.centro) ?: return
        preparar(z)
        if ((p.a - p.b).largo < 0.01f) sombrearBola(x, y, p.r * esc / z, z, p.color) else sombrearEje(p.a, p.b, p.r, z, p.color)
        lz.drawPath(suma, pincel)
    }

    private fun trazarCapsula(a: V3, b: V3, ra: Float, rb: Float): Float? {
        val p = proyectar(a) ?: return null
        val q = proyectar(b) ?: return null
        val r1 = ra * esc / p.third
        val r2 = rb * esc / q.third
        val dx = q.first - p.first
        val dy = q.second - p.second
        val d = hypot(dx, dy)
        camino.rewind()
        if (d <= abs(r1 - r2) + 0.01f) {
            if (r1 >= r2) camino.addCircle(p.first, p.second, r1, Path.Direction.CW) else camino.addCircle(q.first, q.second, r2, Path.Direction.CW)
        } else {
            val ang = Math.toDegrees(atan2(dy, dx).toDouble()).toFloat()
            val ap = Math.toDegrees(asin(((r1 - r2) / d).toDouble())).toFloat()
            camino.arcTo(RectF(p.first - r1, p.second - r1, p.first + r1, p.second + r1), ang + 90 - ap, 180 + 2 * ap, true)
            camino.arcTo(RectF(q.first - r2, q.second - r2, q.first + r2, q.second + r2), ang - 90 + ap, 180 - 2 * ap, false)
            camino.close()
        }
        return (p.third + q.third) / 2
    }

    private fun capsula(lz: Canvas, p: Capsula) {
        val z = trazarCapsula(p.a, p.b, p.ra, p.rb) ?: return
        preparar(z)
        if (p.emite) { pincel.color = lejania(p.color, z); lz.drawPath(camino, pincel); return }
        sombrearEje(p.a, p.b, max(p.ra, p.rb), z, p.color)
        lz.drawPath(camino, pincel)
    }

    private fun sombrearEje(ea: V3, eb: V3, radio: Float, z: Float, c: Int) {
        val a = proyectar(ea) ?: return
        val b = proyectar(eb) ?: return
        val l = luzVista()
        var nx = -(b.second - a.second)
        var ny = b.first - a.first
        val n = hypot(nx, ny)
        if (n < 0.5f) { nx = l.x; ny = -l.y } else { nx /= n; ny /= n }
        var lado = nx * l.x - ny * l.y
        if (lado < 0) { nx = -nx; ny = -ny; lado = -lado }
        val r = radio * esc / z
        val cx = (a.first + b.first) / 2
        val cy = (a.second + b.second) / 2
        val clara = lejania(iluminar(c, 1f), z)
        val oscura = lejania(iluminar(c, 0f), z)
        val frontal = l.z.coerceIn(-1f, 1f)
        pincel.shader = LinearGradient(
            cx + nx * r, cy + ny * r, cx - nx * r, cy - ny * r,
            intArrayOf(clara, clara, oscura, oscura), paradas(0.42f + 0.48f * frontal), Shader.TileMode.CLAMP,
        )
    }

    private fun cara(lz: Canvas, p: Cara) {
        val q = recortarCerca(p.p.map(camara::aCamara))
        if (q.size < 3) return
        camino.rewind()
        q.forEachIndexed { i, c ->
            val x = x0 + c.x / c.z * esc
            val y = y0 - c.y / c.z * esc
            if (i == 0) camino.moveTo(x, y) else camino.lineTo(x, y)
        }
        camino.close()
        val z = q.map { it.z }.average().toFloat()
        preparar(z)
        val base = if (p.emite) p.color else {
            var n = ((p.p[1] - p.p[0]) cruz (p.p[2] - p.p[0])).unidad()
            if ((n punto (camara.pos - p.centro)) < 0) n *= -1f
            iluminar(p.color, p.directa ?: (max(0f, n punto luz.desde.unidad()) * 0.8f + 0.12f))
        }
        // Las superficies largas se pierden en la distancia con un degradado, no por tramos.
        val cercano = q.minBy { it.z }
        val lejano = q.maxBy { it.z }
        if (niebla > 0f && lejano.z - cercano.z > 3f) {
            pincel.shader = LinearGradient(
                0f, y0 - cercano.y / cercano.z * esc, 0f, y0 - lejano.y / lejano.z * esc + 0.5f,
                intArrayOf(lejania(base, cercano.z), lejania(base, entre(cercano.z, lejano.z, 0.12f)), lejania(base, lejano.z)), floatArrayOf(0f, 0.6f, 1f), Shader.TileMode.CLAMP,
            )
        } else {
            pincel.color = lejania(base, z)
        }
        lz.drawPath(camino, pincel)
        if (p.borde != null) {
            pincel.shader = null; pincel.style = Paint.Style.STROKE; pincel.strokeWidth = max(1f, 0.012f * esc / z); pincel.color = lejania(p.borde, z)
            lz.drawPath(camino, pincel)
        }
    }

    private fun halo(lz: Canvas, d: Triple<V3, Float, Int>) {
        val (x, y, z) = proyectar(d.first) ?: return
        val borroso = desenfoque(z)
        val r = d.second * esc / z
        pincel.reset(); pincel.isAntiAlias = true
        if (borroso > r * 0.8f) {
            pincel.color = conAlfa(d.third, 0.55f)
            lz.drawCircle(x, y, r + borroso * 1.4f, pincel)
            return
        }
        pincel.shader = RadialGradient(x, y, r * 5, intArrayOf(conAlfa(d.third, 0.7f), conAlfa(d.third, 0.18f), conAlfa(d.third, 0f)), floatArrayOf(0f, 0.3f, 1f), Shader.TileMode.CLAMP)
        lz.drawCircle(x, y, r * 5, pincel)
        pincel.shader = null; pincel.color = mezcla(d.third, BLANCO, 0.5f)
        lz.drawCircle(x, y, r, pincel)
    }

    private fun poligono(p: List<V3>): Float? {
        val q = recortarCerca(p.map(camara::aCamara))
        if (q.size < 3) return null
        val xy = q.map { (x0 + it.x / it.z * esc) to (y0 - it.y / it.z * esc) }
        val area = xy.indices.sumOf { i -> val (a, b) = xy[i]; val (c, d) = xy[(i + 1) % xy.size]; (a * d - c * b).toDouble() }
        camino.rewind()
        (if (area >= 0) xy else xy.asReversed()).forEachIndexed { i, (x, y) -> if (i == 0) camino.moveTo(x, y) else camino.lineTo(x, y) }
        camino.close()
        return q[0].z
    }

    /** Sombras arrojadas: cada volumen se aplasta sobre el suelo (o la pared) siguiendo la dirección de la luz. */
    private fun sombras(lz: Canvas) {
        val l = luz.desde.unidad()
        if (luz.sombra <= 0f) return
        val pared = sombraPared
        fun caer(p: V3): V3 = if (pared != null) {
            val k = (pared - 0.02f - p.z) / min(-0.05f, l.z)
            p + l * k
        } else {
            val k = p.y / max(0.18f, l.y)
            V3(p.x - l.x * k, 0.004f, p.z - l.z * k)
        }
        // Todos los contornos giran en el mismo sentido: con relleno no nulo, sumarlos equivale a unirlos.
        val union = Path()
        var lejos = 0f
        fun echar(p: Pieza3) {
            val z = when (p) {
                is Capsula -> trazarCapsula(caer(p.a), caer(p.b), p.ra * 0.9f, p.rb * 0.9f)
                is Bola -> { val a = caer(p.c); trazarCapsula(a, a + V3(0.01f, 0f, 0f), p.r * 0.95f, p.r * 0.95f) }
                is Cara -> poligono(p.p.map(::caer))
                is Union -> { p.partes.forEach(::echar); null }
                is Trazo -> null
            } ?: return
            lejos = max(lejos, z)
            union.addPath(camino)
        }
        grupos.filter { !it.antes && it.sombra }.forEach { g -> g.piezas.forEach(::echar) }
        if (union.isEmpty) return
        pincel.reset(); pincel.isAntiAlias = true
        pincel.color = conAlfa(NEGRO, luz.sombra)
        val blando = (1 - luz.dureza) * alto * 0.022f + desenfoque(lejos)
        if (blando > 0.8f) pincel.maskFilter = BlurMaskFilter(blando, BlurMaskFilter.Blur.NORMAL)
        lz.drawPath(union, pincel)
    }

    private fun acabado(lz: Canvas) {
        if (grado.vineta > 0f) {
            pincel.reset(); pincel.isAntiAlias = true
            pincel.shader = RadialGradient(x0, y0, hypot(ancho, alto) * 0.56f, intArrayOf(0, 0, conAlfa(NEGRO, grado.vineta * 1.6f)), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
            lz.drawRect(cuadro, pincel)
        }
        if (grado.grano > 0f) grano(lz)
    }

    private fun grano(lz: Canvas) {
        val azar = java.util.Random((total * 12).toLong())
        pincel.reset()
        val lado = max(1f, alto / 190f)
        pincel.strokeWidth = lado
        val n = (grado.grano * 2600).toInt()
        for ((c, resto) in listOf(BLANCO to 0, NEGRO to 1)) {
            pincel.color = conAlfa(c, 0.16f + 0.14f * grado.grano)
            val xy = FloatArray(n + resto * 0)
            for (i in 0 until n / 2) { xy[2 * i] = cuadro.left + azar.nextFloat() * ancho; xy[2 * i + 1] = cuadro.top + azar.nextFloat() * alto }
            lz.drawPoints(xy, pincel)
        }
    }

    // ---------- Grafismo sobre la imagen. Coordenadas 0..1 de la lámina completa ----------

    private fun px(x: Float) = lienzo.width() * x
    private fun py(y: Float) = lienzo.height() * y

    fun texto(x: Float, y: Float, t: String, c: Int = BLANCO, cuerpo: Float = 0.07f, centro: Boolean = true, serifa: Boolean = false, cursiva: Boolean = false) = sobre { lz ->
        escribir(lz, x, y, t, c, cuerpo, centro, serifa, cursiva)
    }

    private fun escribir(lz: Canvas, x: Float, y: Float, t: String, c: Int, cuerpo: Float, centro: Boolean, serifa: Boolean = false, cursiva: Boolean = false) {
        letra.textAlign = if (centro) Paint.Align.CENTER else Paint.Align.LEFT
        letra.typeface = Tipografia.elegir(serifa, cursiva)
        letra.textSize = py(cuerpo); letra.color = c
        lz.drawText(t, px(x), py(y) + letra.textSize * 0.35f, letra)
    }

    fun flecha(x1: Float, y1: Float, x2: Float, y2: Float, c: Int = ORO, grueso: Float = 0.012f) = sobre { lz ->
        val a = px(x1); val b = py(y1); val d = px(x2); val e = py(y2)
        val ang = atan2(e - b, d - a)
        val punta = py(0.05f)
        pincel.reset(); pincel.isAntiAlias = true; pincel.color = c; pincel.style = Paint.Style.STROKE; pincel.strokeWidth = py(grueso)
        pincel.strokeCap = Paint.Cap.ROUND; pincel.strokeJoin = Paint.Join.ROUND
        camino.rewind(); camino.moveTo(a, b); camino.lineTo(d, e)
        for (s in listOf(-0.6f, 0.6f)) { camino.moveTo(d - cos(ang + s) * punta, e - sin(ang + s) * punta); camino.lineTo(d, e) }
        lz.drawPath(camino, pincel)
    }

    fun recuadro(x: Float, y: Float, w: Float, h: Float, c: Int = ORO, relleno: Boolean = false, grueso: Float = 0.009f, discontinuo: Boolean = false) = sobre { lz ->
        pincel.reset(); pincel.isAntiAlias = true; pincel.color = c
        if (!relleno) {
            pincel.style = Paint.Style.STROKE; pincel.strokeWidth = py(grueso)
            if (discontinuo) pincel.pathEffect = android.graphics.DashPathEffect(floatArrayOf(py(0.03f), py(0.025f)), 0f)
        }
        lz.drawRect(px(x), py(y), px(x + w), py(y + h), pincel)
    }

    fun linea(x1: Float, y1: Float, x2: Float, y2: Float, c: Int = ORO, grueso: Float = 0.008f, discontinua: Boolean = false) = sobre { lz ->
        pincel.reset(); pincel.isAntiAlias = true; pincel.color = c; pincel.style = Paint.Style.STROKE; pincel.strokeWidth = py(grueso); pincel.strokeCap = Paint.Cap.ROUND
        if (discontinua) pincel.pathEffect = android.graphics.DashPathEffect(floatArrayOf(py(0.03f), py(0.035f)), 0f)
        lz.drawLine(px(x1), py(y1), px(x2), py(y2), pincel)
    }

    /** Anillo alrededor de algo del set: lo sigue aunque se mueva la cámara. */
    fun senala(en: V3, radio: Float, c: Int = ORO) = sobre { lz ->
        val (x, y, z) = proyectar(en) ?: return@sobre
        pincel.reset(); pincel.isAntiAlias = true; pincel.color = c; pincel.style = Paint.Style.STROKE; pincel.strokeWidth = py(0.011f)
        lz.drawCircle(x, y, radio * esc / z, pincel)
    }

    fun disco(x: Float, y: Float, r: Float, c: Int) = sobre { lz -> pincel.reset(); pincel.isAntiAlias = true; pincel.color = c; lz.drawCircle(px(x), py(y), py(r), pincel) }

    fun velo(c: Int, alfa: Float) = sobre { lz -> pincel.reset(); pincel.color = conAlfa(c, alfa); lz.drawRect(lienzo, pincel) }

    /** Subtítulo de cine: lo que se oye decir. */
    fun subtitulo(t: String, y: Float = 0.9f) = sobre { lz ->
        letra.setShadowLayer(py(0.012f), 0f, 0f, NEGRO)
        escribir(lz, 0.5f, y, t, color(0xFFF6D8), 0.07f, true, serifa = true)
        letra.clearShadowLayer()
    }

    /** Arcos que salen de una fuente sonora colocada en el set. Fuera de cuadro, se dibujan entrando por el borde. */
    fun sonido(en: V3, t: Float, c: Int = ORO, fuerza: Float = 1f) = sobre { lz ->
        val q = proyectar(en)
        val x = (q?.first ?: (if (camara.aCamara(en).x > 0) cuadro.right + alto else cuadro.left - alto)).coerceIn(cuadro.left - alto * 0.08f, cuadro.right + alto * 0.08f)
        val y = (q?.second ?: y0).coerceIn(cuadro.top, cuadro.bottom)
        pincel.reset(); pincel.isAntiAlias = true; pincel.style = Paint.Style.STROKE; pincel.strokeWidth = alto * 0.012f
        for (i in 0..2) {
            val f = ((t * 0.9f + i / 3f) % 1f)
            pincel.color = conAlfa(c, (1 - f) * fuerza)
            lz.drawCircle(x, y, alto * (0.05f + 0.3f * f), pincel)
        }
    }

    /** Mesa de sonido al pie de la imagen: se lee de izquierda a derecha y el cabezal marca el presente. */
    fun pistas(vararg p: Pista, cortes: List<Float> = emptyList(), ventana: Float = 5f) {
        val t = total
        sobre { lz ->
            val altoPista = 0.115f
            val arriba = 1 - altoPista * p.size - 0.02f
            pincel.reset(); pincel.color = conAlfa(color(0x0D0D0F), 0.9f)
            lz.drawRect(0f, py(arriba), lienzo.right, lienzo.bottom, pincel)
            val izq = 0.24f
            val der = 0.98f
            val cabezal = izq + (der - izq) * 0.4f
            fun xDe(s: Float) = cabezal + (s - t) / ventana * (der - izq)
            p.forEachIndexed { i, pista ->
                val medio = arriba + 0.01f + altoPista * (i + 0.5f)
                escribir(lz, 0.02f, medio, pista.nombre, pista.color, 0.052f, false)
                pincel.reset(); pincel.isAntiAlias = true; pincel.strokeWidth = px(0.006f); pincel.strokeCap = Paint.Cap.ROUND
                val pasos = 62
                for (k in 0..pasos) {
                    val x = izq + (der - izq) * k / pasos
                    val s = t + (x - cabezal) / (der - izq) * ventana
                    val rejilla = Math.round(s * pasos / ventana)
                    val rugoso = 0.45f + 0.55f * abs(sin(rejilla * 12.9898f) * 43758.547f % 1f)
                    val n = (pista.nivel(s) * rugoso).coerceIn(0f, 1f)
                    val h = max(0.004f, altoPista * 0.42f * n)
                    pincel.color = conAlfa(pista.color, if (n < 0.02f) 0.25f else if (s <= t) 1f else 0.4f)
                    lz.drawLine(px(x), py(medio - h), px(x), py(medio + h), pincel)
                }
            }
            pincel.reset(); pincel.isAntiAlias = true; pincel.color = conAlfa(BLANCO, 0.5f); pincel.strokeWidth = py(0.006f)
            pincel.pathEffect = android.graphics.DashPathEffect(floatArrayOf(py(0.02f), py(0.02f)), 0f)
            cortes.forEach { c -> val x = xDe(c); if (x in izq..der) lz.drawLine(px(x), py(arriba), px(x), lienzo.bottom, pincel) }
            pincel.pathEffect = null; pincel.color = BLANCO; pincel.strokeWidth = py(0.009f)
            lz.drawLine(px(cabezal), py(arriba), px(cabezal), lienzo.bottom, pincel)
        }
    }

    /** Tira de montaje: los planos como bloques y el presente como un cabezal. */
    fun tira(tramos: List<Tramo>, cursor: Float, y: Float = 0.86f, alto: Float = 0.12f) = sobre { lz ->
        val suma = tramos.sumOf { it.ancho.toDouble() }.toFloat()
        var x = 0.03f
        val util = 0.94f
        pincel.reset(); pincel.color = conAlfa(color(0x0D0D0F), 0.85f); lz.drawRect(0f, py(y - 0.03f), lienzo.right, lienzo.bottom, pincel)
        tramos.forEach { b ->
            val w = util * b.ancho / suma
            pincel.reset(); pincel.isAntiAlias = true; pincel.color = b.color
            lz.drawRect(px(x) + 2, py(y), px(x + w) - 2, py(y + alto), pincel)
            if (b.nombre.isNotEmpty()) escribir(lz, x + w / 2, y + alto / 2, b.nombre, if (Color.luminance(b.color) > 0.35f) color(0x0D0D0F) else BLANCO, 0.052f, true)
            x += w
        }
        pincel.reset(); pincel.color = BLANCO; pincel.strokeWidth = py(0.012f)
        val c = px(0.03f + util * cursor.coerceIn(0f, 1f))
        lz.drawLine(c, py(y - 0.03f), c, py(y + alto + 0.02f), pincel)
    }

    /** Curva 0..1 con un punto que la recorre: tensión, arco, emoción. */
    fun curva(valores: List<Float>, avance: Float, x: Float = 0.06f, y: Float = 0.62f, w: Float = 0.88f, h: Float = 0.3f, c: Int = ORO) = sobre { lz ->
        fun punto(i: Int) = px(x + w * i / (valores.size - 1)) to py(y + h * (1 - valores[i]))
        pincel.reset(); pincel.isAntiAlias = true; pincel.style = Paint.Style.STROKE; pincel.strokeWidth = py(0.014f); pincel.strokeCap = Paint.Cap.ROUND; pincel.strokeJoin = Paint.Join.ROUND
        for (pasada in 0..1) {
            camino.rewind()
            val n = (valores.size - 1) * 12
            var ultimo = 0f to 0f
            val hasta = if (pasada == 0) n else (n * avance.coerceIn(0f, 1f)).toInt()
            for (k in 0..hasta) {
                val s = k / 12f
                val i = min(s.toInt(), valores.size - 2)
                val f = (s - i).let { it * it * (3 - 2 * it) }
                val a = punto(i); val b = punto(i + 1)
                val q = entre(a.first, b.first, s - i) to entre(a.second, b.second, f)
                if (k == 0) camino.moveTo(q.first, q.second) else camino.lineTo(q.first, q.second)
                ultimo = q
            }
            pincel.color = if (pasada == 0) conAlfa(BLANCO, 0.25f) else c
            lz.drawPath(camino, pincel)
            if (pasada == 1) { pincel.style = Paint.Style.FILL; lz.drawCircle(ultimo.first, ultimo.second, py(0.028f), pincel) }
        }
    }
}

/** Las tipografías se cargan una vez desde los recursos; sin ellas (pruebas puras) se usan las del sistema. */
object Tipografia {
    var interfaz: Typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    var serifa: Typeface = Typeface.SERIF
    var cursiva: Typeface = Typeface.create(Typeface.SERIF, Typeface.ITALIC)
    fun elegir(s: Boolean, i: Boolean) = if (i) cursiva else if (s) serifa else interfaz
}

internal fun raiz(x: Float) = sqrt(max(0f, x))
