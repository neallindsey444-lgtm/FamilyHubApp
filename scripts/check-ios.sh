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
shot() { xcrun simctl io "$UDID" screenshot "check/$1.png" >/dev/null 2>&1; }
flow() { maestro --device "$UDID" test "$1" 2>&1 | tee -a check/steps.txt; }
# Runs one Maestro step on the app as it stands, without reopening it.
step() { printf 'appId: app.kinly.family\n---\n- %s\n' "$1" > step.yaml; flow step.yaml; }
# Records what the iPhone says is on the screen, in the log as well.
tree() { maestro --device "$UDID" hierarchy > "check/tree-$1.txt" 2>&1; echo "=== SCREEN $1"; cat "check/tree-$1.txt" | grep -vE '^ *"[A-Za-z-]+" *: *"(false|true)?",?$|^ *[]{}[],* *$'; echo "=== END $1"; }
# Taps a button by name. If it can't be found by name, reports that and taps
# where it is on the screen, so the rest can still be checked.
press() {
  step "tapOn: \".*$1.*\"" && return
  problem "NOT FOUND BY NAME: $1"
  step "tapOn: {point: \"$2\"}" || problem "COULD NOT TAP: $1"
}

xcrun simctl launch "$UDID" app.kinly.family; sleep 10; shot 1-today
# A screen without a map, to compare with.
step 'tapOn: "More.*"' && step 'tapOn: "Meal.*"' && sleep 3; shot 1b-meals; tree meals
flow .maestro/ios.yaml || problem "COULD NOT OPEN THE MAP"
sleep 15; shot 2-map
tree map
# Do buttons below the map respond at all?
press "8 hours" "37%,63%"; sleep 2; shot 3-chip
press "Start sharing" "50%,77%"; sleep 3; shot 4-sharing; sleep 12; shot 5-sharing-later
tree sharing
grep -q "Stop sharing" check/tree-sharing.txt || problem "SHARING DID NOT START"
press "Stop sharing" "50%,63%"; sleep 5; shot 6-stopped
tree stopped
grep -q "Start sharing" check/tree-stopped.txt || problem "SHARING DID NOT STOP"

xcrun simctl spawn "$UDID" launchctl list | grep -q app.kinly.family || problem "APP NOT RUNNING"
for f in $(ls ~/Library/Logs/DiagnosticReports/Kinly*.ips 2>/dev/null); do cp "$f" check/crash.txt; problem "CRASHED"; done
[ $fail = 0 ] && echo "OK" >> check/result.txt
cat check/result.txt
exit $fail
