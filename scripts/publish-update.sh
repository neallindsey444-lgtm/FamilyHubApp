#!/usr/bin/env bash
# Sends the current version of Kinly to every phone, Android and iPhone, with no
# reinstalling:   scripts/publish-update.sh "What changed"
#
# This only works for changes to the app's own code. If the libraries, permissions
# or icons changed, phones need a new installed version: raise "runtimeVersion" in
# app.json, run with --new-native, then build and send out new installs.
set -euo pipefail
cd "$(dirname "$0")/.."
native() { npx fingerprint fingerprint:generate 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const h=JSON.parse(s).hash;if(!h)process.exit(1);console.log(h)})'; }
if [ "${1:-}" = "--new-native" ]; then native > native-fingerprint.txt; echo "Recorded $(cat native-fingerprint.txt)"; exit 0; fi
MESSAGE=${1:?Say what changed}
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
[ "$(native)" = "$(cat native-fingerprint.txt)" ] || { echo "This change needs a new installed version, not an update. See the top of this script."; exit 1; }
npx tsc --noEmit
unset EXPO_PUBLIC_SUPABASE_URL EXPO_PUBLIC_SUPABASE_ANON_KEY
rm -rf dist
npx expo export --platform android --platform ios --output-dir dist >/dev/null
REF=$(sed -nE 's#^EXPO_PUBLIC_SUPABASE_URL=https://([a-z0-9]+)\..*#\1#p' .env.production)
for os in android ios; do
  grep -rqa "$REF" "dist/_expo/static/js/$os" || { echo "The $os version isn't connected to the family's data. Not sent."; exit 1; }
done
[ -n "${DRY_RUN:-}" ] && { echo "Ready to send."; exit 0; }
npx -y eas-cli@latest update --channel production --environment production --skip-bundler --input-dir dist --message "$MESSAGE" --non-interactive
