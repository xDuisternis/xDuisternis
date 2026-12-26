package com.duisternis.fueradecampo.datos

import androidx.room.withTransaction
import com.duisternis.fueradecampo.dominio.ActividadDia
import com.duisternis.fueradecampo.dominio.Calificacion
import com.duisternis.fueradecampo.dominio.Caso
import com.duisternis.fueradecampo.dominio.Critica
import com.duisternis.fueradecampo.dominio.CuadernoRepositorio
import com.duisternis.fueradecampo.dominio.DiagnosticoRepositorio
import com.duisternis.fueradecampo.dominio.Dimension
import com.duisternis.fueradecampo.dominio.FichaRepaso
import com.duisternis.fueradecampo.dominio.InformeDiagnostico
import com.duisternis.fueradecampo.dominio.Intento
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.PartidaJugada
import com.duisternis.fueradecampo.dominio.PlanificadorRepaso
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.dominio.ProgresoRepositorio
import com.duisternis.fueradecampo.dominio.RegistroDiagnostico
import com.duisternis.fueradecampo.dominio.ResultadoCaso
import com.duisternis.fueradecampo.dominio.ResultadoPartida
import com.duisternis.fueradecampo.dominio.VersionCritica
import com.duisternis.fueradecampo.dominio.coincide
import com.duisternis.fueradecampo.dominio.limpiarEtiqueta
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

class ProgresoRoom(private val bd: BaseDatos) : ProgresoRepositorio {
    private val dao = bd.progreso()

    override val fichas: Flow<Map<String, FichaRepaso>> = dao.fichas().map { l -> l.associate { it.terminoId to it.aDominio() } }
    override val intentos: Flow<Map<String, List<Intento>>> = dao.intentos().map { l ->
        l.map { Intento(it.casoId, it.dia, it.acierto, it.puntuacion, orden = it.id) }.groupBy { it.casoId }
    }
    override val lecciones: Flow<Set<String>> = dao.lecciones().map { it.toSet() }
    override val actividad: Flow<List<ActividadDia>> = dao.actividad().map { l ->
        l.map { ActividadDia(it.dia, it.repasos, it.casos, it.lecciones, it.escrituras, it.partidas, it.puntos) }
    }
    override val partidas: Flow<List<PartidaJugada>> = dao.partidas().map { l ->
        // Un modo retirado en una versión futura no debe impedir leer el historial.
        l.mapNotNull { p -> Modo.entries.firstOrNull { it.name == p.modo }?.let { PartidaJugada(p.dia, it, p.moduloId, p.puntos, p.aciertos, p.total, p.estrellas, p.mejorCombo, p.completada) } }
    }

    override suspend fun registrarVista(terminoId: String, hoy: Long) = bd.withTransaction {
        if (dao.ficha(terminoId) == null) dao.guardar(PlanificadorRepaso.ver(terminoId, hoy).aEntidad())
    }

    override suspend fun calificar(terminoId: String, calificacion: Calificacion, hoy: Long) = bd.withTransaction {
        aplicar(terminoId, calificacion, hoy)
        anotar(hoy) { it.copy(repasos = it.repasos + 1) }
    }

    override suspend fun marcarDominado(terminoId: String, hoy: Long) = bd.withTransaction {
        dao.guardar(PlanificadorRepaso.marcarDominado(terminoId, dao.ficha(terminoId)?.aDominio(), hoy).aEntidad())
    }

    override suspend fun volverAPracticar(terminoId: String, hoy: Long) = bd.withTransaction {
        dao.ficha(terminoId)?.let { dao.guardar(PlanificadorRepaso.volverAPracticar(it.aDominio(), hoy).aEntidad()) }
        Unit
    }

    /** Un caso también es práctica de recuerdo: actualiza la memoria de los términos que pone en juego. */
    override suspend fun registrarCaso(caso: Caso, resultado: ResultadoCaso, hoy: Long) = bd.withTransaction {
        dao.insertar(IntentoEntidad(casoId = caso.id, dia = hoy, acierto = resultado.acierto, puntuacion = resultado.puntuacion))
        val calificacion = if (resultado.acierto) Calificacion.BIEN else Calificacion.OTRA_VEZ
        caso.terminos.forEach { aplicar(it, calificacion, hoy) }
        anotar(hoy) { it.copy(casos = it.casos + 1) }
    }

    override suspend fun registrarLeccion(moduloId: String, hoy: Long) = bd.withTransaction {
        if (dao.leccionLeida(moduloId) == 0) {
            dao.guardar(LeccionEntidad(moduloId, hoy))
            anotar(hoy) { it.copy(lecciones = it.lecciones + 1) }
        }
    }

    override suspend fun registrarEscritura(hoy: Long) = bd.withTransaction {
        if ((dao.actividadDe(hoy)?.escrituras ?: 0) == 0) anotar(hoy) { it.copy(escrituras = 1) }
    }

    override suspend fun registrarPartida(resultado: ResultadoPartida, hoy: Long) = bd.withTransaction {
        val r = resultado
        dao.insertar(PartidaEntidad(dia = hoy, modo = r.modo.name, moduloId = r.moduloId, puntos = r.puntos, aciertos = r.aciertos, total = r.total, estrellas = r.estrellas, mejorCombo = r.mejorCombo, completada = r.completada))
        r.terminosBien.forEach { aplicar(it, Calificacion.BIEN, hoy) }
        r.terminosMal.forEach { aplicar(it, Calificacion.OTRA_VEZ, hoy) }
        anotar(hoy) { it.copy(partidas = it.partidas + if (r.completada) 1 else 0, puntos = it.puntos + r.puntos) }
    }

    private suspend fun aplicar(terminoId: String, calificacion: Calificacion, hoy: Long) {
        val previa = dao.ficha(terminoId)?.aDominio()
        dao.guardar(PlanificadorRepaso.calificar(terminoId, previa, calificacion, hoy).aEntidad())
    }

    private suspend fun anotar(hoy: Long, cambio: (ActividadEntidad) -> ActividadEntidad) =
        dao.guardar(cambio(dao.actividadDe(hoy) ?: ActividadEntidad(hoy)))
}

class CuadernoRoom(private val bd: BaseDatos) : CuadernoRepositorio {
    private val dao = bd.cuaderno()

    override fun buscar(consulta: String): Flow<List<Critica>> = dao.todas().map { lista ->
        lista.filter { coincide(it.critica.indice, consulta) }.map { it.aDominio() }
    }

    override val etiquetas: Flow<List<String>> = dao.etiquetas()

    override fun versiones(criticaId: Long): Flow<List<VersionCritica>> = dao.versiones(criticaId).map { l -> l.map { it.aDominio() } }

    override suspend fun obtener(id: Long): Critica? = dao.obtener(id)?.aDominio()

    override suspend fun guardar(critica: Critica, ahora: Long): Long = bd.withTransaction { escribir(critica, ahora) }

    private suspend fun escribir(critica: Critica, ahora: Long): Long {
        val etiquetas = critica.etiquetas.map(::limpiarEtiqueta).filter { it.isNotEmpty() }.distinct()
        val limpia = critica.copy(etiquetas = etiquetas, creada = if (critica.creada == 0L) ahora else critica.creada, actualizada = ahora)
        val id = if (limpia.id != 0L && dao.actualizar(limpia.aEntidad()) > 0) limpia.id else dao.insertar(limpia.aEntidad())
        dao.borrarEtiquetas(id)
        dao.insertarEtiquetas(etiquetas.map { EtiquetaEntidad(id, it) })
        return id
    }

    override suspend fun guardarVersion(critica: Critica, motivo: String, ahora: Long): Boolean = bd.withTransaction { archivar(critica, motivo, ahora) }

    private suspend fun archivar(critica: Critica, motivo: String, ahora: Long): Boolean {
        val ultima = dao.ultimaVersion(critica.id)
        if (ultima != null && Critica.decodificar(ultima.instantanea).mismoContenido(critica)) return false
        dao.insertar(VersionEntidad(criticaId = critica.id, numero = (ultima?.numero ?: 0) + 1, fecha = ahora, motivo = motivo, instantanea = Critica.codificar(critica)))
        return true
    }

    /** Antes de restaurar se archiva el texto vigente: ninguna restauración destruye trabajo. */
    override suspend fun restaurar(version: VersionCritica, ahora: Long): Critica = bd.withTransaction {
        val actual = checkNotNull(dao.obtener(version.criticaId)) { "La crítica ya no existe" }.aDominio()
        archivar(actual, "Antes de restaurar la versión ${version.numero}", ahora)
        val restaurada = version.critica.copy(id = actual.id, creada = actual.creada, terminada = false)
        escribir(restaurada, ahora)
        dao.obtener(actual.id)!!.aDominio()
    }

    override suspend fun eliminar(id: Long) = dao.eliminar(id)
}

class DiagnosticoRoom(bd: BaseDatos) : DiagnosticoRepositorio {
    private val dao = bd.diagnostico()

    override val historial: Flow<List<RegistroDiagnostico>> = dao.historial().map { l ->
        l.map {
            RegistroDiagnostico(
                it.id, it.fecha, it.texto,
                mapOf(Dimension.TESIS to it.tesis, Dimension.EVIDENCIA to it.evidencia, Dimension.PRECISION to it.precision, Dimension.TONO to it.tono),
            )
        }
    }

    override suspend fun guardar(texto: String, informe: InformeDiagnostico, ahora: Long) {
        val p = informe.dimensiones.associate { it.dimension to it.puntos }
        dao.insertar(
            DiagnosticoEntidad(
                fecha = ahora, texto = texto,
                tesis = p.getValue(Dimension.TESIS), evidencia = p.getValue(Dimension.EVIDENCIA),
                precision = p.getValue(Dimension.PRECISION), tono = p.getValue(Dimension.TONO),
            ),
        )
    }

    override suspend fun eliminar(id: Long) = dao.eliminar(id)
}

private fun FichaEntidad.aDominio() = FichaRepaso(terminoId, repeticiones, intervalo, facilidad, fallos, vence, ultimoRepaso)
private fun FichaRepaso.aEntidad() = FichaEntidad(terminoId, repeticiones, intervalo, facilidad, fallos, vence, ultimoRepaso)

private fun VersionEntidad.aDominio() = VersionCritica(id, criticaId, numero, fecha, motivo, Critica.decodificar(instantanea))

private fun CriticaConEtiquetas.aDominio() = with(critica) {
    Critica(
        id = id, plantilla = Plantilla.entries.firstOrNull { it.name == plantilla } ?: Plantilla.RESENA,
        titulo = titulo, anio = anio, direccion = direccion, guion = guion, fotografia = fotografia, montaje = montaje, duracion = duracion,
        corpus = corpus, tesis = tesis, puestaEnEscena = puestaEnEscena, guionYRitmo = guionYRitmo, fotografiaYSonido = fotografiaYSonido,
        contexto = contexto, limitaciones = limitaciones, veredicto = veredicto, medios = medios,
        etiquetas = this@aDominio.etiquetas.map { it.nombre }.sorted(), terminada = terminada, creada = creada, actualizada = actualizada,
    )
}

private fun Critica.aEntidad() = CriticaEntidad(
    id = id, plantilla = plantilla.name, titulo = titulo, anio = anio, direccion = direccion, guion = guion, fotografia = fotografia,
    montaje = montaje, duracion = duracion, corpus = corpus, tesis = tesis, puestaEnEscena = puestaEnEscena, guionYRitmo = guionYRitmo,
    fotografiaYSonido = fotografiaYSonido, contexto = contexto, limitaciones = limitaciones, veredicto = veredicto, medios = medios,
    terminada = terminada, creada = creada, actualizada = actualizada, indice = indice(),
)
