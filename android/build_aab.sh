#!/bin/bash
# AAB per Google Play, montato a mano (formato documentato) con aapt2 in formato protobuf.
# Uso: VCODE=20 VNAME=3.7 ./build_aab.sh   (prima esegue build_apk.sh full per gli asset e il codice)
set -e
S=/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad
A=$S/android; P=$A/proj; B=$A/build-aab; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
export JAVA_TOOL_OPTIONS= _JAVA_OPTIONS=
VCODE=${VCODE:-20}; VNAME=${VNAME:-3.7}
VCODE=$VCODE VNAME=$VNAME bash $A/build_apk.sh full >/dev/null
rm -rf $B; mkdir -p $B/gen $B/classes $B/dex $B/mod
cd $P
aapt2 compile --dir res -o $B/res.zip
aapt2 link --proto-format -o $B/proto.zip -I $JAR --manifest AndroidManifest.xml --java $B/gen \
  --min-sdk-version 24 --target-sdk-version 36 --version-code $VCODE --version-name "$VNAME" $B/res.zip
javac -nowarn -Xlint:-options --release 8 -cp $JAR -d $B/classes $(find src $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=$B/dex/classes.dex $B/classes
python3 - "$B" "$P/assets" <<'PY'
import sys, zipfile, os
B, assets = sys.argv[1:3]
def varint(n):
    out=b''
    while True:
        b=n&0x7f; n>>=7
        out+=bytes([b|(0x80 if n else 0)])
        if not n: return out
def field_bytes(num, data): return varint((num<<3)|2)+varint(len(data))+data
# BundleConfig { bundletool: Bundletool { version: "1.17.2" } (campo 1 -> campo 2) }
cfg = field_bytes(1, field_bytes(2, b'1.17.2'))
with zipfile.ZipFile(B+'/proto.zip') as src, zipfile.ZipFile(B+'/app.aab','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('BundleConfig.pb', cfg)
    for n in src.namelist():
        d = src.read(n)
        if n == 'AndroidManifest.xml': z.writestr('base/manifest/AndroidManifest.xml', d)
        else: z.writestr('base/'+n, d)   # resources.pb, res/...
    z.write(B+'/dex/classes.dex', 'base/dex/classes.dex')
    for root,_,files in os.walk(assets):
        for f in sorted(files):
            full=os.path.join(root,f); z.write(full, 'base/assets/'+os.path.relpath(full, assets))
print('AAB entries:', len(zipfile.ZipFile(B+'/app.aab').namelist()))
PY
jarsigner -keystore $A/upload.jks -storepass "$(cat $A/upload.pass)" -sigalg SHA256withRSA -digestalg SHA-256 -signedjar $B/ScacchiSF19-$VNAME.aab $B/app.aab upload >/dev/null
jarsigner -verify $B/ScacchiSF19-$VNAME.aab | tail -1
echo "AAB: $B/ScacchiSF19-$VNAME.aab ($(du -h $B/ScacchiSF19-$VNAME.aab | cut -f1))"
