package com.duisternis.fueradecampo.datos

import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.Json
import java.io.File
import com.duisternis.fueradecampo.dominio.ResultadoPartida
import com.duisternis.fueradecampo.dominio.PartidaJugada
import com.duisternis.fueradecampo.dominio.Modo
import com.duisternis.fueradecampo.dominio.ActividadDia
import android.database.sqlite.SQLiteDatabase
import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.duisternis.fueradecampo.dominio.Area
import com.duisternis.fueradecampo.dominio.Calificacion
import com.duisternis.fueradecampo.dominio.Caso
import com.duisternis.fueradecampo.dominio.Critica
import com.duisternis.fueradecampo.dominio.DiagnosticadorBorrador
import com.duisternis.fueradecampo.dominio.EstadoDominio
import com.duisternis.fueradecampo.dominio.Nivel
import com.duisternis.fueradecampo.dominio.Plantilla
import com.duisternis.fueradecampo.dominio.ResultadoCaso
import com.duisternis.fueradecampo.dominio.TipoCaso
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class PersistenciaTest {
    private val contexto = ApplicationProvider.getApplicationContext<Context>()
    private lateinit var bd: BaseDatos
    private lateinit var cuaderno: CuadernoRoom
    private lateinit var progreso: ProgresoRoom
    private val hoy = 20_000L
    private val caso = Caso("c", TipoCaso.OPCION, Area.SONIDO, Nivel.FUNDAMENTOS, "t", "e", "p", "x", listOf("silencio", "foley"))

    private fun abrir() {
        bd = BaseDatos.abrir(contexto, "prueba.db")
        cuaderno = CuadernoRoom(bd)
        progreso = ProgresoRoom(bd)
    }

    @Before fun preparar() { contexto.deleteDatabase("prueba.db"); abrir() }
    @After fun cerrar() { bd.close(); contexto.deleteDatabase("prueba.db") }

    @Test fun `la critica sobrevive al cierre de la app con todos sus campos`() = runBlocking {
        val original = Critica(
            plantilla = Plantilla.FESTIVAL, titulo = "Tres casas", anio = "2024", direccion = "Varias", guion = "g", fotografia = "f", montaje = "m",
            duracion = "90", corpus = "A\nB", tesis = "t", puestaEnEscena = "p", guionYRitmo = "gr", fotografiaYSonido = "fs", contexto = "c",
            limitaciones = "l", veredicto = "v", medios = 15, etiquetas = listOf("#Festival", "casa", "casa"), terminada = true,
        )
        val id = cuaderno.guardar(original, 1_000)
        bd.close(); abrir()
        assertEquals(original.copy(id = id, etiquetas = listOf("casa", "festival"), creada = 1_000, actualizada = 1_000), cuaderno.obtener(id))
    }

    @Test fun `actualizar conserva la fecha de creacion y no duplica`() = runBlocking {
        val id = cuaderno.guardar(Critica(titulo = "A"), 1_000)
        cuaderno.guardar(cuaderno.obtener(id)!!.copy(titulo = "B"), 2_000)
        val todas = cuaderno.buscar("").first()
        assertEquals(1, todas.size)
        assertEquals("B" to 1_000L, todas[0].titulo to todas[0].creada)
    }

    @Test fun `la busqueda ignora tildes y recorre texto y etiquetas`() = runBlocking {
        cuaderno.guardar(Critica(titulo = "El espíritu de la colmena", tesis = "La luz de miel encierra a la familia"), 1)
        cuaderno.guardar(Critica(titulo = "Otra", etiquetas = listOf("posguerra")), 2)
        assertEquals(1, cuaderno.buscar("ESPIRITU miel").first().size)
        assertEquals(listOf("Otra"), cuaderno.buscar("posguerra").first().map { it.titulo })
        assertEquals(0, cuaderno.buscar("miel posguerra").first().size)
        assertEquals(2, cuaderno.buscar("  ").first().size)
    }

    @Test fun `las versiones solo se crean si cambia el texto y restaurar no pierde trabajo`() = runBlocking {
        val id = cuaderno.guardar(Critica(titulo = "A", tesis = "primera"), 1)
        assertTrue(cuaderno.guardarVersion(cuaderno.obtener(id)!!, "Manual", 2))
        assertFalse(cuaderno.guardarVersion(cuaderno.obtener(id)!!, "Manual", 3))
        cuaderno.guardar(cuaderno.obtener(id)!!.copy(tesis = "segunda", etiquetas = listOf("x")), 4)

        val primera = cuaderno.versiones(id).first().single()
        val restaurada = cuaderno.restaurar(primera, 5)
        assertEquals("primera", restaurada.tesis)
        assertEquals(emptyList<String>(), restaurada.etiquetas)
        val versiones = cuaderno.versiones(id).first()
        assertEquals(listOf(2, 1), versiones.map { it.numero })
        assertEquals("segunda", versiones.first().critica.tesis)
    }

    @Test fun `eliminar arrastra etiquetas y versiones`() = runBlocking {
        val id = cuaderno.guardar(Critica(titulo = "A", etiquetas = listOf("noir")), 1)
        cuaderno.guardarVersion(cuaderno.obtener(id)!!, "Manual", 2)
        cuaderno.eliminar(id)
        assertNull(cuaderno.obtener(id))
        assertEquals(emptyList<String>(), cuaderno.etiquetas.first())
        assertEquals(0, cuaderno.versiones(id).first().size)
    }

    @Test fun `abrir una ficha la pone en practica una sola vez`() = runBlocking {
        progreso.registrarVista("silencio", hoy)
        progreso.registrarVista("silencio", hoy + 5)
        val ficha = progreso.fichas.first().getValue("silencio")
        assertEquals(EstadoDominio.EN_PRACTICA, ficha.estado)
        assertEquals(hoy + 1, ficha.vence)
    }

    @Test fun `un caso fallado debilita sus conceptos y cuenta como actividad`() = runBlocking {
        progreso.registrarCaso(caso, ResultadoCaso(false, 0.0), hoy)
        assertTrue(progreso.fichas.first().values.all { it.debil })
        progreso.registrarCaso(caso, ResultadoCaso(true, 1.0), hoy + 1)
        bd.close(); abrir()
        assertEquals(setOf("silencio", "foley"), progreso.fichas.first().keys)
        assertEquals(listOf(false, true), progreso.intentos.first().getValue("c").map { it.acierto })
        assertEquals(listOf(hoy to 1, hoy + 1 to 1), progreso.actividad.first().map { it.dia to it.casos })
    }

    @Test fun `releer una leccion no suma actividad`() = runBlocking {
        repeat(3) { progreso.registrarLeccion("mirar", hoy) }
        repeat(3) { progreso.registrarEscritura(hoy) }
        progreso.calificar("silencio", Calificacion.BIEN, hoy)
        val dia = progreso.actividad.first().single()
        assertEquals(listOf(1, 1, 1, 0), listOf(dia.lecciones, dia.escrituras, dia.repasos, dia.casos))
        assertEquals(setOf("mirar"), progreso.lecciones.first())
    }

    @Test fun `el historial de diagnosticos se guarda en orden inverso`() = runBlocking {
        val repositorio = DiagnosticoRoom(bd)
        val texto = "La película encierra a la madre en el borde del encuadre, porque la cámara se niega a cortar cuando los demás se ríen fuera de campo y la dejan sola en la mesa."
        val informe = DiagnosticadorBorrador(emptyList()).diagnosticar(texto)!!
        repositorio.guardar(texto, informe, 1); repositorio.guardar("$texto 2", informe, 2)
        val historial = repositorio.historial.first()
        assertEquals(listOf(2L, 1L), historial.map { it.fecha })
        assertEquals(informe.dimensiones.associate { it.dimension to it.puntos }, historial[0].puntuaciones)
    }

    @Test fun `una partida guarda su resultado y ajusta la memoria`() = runBlocking {
        val r = ResultadoPartida(Modo.MODULO, "mirar", 87, 8, 10, 2, 5, true, setOf("silencio"), setOf("foley"))
        progreso.registrarPartida(r, hoy)
        progreso.registrarPartida(r.copy(completada = false, puntos = 10, estrellas = 0), hoy)
        bd.close(); abrir()
        assertEquals(listOf(PartidaJugada(hoy, Modo.MODULO, "mirar", 87, 8, 10, 2, 5, true)), progreso.partidas.first().filter { it.completada })
        val dia = progreso.actividad.first().single()
        assertEquals(1 to 97, dia.partidas to dia.puntosJuego)
        assertTrue(progreso.fichas.first().getValue("foley").debil)
        assertFalse(progreso.fichas.first().getValue("silencio").debil)
    }

    /** La versión 1 ya está instalada en teléfonos reales: actualizar no puede borrar nada. */
    @Test fun `actualizar desde la version 1 conserva criticas y progreso`() = runBlocking {
        bd.close(); contexto.deleteDatabase("prueba.db")
        val esquema = Json.parseToJsonElement(File("schemas/com.duisternis.fueradecampo.datos.BaseDatos/1.json").readText()).jsonObject.getValue("database").jsonObject
        val archivo = contexto.getDatabasePath("prueba.db").apply { parentFile!!.mkdirs() }
        SQLiteDatabase.openOrCreateDatabase(archivo, null).use { v1 ->
            esquema.getValue("entities").jsonArray.map { it.jsonObject }.forEach { e ->
                val tabla = e.getValue("tableName").jsonPrimitive.content
                v1.execSQL(e.getValue("createSql").jsonPrimitive.content.replace("\${TABLE_NAME}", tabla))
                e["indices"]?.jsonArray?.forEach { v1.execSQL(it.jsonObject.getValue("createSql").jsonPrimitive.content.replace("\${TABLE_NAME}", tabla)) }
            }
            esquema.getValue("setupQueries").jsonArray.forEach { v1.execSQL(it.jsonPrimitive.content) }
            v1.execSQL("INSERT INTO ficha_repaso VALUES('silencio', 2, 4, 2.5, 1, 20001, 19997)")
            v1.execSQL("INSERT INTO actividad VALUES(19999, 5, 3, 1, 1)")
            v1.execSQL("INSERT INTO critica VALUES(7,'RESENA','La ciénaga','2001','','','','','','','calor','','','','','','',NULL,0,1,2,'la cienaga calor')")
            v1.version = 1
        }
        abrir()
        assertEquals("calor", cuaderno.obtener(7)!!.tesis)
        assertEquals(2, progreso.fichas.first().getValue("silencio").repeticiones)
        assertEquals(ActividadDia(19_999, 5, 3, 1, 1), progreso.actividad.first().single())
        assertEquals(0, progreso.partidas.first().size)
        progreso.registrarPartida(ResultadoPartida(Modo.RAPIDA, null, 50, 5, 10, 1, 2, true, setOf("silencio"), emptySet()), hoy)
        assertEquals(1, progreso.partidas.first().size)
    }
}
