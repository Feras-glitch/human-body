#!/usr/bin/env bash
# يبني النسخة الإنجليزية «Journey Inside My Body» لويندوز: تطبيق مستقل ثالث يُثبَّت بجانب العربي ولا يمسّه
# (HumanBodyEN.exe، و%APPDATA%\HumanBodyCurriculumEN، ومجلد التثبيت HumanBodyEN). المتطلبات ونوع البناء كما في build-windows.sh.
set -euo pipefail
HB_EDITION=en exec bash "$(dirname "$0")/build-windows.sh" "$@"
