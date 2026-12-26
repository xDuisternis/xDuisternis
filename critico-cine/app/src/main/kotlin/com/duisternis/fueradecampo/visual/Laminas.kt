package com.duisternis.fueradecampo.visual

/** Catálogo completo: una lámina por término del glosario. */
object Laminas {
    val todas: Map<String, Lamina> by lazy { (laminasEncuadre + laminasLuz + laminasMovimiento + laminasMontaje + laminasSonido + laminasNarrativa + laminasContemporaneo).associateBy { it.id } }
    operator fun get(id: String): Lamina? = todas[id]
}
