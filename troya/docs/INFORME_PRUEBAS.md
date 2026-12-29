# Informe de pruebas

Versión 1.3.0 · 29 de diciembre de 2026

## Resumen

| Prueba | Resultado |
|---|---|
| Tipos (`npm run typecheck`) | Sin errores |
| Lógica, base de datos y servicios (`npm test`) | 150 de 150 |
| Servidor de IA (`cd backend && npm test`) | 4 de 4 |
| Recorridos completos en navegador (`npm run e2e`) | 17 de 17 |
| Pulsar los botones de 33 pantallas y de sus paneles | 1.329 pulsaciones sin errores |
| Pantallas a 320 × 568 | 31 sin desbordes ni textos cortados |
| Compilación, firma y alineación a 16 KB del APK | Correctas |
| Android | Probado en emulador con Android 12 y 15; falta un teléfono físico |

Todas las pruebas usan datos ficticios.

## Qué se comprueba

**Progresión.** Los casos de la especificación (12/12/12 con RIR 2 sube; 12/9/8 mantiene; 7/6/5 propone bajar), serie principal separada de las descargas, fallo, técnica, molestias, fatiga, estancamiento, vuelta tras un parón, saltos grandes en cargas pequeñas y ejercicios con peso por determinar.

**Plan Heavy y descarga.** Una principal y como mucho una back-off, el hack squat conserva RIR 2, nunca se piden todas las series al fallo, activar y volver atrás conserva lo ganado, y la descarga no toca la rutina ni cuenta para récords.

**Volumen, fatiga y recomposición.** Qué serie cuenta y cuál es de relleno, media serie para los músculos que ayudan, reparto superior/pierna, y las combinaciones de peso, cintura y fuerza que la báscula confunde.

**Deshacer.** Cada cambio importante vuelve exactamente a como estaba, incluidas las filas borradas en cascada. Dos escrituras simultáneas no se pisan.

**Recuperación y discos.** La recuperación estimada baja al entrenar y vuelve con los días, los músculos que ayudan se cansan menos y el calentamiento no cuenta. Los discos por lado suman el peso exacto o avisan de lo que falta.

**Exportar e importar.** CSV y JSON de ida y vuelta idénticos, CSV retocado en Excel, y una copia de la 1.1.0 restaurada en la 1.2.0.

**Que no se pierda nada.** Una sesión a medias sobrevive al cierre de la app. Las migraciones hacen copia previa, conservan los datos y se deshacen enteras si fallan. Exportar, borrar y restaurar devuelve exactamente lo mismo, y una copia dañada no toca lo que hay.

**Que no se duplique nada.** Pulsar dos veces *Comenzar* o *Terminar*, importar dos veces el mismo CSV de Hevy y recibir la misma sesión por API y por CSV.

**Recorridos en navegador.** Entrenamiento completo con temporizador y recarga a mitad, serie completada en un toque, corrección, desmarcado y deshacer en plena sesión, plan Heavy y descarga, exportar, borrar e importar CSV, tecleo y toques más rápidos que la pantalla, importación de Hevy, nutrición, peso, cintura y unidades, rutinas, copia, restauración y borrado, fotos y comparador, y El Entrenador. Además se bloquea y anota cualquier petición a internet: no hubo ninguna.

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
| Barra inferior: las cinco pestañas, con toques reales | Correcto |
| Empezar, continuar y descartar una sesión con toques reales | Correcto |
| 600 toques y gestos al azar | Sin cierres en Android 12 y en Android 15, también en la 1.2.0 y la 1.3.0 |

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

La imagen de Android 12 no trae galería, gestor de archivos ni teclado, así que en ella esas partes se probaron con una pequeña app auxiliar que hace de selector y de teclado.

**Heavy y rediseño (1.2.0)**

| Comprobado con toques reales, en Android 15 salvo que se indique | Resultado |
|---|---|
| Actualizar desde la 1.1.0 con un entrenamiento a medias | Conserva la sesión, la serie hecha y el descanso en marcha |
| Completar una serie con un toque en su RIR | Correcto; el descanso arranca y no tapa la serie ni el botón |
| Deshacer la última serie durante la sesión | Vuelve a estar pendiente y el descanso se cancela |
| Actualizar desde la 1.1.0 en Android 12 con un historial importado de Hevy | Siguen todas las sesiones |
| Teclear un peso | El teclado deja ver peso, repeticiones y *Listo* |
| Matar la app con el descanso en marcha | Siguen la serie y la cuenta atrás |
| Terminar: récord, series útiles y propuesta de carga | Correcto |
| Activar el plan Heavy | 73 series por semana pasan a 42 |
| Eliminar una medida y deshacerlo desde *Copias* | Vuelve |
| Copias automáticas al abrir y al terminar de entrenar | Se crean solas |
| Restaurar una copia automática | Devuelve el estado de esa hora, con la sesión a medias |
| Exportar en CSV | Abre el menú de compartir; el emulador no tiene apps que lo reciban |

**Rediseño visual (1.3.0)**

| Comprobado con toques reales | Resultado |
|---|---|
| Actualizar desde la 1.2.0 con un entrenamiento a medias, en Android 12 y 15 | Conserva la sesión, las series hechas y el historial |
| Degradados, halos, sombras, fuentes nuevas y mapa muscular | Se ven igual que en el diseño, sin letras recortadas |
| Las cinco pestañas | Correcto |
| Deslizar para cambiar de ejercicio, también empezando sobre la cifra del peso | Correcto |
| Teclear un peso, completar la serie, aviso de récord y deshacer | Correcto; al deshacer se cancela el descanso |
| Panel de discos por lado, y cerrarlo arrastrando hacia abajo | Correcto |
| Terminar una sesión y ver el resumen | Correcto |
| Pantallas de fotos | Siguen bloqueando las capturas, y el bloqueo se quita al salir |

*Al abrir.* Inicio tiene más dibujo que en la 1.2.0 y cuesta más pintarlo. En el emulador de Android 15, sin aceleración, el contenido aparece a los 48–55 s frente a los 31–32 s de la 1.2.0, y el gasto de procesador sube de unos 56 s a 90–100 s. Recién arrancado el emulador, Android llegó a avisar de que la app no respondía. En navegador con el procesador frenado seis veces, el botón de entrenar tarda 1,4 s frente a 1,35 s. No se ha medido en un teléfono físico.

**Fallo que llegó a la versión 1.0.0**

Tocar cualquier pestaña de la barra inferior cerraba la app. La barra usaba una función de navegación que esta versión de Expo Router ya no entrega, y una conversión de tipos lo ocultaba al compilador. No se detectó porque las pruebas abrían las pantallas por su dirección en lugar de tocar la barra. Ahora la barra usa el tipo de la propia librería, así que un cambio así no compilaría, y hay una prueba que falla con la versión anterior.

**Fallos de la 1.1.0 corregidos en la 1.2.0**

- Cambiar de ejercicio a mitad de sesión atribuía las series hechas al ejercicio nuevo.
- Una serie guardada mientras otra operación fallaba podía perderse.
- No se podía deshacer nada, ni desmarcar una serie, ni corregir una sesión cerrada.
- El CSV que exportaba TROYA no se podía volver a importar.
- La fatiga mezclaba el día pesado y el ligero de un mismo ejercicio y avisaba sin motivo.
- Más repeticiones con menos peso aparecían como récord aunque ya se hubieran hecho con más.
- Una serie pesada de 4 repeticiones no contaba como efectiva y una muy fácil de 12, sí.
- En dominadas y fondos no se sumaba el peso del cuerpo.
- La semana con menos peso no devolvía las cargas anteriores.
- Una meta de peso podía darse por cumplida con un solo pesaje bajo.
- El descanso de las series descendentes estaba invertido.

**Fallos de la 1.3.0 corregidos antes de entregarla**

- Deslizar para cambiar de ejercicio no respondía si el dedo empezaba sobre la cifra del peso o de las repeticiones.
- Al tocar una cifra, el color de la selección la tapaba.
- El punto de sesión en curso latía sin parar, también con la pestaña oculta, y gastaba batería.
- El maniquí y el calendario de calor creaban un elemento por músculo y por día. Ahora se agrupan por color.
- Varios textos de la sesión en vivo se cortaban a 360 y 320 px.

**Fallos encontrados aquí y corregidos**

- Los pesos de cinco cifras (102,5) se veían cortados al registrar una serie.
- Al teclear más rápido que la pantalla, la serie siguiente podía quedarse con un peso a medio escribir. Ahora hay una prueba que lo reproduce.
- Android recortaba la fecha de Inicio y la «g» de los números grandes.
- Al cerrar el comparador, la lista de fotos dejaba de estar protegida frente a capturas.
- Tocar la palabra «kg», justo bajo el número, no abría el teclado.
- El lunes, con una sola sesión hecha, *Volumen* ya decía que la pierna se quedaba corta.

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
