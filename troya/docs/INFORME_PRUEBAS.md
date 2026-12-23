# Informe de pruebas

Versión 1.1.0 · 23 de diciembre de 2026

## Resumen

| Prueba | Resultado |
|---|---|
| Tipos (`npm run typecheck`) | Sin errores |
| Lógica, base de datos y servicios (`npm test`) | 88 de 88 |
| Servidor de IA (`cd backend && npm test`) | 4 de 4 |
| Recorridos completos en navegador (`npm run e2e`) | 14 de 14 |
| Pulsar los botones de 30 pantallas y de sus paneles | Más de 1.200 pulsaciones sin errores |
| Pantallas a 320 × 568 | 28 sin desbordes ni textos cortados |
| Compilación, firma y alineación a 16 KB del APK | Correctas |
| Android | Probado en emulador con Android 12 y 15; falta un teléfono físico |

Todas las pruebas usan datos ficticios.

## Qué se comprueba

**Progresión.** Los casos de la especificación (12/12/12 con RIR 2 sube; 12/9/8 mantiene; 7/6/5 propone bajar), serie principal separada de las descargas, fallo, técnica, molestias, fatiga, estancamiento, vuelta tras un parón, saltos grandes en cargas pequeñas y ejercicios con peso por determinar.

**Que no se pierda nada.** Una sesión a medias sobrevive al cierre de la app. Las migraciones hacen copia previa, conservan los datos y se deshacen enteras si fallan. Exportar, borrar y restaurar devuelve exactamente lo mismo, y una copia dañada no toca lo que hay.

**Que no se duplique nada.** Pulsar dos veces *Comenzar* o *Terminar*, importar dos veces el mismo CSV de Hevy y recibir la misma sesión por API y por CSV.

**Recorridos en navegador.** Entrenamiento completo con temporizador y recarga a mitad, tecleo y toques más rápidos que la pantalla, importación de Hevy, nutrición, peso, cintura y unidades, rutinas, copia, restauración y borrado, fotos y comparador, y El Entrenador. Además se bloquea y anota cualquier petición a internet: no hubo ninguna.

**Todos los botones.** Una prueba aparte abre cada pantalla, pulsa cada botón y los que aparecen después, y falla ante cualquier excepción. En las listas largas pulsa una muestra. Tarda varios minutos.

**Servicios reales.** Open Food Facts devolvió productos por código de barras y por texto. La API de Hevy rechazó una clave falsa y la app lo explicó.

## Android

Emuladores con Android 12 y Android 15 de 64 bits, sin aceleración, instalando el APK de producción firmado. El APK entregado es para procesadores ARM y el del emulador para x86; ambos llevan exactamente el mismo código de la app.

| Comprobado en Android | Resultado |
|---|---|
| Primer arranque, base de datos inicial, fuentes, silueta y gráficos | Correcto |
| Registrar una serie y matar la app: la sesión se recupera | Correcto |
| Aviso de fin de descanso con la app cerrada | Llegó |
| Recordatorios: alarmas solo en los días planificados | Correcto |
| Añadir una foto: se guarda en privado y no queda copia temporal | Correcto |
| Bloqueo de capturas en las pantallas de fotos | Correcto |
| Copia ZIP con foto, borrar todos los datos y restaurar | Todo recuperado |
| Importar un CSV de Hevy | Correcto |
| Teclado: no tapa los campos ni los botones | Correcto |
| Instalar una versión encima de otra | Conserva los datos |
| Barra inferior: las cinco pestañas, con toques reales | Correcto en la 1.0.1 |
| Empezar, continuar y descartar una sesión con toques reales | Correcto |
| 600 toques y gestos al azar | Sin cierres en Android 12 y en Android 15 |

**Pasos y gasto (1.1.0)**

| Comprobado | Resultado |
|---|---|
| Actualizar desde la 1.0.0 con un entrenamiento a medias | Conserva la sesión, la serie hecha y el descanso en marcha |
| Android 15: conectar Health Connect, con el permiso denegado y aceptado | Correcto; solo pide leer pasos |
| Pasos escritos por otra app en tres días distintos | Llegan con la suma correcta al volver a TROYA |
| El gasto de Nutrición e Inicio recoge sesión y pasos, y las partes suman el total | Correcto |
| *Sumar ejercicio a mi comida* | Sube el objetivo la mitad del ejercicio |
| Android 12 sin Health Connect | Lo explica y deja apuntar los pasos a mano |

Los pasos de otra app se simularon con una app auxiliar que escribe en Health Connect. Health Connect solo suma las apps que figuran entre sus fuentes de datos: si una no está, sus pasos no aparecen, y la pantalla lo avisa.

La imagen del emulador no trae galería, gestor de archivos ni teclado, así que esas partes se probaron con una pequeña app auxiliar que hace de selector y de teclado.

**Fallo que llegó a la versión 1.0.0**

Tocar cualquier pestaña de la barra inferior cerraba la app. La barra usaba una función de navegación que esta versión de Expo Router ya no entrega, y una conversión de tipos lo ocultaba al compilador. No se detectó porque las pruebas abrían las pantallas por su dirección en lugar de tocar la barra. Ahora la barra usa el tipo de la propia librería, así que un cambio así no compilaría, y hay una prueba que falla con la versión anterior.

**Fallos encontrados aquí y corregidos**

- Los pesos de cinco cifras (102,5) se veían cortados al registrar una serie.
- Al teclear más rápido que la pantalla, la serie siguiente podía quedarse con un peso a medio escribir. Ahora hay una prueba que lo reproduce.
- Android recortaba la fecha de Inicio y la «g» de los números grandes.
- Al cerrar el comparador, la lista de fotos dejaba de estar protegida frente a capturas.

## Qué no se ha probado

- **El contador de pasos del propio teléfono**, ni Google Fit, Samsung Health o un reloj reales. El emulador no camina.
- **Un teléfono físico**: cámara, vibración, huella, compartir archivos y avisos con la pantalla apagada o con el ahorro de batería de cada fabricante.
- **La API de Hevy con una cuenta Pro.** La lectura de sesiones se probó con respuestas simuladas. El CSV no depende de ella.
- **El servidor de IA con una clave real de Anthropic.** Se probó con un cliente simulado.
- **Meses de uso real.**

## Repetirlas

```bash
npm run typecheck && npm test
npm run e2e
npm run e2e -- "Todos los botones"   # recorrido largo
(cd backend && npm install && npm test)
```
