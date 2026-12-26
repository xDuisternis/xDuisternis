package com.duisternis.fueradecampo.dominio

import kotlinx.coroutines.flow.Flow

interface ContenidoRepositorio {
    suspend fun cargar(): Contenido
    suspend fun juegos(): Juegos
}

interface ProgresoRepositorio {
    val fichas: Flow<Map<String, FichaRepaso>>
    val intentos: Flow<Map<String, List<Intento>>>
    val lecciones: Flow<Set<String>>
    val actividad: Flow<List<ActividadDia>>
    val partidas: Flow<List<PartidaJugada>>

    /** Primera apertura de una ficha: pasa de «Sin ver» a «En práctica» y entra en la cola de repaso. */
    suspend fun registrarVista(terminoId: String, hoy: Long)
    suspend fun calificar(terminoId: String, calificacion: Calificacion, hoy: Long)
    suspend fun marcarDominado(terminoId: String, hoy: Long)
    suspend fun volverAPracticar(terminoId: String, hoy: Long)
    suspend fun registrarCaso(caso: Caso, resultado: ResultadoCaso, hoy: Long)
    suspend fun registrarLeccion(moduloId: String, hoy: Long)
    suspend fun registrarEscritura(hoy: Long)
    /** Guarda la partida y lleva a la memoria lo que se ha acertado y fallado. */
    suspend fun registrarPartida(resultado: ResultadoPartida, hoy: Long)
}

interface CuadernoRepositorio {
    fun buscar(consulta: String): Flow<List<Critica>>
    val etiquetas: Flow<List<String>>
    fun versiones(criticaId: Long): Flow<List<VersionCritica>>
    suspend fun obtener(id: Long): Critica?
    /** Inserta o actualiza y devuelve el identificador. */
    suspend fun guardar(critica: Critica, ahora: Long): Long
    /** Crea una versión si el contenido cambió respecto a la última. Devuelve si la creó. */
    suspend fun guardarVersion(critica: Critica, motivo: String, ahora: Long): Boolean
    suspend fun restaurar(version: VersionCritica, ahora: Long): Critica
    suspend fun eliminar(id: Long)
}

data class RegistroDiagnostico(val id: Long, val fecha: Long, val texto: String, val puntuaciones: Map<Dimension, Int>)

interface DiagnosticoRepositorio {
    val historial: Flow<List<RegistroDiagnostico>>
    suspend fun guardar(texto: String, informe: InformeDiagnostico, ahora: Long)
    suspend fun eliminar(id: Long)
}
