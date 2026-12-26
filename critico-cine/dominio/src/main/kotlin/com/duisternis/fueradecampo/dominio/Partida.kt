package com.duisternis.fueradecampo.dominio

import kotlin.math.min
import kotlin.random.Random

/**
 * Compone partidas. [trampas] dice, para la lámina de cada término, qué otros términos son respuestas erróneas seguras:
 * así ninguna pregunta visual admite dos soluciones.
 */
class GeneradorPartidas(private val contenido: Contenido, private val juegos: Juegos, private val trampas: Map<String, List<String>>) {

    /** Láminas en las que un término, con seguridad, no aparece. */
    private val ajenas: Map<String, List<String>> =
        trampas.flatMap { (lamina, ids) -> ids.map { it to lamina } }.groupBy({ it.first }, { it.second })

    fun crear(modo: Modo, terminos: List<String>, azar: Random, cantidad: Int = RETOS): List<Ejercicio> = when (modo) {
        Modo.DIRECCION -> juegos.planos.shuffled(azar).take(5).map { Ejercicio.Dirigir(it) }
        Modo.MONTAJE -> {
            val montajes = juegos.montajes.shuffled(azar).take(3).map { montar(it, azar) }
            val cortes = juegos.cortes.shuffled(azar).take(3).map { Ejercicio.Cortar(it) }
            val deMontaje = contenido.terminos.filter { it.categoria == Categoria.MONTAJE }.map { it.id }.shuffled(azar)
            entrelazar(montajes + cortes + deMontaje.mapNotNull { ver(it, azar) }.take(2), azar)
        }
        Modo.REDACCION -> entrelazar(
            juegos.frases.shuffled(azar).take(4).map { completar(it, azar) } + juegos.fragmentos.shuffled(azar).take(4).map { Ejercicio.Cazar(it) }, azar,
        )
        Modo.CONTRARRELOJ -> rapidos(terminos, azar)
        Modo.RAPIDA, Modo.MODULO, Modo.DEBILES -> variados(terminos, azar, cantidad)
    }

    /** Solo retos de un toque. La lista es larga a propósito: la corta el reloj, no el contenido. */
    private fun rapidos(terminos: List<String>, azar: Random): List<Ejercicio> {
        val base = completarSet(terminos, 30, azar)
        val afirmaciones = juegos.afirmaciones.filter { a -> a.terminos.any { it in base } }.shuffled(azar).map { Ejercicio.Verdadero(it) }
        val unicos = base.mapIndexedNotNull { i, id -> if (i % 2 == 0) ver(id, azar) ?: definir(id, azar) else definir(id, azar) }
        return entrelazar((unicos + afirmaciones).distinctBy { it.clave }, azar)
    }

    private fun variados(terminos: List<String>, azar: Random, cantidad: Int): List<Ejercicio> {
        val base = completarSet(terminos, 6, azar)
        fun <T> suyos(lista: List<T>, de: (T) -> List<String>) = lista.filter { x -> de(x).any { it in base } }.shuffled(azar)

        val ver = base.mapNotNull { ver(it, azar) }
        val cual = base.shuffled(azar).mapNotNull { cual(it, azar) }
        val definiciones = base.shuffled(azar).map { definir(it, azar) }
        val escritos: List<List<Ejercicio>> = listOf(
            suyos(juegos.planos) { it.terminos }.map { Ejercicio.Dirigir(it) },
            suyos(juegos.cortes) { it.terminos }.map { Ejercicio.Cortar(it) },
            suyos(juegos.montajes) { it.terminos }.map { montar(it, azar) },
            suyos(juegos.fragmentos) { it.terminos }.map { Ejercicio.Cazar(it) },
            suyos(juegos.frases) { it.terminos }.map { completar(it, azar) },
        ).shuffled(azar)

        val elegidos = LinkedHashMap<String, Ejercicio>()
        fun sumar(lista: List<Ejercicio>, n: Int) = lista.filter { it.clave !in elegidos }.take(min(n, cantidad - elegidos.size)).forEach { elegidos[it.clave] = it }
        sumar(ver, 2)
        sumar(listOf(parejas(base, azar)), 1)
        sumar(suyos(juegos.afirmaciones) { it.terminos }.map { Ejercicio.Verdadero(it) }, 1)
        sumar(cual, 1)
        escritos.forEach { sumar(it, 1) }
        sumar(definiciones, 2)
        // Si el módulo no tiene bastantes retos escritos, se completa con reconocimiento.
        sumar(ver, 2); sumar(definiciones, 3); sumar(cual, 2); sumar(ver, cantidad); sumar(definiciones, cantidad)
        return entrelazar(elegidos.values.toList(), azar)
    }

    /** Nunca dos retos seguidos del mismo tipo si se puede evitar, y se empieza mirando. */
    private fun entrelazar(lista: List<Ejercicio>, azar: Random): List<Ejercicio> {
        val restantes = lista.shuffled(azar).toMutableList()
        val salida = ArrayList<Ejercicio>()
        while (restantes.isNotEmpty()) {
            val previo = salida.lastOrNull()
            val siguiente = when (previo) {
                null -> restantes.firstOrNull { it is Ejercicio.VerLamina }
                else -> {
                    // Del tipo que más abunda: así no se amontona al final.
                    val porTipo = restantes.filter { it::class != previo::class }.groupBy { it::class }
                    porTipo.maxByOrNull { it.value.size }?.value?.first()
                }
            } ?: restantes.first()
            salida += siguiente
            restantes -= siguiente
        }
        return salida
    }

    private fun completarSet(terminos: List<String>, minimo: Int, azar: Random): List<String> {
        val base = terminos.filter { it in contenido.terminoPorId }.distinct()
        if (base.size >= minimo) return base.shuffled(azar)
        val vecinos = base.flatMap { contenido.terminoPorId.getValue(it).relacionados }.filter { it !in base }.distinct().shuffled(azar)
        val fundamentos = contenido.modulos.first().terminos + contenido.modulos.flatMap { it.terminos }
        return (base.shuffled(azar) + vecinos + fundamentos).distinct().take(minimo)
    }

    private fun ver(id: String, azar: Random): Ejercicio.VerLamina? {
        val malas = trampas[id].orEmpty()
        if (malas.size < 3) return null
        return Ejercicio.VerLamina(id, (malas.shuffled(azar).take(3) + id).shuffled(azar))
    }

    private fun cual(id: String, azar: Random): Ejercicio.ElegirLamina? {
        if (trampas[id].orEmpty().size < 3) return null
        val malas = ajenas[id].orEmpty()
        if (malas.size < 3) return null
        return Ejercicio.ElegirLamina(id, (malas.shuffled(azar).take(3) + id).shuffled(azar))
    }

    /** Los distractores son de la misma familia: hay que leer la definición, no adivinar el tema. */
    private fun definir(id: String, azar: Random): Ejercicio.Definicion {
        val t = contenido.terminoPorId.getValue(id)
        val familia = contenido.terminos.filter { it.categoria == t.categoria && it.id != id }.map { it.id }.shuffled(azar)
        val cercanos = t.relacionados.filter { it in contenido.terminoPorId }.shuffled(azar)
        return Ejercicio.Definicion(id, ((cercanos.take(2) + familia).distinct().filter { it != id }.take(3) + id).shuffled(azar))
    }

    private fun parejas(base: List<String>, azar: Random): Ejercicio.Parejas {
        val cuatro = base.take(4)
        var derecha = cuatro.shuffled(azar)
        if (derecha == cuatro) derecha = derecha.reversed()
        return Ejercicio.Parejas(cuatro, derecha)
    }

    private fun completar(f: FraseIncompleta, azar: Random) = Ejercicio.Completar(f, (f.respuestas + f.sobrantes).shuffled(azar))

    private fun montar(e: EscenaPorMontar, azar: Random): Ejercicio.Montar {
        val orden = e.pasos.indices.toList()
        val mezcla = orden.shuffled(azar)
        return Ejercicio.Montar(e, if (mezcla == orden) mezcla.reversed() else mezcla)
    }

    companion object { const val RETOS = 10 }
}

/**
 * Conceptos con los que se compone una partida: primero lo que toca repasar o se resiste, luego lo ya visto y, al final,
 * algo nuevo del módulo en curso. Así jugar también hace avanzar la ruta.
 */
fun elegirTerminos(modo: Modo, modulo: Modulo?, enCurso: Modulo?, pendientes: List<String>, debiles: List<String>, vistos: Collection<String>, azar: Random): List<String> = when (modo) {
    Modo.MODULO -> modulo?.terminos.orEmpty()
    Modo.DEBILES -> debiles.take(8)
    Modo.CONTRARRELOJ -> (vistos + enCurso?.terminos.orEmpty()).distinct()
    else -> {
        val urgentes = (debiles.take(3) + pendientes.take(4)).distinct().take(5)
        val nuevos = enCurso?.terminos.orEmpty().filter { it !in vistos }.take(if (vistos.size < 6) 8 else 3)
        (urgentes + nuevos + (vistos - urgentes.toSet()).shuffled(azar)).take(9)
    }
}

/** Estado de una partida en curso. Inmutable: cada respuesta produce otro. */
data class Partida(
    val modo: Modo,
    val moduloId: String?,
    val cola: List<Ejercicio>,
    val total: Int = cola.size,
    val indice: Int = 0,
    val vidas: Int = VIDAS,
    val puntos: Int = 0,
    val combo: Int = 0,
    val mejorCombo: Int = 0,
    val aciertos: Int = 0,
    /** Retos fallados a la primera: vuelven una vez al final. */
    val fallados: Set<String> = emptySet(),
    val terminosBien: Set<String> = emptySet(),
    val terminosMal: Set<String> = emptySet(),
    /** Resultado del reto actual, o nulo si aún no se ha respondido. */
    val respuesta: Boolean? = null,
    /** Puntos que ha dado la última respuesta. */
    val ganados: Int = 0,
) {
    val conReloj get() = modo == Modo.CONTRARRELOJ
    val actual: Ejercicio? get() = cola.getOrNull(indice)
    val sinVidas get() = !conReloj && vidas <= 0
    val terminada get() = (sinVidas && respuesta == null) || indice >= cola.size
    val avance: Float get() = if (cola.isEmpty()) 1f else (indice + if (respuesta != null) 1 else 0).toFloat() / cola.size
    val esRepeticion: Boolean get() = actual?.clave in fallados && indice >= total

    /** [errados]: términos concretos que se han confundido; por defecto, todos los del reto si se falla. */
    fun responder(acierto: Boolean, errados: Set<String>? = null): Partida {
        val reto = actual ?: return this
        if (respuesta != null) return this
        val mal = errados ?: if (acierto) emptySet() else reto.terminos.toSet()
        val nuevoCombo = if (acierto) combo + 1 else 0
        val gana = when {
            !acierto -> 0
            esRepeticion -> BASE / 2
            else -> BASE + 2 * min(nuevoCombo - 1, 5)
        }
        return copy(
            respuesta = acierto,
            ganados = gana,
            puntos = puntos + gana,
            combo = nuevoCombo,
            mejorCombo = maxOf(mejorCombo, nuevoCombo),
            aciertos = aciertos + if (acierto && !esRepeticion) 1 else 0,
            vidas = if (acierto || conReloj) vidas else vidas - 1,
            fallados = if (acierto) fallados else fallados + reto.clave,
            cola = if (acierto || conReloj || esRepeticion) cola else cola + reto,
            terminosBien = terminosBien + (reto.terminos.toSet() - mal),
            terminosMal = terminosMal + mal,
        )
    }

    fun avanzar(): Partida = if (respuesta == null) this else copy(indice = indice + 1, respuesta = null, ganados = 0)

    /** [aTiempo] solo importa en contrarreloj, donde llegar al final del reloj es terminar. */
    fun resultado(): ResultadoPartida {
        val completada = if (conReloj) respondidos > 0 else !sinVidas && indice >= cola.size
        val estrellas = when {
            !completada -> 0
            conReloj -> when { aciertos >= 16 -> 3; aciertos >= 9 -> 2; aciertos >= 4 -> 1; else -> 0 }
            fallados.isEmpty() -> 3
            fallados.size * 5 <= total -> 2
            else -> 1
        }
        return ResultadoPartida(
            modo, moduloId, puntos + if (completada) estrellas * 5 else 0, aciertos, if (conReloj) respondidos else total, estrellas, mejorCombo, completada,
            terminosBien - terminosMal, terminosMal,
        )
    }

    private val respondidos get() = indice + if (respuesta != null) 1 else 0

    companion object {
        const val VIDAS = 5
        const val BASE = 10
        const val SEGUNDOS = 60
    }
}

data class ResultadoPartida(
    val modo: Modo, val moduloId: String?, val puntos: Int, val aciertos: Int, val total: Int, val estrellas: Int, val mejorCombo: Int, val completada: Boolean,
    val terminosBien: Set<String>, val terminosMal: Set<String>,
)

/** Partida ya terminada, tal como queda guardada. */
data class PartidaJugada(
    val dia: Long, val modo: Modo, val moduloId: String?, val puntos: Int, val aciertos: Int, val total: Int, val estrellas: Int, val mejorCombo: Int, val completada: Boolean,
)
