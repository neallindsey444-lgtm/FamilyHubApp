#!/usr/bin/env bash
# Runs on GitHub's virtual phone: opens the demo, the live map and sharing,
# saves screenshots to ./check, and fails if the app crashed.
set -uo pipefail
mkdir -p check
PKG=app.kinly.family
shot() { adb exec-out screencap -p > "check/$1.png"; }
# Taps the first thing on screen whose text or label is $1.
tap() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb pull /sdcard/ui.xml check/ui.xml >/dev/null 2>&1
  xy=$(python3 - "$1" <<'PY'
import re, sys, xml.etree.ElementTree as ET
for n in ET.parse('check/ui.xml').iter('node'):
    if sys.argv[1] in (n.get('text'), n.get('content-desc')):
        a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds')))
        print((a + c) // 2, (b + d) // 2)
        break
PY
)
  if [ -z "$xy" ]; then echo "NOT FOUND: $1" | tee -a check/result.txt; return 1; fi
  adb shell input tap $xy
}
: > check/result.txt
adb install -r android/app/build/outputs/apk/release/app-release.apk || exit 1
for perm in ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION POST_NOTIFICATIONS; do adb shell pm grant $PKG android.permission.$perm; done
# The virtual phone's own apps can stall and cover the screen with a message; keep those hidden.
# Kinly crashing is still caught below, from the log and the running check.
adb shell settings put global hide_error_dialogs 1
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
adb emu geo fix -1.5491 53.8008
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 25; shot 1-today
fail=0
tap More || fail=1; sleep 4; shot 2-more
tap "Live map" || fail=1; sleep 20; shot 3-map
tap "Start sharing" || fail=1
for i in 1 2 3; do sleep 5; adb emu geo fix -1.549$i 53.8008; done
sleep 12; shot 4-sharing
tap "Stop sharing" || fail=1; sleep 5; shot 5-stopped
adb logcat -d -s AndroidRuntime:E ReactNativeJS:V Mbgl:W MapLibre:W > check/log.txt
if ! adb shell pidof $PKG >/dev/null; then echo "APP NOT RUNNING" >> check/result.txt; fail=1; fi
if adb logcat -d -b events -s am_anr | grep "$PKG" >/dev/null; then echo "KINLY FROZE" >> check/result.txt; fail=1; fi
if grep -q "FATAL EXCEPTION" check/log.txt; then echo "CRASHED" >> check/result.txt; fail=1; fi
[ $fail = 0 ] && echo "OK" >> check/result.txt
cat check/result.txt
exit $fail
