#!/usr/bin/env python3
"""Dźwięk filmu zt111-dioda: podkład (120 BPM, c-moll) i dwa efekty z ElevenLabs.

Podkład (film <- źródło): 0-8 <- 0-8 (od razu rytm), 8-13 <- 10-15 (uderzenie i cisza na „stop”, 10,0 s),
13-27 <- 16-30 (pełny rytm), 27-33 <- 0-6 (lżej), 33-47,5 <- 32-46,5 (najmocniej), 47,5-48 cisza,
48-60,5 <- 58-70,5 („zielony”, finał, ostatni akord na 58,0 s).
Scena 5: gdy dioda gaśnie (co drugie pół sekundy od 20,5 do 24 s), podkład też przygasa.
Użycie: zt111-dioda-dzwiek.py <muzyka.mp3> <katalog surowych efektów>"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, X, KON = 48000, 0.014, 60.5
CEL = Path(__file__).resolve().parents[2] / 'docs/youtube/zt111-dioda'
(CEL / 'efekty').mkdir(parents=True, exist_ok=True)


def wczytaj(p, kan, filtr=None):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(p)] + (['-af', filtr] if filtr else []) + ['-ac', str(kan), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, kan).copy()


def zloz(a):
    a = np.concatenate([a, np.zeros((4 * SR, 2), np.float32)])
    out = np.zeros((int(KON * SR), 2), np.float32)
    for f0, f1, z in ((0, 8, 0), (8, 13, 10), (13, 27, 16), (27, 33, 0), (33, 48, 32), (48, KON, 58)):
        # źródło zaczyna się równo z uderzeniem, więc tam przejście zaczyna się od ciszy
        n0, n1 = int((f0 - (X if f0 else 0)) * SR), min(len(out), int((f1 + X) * SR))
        s0 = int((z - (X if f0 else 0)) * SR)
        k = a[max(0, s0):s0 + n1 - n0].copy()
        if s0 < 0:
            k = np.concatenate([np.zeros((-s0, 2), np.float32), k])
        m = int(2 * X * SR)
        r = np.sin(np.linspace(0, np.pi / 2, m))[:, None]
        if f0:
            k[:m] *= r
        if f1 < KON:
            k[-m:] *= r[::-1]
        out[n0:n0 + len(k)] += k
    return out


out = zloz(wczytaj(sys.argv[1], 2))
gluche = zloz(wczytaj(sys.argv[1], 2, 'lowpass=f=420,lowpass=f=420'))
t = np.arange(len(out)) / SR
# dioda gaśnie: podkład przygasa razem z nią
zgas = np.zeros(len(out))
for x0 in (20.5, 21.5, 22.5, 23.5):
    zgas = np.maximum(zgas, np.clip(np.minimum((t - x0) / 0.03, (x0 + 0.5 - t) / 0.02), 0, 1))
out = out * (1 - zgas)[:, None] + 0.5 * gluche * zgas[:, None]
for x0, x1 in ((47.5, 48.0),):
    out *= (1 - np.clip(np.minimum((t - x0) / 0.04, (x1 - 0.004 - t) / 0.008), 0, 1))[:, None]
out[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))[:, None]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', '44100', '-b:a', '192k', str(CEL / 'muzyka.mp3')], input=out.astype(np.float32).tobytes(), check=True)

# nazwa: (plik, uderzenie w surowym, uderzenie po przycięciu = ATAK w src/zt231/Dioda.tsx, długość, RMS uderzenia, odcięcie dołu)
W = {
    'lampka': ('lampka-2', 0.038, 0.03, 0.44, -15, 120),
    'guziki': ('guziki-2', 0.045, 0.04, 0.42, -15, 80),
}
rms = lambda b, n=240: np.sqrt(np.convolve(b ** 2, np.ones(n) / n, 'same'))
for naz, (plik, u0, u1, dl, gl, hp) in W.items():
    b = wczytaj(f'{sys.argv[2]}/{plik}.mp3', 1, f'highpass=f={hp}')[:, 0]
    od = int((u0 - u1) * SR)
    b = np.concatenate([np.zeros(max(0, -od), np.float32), b[max(0, od):]])
    b = np.concatenate([b, np.zeros(max(0, int(dl * SR) - len(b)), np.float32)])[:int(dl * SR)]
    n1, n2 = int(0.003 * SR), int(0.06 * SR)
    b[:n1] *= np.linspace(0, 1, n1)
    b[-n2:] *= np.linspace(1, 0, n2)
    b *= 10 ** ((gl - 20 * np.log10(rms(b).max())) / 20)
    b = np.tanh(b / 0.9) * 0.9
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '256k', str(CEL / f'efekty/{naz}.mp3')], input=b.astype(np.float32).tobytes(), check=True)
    e = rms(b)
    print(f'{naz:10} uderzenie {np.argmax(e) / SR:.3f} s, RMS {20 * np.log10(e.max()):.1f}, szczyt {20 * np.log10(np.abs(b).max()):.1f} dB')
