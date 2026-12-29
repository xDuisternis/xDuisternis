# Última fila para Android

Una ventana con la misma web de `ultima-fila/` dentro del APK. Funciona sin conexión salvo el buscador y el editor.
Android 8 o posterior. Solo pide permiso de Internet.

## Compilar

Hace falta el SDK de Android (`ANDROID_HOME`) y JDK 17 o posterior.

```
./gradlew assembleDebug
./gradlew assembleRelease -Pfirma=/ruta/a/firma.properties
```

La tarea `prepararWeb` copia la web al APK y le añade lo que solo existe en el teléfono: `web/movil.js`, `web/anthropic.js` y las fuentes.

`firma.properties` tiene tres líneas: `almacen` (archivo junto a él), `clave` y `alias`. No se sube al repositorio.
Una actualización solo se instala encima de la app si va firmada con la misma clave y con un `versionCode` mayor.

## Piezas

| Archivo | Función |
|---|---|
| `MainActivity.java` | La ventana, las barras del sistema, el botón atrás y los selectores de archivos |
| `Puente.java` | Lo que la web pide al teléfono (`window.Nativo`): guardar, compartir, copiar, clave cifrada |
| `web/movil.js` | La otra mitad del puente y el editor con clave propia |

- El cuaderno se guarda en `files/cuaderno`, un archivo por crítica, y entra en la copia de seguridad de Android. La clave no.
- Sin clave, los botones del editor abren la app de Claude con el encargo escrito. Con una clave de la API, las notas llegan a la app.
- El modelo se elige de la lista que da la propia API, así que no hay ninguno escrito en el código.

## Probar

`adb shell am instrument -w app.ultimafila/.PruebaTelefono` con la versión de depuración instalada.
