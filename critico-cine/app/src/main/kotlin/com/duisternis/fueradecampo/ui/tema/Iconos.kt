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

    val Reproducir = trazo("M8,5.5l10,6.5l-10,6.5z")
    val Ojo = trazo("M3,12c2.4,-4.2 5.4,-6.2 9,-6.2s6.6,2 9,6.2c-2.4,4.2 -5.4,6.2 -9,6.2s-6.6,-2 -9,-6.2z M12,9.2a2.8,2.8 0 1 1 0,5.6a2.8,2.8 0 1 1 0,-5.6z")
    val Vida = lleno("M12,20.2l-7.3,-7.4a4.6,4.6 0 0 1 6.5,-6.5l0.8,0.8l0.8,-0.8a4.6,4.6 0 0 1 6.5,6.5z")
    val Estrella = lleno("M12,3.2l2.7,5.6l6.1,0.8l-4.5,4.3l1.1,6.1l-5.4,-3l-5.4,3l1.1,-6.1l-4.5,-4.3l6.1,-0.8z")
    val Racha = lleno("M12.6,2.6c0.6,3.4 -1.2,4.9 -2.9,6.8c-1.8,2 -3.4,3.9 -3.4,6.3a5.8,5.8 0 0 0 11.6,0.2c0.1,-2.3 -0.8,-4 -1.7,-5.4c-0.3,1.2 -0.8,2 -1.7,2.6c0.4,-4.3 -0.4,-8.2 -1.9,-10.5z")
    val Ajustes = trazo("M4,7h9 M17,7h3 M4,17h3 M11,17h9 M15,5a2,2 0 1 1 0,4a2,2 0 1 1 0,-4z M9,15a2,2 0 1 1 0,4a2,2 0 1 1 0,-4z")
    val Jugar = trazo("M4,9h16v11h-16z M4,9l1,-4.6l15,-1.4l0.4,3.4l-15.6,2.6 M9.4,4l-1.6,4 M14.6,3.5l-1.6,4")
    val Reloj = trazo("M12,6a7.5,7.5 0 1 1 0,15a7.5,7.5 0 1 1 0,-15z M12,9.5v4l2.6,1.8 M9.5,3h5")
    val Copa = trazo("M7,4h10v5a5,5 0 0 1 -10,0z M7,5.5h-3c0,3 1,4.6 3.4,5 M17,5.5h3c0,3 -1,4.6 -3.4,5 M12,14v4 M8.5,20.5h7 M9.5,20.5c0,-1.6 1,-2.5 2.5,-2.5s2.5,0.9 2.5,2.5")
    val Tijeras = trazo("M20,5l-11.4,9.4 M20,19l-11.4,-9.4 M6.5,5a2.6,2.6 0 1 1 0,5.2a2.6,2.6 0 1 1 0,-5.2z M6.5,13.8a2.6,2.6 0 1 1 0,5.2a2.6,2.6 0 1 1 0,-5.2z")

    private fun trazo(datos: String): ImageVector = ImageVector.Builder(
        defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f,
    ).addPath(
        pathData = addPathNodes(datos),
        stroke = SolidColor(Color.White), strokeLineWidth = 1.6f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round,
    ).build()

    private fun lleno(datos: String): ImageVector = ImageVector.Builder(
        defaultWidth = 24.dp, defaultHeight = 24.dp, viewportWidth = 24f, viewportHeight = 24f,
    ).addPath(pathData = addPathNodes(datos), fill = SolidColor(Color.White)).build()
}
