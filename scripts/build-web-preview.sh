#!/usr/bin/env bash
# Builds the demo-mode web preview (one JS file, relative paths) into ./web-preview,
# ready to host in a sub-folder such as a Claude artifact.
set -euo pipefail
cd "$(dirname "$0")/.."
cp app.json /tmp/app.json.bak
trap 'cp /tmp/app.json.bak app.json' EXIT
# One bundle, so no screens are loaded later from root paths
node -e 'const fs=require("fs");const a=require("./app.json");a.expo.plugins=a.expo.plugins.map(p=>p==="expo-router"?["expo-router",{asyncRoutes:{web:false,default:"development"}}]:p);fs.writeFileSync("app.json",JSON.stringify(a,null,2)+"\n")'
rm -rf dist web-preview
EXPO_PUBLIC_SUPABASE_URL= EXPO_PUBLIC_SUPABASE_ANON_KEY= CI=1 EXPO_OFFLINE=1 npx expo export --platform web
mv dist web-preview && cd web-preview
mv _expo js && mv assets/node_modules assets/nm
find assets -name "*.ttf" ! -name "Ionicons*" -delete
rm -f metadata.json
J=$(ls js/static/js/web/*.js)
sed -i 's#"/_expo/#"./js/#g; s#"/assets/node_modules/#"./assets/nm/#g; s#"/assets/#"./assets/#g' "$J"
node -e '
const fs=require("fs");let h=fs.readFileSync("index.html","utf8");
h=h.replace("href=\"/favicon.ico\"","href=\"./favicon.ico\"").replace("src=\"/_expo/","src=\"./js/");
const boot=`<script>(function(){var d=location.pathname.replace(/[^\\/]*$/,"");var b=document.createElement("base");b.href=d;document.head.appendChild(b);try{history.replaceState(null,"","/")}catch(e){}})()</script>`;
h=h.replace("<title>",boot+"<title>");fs.writeFileSync("index.html",h)'
echo "Web preview ready in ./web-preview"
