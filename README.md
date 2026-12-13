# momsplayer

**For Mom** is an installable Android album player. It uses the playback clock to synchronize Canvas effects with the actual music, supports lock-screen playback controls and lets the listener cache the entire album for offline use.

The source is here. The personal recordings, covers, track metadata and dedication stay in the owner's separate album package. No music or personal notes are sent to GitHub by the setup tool.

## Opening

A four-second full-screen note plays on launch. Tap the winged eye three times and choose **Replay opening** to see it again. The pen follows real curves, with a still version for people who prefer reduced motion. The four lines come from `opening.lines` in `dist/album.json`. The pen alphabet is specific to this message. Other characters fall back to a still note. The optional `opening.photo` field points to `media/opening.jpg`, `media/opening.png` or `media/opening.webp`. Both the photo and handwriting are included in the offline cache.

## Visualizer

Tap **Visualizer** to choose a light effect. **shoop- ShOOP!** pulses with the bass, **Tay-hey-huh-wanna-chay-no** weaves two trails through the cover, and **Midnight Bloom** opens rotating petals to the beat. Waves, Starlight and Off are also available. Reopen Visualizer to adjust intensity. The player remembers your choice, with effects off by default when the device requests reduced motion.

## Open the player with your private album

From the root of this project, run these commands with Python 3 and Node 22 or newer. Replace the example path with your local copy of the album ZIP.

```sh
python tools/restore_album.py /path/to/For-Mom.zip
python tools/version.py
node tests/offline.mjs
node tests/visualizers.mjs
node tests/opening.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit http://localhost:8000 on that computer. The import restores the album to this checkout and verifies each recording. It replaces local album files with the versions in the ZIP. Keep a backup of local changes first.

## Build an album from your own music

Create a directory named `dist/media`, put your own MP3 files there and create `tracks.json` at the root. For example, for a file named `first-song.mp3` with embedded JPEG artwork, use

```json
[
  {"id":"first-song","title":"First Song","scene":"star"}
]
```

For separate artwork, supply a matching JPEG in the same folder and add `"customArt":true` to the entry. The available scenes are `eclipse`, `serpent`, `threshold`, `constellation`, `star` and `cards`.

Install NumPy and FFmpeg. Run `python tools/prepare.py` to extract the covers and 30 Hz cue data. Set the artist and optional note in `dist/album.json`, then run the version, test and preview commands above. The test checks artwork, track order, cue alignment and offline byte-range requests.

## Install on Android

Serve the complete built `dist` folder on an HTTPS site with the audience you intend. Access to the site includes access to its recordings. In Chrome, choose **Add to Home screen**, then **Install**. From the installed player tap the download icon and choose **Save album offline**. Wait for the save confirmation and check playback in airplane mode.

The included fonts have their own licenses in `dist/fonts`.
