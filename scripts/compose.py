"""The site's original theme, as notes, played by small synthesised instruments.

To change the music, edit the notes, then from the project folder run:
    python scripts/compose.py theme.wav
    powershell -ExecutionPolicy Bypass -File scripts/to-mp3.ps1 theme.wav public/theme.mp3
Needs numpy and scipy. The second step uses the MP3 encoder built into Windows.
"""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR, BEAT, BARS = 44100, 60 / 74, 16
SIZE = round(BARS * 4 * BEAT * SR)  # one loop
PAD = round(0.25 * SR)              # music repeated either side, so MP3 padding never reaches the loop (see lib/music.ts)
rng = np.random.default_rng(7)
dry, hall = np.zeros((2, SIZE)), np.zeros((2, SIZE))

STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def hz(n):
    return 440 * 2 ** ((STEP[n[0]] + {"b": -1, "#": 1}.get(n[1], 0) + 12 * (int(n[-1]) + 1) - 69) / 12)

# one chord a bar, lowest note first
CHORDS = """D2 A2 D3 F3|D2 A2 C3 F3|F2 C3 F3 A3|C2 G2 C3 E3|G2 D3 G3 Bb3|D2 A2 D3 F3|Bb1 F2 Bb2 D3|A1 E2 A2 C#3
|D2 A2 D3 F3|C2 G2 C3 E3|G2 D3 G3 B3|D2 A2 D3 F3|Bb1 F2 Bb2 D3|F2 C3 F3 A3|A1 E2 A2 D3|A1 E2 A2 C#3"""
# the tune, a bar at a time: note and length in beats ("-" is a rest)
TUNE = """D4 2 E4 1 C4 1|A3 3 - 1|C4 1 D4 1 F4 2|E4 3 C4 1|D4 1.5 Bb3 .5 G3 2|A3 3 - 1|F4 1 D4 1 Bb3 2|C#4 2 E4 2
|F4 1 E4 1 A4 2|G4 2 E4 1 C4 1|B3 1 D4 1 G4 2|F4 3 E4 1|D4 2 F4 1 Bb4 1|A4 3 F4 1|E4 2 D4 2|C#4 2 A3 2"""


def add(sound, at, pan=0.0, wet=0.5):
    """Mix in at a time in seconds; whatever runs past the end wraps to the start."""
    where = (round(at * SR) + np.arange(len(sound))) % SIZE
    for ch, gain in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
        np.add.at(dry[ch], where, sound * gain)
        np.add.at(hall[ch], where, sound * gain * wet)


def saw(f, n, cents, sway=0.0):
    """Detuned saws built from harmonics, so nothing whistles; `sway` is vibrato in cents."""
    t = np.arange(n) / SR
    bend = sway * np.minimum(t / 0.9, 1) * np.sin(2 * np.pi * 5.1 * t) if sway else 0
    out = np.zeros(n)
    for c in cents:
        phase = np.cumsum(np.full(n, f) * 2 ** ((c + bend) / 1200)) / SR * 2 * np.pi + rng.uniform(0, 6.28)
        for k in range(1, min(28, int(7000 / f)) + 1):
            out += np.sin(k * phase) / k
    return out / len(cents)


def shape(n, length, rise, fall):
    t = np.arange(n) / SR
    return np.minimum(t / rise, 1) ** 1.5 * np.where(t > length, np.exp(-(t - length) / fall), 1)


def low(x, cut, order=2):
    return sosfilt(butter(order, cut, fs=SR, output="sos"), x)


def bow(f, at, length, vol, cents, cut, rise, fall, pan=0.0, sway=0.0):
    n = round((length + fall * 6) * SR)
    add(low(saw(f, n, cents, sway), cut) * shape(n, length, rise, fall) * vol, at, pan)


def choir(f, at, length, vol):
    n = round((length + 1.8) * SR)
    voice = saw(f, n, (-11, 0, 10), 16) + 0.03 * rng.standard_normal(n)
    ah = sum(g * sosfilt(butter(1, (c * 0.9, c * 1.1), "band", fs=SR, output="sos"), voice) for c, g in ((640, 1), (1080, 0.6), (2600, 0.18)))
    add(ah * shape(n, length, 0.3, 0.3) * vol, at, 0, 0.9)


def harp(f, at, vol):
    t = np.arange(round(2.2 * SR)) / SR
    tone = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t * (1.6 + 1.5 * k)) for k in range(1, 7))
    add(tone * np.minimum(t / 0.004, 1) * vol, at, 0.45, 0.7)


def drum(at, vol, pitch=1.0):
    t = np.arange(round(1.5 * SR)) / SR
    body = np.sin(2 * np.pi * np.cumsum(pitch * (48 + 80 * np.exp(-t * 26))) / SR) * np.exp(-t * 4.6)
    skin = low(rng.standard_normal(len(t)), 900) * np.exp(-t * 45) * 0.5
    add((body + skin) * np.minimum(t / 0.004, 1) * vol, at, 0, 0.6)


for bar, (chord, line) in enumerate(zip(CHORDS.replace("\n", "").split("|"), TUNE.replace("\n", "").split("|"))):
    at, full, chord = bar * 4 * BEAT, bar >= 8, chord.split()
    for i, n in enumerate(chord):  # low strings hold the chord
        bow(hz(n), at, 4 * BEAT, 0.13 if i else 0.2, (-7, 6), 700 if full else 480, 0.5, 0.35, (i - 1.5) * 0.35)
    t, parts = at, line.split()
    for n, beats in zip(parts[::2], parts[1::2]):  # a cello has the tune; a second and a choir join halfway
        length = float(beats) * BEAT
        if n != "-":
            bow(hz(n), t, length * 0.96, 0.34, (-4, 3), 1700, 0.12, 0.14, -0.15, 13)
            if full:
                bow(hz(n) / 2, t, length * 0.96, 0.22, (-5, 5), 1000, 0.14, 0.16, 0.2, 9)
                choir(hz(n), t, length, 0.6)
        t += length
    if bar >= 4:
        for i, k in enumerate((0, 1, 2, 3, 2, 3, 2, 1)):  # harp, climbing and falling through the chord
            harp(hz(chord[k]) * 2, at + i * BEAT / 2, 0.15)
    drum(at, 0.95 if full else 0.6)
    if bar % 2:
        drum(at + 3 * BEAT, 0.45, 1.25)
    if full:
        for beat, vol, pitch in ((1.5, 0.5, 1.25), (2, 0.7, 1), (3.5, 0.4, 1.5)):
            drum(at + beat * BEAT, vol, pitch)

# a stone hall: three seconds of fading, darkened noise, wrapped round the loop
n = 3 * SR
room = np.stack([low(rng.standard_normal(n), 2600, 1) * np.exp(-np.arange(n) / SR * 2.1) for _ in range(2)])
room /= np.sqrt((room ** 2).sum(1, keepdims=True))
mix = dry.copy()
for ch in range(2):
    tail = fftconvolve(hall[ch], room[ch])
    np.add.at(mix[ch], np.arange(len(tail)) % SIZE, tail)

mix *= 0.12 / np.sqrt((mix ** 2).mean())
mix = np.tanh(mix * 1.25)  # rounds off the drum peaks
mix *= 0.89 / np.abs(mix).max()
whole = np.concatenate([mix[:, -PAD:], mix, mix[:, :PAD]], 1).T
wavfile.write(sys.argv[1], SR, (whole * 32767).astype(np.int16))

bars = np.sqrt((mix.reshape(2, BARS, -1)[:, :, :] ** 2).mean((0, 2))) if SIZE % BARS == 0 else [np.sqrt((b ** 2).mean()) for b in np.array_split(mix, BARS, 1)]
print(f"loop {SIZE / SR:.4f} s, peak {np.abs(mix).max():.2f}, rms {np.sqrt((mix ** 2).mean()):.3f}, seam {np.abs(mix[:, 0] - mix[:, -1]).max():.4f}")
print("loudness by bar", [round(float(b), 3) for b in bars])
