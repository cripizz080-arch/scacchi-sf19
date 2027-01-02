#!/usr/bin/env bash
# Costruisce l'APK di Scacchi SF19 (versione 5, "Campo").
#   ./build_apk.sh full   -> include Stockfish 19 completo (rete NNUE grande) + Lite
#   ./build_apk.sh lite   -> solo Stockfish 19 Lite (app leggera)
# Variabili: OUT (cartella di lavoro), KS (keystore), KS_PASS (password, mai stampata), VCODE, VNAME, PKG.
set -euo pipefail
VARIANT=${1:-full}
VCODE=${VCODE:-26}
VNAME=${VNAME:-5.2.0}
PKG=${PKG:-it.scacchi.sf19.campo}
LABEL=${LABEL:-SF19 Campo}
R=$(cd "$(dirname "$0")/.." && pwd)
OUT=${OUT:-$R/.build}
KS=${KS:?serve il percorso del keystore in KS}
P=$R/android/proj; B=$OUT/build-$VARIANT; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
export JAVA_TOOL_OPTIONS= _JAVA_OPTIONS=

# ---- file web dell'app ----
W=$OUT/assets-$VARIANT/www; rm -rf "$OUT/assets-$VARIANT"; mkdir -p $W
cd $R/app
cp -r v5 fonts src $W/
cp chess.js pieces.js icon.png openings.json puzzles.json drills.json motifs.json threats.json calc.json lines.json learn.json lab.json hard.json \
   stockfish-19-lite-single.js stockfish-19-lite-single.wasm $W/
if [ "$VARIANT" = full ]; then
  cp stockfish-19-single.js $W/
  cat sf19-nnue.part*.wasm > $W/stockfish-19-single.wasm
fi
python3 - "$R/app" "$W" "$VARIANT" <<'PY'
import sys
src, dst, variant = sys.argv[1:4]
head = ('<!doctype html><html lang="it"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0A0C0F">'
        '<style>:root{color-scheme:dark;background:#0A0C0F}</style></head><body>')
# nuova app: è già pensata per motore completo nel pacchetto (stockfish-19-single.wasm)
t = open(f'{src}/index.html').read()
t = '\n'.join(l for l in t.split('\n') if 'name="viewport"' not in l)
open(f'{dst}/index.html', 'w').write(head + t + '</body></html>')
# versione classica 4.0, come nella 4.0.0
t = open(f'{src}/classic.html').read()
def rep(a, b):
    global t
    assert t.count(a) == 1, a[:80]
    t = t.replace(a, b)
if variant == 'full':
    i = t.index("    if(kind==='full'){\n      blob = await idbGet('sf19-full-v1');")
    j = t.index("    } else blob = await fetchWithProgress('stockfish-19-lite-single.wasm', ()=>{});", i)
    t = t[:i] + "    if(kind==='full'){\n      blob = await fetchWithProgress('stockfish-19-single.wasm', ()=>{});\n" + t[j:]
    rep("Rete NNUE grande, la più forte. Primo download di 99 MB (lento su rete mobile), poi resta salvato nel browser.",
        "Rete NNUE grande, la più forte. Già inclusa nell’app: si avvia in pochi secondi.")
else:
    t = '\n'.join(l for l in t.split('\n') if "engOpt('full'" not in l)
    a = "const prefs = Object.assign({engine:'lite', depth:'std'}, store.get('prefs')||{});"
    rep(a, a + "\nprefs.engine='lite';")
open(f'{dst}/classic.html', 'w').write(head.replace('#0A0C0F', '#302e2b') + t + '</body></html>')
PY
# i font della 4.0 servono alla versione classica
cp $R/app/fonts/*.woff2 $W/fonts/

# ---- compilazione ----
rm -rf $B; mkdir -p $B/gen $B/classes $B/dex
cd $P
aapt2 compile --dir res -o $B/res.zip
aapt2 link -o $B/base.apk -I $JAR --manifest AndroidManifest.xml -A "$OUT/assets-$VARIANT" --java $B/gen \
  --rename-manifest-package $PKG --min-sdk-version 24 --target-sdk-version 36 --version-code $VCODE --version-name "$VNAME" $B/res.zip
javac -nowarn -Xlint:-options --release 8 -cp $JAR -d $B/classes $(find src $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$B/dex/classes.dex $B/classes
cp $B/base.apk $B/unsigned.apk; (cd $B/dex && zip -q -j $B/unsigned.apk classes.dex)
zipalign -f -p 4 $B/unsigned.apk $B/aligned.apk
apksigner sign --ks "$KS" --ks-pass env:KS_PASS --ks-key-alias sf19 --min-sdk-version 24 --out $B/ScacchiSF19.apk $B/aligned.apk
apksigner verify $B/ScacchiSF19.apk
echo "APK: $B/ScacchiSF19.apk ($(du -h $B/ScacchiSF19.apk | cut -f1))"
