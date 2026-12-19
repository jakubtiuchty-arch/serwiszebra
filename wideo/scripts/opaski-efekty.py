#!/usr/bin/env python3
"""Efekty dźwiękowe serii o drukarkach opasek: wybrane wersje z ElevenLabs (eleven_text_to_sound_v3) przycięte tak,
żeby najmocniejszy moment wypadał w stałym punkcie (ATAK w src/opaski/Film.tsx), z wyrównaną głośnością.
Użycie: opaski-efekty.py <katalog surowych mp3> <katalog docelowy>"""
import subprocess, sys
import numpy as np

SR = 48000
# nazwa: (plik, uderzenie w surowym pliku, uderzenie po przycięciu, długość, głośność uderzenia w dBFS RMS 5 ms, odcięcie dołu w Hz)
W = {
    'klik': ('klik-2', 0.12, 0.10, 0.40, -22, 90),
    'wysun': ('wysun-4', 0.66, 0.13, 0.34, -10.7, 60),
    'kaseta': ('kaseta-2', 1.50, 0.48, 0.96, -8, 60),
    'pokrywa': ('pokrywa-2', 0.56, 0.23, 0.44, -13.4, 60),
    'nozyczki': ('nozyczki-1', 0.69, 0.40, 0.70, -10, 120),
    'oderwij': ('oderwij-2', 0.45, 0.39, 0.95, -10, 90),
    'szum': ('szum-3', 0.24, 0.24, 0.80, -12, 90),
    'druk': ('druk-1', 0.30, 0.00, 2.60, None, 120),  # sam równy silnik, bez uderzenia na starcie
}

def wczytaj(p, hp):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', p, '-af', f'highpass=f={hp}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()

def rms(a, n=240):
    return np.sqrt(np.convolve(a ** 2, np.ones(n) / n, 'same'))

for naz, (plik, u0, u1, dl, gl, hp) in W.items():
    a = wczytaj(f'{sys.argv[1]}/{plik}.mp3', hp)
    if gl is not None:
        o = slice(max(0, int((u0 - 0.06) * SR)), int((u0 + 0.06) * SR))
        u0 = (o.start + int(np.argmax(rms(a)[o]))) / SR
    od = int((u0 - u1) * SR)
    b = np.concatenate([np.zeros(max(0, -od), np.float32), a[max(0, od):]])[:int(dl * SR)]
    n1, n2 = int(0.006 * SR), int(0.05 * SR)
    b[:n1] *= np.linspace(0, 1, n1); b[-n2:] *= np.linspace(1, 0, n2)
    if gl is None:  # jednostajny silnik: głośność średnia
        b *= 10 ** ((-22 - 20 * np.log10(np.sqrt((b ** 2).mean()))) / 20)
    else:
        b *= 10 ** ((gl - 20 * np.log10(rms(b).max())) / 20)
    b = np.tanh(b * 1.0 / 0.9) * 0.9  # miękki ogranicznik szczytów
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '256k', f'{sys.argv[2]}/{naz}.mp3'], input=b.astype(np.float32).tobytes(), check=True)
    e = rms(b)
    print(f'{naz:9} {plik:11} długość {len(b)/SR:.2f} s, uderzenie {np.argmax(e)/SR:.2f} s, RMS {20*np.log10(e.max()):.1f}, szczyt {20*np.log10(np.abs(b).max()):.1f} dB')
