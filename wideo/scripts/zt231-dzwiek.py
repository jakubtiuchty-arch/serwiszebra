#!/usr/bin/env python3
"""Dźwięk filmu zt231-media-out: podkład (120 BPM) i cztery efekty z ElevenLabs.

Podkład (film <- źródło): 0-6 <- 2-8 (ostatnie uderzenie trafia w rozłożenie drukarki), 6-8,5 <- 8-10,5 i 8,5-10,5 <- 10-12
(cisza przy czujniku), 10,5-26,5 <- 12-28 (rytm wchodzi z otwarciem pokrywy), 26,5-49 <- 26-48,5 (ostatni akord w 44,5 s).
Muzyka milknie razem z drukarką: 0,5-1,0 s i 37,0-38,0 s.
Użycie: zt231-dzwiek.py <muzyka.mp3> <katalog surowych efektów>"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, X, KON = 48000, 0.014, 49
CEL = Path(__file__).resolve().parents[2] / 'docs/youtube/zt231-media-out'
(CEL / 'efekty').mkdir(parents=True, exist_ok=True)


def wczytaj(p, kan, filtr=None):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(p)] + (['-af', filtr] if filtr else []) + ['-ac', str(kan), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, kan).copy()


a = wczytaj(sys.argv[1], 2)
a = np.concatenate([a, np.zeros((4 * SR, 2), np.float32)])
out = np.zeros((KON * SR, 2), np.float32)
for f0, f1, z in ((0, 6, 2), (6, 8.5, 8), (8.5, 10.5, 10), (10.5, 26.5, 12), (26.5, KON, 26)):
    n0, n1 = int((f0 - (X if f0 else 0)) * SR), min(len(out), int((f1 + X) * SR))
    s0 = int((z - (X if f0 else 0)) * SR)
    k = a[s0:s0 + n1 - n0].copy()
    m = int(2 * X * SR)
    r = np.sin(np.linspace(0, np.pi / 2, m))[:, None]
    if f0:
        k[:m] *= r
    if f1 < KON:
        k[-m:] *= r[::-1]
    out[n0:n0 + len(k)] += k
t = np.arange(len(out)) / SR
for x0, x1 in ((0.5, 1.0), (37.0, 38.0)):
    g = np.clip(np.minimum((t - x0) / 0.04, (x1 - t) / 0.012), 0, 1)
    out *= (1 - g)[:, None]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', '44100', '-b:a', '192k', str(CEL / 'muzyka.mp3')], input=out.tobytes(), check=True)

# nazwa: (plik, uderzenie w surowym, uderzenie po przycięciu = ATAK w src/zt231/Film.tsx, długość, RMS uderzenia, odcięcie dołu)
W = {
    'uderzenie': ('uderzenie-1', 0.25, 0.25, 0.85, -7, 28),
    'dzwignia': ('dzwignia-1', 0.19, 0.19, 0.50, -10, 60),
    'powietrze': ('powietrze-1', 0.10, 0.10, 0.55, -13, 150),
    'dotyk': ('dotyk-2', 0.005, 0.02, 0.16, -18, 120),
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
    print(f'{naz:10} uderzenie {np.argmax(e) / SR:.2f} s, RMS {20 * np.log10(e.max()):.1f}, szczyt {20 * np.log10(np.abs(b).max()):.1f} dB')
