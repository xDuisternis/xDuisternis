package com.duisternis.fueradecampo.dominio

import java.text.Normalizer
import java.util.Locale

private val MARCAS = Regex("\\p{Mn}+")
private val ESPACIOS = Regex("\\s+")

/** Minúsculas y sin diacríticos: «Fotografía» y «fotografia» deben encontrarse mutuamente. */
fun normalizar(texto: String): String =
    MARCAS.replace(Normalizer.normalize(texto, Normalizer.Form.NFD), "").lowercase(Locale.ROOT)

fun contarPalabras(texto: String): Int =
    texto.trim().split(ESPACIOS).count { p -> p.any { it.isLetterOrDigit() } }

/** Verdadero si todas las palabras de la consulta aparecen en el índice ya normalizado. */
fun coincide(indice: String, consulta: String): Boolean =
    normalizar(consulta).split(ESPACIOS).filter { it.isNotBlank() }.all { it in indice }

data class FiltroBiblioteca(
    val consulta: String = "",
    val categorias: Set<Categoria> = emptySet(),
    val niveles: Set<Nivel> = emptySet(),
    val estados: Set<EstadoDominio> = emptySet(),
) {
    val activos: Int get() = categorias.size + niveles.size + estados.size
}

class BuscadorBiblioteca(private val terminos: List<Termino>) {
    private val nombres = terminos.associate { it.id to normalizar("${it.nombre} ${it.ingles} ${it.formas.joinToString(" ")}") }
    private val indices = terminos.associate {
        it.id to nombres.getValue(it.id) + " " + normalizar("${it.definicion} ${it.pelicula}")
    }

    /** Dentro de cada grupo de filtros se suma (O); entre grupos se restringe (Y). */
    fun buscar(filtro: FiltroBiblioteca, estado: (String) -> EstadoDominio): List<Termino> {
        val candidatos = terminos.filter { t ->
            (filtro.categorias.isEmpty() || t.categoria in filtro.categorias) &&
                (filtro.niveles.isEmpty() || t.nivel in filtro.niveles) &&
                (filtro.estados.isEmpty() || estado(t.id) in filtro.estados) &&
                coincide(indices.getValue(t.id), filtro.consulta)
        }
        if (filtro.consulta.isBlank()) return candidatos
        // Primero lo que coincide en el nombre; después, lo que solo coincide en la definición o la película.
        return candidatos.sortedBy { if (coincide(nombres.getValue(it.id), filtro.consulta)) 0 else 1 }
    }
}
