"""The band: turns written notes into recorded instruments. Used by music.py and effects.py.

Instruments: MuseScore General (MIT) played by fluidsynth, and a recorded erhu (aliexpress-erhu, CC0).
Everything works on float arrays of shape (samples, 2) at 44100 Hz.
"""
import json, os, struct, subprocess, tempfile
import numpy as np
from scipy import signal

SR = 44100
FONT = '/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
ERHU = os.environ.get('ERHU', '')            # folder with fiddle.json and fiddle.opus
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    """'F#4' -> 66"""
    sharp = name.count('#') - name.count('b')
    return 12 * (int(name[-1]) + 1) + STEP[name[0]] + sharp


def line(text, start=0.0):
    """'D5:1 E5:.5 r:1 | ...' -> [(beat, length, pitch)], bar lines are only for the eye."""
    at, out = start, []
    for word in text.replace('|', ' ').split():
        name, length = word.split(':')
        if name != 'r':
            out.append((at, float(length), midi(name)))
        at += float(length)
    return out


def _varlen(n):
    out = [n & 127]
    while n > 127:
        n >>= 7
        out.append((n & 127) | 128)
    return bytes(reversed(out))


def play(notes, program, seconds, bank=0, drums=False):
    """notes: [(seconds, seconds long, pitch, velocity 1..127)] on one instrument -> stereo array."""
    events = []
    channel = 9 if drums else 0
    for at, length, pitch, velocity in notes:
        a, b = max(0, int(at * 1000)), max(1, int((at + length) * 1000))
        events.append((a, 1, bytes([0x90 | channel, int(pitch), int(np.clip(velocity, 1, 127))])))
        events.append((b, 0, bytes([0x80 | channel, int(pitch), 0])))
    events.sort(key=lambda e: (e[0], e[1]))
    body = _varlen(0) + b'\xff\x51\x03' + struct.pack('>I', 500000)[1:]
    if bank or drums:
        body += _varlen(0) + bytes([0xB0 | channel, 0, bank])
    body += _varlen(0) + bytes([0xC0 | channel, program])
    now = 0
    for at, _, data in events:
        body += _varlen(at - now) + data
        now = at
    end = max(now + 1, int(seconds * 1000))
    body += _varlen(end - now) + b'\xff\x2f\x00'
    with tempfile.TemporaryDirectory() as d:
        mid, raw = os.path.join(d, 'a.mid'), os.path.join(d, 'a.raw')
        with open(mid, 'wb') as f:
            f.write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 500) + b'MTrk' + struct.pack('>I', len(body)) + body)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-O', 'float', '-T', 'raw', '-F', raw, FONT, mid],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        a = np.fromfile(raw, np.float32).reshape(-1, 2)
    n = int(seconds * SR)
    out = np.zeros((n, 2))
    out[:min(n, len(a))] = a[:n]
    return out


_erhu = {}


def erhu(notes, seconds, glide=0.07, seed=1):
    """The recorded erhu: notes that touch are bowed in one stroke and slide into each other."""
    if not _erhu:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ERHU, 'fiddle.opus'), '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True, check=True).stdout
        _erhu['tape'] = np.frombuffer(raw, np.float32).astype(float)
        _erhu['zones'] = json.load(open(os.path.join(ERHU, 'fiddle.json')))['zones']
    tape, zones, rand = _erhu['tape'], _erhu['zones'], np.random.default_rng(seed)
    out = np.zeros(int(seconds * SR) + SR)
    previous = None
    for i, (at, length, pitch, velocity) in enumerate(notes):
        joined = previous is not None and abs(previous[0] - at) < 0.03
        follows = i + 1 < len(notes) and abs(notes[i + 1][0] - (at + length)) < 0.03
        n = int((length + (0.05 if follows else 0.16)) * SR)
        zone = min(zones, key=lambda z: (abs(z['root'] - pitch), rand.random()))
        t = np.arange(n) / SR
        bend = np.zeros(n)
        if joined:                            # slide from the note before
            bend += (previous[1] - pitch) * np.clip(1 - t / glide, 0, 1) ** 2
        elif length > 0.7:                    # a long first note is reached from a little below
            bend -= 0.5 * np.clip(1 - t / 0.09, 0, 1) ** 2
        deep = 0.16 * np.clip((t - 0.28) / 0.35, 0, 1)          # vibrato comes after a while
        bend += deep * np.sin(2 * np.pi * (5.3 + rand.uniform(-.2, .2)) * t)
        rate = 2 ** ((pitch + bend - zone['root']) / 12) * 48000 / SR
        first = 2400 if joined else 0         # a joined note has no bow attack of its own
        place = zone['start'] + first + np.concatenate([[0], np.cumsum(rate)[:-1]])
        a, b = zone['start'] + zone['loop'][0] if zone['loop'][0] < zone['start'] else zone['loop'][0], zone['loop'][1]
        if zone['loop'][0] < zone['start']:
            b = zone['start'] + zone['loop'][1]
        b = min(b, zone['end'] - 4)
        a = min(a, b - 9600)
        # there and back again inside the held part: no seam to hear
        over = np.maximum(0, place - b)
        span = b - a
        fold = over % (2 * span)
        place = np.where(place > b, np.where(fold < span, b - fold, a + fold - span), place)
        k = np.clip(place.astype(int), 0, len(tape) - 2)
        s = tape[k] + (tape[k + 1] - tape[k]) * (place - k)
        attack, release = (0.05 if joined else 0.035), (0.05 if follows else 0.16)
        env = np.minimum(1, t / attack) * np.minimum(1, (n / SR - t) / release)
        swell = 1 + 0.18 * np.sin(np.pi * np.clip(t / max(length, .2), 0, 1))
        start = int(at * SR)
        s = s * env * swell * zone['gain'] * velocity / 100
        out[start:start + n] += s[:max(0, len(out) - start)]
        previous = (at + length, pitch)
    return np.repeat(out[:int(seconds * SR), None], 2, 1)


# ------------------------------------------------------------------ the desk
def gain(db):
    return 10 ** (db / 20)


def pan(a, where):
    """-1 left .. 1 right, the middle keeps its level."""
    left, right = np.cos((where + 1) * np.pi / 4), np.sin((where + 1) * np.pi / 4)
    mid = a.mean(1)
    side = (a[:, 0] - a[:, 1]) / 2
    return np.stack([(mid + side) * left * 1.414, (mid - side) * right * 1.414], 1)


def cut(a, kind, freq, order=2):
    return signal.sosfiltfilt(signal.butter(order, freq, kind, fs=SR, output='sos'), a, axis=0)


def shelf(a, freq, db, high=True):
    """a gentle shelf: everything above (or below) freq by db"""
    part = cut(a, 'high' if high else 'low', freq, 1)
    return a + part * (gain(db) - 1)


def room(seconds=1.2, dark=4200, seed=3):
    """the room everybody plays in: a soft tail, darker the later it is"""
    rand = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    tail = rand.standard_normal((n, 2)) * np.exp(-t * 6.9 / seconds)[:, None]
    late = cut(tail, 'low', dark * 0.45)
    mix = np.clip(t / seconds * 2, 0, 1)[:, None]
    tail = cut(tail, 'low', dark) * (1 - mix) + late * mix
    tail = cut(tail, 'high', 220)
    tail[:int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR))[:, None]
    for at, level in ((.011, .5), (.019, .38), (.031, .3), (.043, .22)):       # first walls
        k = int(at * SR)
        tail[k, 0] += level * 14
        tail[k + 37, 1] += level * 14
    return tail / np.sqrt((tail ** 2).sum(0)).mean()


def loop_room(a, impulse):
    """the room around a piece that goes round and round: its tail falls into its own beginning"""
    n = len(a)
    wrapped = np.zeros((n, 2))
    m = min(n, len(impulse))
    wrapped[:m] = impulse[:m]
    return np.fft.irfft(np.fft.rfft(a, axis=0) * np.fft.rfft(wrapped, axis=0), n, axis=0)


def tail_room(a, impulse):
    n = len(a) + len(impulse)
    size = signal.fft.next_fast_len(n) if hasattr(signal, 'fft') else n
    return np.fft.irfft(np.fft.rfft(a, size, axis=0) * np.fft.rfft(impulse, size, axis=0), size, axis=0)[:n]


def soft_limit(a, ceiling=0.89):
    """round off the few peaks above the ceiling, everything below stays as it is"""
    knee = ceiling * 0.8
    m = np.abs(a)
    over = m > knee
    out = a.copy()
    out[over] = np.sign(a[over]) * (knee + (ceiling - knee) * np.tanh((m[over] - knee) / (ceiling - knee)))
    return out


def loudness(a):
    """LUFS, measured by ffmpeg"""
    raw = a.astype(np.float32).tobytes()
    res = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=raw, capture_output=True)
    lines = [l for l in res.stderr.decode().splitlines() if l.strip().startswith('I:')]
    return float(lines[-1].split()[1])


def save_mp3(path, a, kbps, channels=2):
    raw = a.astype(np.float32).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(a.shape[1] if a.ndim > 1 else 1), '-ar', str(SR), '-i', '-', '-ac', str(channels),
                    '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', '-map_metadata', '-1', path], input=raw, check=True)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
