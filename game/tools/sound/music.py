"""The five tunes of the game, written for it, played by recorded instruments (band.py).

  python3 tools/sound/music.py <outdir> [home hawker kopitiam daichow restaurant]

Every file holds the last 0.6 s of the piece, the whole piece, and its first 0.6 s again: the game
loops a stretch of exactly one length inside it (audio.js), so there is no seam and no gap.
It prints the length of each; TUNES in src/audio/audio.js holds the same numbers.
"""
import json, os, sys
import numpy as np
from band import SR, line, midi, play, erhu, gain, pan, cut, shelf, room, loop_room, soft_limit, loudness, save_mp3, STEP

EDGE = 0.6               # seconds repeated before and after the piece
LOUD = -18.0             # LUFS of every tune
KBPS = 80

QUALITY = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '6': (0, 4, 7, 9),
           'm6': (0, 3, 7, 9), 'sus4': (0, 5, 7), 'add9': (0, 4, 7, 14)}


def chord(name):
    """'G/B' -> (root 7, tones {7, 11, 2}, bass 11)"""
    body, _, low = name.partition('/')
    n = 2 if len(body) > 1 and body[1] in '#b' else 1
    root = (STEP[body[0]] + body[:n].count('#') - body[1:n].count('b')) % 12
    tones = [(root + i) % 12 for i in QUALITY[body[n:]]]
    bass = root if not low else (STEP[low[0]] + low.count('#') - low[1:].count('b')) % 12
    return root, tones, bass


class Tune:
    def __init__(self, name, bpm, bars, chords, swing=0.5, seed=5):
        self.name, self.bpm, self.bars, self.swing = name, bpm, bars, swing
        self.beat = 60 / bpm
        self.beats = bars * 4
        self.seconds = self.beats * self.beat
        self.n = int(round(self.seconds * SR))
        self.rand = np.random.default_rng(seed)
        self.mix = np.zeros((self.n, 2))
        self.wet = np.zeros((self.n, 2))
        # 'C G/B | Am' -> [(beat, beats, chord)]
        self.chords = []
        rows = [bar.split() for bar in ' '.join(chords.split()).strip(' |').split('|')]
        assert len(rows) == bars, (name, len(rows), bars)
        for b, row in enumerate(rows):
            for i, c in enumerate(row):
                self.chords.append((b * 4 + i * 4 / len(row), 4 / len(row), c))

    def at(self, beat):
        """beats -> seconds; the second eighth of a beat comes late when the tune swings"""
        whole = np.floor(beat)
        part = beat - whole
        part = part * 2 * self.swing if part <= 0.5 else self.swing + (part - 0.5) * 2 * (1 - self.swing)
        return (whole + part) * self.beat

    def when(self, beat):
        return next(c for c in reversed(self.chords) if c[0] <= beat + 1e-6)

    # ---------------------------------------------------------------- playing
    def notes(self, notes, vel=80, accent=8, legato=0.96, loose=0.005, shape=8):
        """[(beat, beats, pitch[, extra velocity])] -> seconds, with a hand that is not a machine's"""
        out = []
        for note in notes:
            beat, length, pitch, *more = note
            v = vel + (more[0] if more else 0)
            v += accent if beat % 4 < 0.01 else accent * 0.4 if beat % 2 < 0.01 else 0 if beat % 1 < 0.01 else -accent * 0.6
            v += shape * np.sin(np.pi * ((beat % 16) / 16)) * 0.5 + self.rand.normal(0, 3)
            a = self.at(beat) + self.rand.normal(0, loose)
            b = self.at(beat + length)
            out.append((max(0, a), max(0.05, (b - self.at(beat)) * legato), pitch, float(np.clip(v, 20, 124))))
        return out

    def add(self, sound, level, where=0.0, wet=0.2, low=None, high=None, bright=None):
        """Put a part on the desk: its own loudness in LUFS, its place, how much of the room."""
        n = self.n
        folded = sound[:n].copy()
        rest = sound[n:]
        while len(rest):                       # what rings on after the end rings into the beginning
            m = min(n, len(rest))
            folded[:m] += rest[:m]
            rest = rest[m:]
        three = np.concatenate([folded[-SR:], folded, folded[:SR]])      # filters see the loop, not an edge
        if low:
            three = cut(three, 'high', low)
        if high:
            three = cut(three, 'low', high)
        if bright:
            three = shelf(three, *bright)
        folded = pan(three[SR:-SR], where)
        folded *= gain(level - loudness(folded))
        self.mix += folded
        self.wet += folded * wet

    def part(self, notes, program, level, drums=False, tail=3.0, bank=0, **desk):
        self.add(play(notes, program, self.seconds + tail, bank, drums), level, **desk)

    # --------------------------------------------------------------- the band
    def voicings(self, low, high, count=3):
        """one way to hold each chord, close to the one before"""
        out, before = [], (low + high) / 2
        for beat, length, name in self.chords:
            _, tones, _ = chord(name)
            tones = tones if len(tones) <= count else [tones[0 if count > 3 else 1], *tones[2:]] if count == 3 else tones[:count]
            options = []
            for start in range(low, high):
                if start % 12 not in tones:
                    continue
                hold, p = [start], start
                while len(hold) < min(count, len(tones)):
                    p += 1
                    if p % 12 in tones and p % 12 not in [h % 12 for h in hold]:
                        hold.append(p)
                if hold[-1] <= high:
                    options.append(hold)
            hold = min(options, key=lambda h: abs(np.mean(h) - before) + 0.15 * abs(np.mean(h) - (low + high) / 2))
            before = np.mean(hold)
            out.append((beat, length, hold))
        return out

    def pad(self, low, high, count=3, frm=0, to=None):
        to = to or self.beats
        return [(b, l, p) for b, l, hold in self.voicings(low, high, count) for p in hold if frm <= b < to]

    def picked(self, low, high, pattern, step=0.5, frm=0, to=None, count=3):
        """broken chords: pattern of places in the chord (0 lowest, None a rest)"""
        to = to or self.beats
        out = []
        for b, l, hold in self.voicings(low, high, count):
            full = hold + [h + 12 for h in hold]
            for i in range(int(l / step)):
                place = pattern[i % len(pattern)]
                beat = b + i * step
                if place is not None and frm <= beat < to:
                    out.append((beat, step * 1.8, full[place]))
        return out

    def struck(self, low, high, rhythm, frm=0, to=None, count=3, length=0.4):
        """chords struck in a rhythm: beats of the bar"""
        to = to or self.beats
        holds = self.voicings(low, high, count)
        out = []
        for bar in range(self.bars):
            for r in rhythm:
                beat = bar * 4 + r
                if frm <= beat < to:
                    hold = next(h for h in reversed(holds) if h[0] <= beat + 1e-6)[2]
                    out += [(beat, length, p) for p in hold]
        return out

    def bass(self, pattern, low=33, frm=0, to=None):
        """pattern: [(beat of the bar, beats, 'r' root | '5' fifth | '8' octave | 'a' approach)]"""
        to = to or self.beats
        out = []
        for bar in range(self.bars):
            for r, length, what in pattern:
                beat = bar * 4 + r
                if not frm <= beat < to:
                    continue
                root, tones, foot = chord(self.when(beat)[2])
                p = low + (foot - low) % 12
                if what == '5':
                    p = low + (tones[2] - low) % 12
                    p += 12 if p < low + 3 else 0
                elif what == '8':
                    p += 12
                elif what == 'a':
                    nxt = chord(self.when((beat + length) % self.beats)[2])[2]
                    goal = low + (nxt - low) % 12
                    p = goal - 2 if goal > low + 1 else goal + 2
                out.append((beat, length, p))
        return out

    def beats_of(self, pattern, frm=0, to=None):
        """{key: 'x..o..x.'} per bar, x loud, o soft; the length of the string divides the bar"""
        to = to or self.bars
        out = []
        for key, text in pattern.items():
            text = text.replace(' ', '')
            for bar in range(frm, to):
                for i, c in enumerate(text):
                    if c != '.':
                        out.append((bar * 4 + i * 4 / len(text), 0.2, key, {'x': 12, 'o': -12, '-': -26}[c]))
        return out

    def finish(self, impulse, outdir, bright=0.0, level=0.55):
        wet = loop_room(self.wet, impulse) * level
        a = self.mix + wet
        three = np.concatenate([a[-SR:], a, a[:SR]])
        three = cut(three, 'high', 42)
        if bright:
            three = shelf(three, 3500, bright)
        a = three[SR:-SR]
        a *= gain(LOUD - loudness(a))
        a = soft_limit(a, 0.86)
        edge = int(EDGE * SR)
        path = os.path.join(outdir, f'{self.name}.mp3')
        save_mp3(path, np.concatenate([a[-edge:], a, a[:edge]]), KBPS)
        return {'name': self.name, 'seconds': round(self.n / SR, 6), 'lufs': round(loudness(a), 1), 'peak': round(float(np.abs(a).max()), 2), 'kb': os.path.getsize(path) // 1024}


def up(notes, by):
    return [(b, l, p + by, *m) for b, l, p, *m in notes]


def move(notes, by):
    return [(b + by, *rest) for b, *rest in notes]


def third_below(notes, scale, tune, offset=0):
    """a second voice under the melody, two steps down in the scale; a held note goes to a note of the chord"""
    ladder = [p for p in range(24, 110) if p % 12 in scale]
    out = []
    for b, l, p, *m in notes:
        i = min(range(len(ladder)), key=lambda i: abs(ladder[i] - p)) - 2
        if l >= 0.9:
            tones = chord(tune.when(b + offset)[2])[1]
            i = min((i, i - 1, i + 1), key=lambda k: (ladder[k] % 12 not in tones, abs(k - i)))
        out.append((b, l, ladder[i], *m))
    return out


def roll(notes, longer=2.5, each=0.125):
    """plucked strings hold a long note by trembling on it"""
    out = []
    for b, l, p, *m in notes:
        if l < longer:
            out.append((b, l, p, *m))
            continue
        out.append((b, 1, p, *m))
        count = int((l - 1) / each)
        out += [(b + 1 + i * each, each * 1.5, p, -30 + 10 * np.sin(np.pi * i / count)) for i in range(count)]
    return out


def flourish(beat, top, scale, count=7, each=0.125):
    """a run up the scale that lands on `beat`"""
    ladder = [p for p in range(40, 100) if p % 12 in scale and p < top][-count:]
    return [(beat - (count - i) * each, each * 2, p, -26 + i * 2) for i, p in enumerate(ladder)]


FLUTE, CLARINET, ACCORDION, GUITAR, STEEL, PIANO, BASS, STRINGS, PIZZ, HARP = 73, 71, 21, 24, 25, 0, 32, 48, 45, 46
MARIMBA, GLOCK, VIBES, KALIMBA, DULCIMER, KOTO, SHAMISEN, CELLO, CELESTA = 12, 9, 11, 108, 15, 107, 106, 42, 8
C5TONES, G5TONES, D5TONES = {0, 2, 4, 7, 9}, {7, 9, 11, 2, 4}, {2, 4, 6, 9, 11}


def home(room_):
    """回到店里：慢悠悠的一条街"""
    a = 'C | G/B | Am7 | Em | F | C/E | Dm7 | G |'
    a2 = 'C | G/B | Am7 | Em | F | G | C | C G |'
    b = 'F | G | Em | Am7 | F | G | C | G |'
    s = Tune('home', 96, 32, a + a2 + b + a2)
    one = 'E5:1 G5:.5 A5:.5 G5:1 E5:1 | D5:1.5 E5:.5 D5:2 | C5:1 D5:.5 E5:.5 A5:1 G5:1 | E5:3 r:1 |'
    tune_a = line(one + 'A5:1 G5:.5 A5:.5 C6:1 A5:1 | G5:1.5 E5:.5 G5:2 | D5:1 E5:.5 G5:.5 E5:1 C5:1 | D5:3 r:1')
    tune_e = line(one + 'A5:1 C6:.5 A5:.5 G5:1 E5:1 | D5:1 E5:.5 G5:.5 A5:1 G5:.5 D5:.5 | C5:3 r:1 | r:4')
    tune_b = line('C6:1.5 A5:.5 A5:2 | D6:1 C6:.5 A5:.5 G5:2 | E5:1 G5:.5 A5:.5 G5:2 | A5:1 G5:.5 E5:.5 C5:2 | A5:1.5 C6:.5 A5:1 G5:1 | G5:1 A5:.5 G5:.5 D5:2 | E5:1 G5:1 A5:1 C6:1 | D6:3 r:1')
    s.part(s.notes(s.picked(48, 62, [0, 2, 3, 2, 1, 2, 3, 2]), 64, legato=1.1), GUITAR, -24, where=-0.35, wet=0.25, low=110)
    s.part(s.notes(tune_a + move(tune_e, 32) + move(tune_e, 96), 86), MARIMBA, -20, where=0.12, wet=0.35)
    s.part(s.notes(up(move(tune_a[:0] + tune_e, 32), 0) + move(tune_b, 64) + move(up(tune_e, 0), 96), 74, loose=0.009), FLUTE, -21.5, where=0.2, wet=0.55, high=9000)
    s.part(s.notes([(96 + b, l, p + 12, -10) for b, l, p in tune_e if b % 1 < .01] + [(b * 4 + 3, 1, p) for b, p in ((3, 88), (7, 86), (15, 84), (19, 86), (23, 91), (31, 91))], 62), GLOCK, -31, where=0.4, wet=0.7)
    s.part(s.notes(s.pad(55, 69, 3, 64, 128), 58, accent=2, legato=1.02, loose=0.012), STRINGS, -29, wet=0.5, low=180, high=6000)
    s.part(s.notes(s.bass([(0, 1.8, 'r'), (2, 1.4, '5'), (3.5, .5, 'a')]), 78), BASS, -25, wet=0.05, low=45)
    s.part(s.notes(s.beats_of({70: 'o-x-o-x-o-x-o-x-', 37: '....o.......o..-'}, 8) + s.beats_of({70: '..o...o...o...o.'}, 0, 8), 58, accent=3), 0, -33, drums=True, where=0.3, wet=0.2, low=300)
    return s.finish(room_, OUT, 2.0)


def hawker(room_):
    """路边夜市：古筝开场，二胡接上"""
    a = 'G | Em7 | Am7 | D | G | Em7 | Am7 D7 | G |'
    b = 'C | D | Bm | Em | C | D | G | D |'
    b2 = 'C | D | Bm | Em | C | D | Am7 D7 | G |'
    s = Tune('hawker', 104, 32, a + a + b + b2)
    tune_a = line('D5:1 E5:.5 G5:.5 E5:1 D5:1 | B4:1.5 D5:.5 B4:1 A4:.5 B4:.5 | A4:1 B4:.5 D5:.5 E5:1.5 D5:.5 | A4:3 r:1 | D5:1 E5:.5 G5:.5 A5:1 G5:1 | E5:1.5 G5:.5 E5:1 D5:.5 E5:.5 | A4:1 B4:.5 D5:.5 B4:1 A4:1 | G4:3 r:1')
    b_one = 'E5:1.5 G5:.5 E5:2 | D5:1 E5:.5 G5:.5 A5:2 | B5:1.5 A5:.5 F#5:1 D5:1 | E5:3 r:1 | G5:1 A5:.5 B5:.5 A5:1 G5:1 | A5:1.5 G5:.5 E5:1 D5:1 |'
    tune_b = line(b_one + 'B4:1 D5:.5 E5:.5 D5:1 B4:1 | A4:3 r:1') + move(line(b_one + 'A4:1 B4:.5 D5:.5 E5:1 D5:1 | G4:3 r:1'), 32)
    zheng = roll(tune_a) + move(roll(tune_a), 32)
    zheng += [(b, 1, p - 12, -14) for b, l, p in tune_a + move(tune_a, 32) if b % 2 < .01]
    zheng += flourish(32, 74, G5TONES) + flourish(64, 88, G5TONES, 8) + flourish(96, 88, G5TONES, 8) + flourish(127.9, 86, G5TONES, 7)
    zheng += s.picked(62, 79, [0, 1, 2, 3, 4, 3, 2, 1], .5, 64, 128)
    s.part(s.notes(zheng, 84, legato=1.3), KOTO, -20, where=-0.15, wet=0.35, low=140)
    s.add(erhu(s.notes(move(tune_b, 64), 84, accent=3, legato=1.0, loose=0), s.seconds + 1), -20.5, where=0.2, wet=0.6, low=200, bright=(4500, -4))
    s.part(s.notes(s.struck(52, 67, [0.5, 1.5, 2.5, 3.5], 32, 128, length=.3), 60, accent=0), GUITAR, -28, where=0.4, wet=0.2, low=160)
    s.part(s.notes(s.pad(55, 69, 3, 64, 128), 56, accent=2, legato=1.02, loose=0.012), STRINGS, -31, wet=0.5, low=200, high=5500)
    s.part(s.notes(s.bass([(0, 1.3, 'r'), (1.5, .5, 'r'), (2, 1.3, '5'), (3.5, .5, 'a')]), 80), BASS, -24.5, wet=0.04, low=45)
    groove = {64: 'x.....o...x.....', 63: '...o..x.....o.x.', 62: 'o.o...-.o.o...-.', 70: 'o-x-o-x-o-x-o-x-'}
    s.part(s.notes(s.beats_of(groove, 8) + s.beats_of({64: 'x.........x.....', 70: '..o...o...o...o.'}, 0, 8), 66, accent=3), 0, -28, drums=True, where=-0.3, wet=0.2, low=90)
    s.part(s.notes(s.beats_of({76: '....x.......x.o.', 77: '......-.........'}), 60, accent=0), 0, -34, drums=True, where=0.45, wet=0.4, low=300)
    return s.finish(room_, OUT)


def kopitiam(room_):
    """老茶室的收音机：手风琴、刷子鼓、慢摇"""
    a = 'G | Em7 | Am7 | D7 | C | G/B D7 | G D7 | G D7 |'
    b = 'C | Cm6 | G | E7 | Am7 | D7 | G | D7 |'
    s = Tune('kopitiam', 100, 32, a + a + b + a, swing=0.62)
    tune_a = line('B4:1 D5:.5 E5:.5 D5:1 B4:1 | G4:1 B4:.5 A4:.5 G4:2 | A4:1 C5:.5 D5:.5 E5:1 C5:1 | D5:3 r:1 | C5:1 E5:.5 G5:.5 E5:1 C5:1 | B4:1 A4:.5 B4:.5 A4:1 D4:1 | B4:1 D5:.5 B4:.5 A4:1 B4:1 | G4:3 r:1')
    tune_b = line('E5:1 G5:.5 A5:.5 G5:1 E5:1 | Eb5:1 G5:.5 A5:.5 G5:1 Eb5:1 | D5:1 E5:.5 D5:.5 B4:2 | G#4:1 B4:.5 D5:.5 E5:2 | C5:1 E5:.5 D5:.5 C5:1 A4:1 | F#4:1 A4:.5 C5:.5 D5:2 | B4:1 D5:.5 E5:.5 D5:1 B4:1 | A4:3 r:1')
    s.part(s.notes(tune_a + move(tune_a, 32) + move(tune_a, 96), 80, legato=0.92, loose=0.008), ACCORDION, -20.5, where=0.12, wet=0.35, low=180, high=7500)
    s.part(s.notes(move(tune_b, 64) + move(third_below(tune_a, {7, 9, 11, 0, 2, 4, 6}, s, 96), 96), 80, legato=0.97, loose=0.008), CLARINET, -21, where=-0.12, wet=0.45, high=8000)
    s.part(s.notes(s.struck(55, 70, [1, 3], count=3, length=.55) + s.struck(55, 70, [2.5], 32, 128, length=.3), 58, accent=0), PIANO, -26, where=-0.35, wet=0.25, low=150, high=8000)
    s.part(s.notes(s.struck(52, 66, [0, 1, 2, 3], length=.25), 56, accent=0), STEEL, -30, where=0.4, wet=0.15, low=180, high=7000)
    s.part(s.notes(s.bass([(0, .95, 'r'), (1, .95, '5'), (2, .95, 'r'), (3, .95, 'a')], 31), 76), BASS, -24.5, wet=0.05, low=45)
    s.part(s.notes(s.beats_of({38: 'o.x.o.xo', 44: '..o...o.', 36: 'o.......'}), 56, accent=2), 40, -28, drums=True, where=0.05, wet=0.2, low=120, bright=(5000, 3))
    s.part(s.notes([(b * 4 + 2, 1, p) for b, p in ((7, 79), (7.25, 83), (15, 79), (15.25, 86), (23, 81), (23.25, 84), (31, 79), (31.25, 83))], 60), VIBES, -32, where=0.3, wet=0.7)
    return s.finish(room_, OUT, 2.0)


def daichow(room_):
    """大炒的火：三弦、手鼓、笛子"""
    a = 'Am | F | Am | G | Am | F | Dm7 Em7 | Am |'
    b = 'F | G | Em | Am | F | G | Am | Am |'
    s = Tune('daichow', 116, 40, a + a + b + b + a)
    tune_a = line('A4:.5 C5:.5 D5:.5 E5:1 D5:.5 C5:.5 A4:.5 | G4:.5 A4:.5 C5:.5 D5:1 C5:.5 A4:1 | A4:.5 C5:.5 D5:.5 E5:1 G5:.5 E5:1 | D5:.5 E5:.5 D5:.5 C5:.5 D5:2 | A4:.5 C5:.5 D5:.5 E5:1 D5:.5 C5:.5 A4:.5 | G4:.5 A4:.5 C5:.5 D5:1 E5:.5 G5:1 | A5:1 G5:.5 E5:.5 D5:1 C5:.5 D5:.5 | A4:3 r:1')
    tune_b = line('A5:1.5 G5:.5 A5:1 C6:1 | G5:1 A5:.5 G5:.5 D5:2 | E5:1 G5:.5 A5:.5 G5:1 E5:1 | A5:3 r:1 | A5:1 C6:.5 D6:.5 C6:1 A5:1 | G5:1.5 E5:.5 D5:1 G5:1 | E5:1 D5:.5 C5:.5 D5:1 C5:1 | A4:3 r:1')
    s.part(s.notes(roll(tune_a) + move(roll(tune_a), 32) + move(roll(tune_a), 128), 92, legato=1.1), SHAMISEN, -21, where=-0.2, wet=0.3, low=150, bright=(4000, -3))
    s.part(s.notes(move(tune_a, 32) + move(tune_a, 128) + move(tune_b, 96), 80), MARIMBA, -23.5, where=0.25, wet=0.3)
    s.part(s.notes(move(tune_b, 64) + move(tune_b, 96), 82, legato=0.93, loose=0.007), FLUTE, -20.5, where=0.1, wet=0.5, high=9500)
    s.add(erhu(s.notes(up(move(tune_b, 96), -12), 78, accent=3, legato=1.0, loose=0), s.seconds + 1), -24.5, where=-0.3, wet=0.5, low=200, bright=(4500, -4))
    s.part(s.notes(s.picked(57, 70, [0, 2, 3, 2, 0, 2, 3, 1]), 70, accent=6), PIZZ, -26, where=0.35, wet=0.3, low=140)
    s.part(s.notes(s.pad(55, 69, 3, 64, 128), 58, accent=2, legato=1.02, loose=0.012), STRINGS, -30, wet=0.5, low=200, high=5500)
    s.part(s.notes(s.bass([(0, .9, 'r'), (1.5, .45, 'r'), (2, .9, 'r'), (3, .45, '5'), (3.5, .45, 'a')]), 84), BASS, -24, wet=0.04, low=45)
    groove = {41: 'x.....o.x.......', 64: 'x..o....x..o..o.', 63: '..o...x...o...x.', 62: '-.-.o.-.-.-.o.-.', 70: 'o-x-o-x-o-x-o-x-', 39: '............-...'}
    s.part(s.notes(s.beats_of(groove), 72, accent=3), 0, -26, drums=True, where=-0.1, wet=0.25, low=70)
    s.part(s.notes(s.beats_of({76: 'x.....x...x...o.'}, 8), 58, accent=0), 0, -34, drums=True, where=0.45, wet=0.35, low=300)
    return s.finish(room_, OUT, 1.0)


def restaurant(room_):
    """酒楼的晚宴：二胡、扬琴、竖琴、弦乐"""
    a = 'D | Bm7 | G | A | D | Bm7 | Em7 A7 | D |'
    b = 'G | A | F#m | Bm | G | A | D | A |'
    s = Tune('restaurant', 80, 24, a + b + a)
    tune_a = line('A4:1 D5:1 E5:.5 F#5:1.5 | E5:.5 D5:.5 B4:3 | B4:1 D5:.5 E5:.5 D5:1 B4:1 | A4:3 r:1 | A4:.5 B4:.5 D5:1 E5:.5 F#5:1.5 | A5:1.5 F#5:.5 E5:1 D5:1 | E5:1 F#5:.5 D5:.5 B4:1 E5:1 | D5:3 r:1')
    tune_b = line('B5:1.5 A5:.5 F#5:1 E5:1 | E5:1 F#5:.5 A5:.5 E5:2 | F#5:1 A5:.5 F#5:.5 E5:1 C#5:1 | D5:3 r:1 | B4:1 D5:.5 E5:.5 D5:1 B4:1 | A4:1 B4:.5 D5:.5 E5:2 | F#5:1 E5:.5 D5:.5 F#5:1 A5:1 | E5:3 r:1')
    s.add(erhu(s.notes(tune_a + move(tune_a, 64), 84, accent=3, legato=1.0, loose=0), s.seconds + 1), -20, where=0.1, wet=0.7, low=200, bright=(4500, -4))
    s.part(s.notes(roll(move(tune_b, 32)) + flourish(32, 83, D5TONES, 8) + flourish(64, 81, D5TONES, 7), 82, legato=1.3), DULCIMER, -21.5, where=-0.2, wet=0.45, low=160, bright=(4500, -3))
    s.part(s.notes(up(move(tune_b, 32), -12), 64, legato=0.95, loose=0.01), FLUTE, -27, where=0.25, wet=0.6, high=8000)
    s.part(s.notes(s.picked(54, 69, [0, 1, 2, 3, 4, 3, 2, 1]), 62, accent=5, legato=1.4), HARP, -25, where=-0.4, wet=0.45, low=120)
    s.part(s.notes(s.pad(54, 69, 4), 60, accent=2, legato=1.03, loose=0.015), STRINGS, -27, wet=0.6, low=150, high=6000)
    s.part(s.notes(s.bass([(0, 1.95, 'r'), (2, 1.95, '5')], 36), 70, accent=3, legato=1.0), CELLO, -26, where=0.3, wet=0.4, low=60, high=3500)
    s.part(s.notes(s.bass([(0, 2.6, 'r'), (3, .9, 'a')]), 70), BASS, -25, wet=0.05, low=45)
    s.part(s.notes([(b * 4, 2, p) for b, p in ((0, 93), (3, 88), (7, 86), (8, 91), (11, 90), (15, 88), (16, 93), (19, 88), (23, 86))], 56), CELESTA, -33, where=0.4, wet=0.8)
    s.part(s.notes(s.beats_of({76: '............-...', 70: '..-...-...-...-.'}, 8), 50, accent=0), 0, -39, drums=True, where=0.3, wet=0.4, low=400)
    return s.finish(room_, OUT, 1.5)


ALL = {'home': (home, (1.1, 5200)), 'hawker': (hawker, (0.9, 4800)), 'kopitiam': (kopitiam, (0.7, 3600)), 'daichow': (daichow, (0.9, 4600)), 'restaurant': (restaurant, (1.9, 4600))}

if __name__ == '__main__':
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[2:] or ALL:
        make, (seconds, dark) = ALL[name]
        print(json.dumps(make(room(seconds, dark))), flush=True)
