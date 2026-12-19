#!/usr/bin/env python3
"""Dźwięk filmu zt231-kreski: podkład (120 BPM, As-dur) i trzy efekty z ElevenLabs.

Podkład (film <- źródło): 0-5 <- 32-37 (od razu rytm), 5-7 <- 12-14 i 7-9,5 <- 13,5-16 (ciemno, narastanie),
9,5-15,5 <- 16-22 (wejście rytmu z otwarciem pokrywy), 15,5-21,5 <- 24-30, 21,5-27,5 <- 40-46, 27,5-32 <- 32-36,5,
32-38 <- 24-30, 38-40,5 <- 36,5-39 (lżej), 40,5-47,5 <- 40-47 (uderzenie na „Gotowe”), 47,5-55 <- 48-55,5 (finał i wybrzmienie).
Krótka cisza przed „Gotowe” (40,25-40,5 s).
Użycie: zt231-kreski-dzwiek.py <muzyka.mp3> <katalog surowych efektów>"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, X, KON = 48000, 0.014, 55.0
CEL = Path(__file__).resolve().parents[2] / 'docs/youtube/zt231-kreski'
(CEL / 'efekty').mkdir(parents=True, exist_ok=True)


def wczytaj(p, kan, filtr=None):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(p)] + (['-af', filtr] if filtr else []) + ['-ac', str(kan), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, kan).copy()


a = wczytaj(sys.argv[1], 2)
a = np.concatenate([a, np.zeros((4 * SR, 2), np.float32)])
out = np.zeros((int(KON * SR), 2), np.float32)
for f0, f1, z in ((0, 5, 32), (5, 7, 12), (7, 9.5, 13.5), (9.5, 15.5, 16), (15.5, 21.5, 24), (21.5, 27.5, 40), (27.5, 32, 32), (32, 38, 24), (38, 40.5, 36.5), (40.5, 47.5, 40), (47.5, KON, 48)):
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
for x0, x1 in ((40.25, 40.5),):
    g = np.clip(np.minimum((t - x0) / 0.04, (x1 - t) / 0.012), 0, 1)
    out *= (1 - g)[:, None]
out[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))[:, None]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', '44100', '-b:a', '192k', str(CEL / 'muzyka.mp3')], input=out.tobytes(), check=True)

# nazwa: (plik, uderzenie w surowym, uderzenie po przycięciu = ATAK w src/zt231/Kreski.tsx, długość, RMS uderzenia, odcięcie dołu)
W = {
    'marszcz': ('marszcz-2', 0.304, 0.20, 0.75, -15, 200),
    'napiecie': ('napiecie-2', 0.199, 0.19, 0.60, -11, 60),
    'nasun': ('nasun-1', 0.444, 0.40, 0.80, -10, 40),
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
    sz = [round(i / SR, 3) for i in range(480, len(e) - 480) if e[i] == e[i - 480:i + 480].max() and e[i] > e.max() * 0.3]
    print(f'{naz:10} uderzenie {np.argmax(e) / SR:.3f} s, RMS {20 * np.log10(e.max()):.1f}, szczyt {20 * np.log10(np.abs(b).max()):.1f} dB, kolejne {sz}')
