package com.duisternis.fueradecampo.datos

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Embedded
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Relation
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.Transaction
import androidx.room.Update
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

data class CriticaConEtiquetas(
    @Embedded val critica: CriticaEntidad,
    @Relation(parentColumn = "id", entityColumn = "criticaId") val etiquetas: List<EtiquetaEntidad>,
)

@Dao
interface ProgresoDao {
    @Query("SELECT * FROM ficha_repaso") fun fichas(): Flow<List<FichaEntidad>>
    @Query("SELECT * FROM ficha_repaso WHERE terminoId = :id") suspend fun ficha(id: String): FichaEntidad?
    @Upsert suspend fun guardar(ficha: FichaEntidad)

    @Query("SELECT * FROM intento ORDER BY id") fun intentos(): Flow<List<IntentoEntidad>>
    @Insert suspend fun insertar(intento: IntentoEntidad)

    @Query("SELECT moduloId FROM leccion_leida") fun lecciones(): Flow<List<String>>
    @Query("SELECT COUNT(*) FROM leccion_leida WHERE moduloId = :id") suspend fun leccionLeida(id: String): Int
    @Upsert suspend fun guardar(leccion: LeccionEntidad)

    @Query("SELECT * FROM actividad ORDER BY dia") fun actividad(): Flow<List<ActividadEntidad>>
    @Query("SELECT * FROM actividad WHERE dia = :dia") suspend fun actividadDe(dia: Long): ActividadEntidad?
    @Upsert suspend fun guardar(actividad: ActividadEntidad)
}

@Dao
interface CuadernoDao {
    @Transaction
    @Query("SELECT * FROM critica ORDER BY actualizada DESC, id DESC")
    fun todas(): Flow<List<CriticaConEtiquetas>>

    @Transaction
    @Query("SELECT * FROM critica WHERE id = :id")
    suspend fun obtener(id: Long): CriticaConEtiquetas?

    @Insert suspend fun insertar(critica: CriticaEntidad): Long
    @Update suspend fun actualizar(critica: CriticaEntidad): Int
    @Query("DELETE FROM critica WHERE id = :id") suspend fun eliminar(id: Long)

    @Query("SELECT nombre FROM etiqueta GROUP BY nombre ORDER BY COUNT(*) DESC, nombre") fun etiquetas(): Flow<List<String>>
    @Query("DELETE FROM etiqueta WHERE criticaId = :id") suspend fun borrarEtiquetas(id: Long)
    @Insert suspend fun insertarEtiquetas(etiquetas: List<EtiquetaEntidad>)

    @Query("SELECT * FROM version_critica WHERE criticaId = :id ORDER BY numero DESC") fun versiones(id: Long): Flow<List<VersionEntidad>>
    @Query("SELECT * FROM version_critica WHERE criticaId = :id ORDER BY numero DESC LIMIT 1") suspend fun ultimaVersion(id: Long): VersionEntidad?
    @Insert suspend fun insertar(version: VersionEntidad): Long
}

@Dao
interface DiagnosticoDao {
    @Query("SELECT * FROM diagnostico ORDER BY fecha DESC, id DESC LIMIT 50") fun historial(): Flow<List<DiagnosticoEntidad>>
    @Insert suspend fun insertar(diagnostico: DiagnosticoEntidad)
    @Query("DELETE FROM diagnostico WHERE id = :id") suspend fun eliminar(id: Long)
}

@Database(
    entities = [
        FichaEntidad::class, IntentoEntidad::class, LeccionEntidad::class, ActividadEntidad::class,
        CriticaEntidad::class, EtiquetaEntidad::class, VersionEntidad::class, DiagnosticoEntidad::class,
    ],
    version = 1,
)
abstract class BaseDatos : RoomDatabase() {
    abstract fun progreso(): ProgresoDao
    abstract fun cuaderno(): CuadernoDao
    abstract fun diagnostico(): DiagnosticoDao

    companion object {
        fun abrir(contexto: Context, nombre: String = "fuera_de_campo.db"): BaseDatos =
            Room.databaseBuilder(contexto.applicationContext, BaseDatos::class.java, nombre).build()
    }
}
