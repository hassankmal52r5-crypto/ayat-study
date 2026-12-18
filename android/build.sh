#!/usr/bin/env bash
# Builds the signed APK for the Faculty app from this repository.
#
#   ./android/build.sh 5 1.0.5
#
# What it does: the site files in the repo root are copied into the APK's assets/www, so the app
# opens offline from the first launch, and MainActivity keeps the real site origin so lecture
# content and the Semester 2 flag come from the repo without a new APK.
#
# Needs, once:
#   - a JDK 17 (JAVA_HOME)
#   - Android build-tools 34 (aapt2, d8, zipalign, apksigner) and platform 34 (android.jar)
#   - the signing key: my3go-release.jks and signing.properties, kept in Drive under
#     "my3go signing - do not share". Same key as my-3go, so an update installs over the old app
#     and the phone keeps its progress.
#
#   JAVA_HOME=/path/to/jdk-17 \
#   BUILD_TOOLS=/path/to/build-tools/34.0.0 \
#   ANDROID_JAR=/path/to/platforms/android-34/android.jar \
#   KEYSTORE=/path/to/my3go-release.jks \
#   SIGNING_PROPS=/path/to/signing.properties \
#   ./android/build.sh 5 1.0.5
set -e

VC="${1:-5}"
VN="${2:-1.0.5}"
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"
BT="${BUILD_TOOLS:?set BUILD_TOOLS to the build-tools directory}"
PLATFORM="${ANDROID_JAR:?set ANDROID_JAR to platforms/android-34/android.jar}"
KS="${KEYSTORE:?set KEYSTORE to my3go-release.jks}"
PROPS="${SIGNING_PROPS:?set SIGNING_PROPS to signing.properties}"
OUT="${OUT:-$HERE/faculty-radiology-2-$VN.apk}"

WORK="$(mktemp -d)"
mkdir -p "$WORK/res/values" "$WORK/res/mipmap-xhdpi" "$WORK/gen" "$WORK/obj" "$WORK/dex" "$WORK/assets/www"

echo "== assets"
(cd "$REPO" && tar cf - --exclude=.git --exclude=android --exclude=tools --exclude=sw.js .) \
  | (cd "$WORK/assets/www" && tar xf -)

echo "== res"
cp "$HERE/AndroidManifest.xml" "$WORK/AndroidManifest.xml"
# launcher icon: one PNG per density, so the launcher picks the right one on every screen;
# the single ic_launcher.png is still used when the density folders are not there
for D in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  if [ -f "$HERE/res/mipmap-$D/ic_launcher.png" ]; then
    mkdir -p "$WORK/res/mipmap-$D"
    cp "$HERE/res/mipmap-$D/ic_launcher.png" "$WORK/res/mipmap-$D/ic_launcher.png"
  fi
done
if [ ! -f "$WORK/res/mipmap-xxxhdpi/ic_launcher.png" ]; then
  cp "$HERE/ic_launcher.png" "$WORK/res/mipmap-xhdpi/ic_launcher.png"
fi
cat > "$WORK/res/values/strings.xml" <<'XML'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Faculty of Radiology Level 2</string>
</resources>
XML

cd "$WORK"
echo "== aapt2"
"$BT/aapt2" compile --dir res -o res.zip
"$BT/aapt2" link -o base.apk -I "$PLATFORM" --manifest AndroidManifest.xml -R res.zip \
  --java gen -A assets --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VC" --version-name "$VN" --auto-add-overlay

echo "== javac"
javac -nowarn -source 8 -target 8 -bootclasspath "$PLATFORM" -d obj \
  "$HERE/MainActivity.java" gen/com/hassankmal52r5crypto/radiology2/R.java 2>&1 \
  | grep -v 'bootstrap class path\|source value 8\|target value 8\|deprecat' || true

echo "== d8"
find obj -name '*.class' > classes.txt
"$BT/d8" --lib "$PLATFORM" --min-api 21 --output dex @classes.txt

echo "== package, align, sign"
(cd dex && zip -q -u ../base.apk classes.dex)
"$BT/zipalign" -p 4 -f base.apk aligned.apk
SP=$(grep -E '^storePassword=' "$PROPS" | head -1 | cut -d= -f2-)
KP=$(grep -E '^keyPassword=' "$PROPS" | head -1 | cut -d= -f2-)
AL=$(grep -E '^keyAlias=' "$PROPS" | head -1 | cut -d= -f2-)
"$BT/apksigner" sign --ks "$KS" --ks-key-alias "$AL" --ks-pass "pass:$SP" --key-pass "pass:$KP" \
  --out "$OUT" aligned.apk

echo "== verify"
"$BT/apksigner" verify --print-certs "$OUT" | head -4
"$BT/aapt2" dump badging "$OUT" | head -3
ls -l "$OUT"
sha256sum "$OUT"
