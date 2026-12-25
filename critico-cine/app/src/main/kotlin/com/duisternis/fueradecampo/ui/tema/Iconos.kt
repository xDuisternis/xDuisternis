package com.duisternis.fueradecampo.ui.tema

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/** Iconos de trazo único: misma rejilla de 24, mismo grosor. */
object Iconos {
    val Inicio = trazo("M4,11l8,-7l8,7v9h-5v-6h-6v6h-5z")
    val Biblioteca = trazo("M4,5h5a3,3 0 0 1 3,3v12a3,3 0 0 0 -3,-2h-5z M20,5h-5a3,3 0 0 0 -3,3v12a3,3 0 0 1 3,-2h5z")
    val Laboratorio = trazo("M9,3h6 M10,3v6l-5,9a2,2 0 0 0 1.8,3h10.4a2,2 0 0 0 1.8,-3l-5,-9v-6 M7.5,15h9")
    val Cuaderno = trazo("M6,3h12v18h-12z M9,8h6 M9,12h6 M9,16h3")
    val Volver = trazo("M20,12h-15 M11,6l-6,6l6,6")
    val Cerrar = trazo("M6,6l12,12 M18,6l-12,12")
    val Hecho = trazo("M5,12.5l4.5,4.5l9.5,-9.5")
    val Anadir = trazo("M12,5v14 M5,12h14")
    val Buscar = trazo("M10.5,4a6.5,6.5 0 1 1 0,13a6.5,6.5 0 1 1 0,-13z M15.5,15.5l4.5,4.5")
    val Subir = trazo("M12,19v-14 M6,11l6,-6l6,6")
    val Bajar = trazo("M12,5v14 M6,13l6,6l6,-6")
    val Bloqueado = trazo("M6,11h12v9h-12z M8.5,11v-3a3.5,3.5 0 0 1 7,0v3")
    val Eliminar = trazo("M5,7h14 M9,7v-3h6v3 M7,7l1,13h8l1,-13")
    val Avanzar = trazo("M9,6l6,6l-6,6")
    val Desplegar = trazo("M6,9l6,6l6,-6")
    val Versiones = trazo("M12,4a8,8 0 1 1 0,16a8,8 0 1 1 0,-16z M12,8v4l3,2")
    val Exportar = trazo("M12,15v-11 M8,8l4,-4l4,4 M5,13v7h14v-7")
    val Diagnostico = trazo("M4,6h10 M4,11h7 M4,16h5 M14,16.5l2.5,2.5l4.5,-6")

    private fun trazo(datos: String): ImageVector = ImageVector.Builder(
        defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f,
    ).addPath(
        pathData = addPathNodes(datos),
        stroke = SolidColor(Color.White), strokeLineWidth = 1.6f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
    ).build()
}
