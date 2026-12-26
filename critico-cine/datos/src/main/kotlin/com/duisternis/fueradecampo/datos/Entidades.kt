package com.duisternis.fueradecampo.datos

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "ficha_repaso")
data class FichaEntidad(
    @PrimaryKey val terminoId: String,
    val repeticiones: Int,
    val intervalo: Int,
    val facilidad: Double,
    val fallos: Int,
    val vence: Long,
    val ultimoRepaso: Long,
)

@Entity(tableName = "intento", indices = [Index("casoId")])
data class IntentoEntidad(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val casoId: String,
    val dia: Long,
    val acierto: Boolean,
    val puntuacion: Double,
)

@Entity(tableName = "leccion_leida")
data class LeccionEntidad(@PrimaryKey val moduloId: String, val dia: Long)

@Entity(tableName = "actividad")
data class ActividadEntidad(
    @PrimaryKey val dia: Long,
    val repasos: Int = 0,
    val casos: Int = 0,
    val lecciones: Int = 0,
    val escrituras: Int = 0,
    @ColumnInfo(defaultValue = "0") val partidas: Int = 0,
    @ColumnInfo(defaultValue = "0") val puntos: Int = 0,
)

@Entity(tableName = "partida", indices = [Index("moduloId")])
data class PartidaEntidad(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val dia: Long,
    val modo: String,
    val moduloId: String?,
    val puntos: Int,
    val aciertos: Int,
    val total: Int,
    val estrellas: Int,
    val mejorCombo: Int,
    val completada: Boolean,
)

@Entity(tableName = "critica", indices = [Index("actualizada")])
data class CriticaEntidad(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val plantilla: String,
    val titulo: String,
    val anio: String,
    val direccion: String,
    val guion: String,
    val fotografia: String,
    val montaje: String,
    val duracion: String,
    val corpus: String,
    val tesis: String,
    val puestaEnEscena: String,
    val guionYRitmo: String,
    val fotografiaYSonido: String,
    val contexto: String,
    val limitaciones: String,
    val veredicto: String,
    val medios: Int?,
    val terminada: Boolean,
    val creada: Long,
    val actualizada: Long,
    /** Texto normalizado (sin tildes, en minúsculas) sobre el que se busca. */
    val indice: String,
)

@Entity(
    tableName = "etiqueta",
    primaryKeys = ["criticaId", "nombre"],
    indices = [Index("nombre")],
    foreignKeys = [ForeignKey(CriticaEntidad::class, ["id"], ["criticaId"], onDelete = ForeignKey.CASCADE)],
)
data class EtiquetaEntidad(val criticaId: Long, val nombre: String)

@Entity(
    tableName = "version_critica",
    indices = [Index("criticaId", "numero", unique = true)],
    foreignKeys = [ForeignKey(CriticaEntidad::class, ["id"], ["criticaId"], onDelete = ForeignKey.CASCADE)],
)
data class VersionEntidad(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val criticaId: Long,
    val numero: Int,
    val fecha: Long,
    val motivo: String,
    /** Instantánea completa en JSON: una versión no depende de cambios futuros del esquema. */
    val instantanea: String,
)

@Entity(tableName = "diagnostico", indices = [Index("fecha")])
data class DiagnosticoEntidad(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val fecha: Long,
    val texto: String,
    val tesis: Int,
    val evidencia: Int,
    val precision: Int,
    val tono: Int,
)
