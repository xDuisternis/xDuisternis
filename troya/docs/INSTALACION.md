# Instalación

## En el teléfono

1. Copia `TROYA-1.0.0.apk` al teléfono (cable, Drive, correo…).
2. Ábrelo desde la app **Archivos**. Android pedirá permitir la instalación desde esa app: acéptalo solo para ella.
3. Si Play Protect avisa de que no conoce la app, elige **Más detalles → Instalar de todas formas**. Aparece porque el APK no viene de Google Play.
4. Abre TROYA. No pide cuenta ni permisos al empezar.

Requiere Android 7.0 o superior y un procesador ARM (todos los móviles actuales).

**Primeros pasos:** revisa las cargas en *Entrenar → Gestionar*, importa tu historial en *Perfil → Importar de Hevy* y haz una copia en *Perfil → Copia de seguridad*.

## Actualizar sin perder datos

Instala el APK nuevo **encima**, sin desinstalar. Android conserva los datos si coinciden el identificador (`app.troya.forja`) y la firma. Antes de cambiar la estructura de la base de datos, TROYA guarda por su cuenta una copia de la anterior.

> Desinstalar borra todo. Haz antes una copia de seguridad.

Para publicar una versión nueva, sube `version` y `versionCode` en `app.json`.

## Compilar el APK

Necesitas Node 22+, JDK 17 o 21 y el SDK de Android (lo más sencillo es instalar Android Studio).

```bash
export ANDROID_HOME="$HOME/Android/Sdk"      # macOS: $HOME/Library/Android/sdk
npm install
npm run build:apk                             # build/TROYA-1.0.0.apk
```

La primera vez crea una firma en `credentials/`. **Guarda esa carpeta**: sin ella no podrás actualizar la app instalada. Si ya tienes la firma con la que se hizo tu APK, copia `troya-release.jks` y `password.txt` a `credentials/` antes de compilar.

| Variable | Para qué sirve |
|---|---|
| `TROYA_KEYSTORE`, `TROYA_KEYSTORE_PASSWORD`, `TROYA_KEY_ALIAS` | Usar otra firma |
| `TROYA_ABIS` | Arquitecturas. Para un emulador de PC: `x86_64` |

Con el móvil conectado por USB y la depuración activada: `adb install -r build/TROYA-1.0.0.apk`.

## Problemas frecuentes

- **«Aplicación no instalada»**: hay otra versión con distinta firma. Haz una copia, desinstala, instala y restaura.
- **El aviso de descanso llega tarde**: en *Ajustes → Aplicaciones → TROYA → Batería*, elige *Sin restricciones*. Algunos fabricantes (Xiaomi, Huawei, Oppo) limitan los avisos en segundo plano.
- **No llegan los recordatorios**: revisa el permiso de notificaciones de TROYA.
