#!/usr/bin/env bash
# Compila y firma el APK de TROYA sin servicios externos de compilación.
# Requisitos: Node 22+, JDK 17 y el SDK de Android (ANDROID_HOME) con platform-tools y build-tools.
# Variables opcionales: TROYA_KEYSTORE, TROYA_KEYSTORE_PASSWORD, TROYA_KEY_ALIAS, TROYA_ABIS (por defecto arm64-v8a,armeabi-v7a)
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Define ANDROID_HOME con la ruta del SDK de Android}"
[ -d node_modules ] || npm ci
node scripts/prepare-config.mjs

# La firma debe ser siempre la misma: si cambia, Android no deja actualizar la app sin desinstalarla.
KS="${TROYA_KEYSTORE:-credentials/troya-release.jks}"; ALIAS="${TROYA_KEY_ALIAS:-troya}"; PASS_FILE="credentials/password.txt"
if [ ! -f "$KS" ]; then
  echo "No hay firma en $KS: se crea una nueva. Guarda la carpeta credentials/ en un lugar seguro."
  mkdir -p "$(dirname "$KS")" credentials; umask 077
  [ -f "$PASS_FILE" ] || node -e 'process.stdout.write(require("crypto").randomBytes(24).toString("hex"))' > "$PASS_FILE"
  keytool -genkeypair -keystore "$KS" -storetype PKCS12 -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 20000 -dname "CN=TROYA" -storepass:file "$PASS_FILE"
fi
if [ -n "${TROYA_KEYSTORE_PASSWORD:-}" ]; then PASS="env:TROYA_KEYSTORE_PASSWORD"; else PASS="file:$PASS_FILE"; fi

CI=1 npx expo prebuild -p android --clean --no-install
(cd android && ./gradlew --no-daemon -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=1g" :app:assembleRelease "-PreactNativeArchitectures=${TROYA_ABIS:-arm64-v8a,armeabi-v7a}")

VERSION=$(node -p "require('./app.json').expo.version"); mkdir -p build
OUT="build/TROYA-$VERSION.apk"; BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
"$BT/zipalign" -f -p 4 android/app/build/outputs/apk/release/app-release.apk build/.aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-key-alias "$ALIAS" --ks-pass "$PASS" --out "$OUT" build/.aligned.apk
rm -f build/.aligned.apk "$OUT.idsig"
"$BT/apksigner" verify --print-certs "$OUT" | head -2
ls -lh "$OUT"
