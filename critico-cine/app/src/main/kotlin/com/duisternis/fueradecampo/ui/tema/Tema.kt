package com.duisternis.fueradecampo.ui.tema

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.Hyphens
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.duisternis.fueradecampo.R

object Paleta {
    val Fondo = Color(0xFF0D0D0F)
    val Superficie = Color(0xFF16161A)
    val Borde = Color(0xFF26262C)
    val Texto = Color(0xFFF5F5F7)
    val Secundario = Color(0xFF9E9EA7)
    val Acento = Color(0xFFD4AF37)
    /** Solo para señalar un fallo en los juegos. */
    val Fallo = Color(0xFFE0745F)
}

val FormaBase = RoundedCornerShape(4.dp)

@OptIn(ExperimentalTextApi::class)
private fun letra(recurso: Int, peso: Int, cuerpo: Float, estilo: FontStyle = FontStyle.Normal) = Font(
    recurso, FontWeight(peso), estilo,
    variationSettings = FontVariation.Settings(FontVariation.weight(peso), FontVariation.Setting("opsz", cuerpo)),
)

/** Newsreader ajusta su dibujo al tamaño óptico: contrastada en titulares, robusta en lectura. */
private val Titular = FontFamily(letra(R.font.newsreader, 500, 60f), letra(R.font.newsreader_cursiva, 500, 60f, FontStyle.Italic))
val Lectura = FontFamily(
    letra(R.font.newsreader, 400, 17f), letra(R.font.newsreader, 600, 17f),
    letra(R.font.newsreader_cursiva, 400, 17f, FontStyle.Italic),
)
private val Interfaz = FontFamily(letra(R.font.inter, 400, 14f), letra(R.font.inter, 500, 14f), letra(R.font.inter, 600, 14f))

private val parrafo = LineBreak.Paragraph

private val Tipos = Typography(
    displaySmall = TextStyle(fontFamily = Titular, fontWeight = FontWeight(500), fontSize = 38.sp, lineHeight = 42.sp, letterSpacing = (-0.5).sp, lineBreak = LineBreak.Heading),
    headlineMedium = TextStyle(fontFamily = Titular, fontWeight = FontWeight(500), fontSize = 30.sp, lineHeight = 35.sp, letterSpacing = (-0.3).sp, lineBreak = LineBreak.Heading),
    headlineSmall = TextStyle(fontFamily = Titular, fontWeight = FontWeight(500), fontSize = 23.sp, lineHeight = 28.sp, lineBreak = LineBreak.Heading),
    titleMedium = TextStyle(fontFamily = Lectura, fontWeight = FontWeight(600), fontSize = 18.sp, lineHeight = 24.sp),
    bodyLarge = TextStyle(fontFamily = Lectura, fontWeight = FontWeight(400), fontSize = 18.sp, lineHeight = 28.sp, lineBreak = parrafo, hyphens = Hyphens.Auto),
    bodyMedium = TextStyle(fontFamily = Interfaz, fontWeight = FontWeight(400), fontSize = 14.sp, lineHeight = 21.sp, lineBreak = parrafo),
    labelLarge = TextStyle(fontFamily = Interfaz, fontWeight = FontWeight(600), fontSize = 15.sp, lineHeight = 20.sp),
    labelMedium = TextStyle(fontFamily = Interfaz, fontWeight = FontWeight(500), fontSize = 13.sp, lineHeight = 18.sp),
    labelSmall = TextStyle(fontFamily = Interfaz, fontWeight = FontWeight(500), fontSize = 12.sp, lineHeight = 16.sp),
)

@Composable
fun TemaFueraDeCampo(contenido: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Paleta.Acento, onPrimary = Paleta.Fondo, secondary = Paleta.Acento, onSecondary = Paleta.Fondo,
            background = Paleta.Fondo, onBackground = Paleta.Texto, surface = Paleta.Fondo, onSurface = Paleta.Texto,
            surfaceVariant = Paleta.Superficie, onSurfaceVariant = Paleta.Secundario, outline = Paleta.Borde, outlineVariant = Paleta.Borde,
            surfaceContainer = Paleta.Superficie, surfaceContainerLow = Paleta.Superficie, surfaceContainerHigh = Paleta.Superficie,
            surfaceContainerHighest = Paleta.Superficie, surfaceContainerLowest = Paleta.Fondo, error = Paleta.Texto, onError = Paleta.Fondo,
        ),
        typography = Tipos,
    ) {
        CompositionLocalProvider(
            LocalContentColor provides Paleta.Texto,
            LocalTextSelectionColors provides TextSelectionColors(Paleta.Acento, Paleta.Acento.copy(alpha = 0.3f)),
            content = contenido,
        )
    }
}
