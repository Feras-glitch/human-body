#!/usr/bin/env bash
# يبني النسخة الإنجليزية «Journey Inside My Body» تطبيقَ أندرويد ثالثاً مستقلاً (قرار صاحب المشروع: تطبيق مستقل ثالث):
#   معرّف آخر (com.feras.humanbody.en)، واسم آخر، وأيقونة زرقاء بشارة كرة أرضية (packaging/en/icon/make-icon.py)،
#   وأصوله dist/en-www (npm run build ثم node tools/build-en.mjs)؛ لا شيء منه في التطبيق العربي ولا العكس.
#   بصمة محتواه «en-…» فلا تُثبَّت فيه حزمة تحديث للنسخة العربية (tools/build-info.mjs).
#   الشيفرة نفسها (MainActivity) برسائل إنجليزية، وجسر أندرويد بالنطق الإنجليزي (الآيات لا تُقرأ آلياً في أي نسخة).
# الأدوات والمفتاح ونوع البناء كما في build-android.sh (ANDROID_JAR وAAPT2 وD8_JAR وSIGNER_JAR، والمفتاح خارج المستودع).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
case "${BUILD_KIND:-}" in
  draft) TAG='-draft' ;;
  release) bash "$ROOT/tools/release-gate.sh" || exit 1; TAG='' ;;
  *) echo 'اضبط BUILD_KIND=draft (مسودة غير معتمدة للتجربة) أو BUILD_KIND=release (إصدار؛ يُرفض دون اعتماد المراجعين).' >&2; exit 2 ;;
esac
( cd "$ROOT" && node tools/build-info.mjs --check )
: "${ANDROID_JAR:?}"; : "${AAPT2:?}"; : "${D8_JAR:?}"; : "${SIGNER_JAR:?}"
AND="$ROOT/packaging/android"
VERSION="$(node -p "require('$ROOT/packaging/desktop/package.json').version")"
VCODE="${VERSION_CODE:-$(echo "$VERSION" | awk -F. '{print $1*10000+$2*100+$3}')}"
B="$ROOT/dist/en-android-build"; rm -rf "$B"; mkdir -p "$B"/{assets,gen,classes,dex}
OUT="$ROOT/dist/HumanBody-English-Android-${VERSION}${TAG}.apk"

# 1) الأصول: النسخة الإنجليزية المبنية + جسر أندرويد بالنطق الإنجليزي
( cd "$ROOT" && node tools/build-en.mjs --strict > /dev/null )
( cd "$ROOT/dist/en-www" && tar cf - --exclude='*-template.html' . ) | ( mkdir -p "$B/assets/www" && cd "$B/assets/www" && tar xf - )
sed -e "s/this.lang = 'ar';/this.lang = 'en-US';/" \
    -e "s/String(u \&\& u.lang || 'ar')/String(u \&\& u.lang || 'en-US')/" \
    -e "s/return A.ttsArabic() ? \[{ name: 'Android', lang: 'ar', voiceURI: 'android-ar'/return A.ttsReady() ? [{ name: 'Android', lang: 'en-US', voiceURI: 'android-en'/" \
    "$AND/android-bridge.js" > "$B/assets/www/android-bridge.js"
grep -q "lang: 'en-US', voiceURI: 'android-en'" "$B/assets/www/android-bridge.js" || { echo 'تغيّر android-bridge.js: حدّث تعديل النطق الإنجليزي هنا.' >&2; exit 1; }
( cd "$ROOT" && node tools/build-info.mjs "$B/assets/www" "$BUILD_KIND" en )
python3 - "$B/assets/www" <<'PY'
import sys, re, os
tag = '<script src="/www/android-bridge.js"></script>'
n_files = 0
for d, _, fs in os.walk(sys.argv[1]):
    for name in fs:
        if not name.endswith('.html'): continue
        f = os.path.join(d, name); s = open(f, encoding='utf-8').read()
        if tag in s: continue
        s2, n = re.subn(r'(<head[^>]*>)', lambda m: m.group(1) + tag, s, count=1)
        if not n: s2 = tag + s
        open(f, 'w', encoding='utf-8').write(s2); n_files += 1
print('bridge injected into', n_files, 'pages')
PY

# 2) الموارد والبيان: اسم التطبيق وأيقونته من packaging/en/res فوق موارد التطبيق العربي
"$AAPT2" compile --dir "$AND/res" -o "$B/res.zip"
"$AAPT2" compile --dir "$ROOT/packaging/en/res" -o "$B/en-res.zip"
"$AAPT2" link -o "$B/base.apk" -I "$ANDROID_JAR" --manifest "$AND/AndroidManifest.xml" \
  --rename-manifest-package com.feras.humanbody.en \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VCODE" --version-name "$VERSION$TAG-en" \
  -A "$B/assets" -0 webp --java "$B/gen" "$B/res.zip" -R "$B/en-res.zip" --auto-add-overlay

# 3) الشيفرة: javac ← d8 (الشيفرة نفسها، ورسائلها الظاهرة بالإنجليزية: tools/en-android-src.py)
( cd "$ROOT" && python3 tools/en-android-src.py "$B/src" )
javac -nowarn -source 1.8 -target 1.8 -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" -d "$B/classes" \
  $(find "$B/src" "$B/gen" -name '*.java')
java -cp "$D8_JAR" com.android.tools.r8.D8 --release --min-api 24 --lib "$ANDROID_JAR" --output "$B/dex" $(find "$B/classes" -name '*.class')
( cd "$B/dex" && zip -q -j "$B/base.apk" classes.dex )

# 4) التوقيع بمفتاح المشروع نفسه (خارج المستودع)
KS="${HB_KEYSTORE:-$HOME/.humanbody/humanbody-2026.jks}"; PROPS="${HB_KEYSTORE_PROPS:-$HOME/.humanbody/keystore.properties}"
case "$(cd "$(dirname "$KS")" 2>/dev/null && pwd -P)" in "$(cd "$ROOT" && pwd -P)"*) echo 'المفتاح داخل المستودع؛ انقله خارجه.' >&2; exit 1;; esac
[ -f "$KS" ] || { echo "لم أجد مفتاح التوقيع في $KS." >&2; exit 1; }
PASS="${HB_KEYSTORE_PASS:-$( [ -f "$PROPS" ] && grep '^password=' "$PROPS" | cut -d= -f2- )}"
[ -n "$PASS" ] || { echo 'اضبط HB_KEYSTORE_PASS أو ضع keystore.properties بجانب المفتاح.' >&2; exit 1; }
java -jar "$SIGNER_JAR" -a "$B/base.apk" -o "$B/signed" --ks "$KS" --ksAlias humanbody --ksPass "$PASS" --ksKeyPass "$PASS" --allowResign >/dev/null
mv "$B"/signed/*.apk "$OUT"
java -jar "$SIGNER_JAR" -a "$OUT" --onlyVerify | grep -E "VERIFY" | head -2
ls -la "$OUT"
