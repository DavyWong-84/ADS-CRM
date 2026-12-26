# Where the sounds come from

The five tunes were written for this game (`music.py`). They are played by recorded instruments:

- MuseScore General soundfont, MIT licence (Debian package `musescore-general-soundfont-lossless`)
- the erhu: npm `@kition/resource-instruments-fiddle`, recordings by aliexpress-erhu, CC0

The effects (`effects.py`) are cut from recordings that are all CC0 (public domain):

- npm `game-sound-effects` (Kenney, OpenGameArt, Freesound clips under CC0)
- npm `@fastmotion/sfx` (LICENSE-SOUNDS: CC0)
- npm `media-cut-workbench-sounds-sfx` (CC0)

To make them again: `apt install fluidsynth ffmpeg musescore-general-soundfont-lossless`, `pip install numpy scipy`,
unpack the packages into one folder, then see the first lines of `music.py` and `effects.py`.
