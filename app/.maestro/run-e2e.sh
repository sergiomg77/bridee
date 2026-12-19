#!/usr/bin/env bash
# Runs inside the Android emulator job. Installs the APK and runs the Maestro flows.
# Only screenshots and the JUnit report are kept: Maestro's debug logs can hold typed input.
set -uo pipefail
APK="$1"
OUT="$2"
mkdir -p "$OUT/screens" "$OUT/debug"
# Turn off Android autofill: its "Save password?" sheet covers the app after sign-in
adb shell settings put secure autofill_service null || true
# Hide system ANR/crash dialogs: on slow CI emulators "Pixel Launcher isn't responding"
# pops up over the app and hides the sign-in screen from Maestro
adb shell settings put global hide_error_dialogs 1 || true
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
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
if [ "$STATUS" -ne 0 ]; then
  # Print diagnostics into the job log so agents can read them without downloading artifacts
  echo "::group::Focused window at failure"
  adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" || true
  echo "::endgroup::"
  echo "::group::Visible texts on screen at failure"
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb shell cat /sdcard/ui.xml \
    | grep -o -E '(text|resource-id|bounds)="[^"]+"' | grep -v -i -E 'password' | head -80
  echo "::endgroup::"
  echo "::group::App JS log (last 80 lines)"
  tail -80 "$OUT/logcat-js.txt"
  echo "::endgroup::"
fi
exit $STATUS
