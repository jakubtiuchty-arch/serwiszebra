#!/usr/bin/env python3
"""Podkład muzyczny filmów serii ZT231/ZT111: tnie utwór z ElevenLabs (120 BPM) pod sceny filmu.

Każda scena zaczyna się na pierwszej mierze taktu źródła, więc zmiana sceny trafia w mocne uderzenie.
CIECIA: film -> (utwór, [(początek w filmie, skąd w źródle)], [(cisza od, do)]). Koniec filmu z sceny.json.
Użycie: zt-dzwiek.py <katalog z utworami> <film> [<film>...]"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SR, X = 48000, 0.014
DOC = Path(__file__).resolve().parents[2] / 'docs/youtube'
CIECIA = {
    'zt231-ribbon-out': ('ribbon', [(0, 16), (5.5, 12), (10, 0), (15, 20), (24.5, 30), (32, 4), (37.5, 40), (43.5, 48), (46.5, 52)], []),
    'zt111-nie-widzi-tasmy': ('ribbon', [(0, 16), (6, 12), (12, 0), (17, 20), (26.5, 30), (32, 4), (40, 40), (46, 48), (50, 52)], []),
}


def zloz(a, cz, kon):
    a = np.concatenate([a, np.zeros((6 * SR, 2), np.float32)])
    out = np.zeros((int(kon * SR), 2), np.float32)
    for i, (f0, z) in enumerate(cz):
        f1 = cz[i + 1][0] if i + 1 < len(cz) else kon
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
        if f1 < kon:
            k[-m:] *= r[::-1]
        out[n0:n0 + len(k)] += k
    return out


for film in sys.argv[2:]:
    # nowe filmy mają cięcia w swoim folderze: muzyka.json {"utwor": …, "ciecia": [[film, źródło], …], "cisza": [[od, do], …]}
    pm = DOC / film / 'muzyka.json'
    if pm.exists():
        m = json.loads(pm.read_text())
        utw, cz, cisza = m['utwor'], m['ciecia'], m.get('cisza', [])
    else:
        utw, cz, cisza = CIECIA[film]
    kon = json.loads((DOC / film / 'sceny.json').read_text())['koniec']
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f'{sys.argv[1]}/{utw}.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    out = zloz(np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy(), cz, kon)
    t = np.arange(len(out)) / SR
    for x0, x1 in cisza:
        out *= (1 - np.clip(np.minimum((t - x0) / 0.04, (x1 - 0.004 - t) / 0.008), 0, 1))[:, None]
    out[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))[:, None]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', '44100', '-b:a', '192k', str(DOC / film / 'muzyka.mp3')], input=out.astype(np.float32).tobytes(), check=True)
    print(film, kon)
