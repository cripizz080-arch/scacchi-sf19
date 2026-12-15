#!/usr/bin/env bash
# Costruisce l'APK di Scacchi SF19.
#   ./build_apk.sh full   -> include Stockfish 19 completo (rete NNUE grande) + Lite
#   ./build_apk.sh lite   -> solo Stockfish 19 Lite (app leggera)
set -euo pipefail
VARIANT=${1:-full}
VCODE=${VCODE:-2}
VNAME=${VNAME:-1.1}
S=/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad
A=$S/android; P=$A/proj; B=$A/build-$VARIANT; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
export JAVA_TOOL_OPTIONS= _JAVA_OPTIONS=

# ---- file web dell'app ----
W=$P/assets/www; rm -rf $W; mkdir -p $W/src/core $W/src/engine
cp $S/app/chess.js $S/app/pieces.js $S/app/openings.json $S/app/stockfish-19-lite-single.js $S/app/stockfish-19-lite-single.wasm $W/
mkdir -p $W/fonts; cp $S/app/fonts/*.woff2 $W/fonts/; mkdir -p $W/src/review $W/src/train $W/src/learn; cp $S/app/src/learn/*.js $W/src/learn/; cp $S/app/src/core/*.js $W/src/core/; cp $S/app/src/engine/*.js $W/src/engine/; cp $S/app/src/review/*.js $W/src/review/; cp $S/app/src/train/*.js $W/src/train/; cp $S/app/puzzles.json $S/app/drills.json $S/app/motifs.json $S/app/threats.json $S/app/calc.json $S/app/lines.json $S/app/learn.json $W/
if [ "$VARIANT" = full ]; then
  cp $S/app/stockfish-19-single.js $W/
  cat $S/app/sf19-nnue.part*.wasm > $W/stockfish-19-single.wasm
fi
python3 - "$S/app/index.html" "$W/index.html" "$VARIANT" <<'PY'
import sys
src, dst, variant = sys.argv[1:4]
t = open(src).read()
def rep(a, b):
    global t
    assert t.count(a) == 1, a[:80]
    t = t.replace(a, b)
if variant == 'full':
    # nell'app il motore completo è già negli asset: lo si legge in un colpo, senza download né copia in IndexedDB
    i = t.index("    if(kind==='full'){\n      blob = await idbGet('sf19-full-v1');")
    j = t.index("    } else blob = await fetchWithProgress('stockfish-19-lite-single.wasm', ()=>{});", i)
    t = t[:i] + "    if(kind==='full'){\n      blob = await fetchWithProgress('stockfish-19-single.wasm', ()=>{});\n" + t[j:]
    rep("Rete NNUE grande, la più forte. Primo download di 99 MB (lento su rete mobile), poi resta salvato nel browser.",
        "Rete NNUE grande, la più forte. Già inclusa nell’app: si avvia in pochi secondi.")
else:
    t = '\n'.join(l for l in t.split('\n') if "engOpt('full'" not in l)
    a = "const prefs = Object.assign({engine:'lite', depth:'std'}, store.get('prefs')||{});"
    rep(a, a + "\nprefs.engine='lite';")
head = ('<!doctype html><html lang="it"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#302e2b">'
        '<style>:root{color-scheme:dark;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'body{margin:0;font:14px/1.4 system-ui,-apple-system,Roboto,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>')
open(dst, 'w').write(head + t + '</body></html>')
PY

# ---- compilazione ----
rm -rf $B; mkdir -p $B/gen $B/classes $B/dex
cd $P
aapt2 compile --dir res -o $B/res.zip
aapt2 link -o $B/base.apk -I $JAR --manifest AndroidManifest.xml -A assets --java $B/gen \
  --min-sdk-version 24 --target-sdk-version 36 --version-code $VCODE --version-name "$VNAME" $B/res.zip
javac -nowarn -Xlint:-options --release 8 -cp $JAR -d $B/classes $(find src $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$B/dex/classes.dex $B/classes
cp $B/base.apk $B/unsigned.apk; (cd $B/dex && zip -q -j $B/unsigned.apk classes.dex)
zipalign -f -p 4 $B/unsigned.apk $B/aligned.apk
apksigner sign --ks $A/release.keystore --ks-pass env:KS_PASS --ks-key-alias sf19 --min-sdk-version 24 --out $B/ScacchiSF19.apk $B/aligned.apk
apksigner verify $B/ScacchiSF19.apk
echo "APK: $B/ScacchiSF19.apk ($(du -h $B/ScacchiSF19.apk | cut -f1))"
