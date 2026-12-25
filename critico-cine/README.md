# Fuera de campo

App Android para aprender a escribir crítica de cine. Funciona sin conexión, está entera en español y no pide ningún permiso.

| Pestaña | Qué contiene |
|---|---|
| **Inicio** | Ruta de 21 módulos en tres niveles, con prerrequisitos y porcentaje de dominio; sesión del día; racha; repaso espaciado de conceptos |
| **Biblioteca** | 145 términos en 7 categorías: definición, función expresiva, ejemplo, error habitual y términos relacionados. Búsqueda instantánea y filtros |
| **Laboratorio** | 43 casos (25 decisiones formales, 10 falacias, 8 órdenes de argumento) y diagnóstico de borradores con rúbrica |
| **Cuaderno** | Editor con tres plantillas, autoguardado, historial de versiones, etiquetas, búsqueda y exportación a texto, Markdown y guion de voz en off |

Documentación: [investigación](docs/INVESTIGACION.md) y [arquitectura y esquema de datos](docs/ARQUITECTURA.md).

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

Los textos están en `datos/src/main/assets/contenido/` (JSON). `ContenidoTest` comprueba que no haya enlaces rotos, términos sin módulo, casos sin solución única ni respuestas que se adivinen por su longitud.

Tipografías: Newsreader e Inter, con licencia SIL Open Font License (`docs/fuentes`).
