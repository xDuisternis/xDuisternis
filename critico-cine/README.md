# Fuera de campo

App Android para aprender a escribir crítica de cine mirando y jugando. Funciona sin conexión, está entera en español y no pide ningún permiso.

| Pestaña | Qué contiene |
|---|---|
| **Inicio** | Ruta ilustrada de 21 módulos en tres niveles, con prerrequisitos y porcentaje de dominio; sesión del día; objetivo diario, racha, rangos y logros; repaso espaciado de conceptos |
| **Biblioteca** | 145 términos en 7 categorías, cada uno con una lámina animada que lo muestra en acción: definición, función expresiva, ejemplo, error habitual y términos relacionados. Búsqueda instantánea y filtros |
| **Laboratorio** | Juegos: partida rápida, contrarreloj, dirigir el plano, sala de montaje y mesa de redacción. Además, 43 casos (25 decisiones formales, 10 falacias, 8 órdenes de argumento) y diagnóstico de borradores con rúbrica |
| **Cuaderno** | Editor con tres plantillas, autoguardado, historial de versiones, etiquetas, búsqueda y exportación a texto, Markdown y guion de voz en off |

Documentación: [investigación](docs/INVESTIGACION.md) y [arquitectura y esquema de datos](docs/ARQUITECTURA.md).

## Juegos

Una partida son diez retos y cinco vidas. Lo que se falla vuelve al final y entra en el repaso del día siguiente.

| Reto | Qué se hace |
|---|---|
| Ver y nombrar | Reconocer el recurso de una lámina en movimiento |
| Elegir la lámina | Encontrar entre cuatro escenas la que corresponde a un término |
| Definición, verdadero o falso, parejas | Afinar el vocabulario y deshacer tópicos |
| Completar y cazar el error | Escribir con precisión y detectar qué no se sostiene |
| Montar | Ordenar cuatro viñetas y ver proyectada la escena |
| ¡Corten! | Parar una toma en el instante justo y ver el corte resultante |
| Dirigir | Mover la cámara, la luz y el foco de un plano hasta que cuente lo que se pide |

## Láminas

Las láminas son ilustraciones originales, dibujadas por la propia app a partir de una pequeña escena en tres dimensiones. No reproducen fotogramas de las películas citadas. Quien tenga desactivadas las animaciones del sistema las ve plano a plano, tocándolas.

## Compilar

Hace falta JDK 17 o superior y el SDK de Android con la plataforma 36. Indica la ruta del SDK en `ANDROID_HOME` o en `local.properties` (`sdk.dir=/ruta/al/sdk`).

```bash
cd critico-cine
./gradlew :dominio:test :datos:testDebugUnitTest :app:testDebugUnitTest
./gradlew :app:assembleRelease  # APK firmado
```

El APK queda en `app/build/outputs/apk/release/app-release.apk`. También puedes abrir la carpeta `critico-cine` en Android Studio.

El flujo [`android.yml`](../.github/workflows/android.yml) hace lo mismo en GitHub cada vez que cambia esta carpeta y adjunta el APK a la ejecución (pestaña **Actions**, apartado **Artifacts**).

## Instalar en el móvil

Android 8.0 o posterior.

- **Desde el teléfono:** abre el APK y acepta «Instalar aplicaciones desconocidas» para la app con la que lo abras.
- **Por cable:** `adb install -r app-release.apk`

La 2.0 se instala encima de la 1.0 y conserva críticas, versiones y progreso.

## Firma

`firma/pruebas.p12` es una **clave de pruebas pública**: está en el repositorio y su contraseña aparece en `app/build.gradle.kts`. Sirve para que cualquiera compile un APK instalable, no para publicar.

Para distribuir la app, crea tu clave:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore mi-clave.p12 -alias fueradecampo -keyalg RSA -keysize 4096 -validity 10000
```

y un archivo `keystore.properties` junto a este README (Git lo ignora):

```properties
storeFile=/ruta/a/mi-clave.p12
storePassword=…
keyAlias=fueradecampo
keyPassword=…
```

Android no deja actualizar una app firmada con otra clave: al cambiarla hay que desinstalar la versión de pruebas, y eso borra sus datos. Exporta antes tus críticas.

## Ampliar el contenido

Los textos están en `datos/src/main/assets/contenido/` (JSON). `ContenidoTest` comprueba que no haya enlaces rotos, términos sin módulo, casos sin solución única ni respuestas que se adivinen por su longitud. Los retos están en `juegos.json`; las láminas, en `app/src/main/kotlin/…/visual`, y `LaminasTest` falla si a un término le falta la suya. Para revisar cómo quedan todas:

```bash
./gradlew :app:testDebugUnitTest --tests '*HojaLaminas*' -Plaminas=todas  # app/build/hoja-todas-*.png
```

Tipografías: Newsreader e Inter, con licencia SIL Open Font License (`docs/fuentes`).
