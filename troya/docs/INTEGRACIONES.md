# Integraciones

La app funciona completa sin ninguna de ellas.

## Hevy

**CSV (cualquier cuenta).** En Hevy: *Perfil → Ajustes → Exportar e importar datos → Exportar entrenamientos*. En TROYA: *Perfil → Importar de Hevy*. Verás un resumen antes de guardar, podrás asignar los ejercicios desconocidos y repetirlo cuando quieras sin duplicar.

- Lee fechas en inglés y español, kilos o libras, y convierte RPE en RIR.
- Las sesiones parciales con las que se configuró la app se sustituyen por la completa.
- Hevy no indica qué máquina concreta usaste, así que esas series quedan «sin especificar» y no se mezclan con tus equipos.

**API (Hevy Pro).** Requiere una clave personal creada en la web de Hevy (*Settings → Developer*). TROYA solo hace lecturas de `GET https://api.hevyapp.com/v1/workouts` con la cabecera `api-key`. La clave se guarda cifrada en el teléfono. Las pruebas cubren esta vía con respuestas simuladas; **no se ha probado con una cuenta Pro real**. Si Hevy cambia su API, el CSV sigue funcionando.

## Open Food Facts

Búsqueda por texto o código de barras, solo cuando la pides. Se descartan los productos con datos incompletos en vez de rellenarlos. No necesita clave. El servicio limita a unas 10–15 consultas por minuto.

## IA para El Entrenador (opcional)

El Entrenador usa reglas locales. Para respuestas más elaboradas puedes poner en marcha el servidor de `backend/`, que guarda la clave fuera de la app:

```bash
cd backend
npm install
cp .env.example .env         # rellena ANTHROPIC_API_KEY y COACH_TOKEN
npm start
```

Para probarlo solo en tu ordenador también sirve `ant auth login` en lugar de la clave (CLI `ant`: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart).

1. Publícalo con **HTTPS** en un servicio que ejecute Node (Render, Fly.io, un servidor propio…) y define allí las variables.
2. En TROYA: *Perfil → IA de El Entrenador*, escribe la dirección y el `COACH_TOKEN`.
3. Pulsa *Ver exactamente qué se enviaría* antes de activarlo.

Se envían peso, cintura, marcas, ingesta reciente y próxima sesión. Nunca fotos, notas ni molestias. El servidor no guarda ni registra el contenido, exige el código y limita las preguntas diarias. El uso de la API de Anthropic es de pago, y el modelo elegido requiere que el proveedor conserve las peticiones 30 días. Si un filtro de seguridad rechaza una pregunta, la API la reintenta con otro modelo.

## Pasos con Health Connect (Google Fit)

Google retira las API de Google Fit a finales de 2026; en Android el sustituto es **Health Connect**. TROYA lee de ahí los pasos.

1. *Perfil → Pasos y gasto → Conectar mis pasos* y acepta el permiso de Pasos.
2. Con Android 14 o posterior, el propio móvil puede contar los pasos desde ese momento. En Android 9 a 13 hay que instalar la app Health Connect.
3. Si usas reloj, Google Fit, Samsung Health o similar, activa **en esa app** la sincronización con Health Connect. Los pasos repetidos entre apps se descartan solos.

TROYA pide un único permiso, el de leer pasos, y nunca escribe. Se actualiza al abrir la app, no en segundo plano. La primera vez trae hasta 4 semanas. Sin Health Connect, los pasos se pueden apuntar a mano.

Código: `services/healthConnect.ts` (lectura), `services/stepSync.ts` (cuándo) y `db/activity.ts` (guardado, un total por día).

**Cálculo del gasto** (`domain/energy.ts`): metabolismo basal (Mifflin-St Jeor) × 1,2, más el entrenamiento (3,5 MET, o 5 si el esfuerzo es 8 o más, menos el reposo) y los pasos (0,5 kcal por kg y km). Es una estimación. El objetivo de comida no cambia salvo que se active *Sumar ejercicio a mi comida*, que añade la mitad del ejercicio.

## Sincronización en la nube (preparada, no incluida)

No hay servidor. El esquema ya lleva lo necesario: identificadores únicos, `updated_at` en cada fila y una tabla `tombstones` con los borrados. Un servicio futuro podría enviar los cambios posteriores a la última sincronización y resolver conflictos por fecha. Las fotos deberían cifrarse en el teléfono antes de subirse.
