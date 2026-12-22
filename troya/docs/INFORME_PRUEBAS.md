# Informe de pruebas

Versión 1.0.0 · 22 de diciembre de 2026

## Resumen

| Prueba | Resultado |
|---|---|
| Tipos (`npm run typecheck`) | Sin errores |
| Lógica, base de datos y servicios (`npm test`) | 79 de 79 |
| Servidor de IA (`cd backend && npm test`) | 4 de 4 |
| Recorridos completos en navegador (`npm run e2e`) | 11 de 11 |
| Pantallas a 320 × 568 | 28 sin desbordes ni textos cortados |
| Compilación, firma y alineación a 16 KB del APK | Correctas |
| Android | ANDROID_RESULT |

Todas las pruebas usan datos ficticios.

## Qué se comprueba

**Progresión.** Los casos de la especificación (12/12/12 con RIR 2 sube; 12/9/8 mantiene; 7/6/5 propone bajar), serie principal separada de las descargas, fallo, técnica, molestias, fatiga, estancamiento, vuelta tras un parón, saltos grandes en cargas pequeñas y ejercicios con peso por determinar.

**Que no se pierda nada.** Una sesión a medias sobrevive al cierre de la app. Las migraciones hacen copia previa, conservan los datos y se deshacen enteras si fallan. Exportar, borrar y restaurar devuelve exactamente lo mismo, y una copia dañada no toca lo que hay.

**Que no se duplique nada.** Pulsar dos veces *Comenzar* o *Terminar*, importar dos veces el mismo CSV de Hevy y recibir la misma sesión por API y por CSV.

**Recorridos en navegador.** Entrenamiento completo con temporizador y recarga a mitad, importación de Hevy, nutrición, peso, cintura y unidades, rutinas, copia, restauración y borrado, fotos y comparador, y El Entrenador. Además se bloquea y anota cualquier petición a internet: no hubo ninguna.

**Servicios reales.** Open Food Facts devolvió productos por código de barras y por texto. La API de Hevy rechazó una clave falsa y la app lo explicó.

## Android

ANDROID_DETAIL

## Qué no se ha probado

- **Un teléfono físico**: cámara, vibración, huella, compartir archivos y avisos con la pantalla apagada o con el ahorro de batería de cada fabricante.
- **La API de Hevy con una cuenta Pro.** La lectura de sesiones se probó con respuestas simuladas. El CSV no depende de ella.
- **El servidor de IA con una clave real de Anthropic.** Se probó con un cliente simulado.
- **Meses de uso real.**

## Repetirlas

```bash
npm run typecheck && npm test
npm run e2e
(cd backend && npm install && npm test)
```
