# TROYA

**Forja tu mejor versión.** App Android personal de entrenamiento, nutrición y evolución física. Funciona sin conexión, sin cuentas y sin enviar tus datos a ningún sitio.

| Pestaña | Qué hace |
|---|---|
| **Inicio** | Sesión de hoy, recomposición (peso, cintura y fuerza), nutrición, constancia y tendencia |
| **Entrenar** | Rutinas editables, sesión en vivo con una serie por toque y los discos que van a cada lado, plan Heavy, volumen útil, fatiga y recuperación por músculo, descargas, historial, calendario y biblioteca |
| **Nutrición** | Calorías y macros, 106 alimentos base, alimentos propios y búsqueda opcional en Open Food Facts |
| **Pasos y gasto** | Pasos desde Health Connect (sustituto de Google Fit) o a mano, y gasto diario estimado con el entrenamiento |
| **Evolución** | Medidas, objetivos por etapas, fotos privadas y comparador antes/después |
| **Perfil** | Datos, unidades, descansos, recordatorios, importación, copias y privacidad |

Todo cambio importante se puede **deshacer**, hay copias automáticas diarias dentro del teléfono y los datos se exportan e importan en JSON y CSV.

Además, **El Entrenador** revisa tus registros y responde preguntas con reglas transparentes, sin necesidad de IA.

## Instalar en el teléfono

Copia el APK al teléfono y ábrelo. Paso a paso, con actualización y solución de problemas: [docs/INSTALACION.md](docs/INSTALACION.md).

## Desarrollo

Requisitos: Node 22 o superior.

```bash
npm install          # también prepara el perfil inicial
npm run web          # la app en el navegador, útil para probar cambios rápido
npm run typecheck    # TypeScript
npm test             # pruebas unitarias y de integración con SQLite real
npm run build:web && npm run e2e   # recorridos completos en un navegador
npm run db:initial   # regenera db/troya-inicial.db y db/schema.sql
npm run build:apk    # APK firmado (requiere JDK 17 y el SDK de Android)
```

### Tu perfil inicial

`config/perfil.example.json` contiene datos inventados. Para que la app arranque con los tuyos, cópialo como `config/perfil.local.json` y edítalo antes de compilar. Ese archivo está en `.gitignore`: **no lo subas, este repositorio es público**. Solo se lee la primera vez que se abre la app; después todo se cambia desde ella.

## Documentación

- [Instalación, actualización y firma](docs/INSTALACION.md)
- [Arquitectura y motor de progresión](docs/ARQUITECTURA.md)
- [Integraciones: Hevy, Open Food Facts, IA, Health Connect y nube](docs/INTEGRACIONES.md)
- [Privacidad y almacenamiento](docs/PRIVACIDAD.md)
- [Informe de pruebas](docs/INFORME_PRUEBAS.md)

## Fuentes y licencias

- Alimentos: *Food nutrition data from TempoLife (tempolife.app), CC-BY-4.0*. Selección traducida y adaptada a partir de valores de USDA SR Legacy.
- Productos envasados: [Open Food Facts](https://world.openfoodfacts.org), licencia ODbL.
- Mapa muscular: trazados de [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter), de Hicham ELABBASSI (MIT).
- Tipografías Funnel Display y Geist (SIL OFL) e iconos Lucide (ISC). Las ilustraciones de los ejercicios y el logotipo son propios.

TROYA no es un producto sanitario y no sustituye a un profesional. No tiene relación con Hevy ni con ninguna película.
