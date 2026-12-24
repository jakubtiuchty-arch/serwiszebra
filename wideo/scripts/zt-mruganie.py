#!/usr/bin/env python3
"""Szuka mrugnięć w gotowym MP4: fragment obrazu zmienia się na 1–4 klatki i wraca do poprzedniego wyglądu.
Tak wygląda błąd jednej karty renderu (co n-ta klatka bez okna, bez części urządzenia). Dioda mruga wolniej, więc nie jest zgłaszana.
Użycie: zt-mruganie.py <film.mp4>…   Kod wyjścia 1, gdy coś mruga."""
import subprocess
import sys

import numpy as np

W, H, BX, BY = 320, 180, 16, 12  # obraz do pomiaru i kratka
PROG, POWROT = 9.0, 0.3  # najmniejsza zmiana kratki (0–255) i ile z niej może zostać po powrocie


def kratki(a):
    return a.reshape(len(a), H // BY, BY, W // BX, BX).mean((2, 4))


def film(plik):
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', plik, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W).astype(np.int16)
    zle = {}
    wej = kratki(np.abs(x[1:] - x[:-1]).astype(np.float32))  # wej[i]: zmiana między i a i+1
    for g in range(1, 5):
        wr = kratki(np.abs(x[g + 1:] - x[:-g - 1]).astype(np.float32))  # klatka i względem i+g+1
        n = len(wr)
        sk = np.minimum(wej[:n], wej[g:g + n])
        m = (sk > PROG) & (wr < POWROT * sk)
        # skok, nie ruch: klatkę przed, w środku i po obraz w tym miejscu prawie stoi
        for j in [-1, *range(1, g), g + 1]:
            a, b = max(0, -j), min(n, len(wej) - j)
            m[a:b] &= wej[a + j:b + j] < 0.5 * sk[a:b]
        for i in np.flatnonzero(m.sum((1, 2)) >= 2):
            zle[int(i) + 1] = max(zle.get(int(i) + 1, (0, 0)), (int(m[i].sum()), g))
    # cienki przedmiot w szybkim ruchu (kabel) daje serię jednoklatkowych zgłoszeń obok siebie; prawdziwe mrugnięcie stoi samo
    return {k: v for k, v in zle.items() if v[1] > 1 or not any(abs(j - k) <= 3 for j in zle if j != k)}


def podziel(z):
    """pewne: duży fragment obrazu (min. 40 z 300 kratek) albo skoki w równych odstępach (jedna karta renderu); reszta to szybki ruch i wchodzące napisy"""
    kl = sorted(z)
    pewne = {k for k in kl if z[k][0] >= 40}
    for d in range(2, 17):
        for k in kl:
            seria = [k + d * i for i in range(4)]
            # te same odstępy, a między skokami spokój
            if all(q in z for q in seria) and not any(j in z for i in range(3) for j in range(seria[i] + 1, seria[i + 1])):
                pewne.update(seria)
    return sorted(pewne), [k for k in kl if k not in pewne]


kod = 0
for p in sys.argv[1:]:
    z = film(p)
    pewne, drobne = podziel(z)
    kod |= bool(pewne)
    n = p.split('/')[-1]
    print(f"  MRUGA {len(pewne)}× {n}: " + ', '.join(f'{k / 60:.2f} s (klatka {k}, {z[k][1]} kl., {z[k][0]} kratek)' for k in pewne[:12]) + (' …' if len(pewne) > 12 else '') if pewne else f'  mruganie: brak ({n})', end='')
    print(f" | drobne skoki do obejrzenia: {', '.join(f'{k / 60:.2f}' for k in drobne[:20])}" if drobne else '')
sys.exit(kod)
