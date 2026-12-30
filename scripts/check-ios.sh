#!/usr/bin/env bash
# Runs on GitHub's Mac: opens the demo on a virtual iPhone, saves screenshots to
# ./check, and fails if a step doesn't work or the app crashed.
set -uo pipefail
mkdir -p check
: > check/result.txt
APP=$(ls -d build/Build/Products/Release-iphonesimulator/*.app | head -1)
UDID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
print([x['udid'] for r in sorted(d) if 'iOS' in r for x in d[r] if x['name'].startswith('iPhone')][-1])")
xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP" || { echo "INSTALL FAILED" >> check/result.txt; exit 1; }
xcrun simctl location "$UDID" set 53.8008,-1.5491
fail=0
maestro --device "$UDID" test .maestro/ios.yaml 2>&1 | tee check/steps.txt || { echo "A STEP FAILED" >> check/result.txt; fail=1; }
xcrun simctl io "$UDID" screenshot check/6-end.png
xcrun simctl spawn "$UDID" launchctl list | grep -q app.kinly.family || { echo "APP NOT RUNNING" >> check/result.txt; fail=1; }
for f in $(ls ~/Library/Logs/DiagnosticReports/Kinly*.ips 2>/dev/null); do cp "$f" check/crash.txt; echo "CRASHED" >> check/result.txt; fail=1; done
[ $fail = 0 ] && echo "OK" >> check/result.txt
cat check/result.txt
exit $fail
