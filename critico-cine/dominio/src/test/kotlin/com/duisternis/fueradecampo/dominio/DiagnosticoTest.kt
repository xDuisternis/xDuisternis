package com.duisternis.fueradecampo.dominio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class DiagnosticoTest {
    private fun t(id: String, nombre: String, vararg formas: String) =
        Termino(id, nombre, "", Categoria.ENCUADRE, Nivel.FUNDAMENTOS, "", "", "", "", "", emptyList(), formas.toList())

    private val motor = DiagnosticadorBorrador(
        listOf(
            t("primer-plano", "Primer plano", "primeros planos"), t("primerisimo", "Primerísimo primer plano"), t("plano-fijo", "Plano fijo"),
            t("fuera-de-campo", "Fuera de campo"), t("vfx", "Efectos visuales (VFX)", "vfx"), t("tono", "Tono", "registro"),
        ),
    )
    private fun InformeDiagnostico.puntos(d: Dimension) = dimensiones.first { it.dimension == d }.puntos

    private val cartel = "Es una obra maestra absoluta que no deja indiferente a nadie. La fotografía es preciosa y las actuaciones son increíbles. " +
        "Me encantó y te mantiene pegado a la butaca. ¡Imprescindible! Una auténtica carta de amor al cine que hace reflexionar."

    private val sinopsis = "La película cuenta la historia de Marta, una mujer que descubre que su marido tiene otra familia. Entonces decide viajar a Lisboa. " +
        "Allí conoce a un pescador y se enamora de él. Después de perder a su padre, regresa a Madrid. Finalmente se casa con el pescador."

    private val critica = "La película convierte la espera en una forma de castigo, porque se niega a cortar cuando la madre deja de hablar. " +
        "En la escena de la cena, un plano fijo de dos minutos la mantiene en el borde del encuadre mientras los demás ríen fuera de campo. " +
        "Ese fuera de campo impide que compartamos la alegría: oímos una fiesta a la que ella ya no pertenece. " +
        "Cuando por fin llega el primer plano, su rostro ya no revela dolor, sino cálculo."

    @Test fun `un texto demasiado corto no se diagnostica`() {
        assertNull(motor.diagnosticar("Me gustó mucho la fotografía."))
        assertNull(motor.diagnosticar(""))
    }

    @Test fun `la frase de cartel suspende tono y tesis`() {
        val i = motor.diagnosticar(cartel)!!
        assertTrue("tono ${i.puntos(Dimension.TONO)}", i.puntos(Dimension.TONO) < 40)
        assertTrue("tesis ${i.puntos(Dimension.TESIS)}", i.puntos(Dimension.TESIS) < 40)
        assertNull(i.tesis)
        assertTrue(i.hallazgos.any { it.fragmento == "La fotografía es preciosa".substring(3) })
        assertTrue(i.frases.none { it.tipo == TipoFrase.FORMAL })
    }

    @Test fun `la sinopsis suspende evidencia y cada frase sobrante se senala`() {
        val i = motor.diagnosticar(sinopsis)!!
        assertTrue(i.puntos(Dimension.EVIDENCIA) < 25)
        assertTrue("sinopsis ${i.porcentajeSinopsis}", i.porcentajeSinopsis >= 80)
        assertTrue(i.hallazgos.count { it.dimension == Dimension.EVIDENCIA } >= 3)
    }

    @Test fun `un parrafo argumentado supera a los otros en todas las dimensiones`() {
        val buena = motor.diagnosticar(critica)!!
        for (otra in listOf(cartel, sinopsis).map { motor.diagnosticar(it)!! }) assertTrue(buena.global > otra.global + 25)
        Dimension.entries.forEach { assertTrue("$it ${buena.puntos(it)}", buena.puntos(it) >= 65) }
        assertNotNull(buena.tesis)
        assertEquals(setOf("plano-fijo", "fuera-de-campo", "primer-plano"), buena.terminos.toSet())
    }

    @Test fun `la forma larga de un termino no cuenta tambien como la corta`() {
        val i = motor.diagnosticar("El primerísimo primer plano de los ojos obliga a leer una decisión que nadie dice en voz alta, porque el resto del cuerpo ha desaparecido del encuadre en ese instante preciso.")!!
        assertEquals(listOf("primerisimo"), i.terminos)
    }

    @Test fun `los fragmentos conservan las tildes del original`() {
        val i = motor.diagnosticar("Todo resulta un clásico: la película tiene un guion sólido y una química entre los actores que funciona desde la primera escena hasta la última, sin que el montaje la estorbe nunca.")!!
        assertTrue(i.hallazgos.toString(), i.hallazgos.any { it.fragmento == "guion sólido" })
        assertTrue(i.hallazgos.any { it.fragmento == "química entre" })
    }

    @Test fun `las palabras corrientes no cuentan como terminos tecnicos`() {
        val i = motor.diagnosticar("El registro de la obra y el tono general de la propuesta quedan lejos de cualquier precedente conocido en la carrera de su autora, que ha trabajado casi siempre con otros materiales y otra gente.")!!
        assertEquals(emptyList<String>(), i.terminos)
    }
}
