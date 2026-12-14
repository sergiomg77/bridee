#!/usr/bin/env bash
# Runs inside the Android emulator job. Installs the APK and runs the Maestro flows.
# Only screenshots and the JUnit report are kept: Maestro's debug logs can hold typed input.
set -uo pipefail
APK="$1"
OUT="$2"
mkdir -p "$OUT/screens" "$OUT/debug"
adb install -r "$APK"
cd "$OUT/screens"
maestro test \
  -e E2E_EMAIL="$E2E_EMAIL" \
  -e E2E_PASSWORD="$E2E_PASSWORD" \
  --format junit --output "$OUT/report.xml" \
  --debug-output "$OUT/debug" \
  "$GITHUB_WORKSPACE/app/.maestro/smoke.yaml"
STATUS=$?
# Keep failure screenshots Maestro takes on its own, drop everything else in debug
find "$OUT/debug" -name '*.png' -exec cp {} "$OUT/screens/" \; 2>/dev/null || true
rm -rf "$OUT/debug"
adb logcat -d | grep -E "ReactNativeJS|AndroidRuntime" | grep -v -i -E "password|token|apikey|secret" > "$OUT/logcat-js.txt" || true
exit $STATUS
