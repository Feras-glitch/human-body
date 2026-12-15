#!/usr/bin/env bash
# يبني «أنا وجسمي» (نسخة الحضانة، nursery/) لويندوز من لينكس بلا Wine: مجلد محمول (zip) ومُثبِّت (Setup.exe)،
# تطبيقاً مستقلاً لا يمسّ «رحلة داخل جسمي»: AnaWaJismi.exe، و%APPDATA%\AnaWaJismi، ومجلد التثبيت AnaWaJismi.
# المتطلبات كما في build-windows.sh (packaging/README.md): ELECTRON_ZIP وNSIS_DIR وPEFILE_DIR.
# NURSERY_TAG: يُلحق برقم الإصدار واسم الملف (الافتراضي «-test»؛ اجعله فارغاً للإصدار).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${ELECTRON_ZIP:?}"; : "${NSIS_DIR:?}"; : "${PEFILE_DIR:?}"
TAG="${NURSERY_TAG--test}"
NUR="$ROOT/packaging/nursery"; DESK="$NUR/desktop"
EV="$(unzip -p "$ELECTRON_ZIP" version 2>/dev/null | tr -d 'v\r\n' || true)"
ESUM="$(sha256sum "$ELECTRON_ZIP" | cut -d' ' -f1)"
EPIN="$(awk -v v="$EV" '$1==v{print $2}' "$ROOT/packaging/desktop/electron.sha256")"
[ -n "$EPIN" ] && [ "$EPIN" = "$ESUM" ] || { echo "✗ بصمة electron-v$EV غير مدرجة أو لا تطابق packaging/desktop/electron.sha256" >&2; exit 1; }
[ "${EV%%.*}" -ge 43 ] || { echo "✗ Electron $EV خارج الدعم الأمني" >&2; exit 1; }
echo "Electron $EV ($ESUM)"
EXE=AnaWaJismi; PREFIX=AnaWaJismi-Windows
VERSION="$(node -p "require('$DESK/package.json').version")"
OUT="$ROOT/dist"; APP="$OUT/$EXE"
rm -rf "$APP" && mkdir -p "$APP"

# 1) Electron
unzip -q "$ELECTRON_ZIP" -d "$APP"
mv "$APP/electron.exe" "$APP/$EXE.exe"
rm -f "$APP/resources/default_app.asar"
find "$APP/locales" -name '*.pak' ! -name 'ar.pak' ! -name 'en-US.pak' ! -name 'zh-CN.pak' -delete
python3 "$ROOT/packaging/desktop/set_exe_icon.py" "$APP/$EXE.exe" "$NUR/icon/icon-1024.png" "$PEFILE_DIR"

# 2) التطبيق: nursery/ بلا وثائق المطوّر ولا عامل الخدمة
RES="$APP/resources/app"; mkdir -p "$RES/www"
cp "$DESK/main.js" "$DESK/package.json" "$NUR/icon/app.ico" "$RES/"
( cd "$ROOT/nursery" && tar cf - --exclude='*.md' --exclude='sw.js' . ) | ( cd "$RES/www" && tar xf - )
node -e "require('fs').writeFileSync(process.argv[1], JSON.stringify({ app: 'ana-wa-jismi', kind: process.argv[2], version: process.argv[3], commit: process.argv[4], built: new Date().toISOString().slice(0, 10) }))" \
  "$RES/www/build-info.json" "$( [ -n "$TAG" ] && echo test || echo release )" "$VERSION" "$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo -)"

# 3) قائمة ما يثبّته المُثبِّت: التحديث والإزالة يحذفان ما فيها وحده. أسماء الملفات لاتينية فقط (يقرؤها بترميز ANSI).
LIST="$OUT/$EXE.files"
if ( cd "$APP" && find . | LC_ALL=C grep -qP '[^\x00-\x7F]' ); then echo 'اسم ملف غير لاتيني في الحزمة: المُثبِّت لا يقرؤه من قائمته.' >&2; exit 1; fi
( cd "$APP"
  find . -type f | sed 's#^\./##' | LC_ALL=C sort | sed 's#/#\\#g; s#^#F #'
  echo 'F Uninstall.exe'
  find . -mindepth 1 -type d | sed 's#^\./##' | awk -F/ '{print NF"\t"$0}' | LC_ALL=C sort -t"$(printf '\t')" -k1,1nr -k2 | cut -f2- | sed 's#/#\\#g; s#^#D #'
) | sed 's/$/\r/' > "$LIST"

# 4) المحمولة (zip) والمُثبِّت
( cd "$OUT" && rm -f "$PREFIX-${VERSION}${TAG}-portable.zip" && zip -qr -9 "$PREFIX-${VERSION}${TAG}-portable.zip" "$EXE" )
NSISDIR="$NSIS_DIR" "$NSIS_DIR/linux/makensis" -INPUTCHARSET UTF8 -V2 -DSRC="$APP" -DVERSION="$VERSION" \
  -DTAG="$TAG" -DLIST="$LIST" -DOUT="$OUT/$PREFIX-${VERSION}${TAG}-Setup.exe" "$DESK/installer.nsi"
ls -la "$OUT/$PREFIX-${VERSION}${TAG}"*
