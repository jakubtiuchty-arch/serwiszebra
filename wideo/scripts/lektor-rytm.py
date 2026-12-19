"""Układa gotowego lektora na siatce muzyki: każda scena zaczyna się na uderzeniu.

Po lektor-tempo.py (lektor.mp3 + czasy w sceny.json) wycina mowę każdej sceny i stawia ją tak, żeby cięcie
obrazu (`od`) wypadało na wielokrotności --siatka sekund (0.5 s = jedno uderzenie przy 120 BPM), a głos zaczynał
się --wejscie sekund później. Przepisuje od/do/tekstOd/tekstDo/koniec w sceny.json. Potem slowa-sceny.py.

Użycie: python3 scripts/lektor-rytm.py serwis-hc100 [--siatka 0.5] [--wejscie 0.3] [--koniec 5]
"""
import argparse
import importlib.util
import json
import math
import tempfile
from pathlib import Path

WIDEO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('tempo', WIDEO / 'scripts/lektor-tempo.py')
tempo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tempo)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('film')
    ap.add_argument('--siatka', type=float, default=0.5)
    ap.add_argument('--wejscie', type=float, default=0.3, help='głos po cięciu obrazu [s]')
    ap.add_argument('--oddech', type=float, default=0.2, help='minimum ciszy przed cięciem [s]')
    ap.add_argument('--koniec', type=float, default=5)
    a = ap.parse_args()
    kat = WIDEO.parent / 'docs/youtube' / a.film
    dane = json.loads((kat / 'sceny.json').read_text())
    sceny = dane['sceny']
    nowe, poprz = [], None
    for s in sceny:
        dl = s['tekstDo'] - s['tekstOd']
        od = 0.0 if poprz is None else math.ceil((poprz + a.oddech) / a.siatka - 1e-6) * a.siatka
        t0 = od + (0.0 if poprz is None else a.wejscie)
        nowe.append((od, t0, t0 + dl))
        poprz = t0 + dl
    koniec = math.ceil((poprz + a.koniec) / a.siatka) * a.siatka
    with tempfile.TemporaryDirectory() as tmp:
        wejscia, filtry = [], []
        for i, (s, (_, t0, _)) in enumerate(zip(sceny, nowe)):
            filtry.append(f"[0:a]atrim={max(0, s['tekstOd'] - 0.04):.3f}:{s['tekstDo'] + 0.06:.3f},asetpts=PTS-STARTPTS,"
                          f"adelay={max(0, round((t0 - 0.04) * 1000))}:all=1[a{i}]")
            wejscia.append(f'[a{i}]')
        filtr = ';'.join(filtry) + f";{''.join(wejscia)}amix=inputs={len(sceny)}:normalize=0,apad=whole_dur={koniec:.3f}[o]"
        wyj = Path(tmp, 'lektor.mp3')
        tempo.ffmpeg('-i', str(kat / 'lektor.mp3'), '-filter_complex', filtr, '-map', '[o]', '-ar', '44100', '-b:a', '192k', str(wyj))
        (kat / 'lektor.mp3').write_bytes(wyj.read_bytes())
    for i, (s, (od, t0, t1)) in enumerate(zip(sceny, nowe)):
        s['od'], s['tekstOd'], s['tekstDo'] = round(od, 3), round(t0, 3), round(t1, 3)
        s['do'] = round(nowe[i + 1][0] if i + 1 < len(nowe) else koniec, 3)
    dane['koniec'] = round(koniec, 3)
    (kat / 'sceny.json').write_text(json.dumps(dane, ensure_ascii=False, indent=2) + '\n')
    for i, s in enumerate(sceny, 1):
        print(f"{i:2}  {s['od']:6.2f}–{s['do']:6.2f}  głos {s['tekstOd']:.2f}–{s['tekstDo']:.2f}")
    print('koniec', koniec)


if __name__ == '__main__':
    main()
