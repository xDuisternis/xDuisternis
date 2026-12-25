package com.duisternis.fueradecampo

import com.duisternis.fueradecampo.dominio.Contenido
import com.duisternis.fueradecampo.dominio.normalizar
import com.duisternis.fueradecampo.datos.ContenidoLocal
import com.duisternis.fueradecampo.ui.inicio.ocultarNombre
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class PistaRepasoTest {
    private val contenido: Contenido = runBlocking { ContenidoLocal(ApplicationProvider.getApplicationContext<android.content.Context>().assets).cargar() }

    @Test
    fun `ninguna pista contiene el nombre del termino y todas siguen siendo legibles`() {
        contenido.terminos.forEach { t ->
            val pista = ocultarNombre(t, t.funcion) + " " + ocultarNombre(t, t.ejemplo)
            assertTrue("«${t.nombre}» aparece en su pista", " ${normalizar(pista)} ".contains(" ${normalizar(t.nombre)} ").not())
            assertTrue("La pista de «${t.nombre}» queda ilegible: $pista", Regex("\\[…]").findAll(pista).count() <= 6)
        }
    }
}
