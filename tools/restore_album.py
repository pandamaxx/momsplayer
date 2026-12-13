"""Restore locally held media from a For-Mom.zip release without publishing it."""
import hashlib, json, re, sys, zipfile
from pathlib import Path
from html.parser import HTMLParser

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
class Note(HTMLParser):
    active = False
    text = ''
    def handle_starttag(self, tag, attrs):
        if tag == 'dialog' and dict(attrs).get('id') == 'note':
            self.active = True
        if tag == 'br' and self.active:
            self.text += '\n'
    def handle_endtag(self, tag):
        if tag == 'dialog':
            self.active = False
    def handle_data(self, data):
        if self.active and data.strip() and data.strip() != '♡':
            self.text += data

if len(sys.argv) != 2:
    sys.exit('Usage: python tools/restore_album.py /path/to/For-Mom.zip')
with zipfile.ZipFile(sys.argv[1]) as archive:
    def read(name):
        return archive.read('For-Mom/' + name)
    album = json.loads(read('dist/album.json'))
    tracks = read('tracks.json')
    if [song['id'] for song in json.loads(tracks)] != [song['id'] for song in album['tracks']]:
        sys.exit('Album and track list do not match.')
    note = Note()
    note.feed(read('dist/index.html').decode('utf8'))
    album['note'] = note.text.strip()
    media = {}
    photo = album.get('opening', {}).get('photo')
    if photo:
        if not re.fullmatch(r'media/opening\.(?:jpg|png|webp)', photo):
            sys.exit('Invalid opening photo path.')
        media[Path(photo).name] = read('dist/' + photo)
    for song in album['tracks']:
        key = song['id']
        if not re.fullmatch('[a-z0-9-]+', key):
            sys.exit('Invalid track name.')
        for ext in ('.jpg','.bin','.mp3'):
            media[key+ext] = read('dist/media/'+key+ext)
        if hashlib.sha256(media[key+'.mp3']).hexdigest() != song['hash']:
            sys.exit('Audio verification failed for '+key)
    (dist/'media').mkdir(exist_ok=True)
    for name, body in media.items():
        (dist/'media'/name).write_bytes(body)
    (root/'tracks.json').write_bytes(tracks)
    (dist/'album.json').write_text(json.dumps(album,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('Restored',len(album['tracks']),'tracks with artwork and visualizer data.')
