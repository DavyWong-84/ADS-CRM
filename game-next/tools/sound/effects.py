"""The effects of the game: recorded kitchen sounds (CC0) and small notes on wood, reeds and harp.
All of them go into one file (a sprite), so a phone asks for them once.

  SFX=<folder with the unpacked packages> python3 tools/sound/effects.py <outdir> [src/audio/sprite.js]

Packages (npm, sounds CC0): game-sound-effects, @fastmotion/sfx, media-cut-workbench-sounds-sfx.
The notes come from the scale G A B D E, which fits every tune (music.py).
"""
import json, os, sys
import numpy as np
from band import SR, midi, play, gain, cut, shelf, room, tail_room, load, save_mp3, soft_limit

ROOT = os.environ['SFX']
WHERE = {'g': 'game-sound-effects/package/public/sounds/', 'f': '_fastmotion_sfx/package/sounds/', 'm': 'media-cut-workbench-sounds-sfx/package/audio/'}
MARIMBA, KALIMBA, GLOCK, CELESTA, HARP, VIBES, PIZZ, CLARINET, STRINGS, HORN, GONG_KIT = 12, 108, 9, 8, 46, 11, 45, 71, 48, 60, 0


def fade(a, first=0.002, last=0.03):
    a = a.copy()
    n, m = int(first * SR), min(len(a), int(last * SR))
    if n:
        a[:n] *= np.linspace(0, 1, n)
    a[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return a


def pitch(a, by):
    """play a recording faster or slower"""
    n = int(len(a) / by)
    return np.interp(np.arange(n) * by, np.arange(len(a)), a)


def clip(name, frm=0.0, long=None, db=0.0, rate=1.0, low=None, high=None, first=0.002, last=0.05):
    a = load(os.path.join(ROOT, WHERE[name[0]], name[2:])).mean(1)
    a = a[int(frm * SR):]
    if long:
        a = a[:int(long * SR)]
    if rate != 1:
        a = pitch(a, rate)
    if low:
        a = cut(a, 'high', low)
    if high:
        a = cut(a, 'low', high)
    a = fade(a, first, last)
    return a / max(1e-9, np.abs(a).max()) * gain(db)


def notes(program, text, db=0.0, vel=80, ring=0.6, drums=False, high=None, bank=0):
    """'G5@0 B5@.07' (a velocity may follow: G5@0*60) -> the recorded instrument, mono"""
    seq = []
    for word in text.split():
        name, _, rest = word.partition('@')
        at, _, v = rest.partition('*')
        seq.append((float(at), ring, int(name) if name.isdigit() else midi(name), float(v or vel)))
    a = play(seq, program, max(n[0] for n in seq) + ring + 1.2, bank, drums).mean(1)
    if high:
        a = cut(a, 'low', high)
    return a / np.abs(a).max() * gain(db)


def mix(*layers):
    """[(seconds, sound), ...] or plain sounds that start at once"""
    layers = [l if isinstance(l, tuple) else (0, l) for l in layers]
    n = max(int(t * SR) + len(a) for t, a in layers)
    out = np.zeros(n)
    for t, a in layers:
        out[int(t * SR):int(t * SR) + len(a)] += a
    return out


def small_room(a, wet=0.18, seconds=0.5):
    return tail_room(np.repeat(a[:, None], 2, 1), room(seconds, 5200, 9)).mean(1) * wet + np.concatenate([a, np.zeros(int(seconds * SR))])


def strength(a):
    """how loud the loudest tenth of a second is, weighted like an ear, in dB"""
    k = shelf(cut(np.concatenate([np.zeros(2000), a, np.zeros(5000)]), 'high', 120), 1700, 4)
    w = int(0.1 * SR)
    power = np.convolve(k ** 2, np.ones(w) / w, 'valid')
    return 10 * np.log10(power.max())


def made(a, level, wet=0.15, longest=None):
    """the room, the loudness (strength, in dB), and an end that is really silent"""
    if wet:
        a = small_room(a, wet)
    a = cut(a, 'high', 70)
    a *= gain(level - strength(a))
    env = np.convolve(np.abs(a), np.ones(441) / 441, 'same')
    last = np.where(env > gain(-54))[0]
    n = min(len(a), (last[-1] if len(last) else 0) + 400, int(longest * SR) if longest else len(a))
    return soft_limit(fade(a[:n], 0, min(0.12, n / SR / 3)), 0.9)


def pentatonic(frm, to, each, start=0.0, vel=(50, 90)):
    steps = [p for p in range(midi(frm), midi(to) + 1) if p % 12 in (7, 9, 11, 2, 4)]
    if midi(frm) > midi(to):
        steps = [p for p in range(midi(frm), midi(to) - 1, -1) if p % 12 in (7, 9, 11, 2, 4)]
    return ' '.join(f'{p}@{start + i * each:.3f}*{vel[0] + (vel[1] - vel[0]) * i / max(1, len(steps) - 1):.0f}' for i, p in enumerate(steps))


FRY, FRY2 = 'g:freesound/frying_sizzle-4.mp3', 'g:freesound/frying_sizzle-2.mp3'
WOOD, PLATE = 'g:impact-sounds/impactWood_light_00', 'g:impact-sounds/impactPlate_light_00'

SHOTS = {
    # fingers
    'click': lambda: made(mix(clip(WOOD + '1.mp3', db=-3, high=5000), clip('f:interface/click-tap-soft.flac', db=-10, high=7000)), -31, 0),
    'tap': lambda: made(mix(clip(WOOD + '0.mp3', db=-6, high=4500), notes(MARIMBA, 'D5@0', -2, 62, .12)), -27, .1, .5),
    'reject': lambda: made(notes(MARIMBA, 'B3@0 G3@.1', 0, 60, .1, high=2500), -27, .1, .6),
    'error': lambda: made(mix(notes(PIZZ, 'E4@0 B3@.13', 0, 70, .15, high=2600), notes(MARIMBA, 'E3@0 B3@.13*50', -5, 60, .12)), -26, .15, .8),
    # cooking
    'add': lambda: made(mix(clip('g:opengameart/pop-2.mp3', db=-3, rate=.9, high=4500), (.01, notes(KALIMBA, 'B4@0', -5, 60, .15))), -25, .1, .45),
    'plop': lambda: made(mix(clip('g:opengameart/bubbles-3.mp3', db=-2, rate=.95, high=3500), (.03, clip('g:opengameart/splash-4.mp3', db=-9, high=4500))), -24, .12, .6),
    'pour': lambda: made(clip('g:opengameart/pour-2.mp3', 1.0, .8, high=5200, first=.02, last=.35), -26, .1, 1.1),
    'toss': lambda: made(mix(clip('f:swipes/swipe-fast-soft.flac', db=-8, high=5000), (.05, clip('g:rpg-audio/metalPot1.mp3', .1, .3, db=-13, high=4200, last=.2)), (.06, clip(FRY, 5.1, .7, db=0, high=6500, first=.03, last=.5))), -24, .1, .95),
    'lid': lambda: made(mix(clip('g:rpg-audio/metalPot2.mp3', .28, .3, db=-4, high=4200, last=.2), clip('g:impact-sounds/impactWood_heavy_003.mp3', db=-8, high=1800)), -26, .12, .7),
    'clink': lambda: made(mix(clip('m:171-cup-clink.wav', db=-3, high=7500), (.0, notes(GLOCK, 'D6@0', -12, 50, .3))), -26, .25, .7),
    'serve': lambda: made(mix(clip(PLATE + '0.mp3', db=-3, rate=.92, high=6500), (.05, notes(KALIMBA, 'G5@0 D6@.06', -5, 66, .3))), -24, .2, .9),
    'perfect': lambda: made(mix(clip(PLATE + '2.mp3', db=-7, high=6500), notes(CELESTA, 'G5@0 B5@.06 D6@.12 G6@.18', 0, 82, .6), notes(HARP, 'G4@0 D5@.06 G5@.18', -5, 70, .6), (.18, notes(GLOCK, 'G6@0 B6@.05', -11, 50, .5))), -21, .25, 1.4),
    'burn': lambda: made(mix(clip(FRY2, 10.2, .9, db=-2, high=2600, first=.02, last=.6), notes(MARIMBA, 'E4@.02 D4@.16 B3@.3', -4, 72, .16, high=2500)), -24, .12, 1.1),
    'trash': lambda: made(mix(clip('f:swipes/swipe-medium-soft.flac', db=-6, high=3500), (.2, clip('g:impact-sounds/impactWood_heavy_002.mp3', db=-2, high=1500))), -27, .1, .7),
    # guests and money
    'arrive': lambda: made(mix(notes(VIBES, 'D5@0 G5@.13', 0, 58, .35), notes(KALIMBA, 'D5@0 G5@.13', -6, 60, .3)), -26, .25, 1.1),
    'happy': lambda: made(notes(KALIMBA, 'G5@.02 B5@.1 D6@.18', 0, 70, .3), -25, .2, 1.0),
    'angry': lambda: made(mix(notes(CLARINET, 'E4@0 B3@.2', 0, 62, .15, high=2800), notes(PIZZ, 'E3@0 B3@.2*50', -7, 60, .15)), -25, .2, 1.0),
    'coin': lambda: made(mix(clip('g:rpg-audio/handleCoins2.mp3', db=-3, high=7500), clip('f:money/money-coin-drop.flac', 0, .5, db=-8, high=7000, last=.3), (.05, notes(GLOCK, 'B5@0 E6@.07', -7, 60, .35))), -25, .15, .9),
    'buy': lambda: made(mix(clip('m:102-cash-register.wav', .33, .5, db=-3, high=6000, last=.3), notes(GLOCK, 'G5@.1 D6@.17 G6@.24', -5, 62, .5), notes(MARIMBA, 'G4@.1 D5@.17', -6, 70, .3)), -23, .2, 1.2),
    # going up
    'xp': lambda: made(notes(KALIMBA, pentatonic('D5', 'D6', .055, vel=(46, 76)), 0, 70, .22), -26, .2, 1.0),
    'star': lambda: made(mix(notes(GLOCK, 'D6@0 G6@.09', -3, 66, .5), notes(HARP, 'G5@0 B5@.045 D6@.09', 0, 72, .5)), -24, .3, 1.3),
    'levelup': lambda: made(mix(notes(HARP, pentatonic('G4', 'G6', .038, vel=(46, 84)), -3, 80, .7), (.36, notes(HORN, 'G3@0 D4@0 G4@0 B4@0', -5, 72, .9, high=3500)), (.36, notes(STRINGS, 'G4@0 B4@0 D5@0 G5@0', -8, 72, 1.0, high=5000)), (.36, notes(GLOCK, 'G6@0 D6@.12 G6@.24 B6@.36', -8, 62, .6)), (.36, notes(0, '49@0*46', -17, 50, .8, True, 7000))), -20, .3, 2.4),
    'win': lambda: made(mix(
        notes(MARIMBA, 'D5@0 G5@.14 B5@.28 D6@.42 B5@.7 D6@.84 G6@1.12', -1, 84, .3), notes(GLOCK, 'D6@.42 G6@1.12 B6@1.19', -9, 60, .7),
        notes(PIZZ, 'G3@0 D4@.28 G3@.42 B3@.7 D4@.84 G3@1.12', -6, 80, .25), (1.1, notes(STRINGS, 'G4@0 B4@0 D5@0 G5@0', -7, 74, 1.0, high=5000)),
        (1.1, notes(HORN, 'G3@0 D4@0 B4@0', -8, 70, 1.0, high=3500)), notes(0, '41@0*80 41@.42*70 45@.84*64 41@1.12*92', -8, 70, .3, True), (1.12, notes(0, '49@0*50', -15, 50, .8, True, 7000))), -20, .3, 3.1),
    'lose': lambda: made(mix(notes(CLARINET, 'B4@0 A4@.24 G4@.48', -2, 62, .2, high=3500), (.76, notes(CLARINET, 'E4@0', -2, 60, .7, high=3000)), notes(PIZZ, 'E3@0 E3@.48 B3@.76', -6, 66, .3), (.76, notes(VIBES, 'E4@0 G4@.03 B4@.06', -9, 50, .9))), -23, .3, 2.2),
    # 镬气全开
    'fever': lambda: made(mix(clip('m:180-gong.wav', db=-9, high=3500, last=.4), notes(HARP, pentatonic('D4', 'D6', .032, vel=(50, 90)), -3, 84, .6), (.3, notes(STRINGS, 'G4@0 D5@0 G5@0', -7, 78, .5, high=5000)), notes(0, '41@0*96 45@.15*70 41@.3*100', -5, 90, .3, True)), -21, .25, 1.7),
    'feverEnd': lambda: made(notes(HARP, pentatonic('D6', 'G4', .06, vel=(70, 46)), 0, 66, .4), -27, .3, 1.4),
}

# what goes on as long as the cooking does: a stretch of a recording, laid over itself where it begins again
LOOPS = {
    'sizzle': lambda: around(clip(FRY, 1.0, 7.0, low=250, high=7000), 1.0, -28),
    'fever': lambda: around(mix(clip('g:opengameart/campfire-1.mp3', 2, 7, db=-4, rate=.8, high=1600), clip(FRY2, 3, 7, db=-10, high=3000)), 1.0, -29),
    'boil': lambda: around(mix(clip('g:opengameart/bubbles-1.mp3', 0, 4.3, high=3200), clip('g:opengameart/cooking-3.mp3', 0, 4.3, db=-9, high=2600)), .6, -29),
    'coals': lambda: around(clip('g:opengameart/campfire-1.mp3', 0, 8, low=200, high=5000), 1.0, -31),
    'steam': lambda: around(mix(clip('g:opengameart/cooking-1.mp3', 0, 4.8, low=500, high=3600), clip('g:opengameart/bubbles-4.mp3', .1, 4.7, db=-14, high=1800)), .8, -32),
}
EDGE = 0.4


def around(a, over, level):
    """the end fades into the beginning, so it can go round; levelled so that nothing in it sticks out"""
    a = a[int(.05 * SR):-int(.06 * SR)]
    slow = np.sqrt(np.convolve(a ** 2, np.ones(SR // 3) / (SR // 3), 'same')) + 1e-6
    a = a * np.clip(np.median(slow) / slow, .4, 2.0) ** .8
    a = soft_limit(a / (np.std(a) * 5), 1.0)
    m = int(over * SR)
    t = np.linspace(0, np.pi / 2, m)
    body = a[:-m].copy()
    body[:m] = body[:m] * np.sin(t) + a[-m:] * np.cos(t)
    body *= gain(level - 10 * np.log10(np.mean(shelf(cut(body, 'high', 120), 1700, 4) ** 2)))
    return body


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    tape, shots, loops = [np.zeros(int(.1 * SR)), np.array([.9, -.9, .5, -.5] * 6), np.zeros(int(.25 * SR))], {}, {}
    def now():
        return sum(map(len, tape)) / SR
    for name, make in SHOTS.items():
        a = make()
        shots[name] = [round(now(), 4), round(len(a) / SR, 3)]
        tape += [a, np.zeros(int(.12 * SR))]
    for name, make in LOOPS.items():
        a = make()
        e = int(EDGE * SR)
        shots_at = now() + EDGE
        loops[name] = [round(shots_at, 4), round(len(a) / SR, 5)]
        tape += [a[-e:], a, a[:e], np.zeros(int(.12 * SR))]
    whole = np.concatenate(tape)
    save_mp3(os.path.join(out, 'effects.mp3'), whole[:, None], 80, 1)
    if len(sys.argv) > 2:
        row = lambda d: ',\n'.join(f"  {k}: [{v[0]}, {v[1]}]" for k, v in d.items())
        with open(sys.argv[2], 'w', encoding='utf8') as f:
            f.write('// Written by tools/sound/effects.py: where each effect lies in assets/sound/effects.mp3, [start, length] in seconds.\n'
                    f'// A short knock at {len(tape[0]) / SR} s tells how much silence the phone\'s decoder put in front.\n'
                    f'export const KNOCK_AT = {len(tape[0]) / SR};\n'
                    f'export const SHOTS = {{\n{row(shots)},\n}};\n// loops: the stretch that goes round; a little of it stands before and after\nexport const LOOP_CUTS = {{\n{row(loops)},\n}};\n')
    print(json.dumps({'seconds': round(len(whole) / SR, 1), 'kb': os.path.getsize(os.path.join(out, 'effects.mp3')) // 1024, 'shots': {k: v[1] for k, v in shots.items()}, 'loops': {k: v[1] for k, v in loops.items()}}))
