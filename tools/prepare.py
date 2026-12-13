"""Index the songs and extract time-aligned light cues. Requires ffmpeg and NumPy."""
from pathlib import Path
import hashlib, json, subprocess, re
import numpy as np

root = Path(__file__).resolve().parents[1]
out = root/'dist'
media = out/'media'
tracks = json.loads((root/'tracks.json').read_text(encoding='utf-8'))
digests, ids = set(), set()
for t in tracks:
    key = t['id']
    assert re.fullmatch('[a-z0-9-]+', key) and key not in ids, key
    ids.add(key)
    src, art, cues = [media/(key+ext) for ext in ('.mp3','.jpg','.bin')]
    digest = hashlib.sha256(src.read_bytes()).hexdigest()
    assert digest not in digests, 'Duplicate song: ' + key
    digests.add(digest)
    cmd = ['ffmpeg','-nostdin','-v','error','-i',str(src)]
    if not t.get('customArt'):
        subprocess.run(cmd+['-map','0:v:0','-frames:v','1','-c:v','copy','-y',str(art)],check=True)
    assert art.is_file(), art
    rate = 24000
    signal = np.frombuffer(subprocess.check_output(cmd+['-map','0:a:0','-ar',str(rate),'-ac','1','-f','f32le','-']),dtype='<f4')
    size=2048
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(signal,size//2),size)[::rate//30]
    freqs = np.fft.rfftfreq(size, 1/rate)
    # Low end, body, treble, and a separate high-resolution log spectrum
    bands = [(30,145),(145,2300),(2300,11000)]
    edges = np.geomspace(45,10800,25)
    bands += list(zip(edges,edges[1:]))
    runs=[]
    for j in range(0,len(windows),512):
        power = abs(np.fft.rfft(windows[j:j+512]*np.hanning(size),axis=1))**2
        runs.append(np.stack([power[:,(freqs>=a)&(freqs<b)].sum(axis=1) for a,b in bands],axis=1))
    levels = 10*np.log10(np.vstack(runs)+1e-12)
    # Normalize each band against its own peak, keeping silence dark.
    x = np.clip((levels-np.percentile(levels,99,axis=0)+36)/36,0,1)**1.6
    flux = np.maximum(0,np.diff(x[:,3:],axis=0,prepend=x[:1,3:])).mean(axis=1)
    transient = np.minimum(1,flux/max(.01,np.percentile(flux,99)))
    features = np.column_stack((x[:,:3],transient,x[:,3:]))
    (features*255).round().astype('u1').tofile(cues)
    paths=[src,art,cues]
    rev = hashlib.sha256(b''.join(p.read_bytes() for p in paths)).hexdigest()[:12]
    t.update(duration=round(len(signal)/rate,3),bytes=src.stat().st_size,hash=digest,rev=rev)
    print(key,t['duration'],len(windows),art.stat().st_size,flush=True)
target = out/'album.json'
album = json.loads(target.read_text(encoding='utf8')) if target.exists() else {'title':'For Mom','artist':'Album artist'}
album.update(fps=30,stride=28,tracks=tracks)
target.write_text(json.dumps(album,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
