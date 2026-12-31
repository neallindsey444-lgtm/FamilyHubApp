#!/usr/bin/env bash
# Runs on GitHub's Mac: opens the demo on a virtual iPhone, saves screenshots to
# ./check, and fails if a step doesn't work or the app crashed.
set -uo pipefail
mkdir -p check
: > check/result.txt; : > check/steps.txt
APP=$(ls -d build/Build/Products/Release-iphonesimulator/*.app | head -1)
UDID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
print([x['udid'] for r in sorted(d) if 'iOS' in r for x in d[r] if x['name'].startswith('iPhone')][-1])")
xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP" || { echo "INSTALL FAILED" >> check/result.txt; exit 1; }
xcrun simctl location "$UDID" set 53.8008,-1.5491
fail=0
problem() { echo "$1" | tee -a check/result.txt; fail=1; }
touch started
maestro --device "$UDID" test .maestro/ios.yaml 2>&1 | tee check/steps.txt || problem "A STEP FAILED"
xcrun simctl io "$UDID" screenshot check/end.png
maestro --device "$UDID" hierarchy > check/tree-end.txt 2>&1
find . ~/.maestro -name 's[0-9]-*.png' -newer started -not -path './check/*' -not -path './node_modules/*' -exec cp {} check/ \; 2>/dev/null
grep "PRESSED AGAIN" check/steps.txt | grep -c COMPLETED | sed 's/^/Presses repeated: /' >> check/result.txt

# Saved first: "grep -q" on a live list stops it early, which looks like a failure.
xcrun simctl spawn "$UDID" launchctl list > running.txt
grep -q app.kinly.family running.txt || problem "APP NOT RUNNING"
for f in $(ls ~/Library/Logs/DiagnosticReports/Kinly*.ips 2>/dev/null); do cp "$f" check/crash.txt; problem "CRASHED"; done
[ $fail = 0 ] && echo "OK" >> check/result.txt
cat check/result.txt
exit $fail
