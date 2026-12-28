# Arquitectura

React Native 0.88, Expo SDK 58, TypeScript estricto, Expo Router y SQLite.

```
src/
  app/        Pantallas (cada archivo es una ruta)
  features/   Piezas con lógica de pantalla: editor de series, temporizador, fotos…
  ui/         Sistema de diseño: tema, componentes, gráficas, mapa muscular
  hooks/      Contexto de datos y consultas
  services/   Lo que toca el exterior: archivos, avisos, claves, Hevy, Open Food Facts, IA
  db/         Migraciones, semillas y repositorios SQL
  domain/     Reglas puras sin dependencias: progresión, estadísticas, nutrición, El Entrenador
```

Las dependencias van hacia abajo. `domain/` no conoce ni React ni SQLite, y `db/` trabaja contra una interfaz (`Db`) con dos adaptadores: `expo-sqlite` en la app y `node:sqlite` en las pruebas. Por eso las pruebas ejecutan el mismo SQL que el teléfono.

## Datos

- Esquema en `db/schema.sql`; base inicial de ejemplo en `db/troya-inicial.db`. La app crea la suya en el primer arranque.
- Las migraciones se numeran con `PRAGMA user_version`. Antes de migrar se copia la base con `VACUUM INTO` y se conservan las dos últimas copias.
- Cada cambio se guarda al momento. Una sesión a medias sobrevive al cierre de la app.
- Las escrituras pasan por una cola: dos toques seguidos nunca se pisan ni quedan a medias.
- **Deshacer** (`db/undo.ts`): disparadores temporales de SQLite guardan cómo estaba cada fila antes de un cambio, incluidas las borradas en cascada. Se conservan los 30 últimos cambios.
- **Copias automáticas**: una al día y otra al terminar de entrenar, dentro de la app y sin fotos. Antes de restaurar se guarda también el estado actual.
- **JSON y CSV**: el JSON lleva todos los datos menos las fotos. Los CSV de entrenamientos y medidas se pueden volver a importar sin duplicar, aunque se hayan retocado en Excel.
- Kilos y centímetros en la base; las libras y pulgadas son solo presentación.

## Motor de progresión (`domain/progression.ts`)

Doble progresión por **ejercicio y equipo**: primero repeticiones, después peso.

1. Compara la última sesión con el rango y el RIR objetivo de cada tipo de serie.
2. Propone subir solo si se completan todas las series en la parte alta del rango, con el RIR previsto y sin técnica mejorable ni molestias.
3. Usa el incremento mínimo de cada ejercicio o tus discos pequeños, si los tienes (*Plan Heavy → Microcarga*).
4. Mantiene la carga si costó más de lo previsto, y propone bajarla si las series quedan por debajo del rango, hubo dolor o pasaron más de 21 días.
5. En los ejercicios principales, además, retiene la subida cuando las últimas sesiones muestran fatiga. En accesorios evita saltos superiores al 10 % sin margen de repeticiones.

Cada propuesta explica su motivo y no cambia nada hasta que la aceptas.

## Plan Heavy (`domain/heavy.ts`)

Alta intensidad y bajo volumen, siempre como propuesta que se acepta y se puede revertir.

- Una serie principal por ejercicio: RIR 1 en básicos y 0–1 en aislamientos. Los ejercicios con más reserva, como el hack squat, conservan RIR 2.
- Una back-off con un 10 % menos en el primer ejercicio de cada músculo y en pierna.
- **Descarga**: siete días con la mitad de series, un 10 % menos de peso y RIR 3–5. La rutina no se toca. Se recomienda si hay fatiga, si dos ejercicios se estancan o si pasan demasiadas semanas seguidas; las semanas solas dan un preaviso.
- Las sesiones de descarga no cuentan para récords, propuestas ni tendencias de fuerza.

## Volumen útil y fatiga (`domain/volume.ts`)

| | Normal | Heavy |
|---|---|---|
| Series útiles por músculo y semana | 8–16 | 4–10 |
| Máximo aprovechable por músculo y sesión | 8 | 6 |
| Series útiles por sesión | 22 | 16 |

Son referencias orientativas, no límites médicos. Una serie es **de relleno** si termina con 4 o más repeticiones en reserva, pasa de 30 repeticiones o supera el máximo por sesión. Un drop set o una serie de una o dos repeticiones cuenta media. Sin RIR se da por buena y se avisa.

El **reparto** pide al menos un tercio de las series útiles para la pierna. La **fatiga** compara el coste de los últimos 7 días con tu media de las cuatro semanas anteriores; cada serie pesa más cuanto más cerca del fallo y si es un básico.

**Recuperación por músculo** (`domain/recovery.ts`): suma el coste de las series de los últimos días y lo descuenta con el tiempo. Orienta qué grupo está listo; no mide el cuerpo.

## Sistema visual (`ui/`)

El color es temperatura y siempre va acompañado de icono o palabra:

| Color | Significa |
|---|---|
| Vino → brasa → ámbar | Esfuerzo y acción. En el mapa muscular, cuánto trabaja cada músculo |
| Azul hielo | Descanso y descarga |
| Verde menta | Hecho |
| Dorado | Récord |
| Rosa | Aviso |

- `theme.ts` reúne colores, degradados y medidas; `kit.tsx`, los componentes; `charts.tsx`, gráficas, anillos y calendario de calor.
- `BodyMap.tsx` dibuja la silueta y sus recortes por músculo; `poses.ts` y `PoseView.tsx`, el maniquí de cada ejercicio.
- Las animaciones van en el hilo de interfaz (Reanimated) y se desactivan si el teléfono pide reducir el movimiento.
- La barra inferior es la propia del navegador, con los mismos roles accesibles; solo cambia su dibujo.

## Recomposición (`domain/recomp.ts`)

Peso (media de 7 días), cintura (media de las dos últimas medidas) y fuerza (1RM estimado de los básicos) se leen juntos: bajar de peso perdiendo fuerza se trata como un aviso, y perder cintura con el peso estable, como un avance. Una meta solo se da por alcanzada cuando lo confirma la media, no un único registro.

## Cálculos

- **1RM estimado:** hasta 12 repeticiones, media de Epley y Brzycki; de 13 a 30, la curva de Wathan, más imprecisa y útil solo para ver la tendencia de los aislamientos. Se etiqueta siempre como estimación.
- **Récords:** peso máximo, 1RM estimado y repeticiones con un peso, por ejercicio y equipo. Se detectan al completar la serie.
- **Ejercicios con el propio peso:** se suma el peso corporal de ese día al lastre.
- **Volumen, series, repeticiones, peso máximo y 1RM** se muestran por separado: más volumen no se presenta como mejora de fuerza.
- **Máquinas:** cada equipo tiene su propio historial, récords y propuestas.
- **Tendencia de peso:** media móvil de 7 días. El ritmo semanal solo aparece con al menos 4 pesajes en 10 días.
