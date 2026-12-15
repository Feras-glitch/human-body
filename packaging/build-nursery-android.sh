#!/usr/bin/env bash
# يبني «أنا وجسمي» (نسخة الحضانة، nursery/) تطبيقَ أندرويد مستقلاً عن «رحلة داخل جسمي» (على غرار build-mom-android.sh):
#   معرّف آخر (com.feras.humanbody.nursery)، واسم وأيقونة من packaging/nursery/res، وأصوله nursery/ وحده.
#   الشيفرة نفسها (MainActivity: عرض محلي بلا إنترنت، والميكروفون، وحفظ الملفات)،
#   وجسر خاص packaging/nursery/android-bridge.js: النطق بالعربية والإنجليزية والصينية بصوت مثبّت على الجهاز فقط.
# الأدوات كما في build-android.sh: ANDROID_JAR وAAPT2 وD8_JAR وSIGNER_JAR (packaging/README.md).
# التوقيع: NURSERY_KEYSTORE وNURSERY_KEYSTORE_PASS (والاسم المستعار NURSERY_KEY_ALIAS، الافتراضي nursery) إن وُجدا؛
#   وإلا وُقّع بمفتاح التجربة المدمج في uber-apk-signer ووُسم الملف «-test». نسخة التجربة لا يُثبَّت فوقها
#   ما يوقَّع بمفتاح آخر: احذفها أولاً (يضيع ما سُجّل فيها، فصدّر التسجيلات من الاستوديو قبل ذلك).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${ANDROID_JAR:?}"; : "${AAPT2:?}"; : "${D8_JAR:?}"; : "${SIGNER_JAR:?}"
AND="$ROOT/packaging/android"; NUR="$ROOT/packaging/nursery"
VERSION="$(node -p "require('$NUR/desktop/package.json').version")"
VCODE="$(echo "$VERSION" | awk -F. '{print $1*10000+$2*100+$3}')"
if [ -n "${NURSERY_KEYSTORE:-}" ]; then TAG=''; else TAG='-test'; fi
B="$ROOT/dist/nursery-android-build"; rm -rf "$B"; mkdir -p "$B"/{assets/www,gen,classes,dex}
OUT="$ROOT/dist/AnaWaJismi-Android-${VERSION}${TAG}.apk"

# 1) الأصول: nursery/ بلا وثائق المطوّر ولا عامل الخدمة (الملفات محزومة في التطبيق أصلاً)
( cd "$ROOT/nursery" && tar cf - --exclude='*.md' --exclude='sw.js' . ) | ( cd "$B/assets/www" && tar xf - )
cp "$NUR/android-bridge.js" "$B/assets/www/android-bridge.js"
sed -i '0,/<head>/s##<head><script src="/www/android-bridge.js"></script>#' "$B/assets/www/index.html"
grep -q 'android-bridge.js' "$B/assets/www/index.html" || { echo 'لم يُحقن الجسر في index.html' >&2; exit 1; }
node -e "require('fs').writeFileSync(process.argv[1], JSON.stringify({ app: 'ana-wa-jismi', kind: process.argv[2], version: process.argv[3], commit: process.argv[4], built: new Date().toISOString().slice(0, 10) }))" \
  "$B/assets/www/build-info.json" "$( [ -n "$TAG" ] && echo test || echo release )" "$VERSION" "$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo -)"

# 2) الموارد والبيان (الاسم والأيقونة واللون من packaging/nursery/res فوق موارد الأصل)
"$AAPT2" compile --dir "$AND/res" -o "$B/res.zip"
"$AAPT2" compile --dir "$NUR/res" -o "$B/nursery-res.zip"
"$AAPT2" link -o "$B/base.apk" -I "$ANDROID_JAR" --manifest "$AND/AndroidManifest.xml" \
  --rename-manifest-package com.feras.humanbody.nursery \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VCODE" --version-name "$VERSION$TAG" \
  -A "$B/assets" -0 webp -0 png --java "$B/gen" "$B/res.zip" -R "$B/nursery-res.zip" --auto-add-overlay

# 3) الشيفرة: javac ← d8
javac -nowarn -source 1.8 -target 1.8 -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" -d "$B/classes" \
  $(find "$AND/src" "$B/gen" -name '*.java')
java -cp "$D8_JAR" com.android.tools.r8.D8 --release --min-api 24 --lib "$ANDROID_JAR" --output "$B/dex" $(find "$B/classes" -name '*.class')
( cd "$B/dex" && zip -q -j "$B/base.apk" classes.dex )

# 4) التوقيع والمحاذاة
if [ -n "${NURSERY_KEYSTORE:-}" ]; then
  case "$(cd "$(dirname "$NURSERY_KEYSTORE")" 2>/dev/null && pwd -P)" in "$(cd "$ROOT" && pwd -P)"*) echo 'المفتاح داخل المستودع؛ انقله خارجه.' >&2; exit 1;; esac
  : "${NURSERY_KEYSTORE_PASS:?اضبط NURSERY_KEYSTORE_PASS}"
  java -jar "$SIGNER_JAR" -a "$B/base.apk" -o "$B/signed" --ks "$NURSERY_KEYSTORE" --ksAlias "${NURSERY_KEY_ALIAS:-nursery}" \
    --ksPass "$NURSERY_KEYSTORE_PASS" --ksKeyPass "$NURSERY_KEYSTORE_PASS" --allowResign >/dev/null
else
  echo '⚠ لا مفتاح توقيع (NURSERY_KEYSTORE): يُوقَّع بمفتاح التجربة، والملف «-test».' >&2
  java -jar "$SIGNER_JAR" -a "$B/base.apk" -o "$B/signed" --allowResign >/dev/null
fi
mv "$B"/signed/*.apk "$OUT"
java -jar "$SIGNER_JAR" -a "$OUT" --onlyVerify | grep -E "VERIFY|signature|scheme" | head -6
ls -la "$OUT"
