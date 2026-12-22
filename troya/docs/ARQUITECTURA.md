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
- Kilos y centímetros en la base; las libras y pulgadas son solo presentación.

## Motor de progresión (`domain/progression.ts`)

Doble progresión por **ejercicio y equipo**: primero repeticiones, después peso.

1. Compara la última sesión con el rango y el RIR objetivo de cada tipo de serie.
2. Propone subir solo si se completan todas las series en la parte alta del rango, con el RIR previsto y sin técnica mejorable ni molestias.
3. Usa el incremento mínimo de cada ejercicio.
4. Mantiene la carga si costó más de lo previsto, y propone bajarla si las series quedan por debajo del rango, hubo dolor o pasaron más de 21 días.
5. En los ejercicios principales, además, retiene la subida cuando las últimas sesiones muestran fatiga. En accesorios evita saltos superiores al 10 % sin margen de repeticiones.

Cada propuesta explica su motivo y no cambia nada hasta que la aceptas.

## Cálculos

- **1RM estimado:** solo con series de hasta 12 repeticiones. Es una estimación y se etiqueta así.
- **Series efectivas:** sin calentamientos. El músculo principal cuenta 1 y los secundarios 0,5.
- **Volumen, series, repeticiones, peso máximo y 1RM** se muestran por separado: más volumen no se presenta como mejora de fuerza.
- **Máquinas:** cada equipo tiene su propio historial, récords y propuestas.
- **Tendencia de peso:** media móvil de 7 días. El ritmo semanal solo aparece con al menos 4 pesajes en 10 días.
