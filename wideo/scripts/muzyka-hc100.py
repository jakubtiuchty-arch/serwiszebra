"""Montaż podkładu filmu serwis-hc100 (120 BPM, takt = 2 s, uderzenie zero w 0,016 s źródła).

Odcinki (film ← źródło): 0–8 ← 0–8, 8–90 ← 2–84, 90–103 ← 104–117. Skoki na granicy taktu, sklejka 14 ms.
Dzięki temu pełny groove (źródło 16 s) wchodzi w 22,0 s filmu, pauza (64 s) w 70,0 s, ostatni akord (112 s) w 98,0 s.
Użycie: python3 scripts/muzyka-hc100.py zrodlo.mp3
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, ZERO, X = 48000, 0.016, 0.014
wyj = Path(__file__).resolve().parents[2] / 'docs/youtube/serwis-hc100/muzyka.mp3'
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2)
out = np.zeros((103 * SR, 2), np.float32)
for f0, f1, z in ((0, 8, 0), (8, 90, 2), (90, 103, 104)):
    n0, n1 = int((f0 - (X if f0 else 0)) * SR), min(len(out), int((f1 + X) * SR))
    s0 = int((z + ZERO - (X if f0 else 0)) * SR)
    k = a[s0:s0 + n1 - n0].copy()
    m = int(2 * X * SR)
    r = np.sin(np.linspace(0, np.pi / 2, m))[:, None]
    if f0:
        k[:m] *= r
    if f1 < 103:
        k[-m:] *= r[::-1]
    out[n0:n0 + len(k)] += k
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', '44100', '-b:a', '192k', str(wyj)], input=out.tobytes(), check=True)
print(wyj, len(out) / SR)
