# Impacchetta gli APK per la pagina di download: zip, base64 in parti da 12.000.000 caratteri, sha256.
import zipfile, base64, hashlib, json, os, glob, io
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for v, b in [('leggera', 'lite'), ('completa', 'full')]:
    for f in glob.glob(f'{S}/dl/{v}-*.json'): os.remove(f)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_STORED) as z:
        z.write(f'{S}/android/build-{b}/ScacchiSF19.apk', 'ScacchiSF19.apk')
    data = buf.getvalue(); b64 = base64.b64encode(data).decode()
    N = 12_000_000; parts = [b64[i:i+N] for i in range(0, len(b64), N)]
    for k, p in enumerate(parts): json.dump(p, open(f'{S}/dl/{v}-{k}.json', 'w'))
    meta = {'name': f'ScacchiSF19-{v}.zip', 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'parts': len(parts)}
    json.dump(meta, open(f'{S}/dl/{v}.json', 'w')); print(v, meta)
