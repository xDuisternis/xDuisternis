# Arquitectura

## Módulos

```mermaid
flowchart TD
    app[":app<br/>Compose, navegación, ViewModels"] --> datos[":datos<br/>Room, lectura del contenido JSON"]
    app --> dominio[":dominio<br/>Kotlin puro: reglas y contratos"]
    datos --> dominio
```

- **`:dominio`** no conoce Android. Contiene el modelo, los contratos de repositorio y toda la lógica: repaso espaciado, dominio por módulo, racha, sesión del día, corrección de casos, diagnóstico y exportación.
- **`:datos`** implementa los contratos con Room y carga el contenido desde los assets.
- **`:app`** dibuja. `Contenedor` (en `Aplicacion.kt`) une las piezas a mano; con este tamaño, un marco de inyección añadiría más de lo que ahorra.

`EstadoAprendizaje` es la fotografía única del progreso. Se recalcula cuando cambia cualquier tabla, y la comparten Inicio, Biblioteca y Laboratorio, así que nunca se contradicen.

```mermaid
flowchart LR
    json[(Contenido JSON)] --> estado
    room[(Room)] -- Flow --> estado[EstadoAprendizaje] --> pantallas[Pantallas]
    pantallas -- acciones --> repos[Repositorios] --> room
```

| Carpeta de `:app` | Contenido |
|---|---|
| `ui/tema` | Paleta, tipografía e iconos |
| `ui/Componentes.kt` | Piezas compartidas |
| `ui/Navegacion.kt` | Rutas, barra inferior y `Navegador` |
| `ui/inicio` | Inicio, módulo y repaso |
| `ui/biblioteca` | Lista y ficha |
| `ui/laboratorio` | Lista, práctica y diagnóstico |
| `ui/cuaderno` | Lista, editor, versiones y exportación |

## Esquema de datos

Room, versión 1. El esquema exportado está en `datos/schemas`, necesario para probar migraciones futuras.

```mermaid
erDiagram
    critica ||--o{ etiqueta : "se borra en cascada"
    critica ||--o{ version_critica : "se borra en cascada"
    critica {
        long id PK
        text plantilla
        text ficha "título, año, dirección, guion, fotografía, montaje, duración"
        text secciones "corpus, tesis, puesta en escena, guion y ritmo, fotografía y sonido, contexto, limitaciones, veredicto"
        int medios "puntuación en medios puntos, 0 a 20, o nula"
        bool terminada
        long creada
        long actualizada
        text indice "texto normalizado para buscar"
    }
    etiqueta {
        long criticaId PK
        text nombre PK
    }
    version_critica {
        long id PK
        long criticaId FK
        int numero
        long fecha
        text motivo
        text instantanea "JSON completo"
    }
    ficha_repaso {
        text terminoId PK
        int repeticiones
        int intervalo
        real facilidad
        int fallos
        long vence
        long ultimoRepaso
    }
    intento {
        long id PK
        text casoId
        long dia
        bool acierto
        real puntuacion
    }
    leccion_leida {
        text moduloId PK
        long dia
    }
    actividad {
        long dia PK
        int repasos
        int casos
        int lecciones
        int escrituras
    }
    diagnostico {
        long id PK
        long fecha
        text texto
        int tesis
        int evidencia
        int precision
        int tono
    }
```

`ficha` y `secciones` agrupan varias columnas de texto para que el diagrama se lea. Los días son días desde 1970; las fechas, milisegundos.

El contenido (términos, casos y módulos) no está en la base de datos: viaja en la app y se enlaza por identificador. Una actualización puede corregir textos sin migrar nada.

## Reglas principales

| Regla | Detalle |
|---|---|
| Repaso | SM-2 modificado. Un fallo devuelve el concepto al principio; acertar antes de tiempo no alarga el plazo |
| Dominado | Tres aciertos seguidos y un intervalo de 14 días o más |
| Dominio de un módulo | 20 % lección, 40 % casos, 40 % términos |
| Desbloqueo | 60 % en todos los prerrequisitos. La Biblioteca y el Laboratorio están siempre abiertos |
| Series de casos | Mezclan áreas; primero lo fallado y lo no visto |
| Diagnóstico | Reglas y léxico, sin IA ni conexión. Exige 25 palabras |
| Autoguardado | 700 ms después de la última tecla, y al salir o pasar a segundo plano. Se ejecuta en el ámbito de la app, no en el de la pantalla |

## Pruebas

- `:dominio`: repaso, progreso, diagnóstico, crítica y exportación.
- `:datos`: persistencia en una base de datos en archivo, reabierta entre pasos, e integridad del contenido.
- `:app`: recorridos completos sobre la actividad real con Robolectric, en Android 8, 14 y 16 y con letra al 150 %. Guardan capturas en `app/build/capturas`.
