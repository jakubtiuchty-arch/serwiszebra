"""Podmienia wybrane sceny lektora i zostawia angielskie nazwy BEZ przyspieszenia (reszta zdania 1,25×).

Powód (Jakub, 20.12.2026): „Czytanie angielskich nazw (…) w zasadzie nie wiadomo co mówi lektor. Musi mówić bardzo
dokładnie”. Nazwa nagrana w oryginalnej pisowni, po dwukropku, w naturalnym tempie jest zrozumiała; przyspieszona
o 25% razem z resztą zdania – nie.

Wejście: podmiany.json  {"<numer sceny>": {"plik": nagranie, "od": s, "do": s, "slowa": [["słowo", początek, koniec], …],
         "wolno": [[początek, koniec], …]}, …}  – czasy w sekundach nagrania; „wolno” to nazwy czytane w tempie 1,0.
Sceny spoza pliku zostają z dotychczasowego lektor-surowy.mp3 (słowa z slowa.json).

Robi naraz to, co lektor-podmien → lektor-tempo → lektor-rytm → slowa-sceny: lektor-surowy.mp3 (sceny co 1,5 s),
lektor.mp3 (−14 LUFS, sceny na siatce 0,5 s, głos 0,3 s po cięciu), sceny.json, slowa.json. W sceny.json scena z wolną
nazwą dostaje „wolno” (czasy od początku sceny w surowym nagraniu), więc kolejne podmiany jej nie zgubią.
Wypisuje przesunięcia scen, żeby poprawić cięcia w muzyka.json.

Użycie: python3 scripts/lektor-nazwy.py <film> podmiany.json [--tempo 1.25] [--lufs -14]
"""
import argparse
import importlib.util
import json
import math
import re
import subprocess
from pathlib import Path

import numpy as np

WIDEO = Path(__file__).resolve().parent.parent
_s = importlib.util.spec_from_file_location('pm', WIDEO / 'scripts/lektor-podmien.py')
pm = importlib.util.module_from_spec(_s)
_s.loader.exec_module(pm)
SR = 44100
PRZED, PO = 0.04, 0.08  # zapas ciszy wokół sceny [s filmu]
SIATKA, WEJSCIE, ODDECH, KONIEC = 0.5, 0.3, 0.2, 5


def norm(t: str) -> str:
    return re.sub(r'[^\wąćęłńóśźż]', '', t.lower())


def wczytaj(p: Path) -> np.ndarray:
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def filtr(x: np.ndarray, af: str) -> np.ndarray:
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-ar', str(SR), '-f', 'f32le', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def poziom(x: np.ndarray) -> float:
    """Głośność samej mowy: średnia moc ramek 20 ms głośniejszych niż maksimum − 30 dB."""
    n = SR // 50
    r = np.sqrt(np.mean(x[:len(x) // n * n].reshape(-1, n) ** 2, axis=1))
    return float(np.sqrt(np.mean(r[r > r.max() * 10 ** (-30 / 20)] ** 2)))


def zapisz(x: np.ndarray, p: Path, br: str = '192k') -> None:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, str(p)],
                   input=x.astype(np.float32).tobytes(), check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('film')
    ap.add_argument('podmiany', type=Path)
    ap.add_argument('--tempo', type=float, default=1.25)
    ap.add_argument('--lufs', type=float, default=-14)
    a = ap.parse_args()
    kat = WIDEO.parent / 'docs/youtube' / a.film
    dane = json.loads((kat / 'sceny.json').read_text())
    sceny = dane['sceny']
    stare_od = [s['od'] for s in sceny]
    slowa = json.loads((kat / 'slowa.json').read_text())['sceny']
    nowe = {int(k): v for k, v in json.loads(a.podmiany.read_text()).items()}
    surowy = wczytaj(kat / 'lektor-surowy.mp3')
    odc = pm.odcinki(kat / 'lektor-surowy.mp3', len(sceny))
    nagr: dict[str, np.ndarray] = {}

    # źródło każdej sceny: (próbki, początek, koniec, słowa [(słowo, czas od początku sceny)], wolne fragmenty)
    zr = []
    for i, (s, (od, do), sl) in enumerate(zip(sceny, odc, slowa), 1):
        if i in nowe:
            q = nowe[i]
            x = nagr.setdefault(q['plik'], wczytaj(Path(q['plik'])) if q['plik'] not in nagr else None)
            zr.append((x, q['od'], q['do'], [(norm(w[0]), w[1] - q['od']) for w in q['slowa'] if norm(w[0])], [[p - q['od'], k - q['od']] for p, k in q.get('wolno', [])]))
        else:
            # odwrócenie czasu filmu → czas nagrania (odcinkami, gdy scena ma już wolną nazwę)
            w = s.get('wolno', [])
            t0, st = s['tekstOd'], dane.get('tempoLektora', a.tempo)

            def wstecz(t: float) -> float:
                r, c = 0.0, t - t0
                for p, k in w:
                    if c <= (p - r) / st:
                        break
                    c -= (p - r) / st
                    r = p
                    if c <= k - p:
                        return p + c
                    c -= k - p
                    r = k
                return r + c * st
            zr.append((surowy, od, do, [(x['s'], wstecz(x['t'])) for x in sl], w))

    wzor = float(np.median([poziom(x[int(od * SR):int(do * SR)]) for i, (x, od, do, _, _) in enumerate(zr, 1) if i not in nowe])) if len(nowe) < len(sceny) else None
    glosy, czasy, sur = [], [], []
    poprz = None
    for i, (s, (x, od, do, sl, wolno)) in enumerate(zip(sceny, zr), 1):
        g = wzor / poziom(x[int(od * SR):int(do * SR)]) if wzor and i in nowe else 1.0
        # odcinki o stałym tempie: [początek, koniec, tempo] w sekundach od początku sceny
        ods, r = [], 0.0
        for p, k in sorted(wolno):
            if p > r + 0.01:
                ods.append([r, p, a.tempo])
            ods.append([max(p, r), min(k, do - od), 1.0])
            r = min(k, do - od)
        if r < do - od - 0.01:
            ods.append([r, do - od, a.tempo])
        ods[0][0] -= PRZED * ods[0][2]
        ods[-1][1] += PO * ods[-1][2]
        czesci, mapa, t = [], [], -PRZED
        for p, k, te in ods:
            y = x[max(0, int((od + p) * SR)):int((od + k) * SR)] * g
            dl = int(round((k - p) / te * SR))
            if te != 1.0:
                y = filtr(y, f'atempo={te}')
            y = np.concatenate([y, np.zeros(max(0, dl - len(y)), np.float32)])[:dl]
            m = min(int(0.004 * SR), len(y) // 2)
            y[:m] *= np.linspace(0, 1, m)
            y[-m:] *= np.linspace(1, 0, m)
            czesci.append(y)
            mapa.append((p, k, te, t))
            t += dl / SR
        y = np.concatenate(czesci)
        dl = t - PO

        def naprzod(r: float, mapa=mapa) -> float:
            for p, k, te, t1 in mapa:
                if r < k:
                    return t1 + (r - p) / te
            p, k, te, t1 = mapa[-1]
            return t1 + (r - p) / te
        f0 = 0.0 if poprz is None else math.ceil((poprz + ODDECH) / SIATKA - 1e-6) * SIATKA
        t0 = f0 + (0.0 if poprz is None else WEJSCIE)
        poprz = t0 + dl
        glosy.append((t0 - PRZED, y))
        czasy.append((f0, t0, poprz, [{'s': w, 't': round(t0 + max(0, naprzod(c)), 3)} for w, c in sl]))
        sur += [x[int(od * SR):int(do * SR)] * g, np.zeros(int(pm.PAUZA * SR), np.float32)]
        if wolno:
            s['wolno'] = [[round(p, 3), round(k, 3)] for p, k in wolno]
        else:
            s.pop('wolno', None)

    kon = math.ceil((poprz + KONIEC) / SIATKA) * SIATKA
    out = np.zeros(int(kon * SR) + SR, np.float32)
    for t, y in glosy:
        n = int(round(t * SR))
        if n < 0:
            y, n = y[-n:], 0
        out[n:n + len(y)] += y
    out = out[:int(kon * SR)]
    # głośność jak w lektor-tempo.py: pomiar i liniowe wzmocnienie mowy (bez przerw między scenami)
    mowa = np.concatenate([np.concatenate([y, np.zeros(SR // 2, np.float32)]) for _, y in glosy])
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'loudnorm=I={a.lufs}:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                       input=mowa.tobytes(), capture_output=True, check=True).stderr.decode()
    m = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
    out = filtr(out, f"volume={a.lufs - float(m['input_i']):.2f}dB,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=disabled")[:int(kon * SR)]
    zapisz(out, kat / 'lektor.mp3')
    zapisz(np.concatenate(sur[:-1]), kat / 'lektor-surowy.mp3')
    for i, (s, (f0, t0, t1, _)) in enumerate(zip(sceny, czasy)):
        s['od'], s['tekstOd'], s['tekstDo'] = round(f0, 3), round(t0, 3), round(t1, 3)
        s['do'] = round(czasy[i + 1][0] if i + 1 < len(czasy) else kon, 3)
    dane['koniec'], dane['tempoLektora'], dane['glosnoscLektora'] = round(kon, 3), a.tempo, a.lufs
    (kat / 'sceny.json').write_text(json.dumps(dane, ensure_ascii=False, indent=2) + '\n')
    (kat / 'slowa.json').write_text(json.dumps({'sceny': [c[3] for c in czasy]}, ensure_ascii=False, indent=1))
    print(f"{a.film}: koniec {kon}, mowa {m['input_i']} → {a.lufs} LUFS")
    for i, (f0, t0, t1, w) in enumerate(czasy, 1):
        print(f"{'*' if i in nowe else ' '}{i:2} {stare_od[i - 1]:6.2f} → {f0:6.2f}  głos {t0:.2f}–{t1:.2f}  {len(w)} słów")


if __name__ == '__main__':
    main()
