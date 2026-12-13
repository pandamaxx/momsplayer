"""Refresh the service worker revision after changing the album or app."""
from pathlib import Path
import re, hashlib
d=Path(__file__).resolve().parents[1]/'dist'
p=d/'sw.js'
src=re.sub("const shell='mom-shell-[^']+'","const shell='mom-shell-VERSION'",p.read_text(encoding='utf-8'))
hasher=hashlib.sha256(src.encode())
for f in sorted(d.rglob('*')):
    if f.is_file() and f!=p:
        hasher.update(f.relative_to(d).as_posix().encode())
        hasher.update(f.read_bytes())
rev=hasher.hexdigest()[:12]
p.write_text(src.replace('mom-shell-VERSION','mom-shell-'+rev),encoding='utf-8')
print(rev)
