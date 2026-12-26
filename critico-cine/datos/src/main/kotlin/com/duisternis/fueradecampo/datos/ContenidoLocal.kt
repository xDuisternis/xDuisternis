package com.duisternis.fueradecampo.datos

import android.content.res.AssetManager
import com.duisternis.fueradecampo.dominio.Caso
import com.duisternis.fueradecampo.dominio.Categoria
import com.duisternis.fueradecampo.dominio.Contenido
import com.duisternis.fueradecampo.dominio.ContenidoRepositorio
import com.duisternis.fueradecampo.dominio.Juegos
import com.duisternis.fueradecampo.dominio.Modulo
import com.duisternis.fueradecampo.dominio.Termino
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

/** Lee el contenido didáctico empaquetado en la app. Se analiza una vez y se conserva en memoria. */
class ContenidoLocal(private val leer: (String) -> String) : ContenidoRepositorio {
    constructor(assets: AssetManager) : this({ ruta -> assets.open(ruta).bufferedReader().use { it.readText() } })

    private val candado = Mutex()
    private var contenido: Contenido? = null
    private var juegos: Juegos? = null

    override suspend fun cargar(): Contenido = candado.withLock {
        contenido ?: withContext(Dispatchers.IO) {
            Contenido(
                terminos = Categoria.entries.flatMap { json.decodeFromString<List<Termino>>(leer("contenido/terminos_${it.name.lowercase()}.json")) },
                casos = json.decodeFromString<List<Caso>>(leer("contenido/casos.json")),
                modulos = json.decodeFromString<List<Modulo>>(leer("contenido/modulos.json")),
            )
        }.also { contenido = it }
    }

    override suspend fun juegos(): Juegos = candado.withLock {
        juegos ?: withContext(Dispatchers.IO) { json.decodeFromString<Juegos>(leer("contenido/juegos.json")) }.also { juegos = it }
    }

    private companion object {
        val json = Json { ignoreUnknownKeys = false }
    }
}
