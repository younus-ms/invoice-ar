#!/usr/bin/env bash
# Build the APK with the Android SDK build-tools, no Gradle.
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_SDK:-$HOME/android/android-13}"
BT="$SDK"
OUT="build"
APK_NAME="invoice-ar-1.0.0.apk"

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$OUT/assets"

cp ../dist/invoice.html "$OUT/assets/index.html"

echo "== 1/6 compile resources"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"

echo "== 2/6 link resources + assets"
"$BT/aapt2" link \
  -o "$OUT/app-unsigned.apk" \
  -I "$SDK/android.jar" \
  --manifest AndroidManifest.xml \
  -R "$OUT/res.zip" \
  -A "$OUT/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 21 \
  --target-sdk-version 33 \
  --version-code 1 \
  --version-name 1.0.0 \
  --auto-add-overlay

echo "== 3/6 compile java"
javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$SDK/android.jar" \
  -d "$OUT/classes" \
  $(find java "$OUT/gen" -name '*.java')

echo "== 4/6 dex"
"$BT/d8" --min-api 21 --lib "$SDK/android.jar" --output "$OUT/dex" \
  $(find "$OUT/classes" -name '*.class')

echo "== 5/6 package"
cp "$OUT/app-unsigned.apk" "$OUT/app-with-dex.apk"
( cd "$OUT/dex" && zip -q -X ../app-with-dex.apk classes.dex )
"$BT/zipalign" -f -p 4 "$OUT/app-with-dex.apk" "$OUT/app-aligned.apk"

echo "== 6/6 sign"
PASSWORD="${INVOICE_AR_KEYSTORE_PASSWORD:-}"
if [ -z "$PASSWORD" ]; then
  echo "Error: set INVOICE_AR_KEYSTORE_PASSWORD to build/sign the APK." >&2
  exit 1
fi

if [ ! -f keystore.jks ]; then
  keytool -genkeypair -keystore keystore.jks -alias invoicear \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASSWORD" -keypass "$PASSWORD" \
    -dname "CN=Invoice AR, OU=Apps, O=Mohamed Salem, L=Giza, C=EG" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks keystore.jks --ks-key-alias invoicear \
  --ks-pass "pass:$PASSWORD" --key-pass "pass:$PASSWORD" \
  --min-sdk-version 21 \
  --out "$OUT/$APK_NAME" "$OUT/app-aligned.apk"

"$BT/apksigner" verify --print-certs "$OUT/$APK_NAME" | head -4
echo
echo "APK: android/$OUT/$APK_NAME"
ls -la "$OUT/$APK_NAME"
