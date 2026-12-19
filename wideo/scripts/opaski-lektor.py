"""Seria o drukarkach opasek: nagrania z ElevenLabs → lektor.mp3, czasy scen, czasy słów i podkład każdego filmu.

Wejście: JSON z creative_get_flow_run_status (pole media: prompt, url, words). Nagranie dobierane do katalogu po tekście.
Dla każdego filmu: lektor-tempo.py (1.25×, −14 LUFS) → lektor-rytm.py (cięcia co 0,5 s = uderzenia 120 BPM) →
slowa-sceny.py → długość filmu dopasowana do zakończenia muzyki → muzyka.mp3 z podkładu filmu serwis-hc100.
Użycie: python3 scripts/opaski-lektor.py status.json [film…]
"""
import concurrent.futures as cf
import importlib.util
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np

WIDEO = Path(__file__).resolve().parent.parent
YT = WIDEO.parent / 'docs/youtube'


def modul(nazwa: str):
    spec = importlib.util.spec_from_file_location(nazwa.replace('-', '_'), WIDEO / f'scripts/{nazwa}.py')
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


os_ = modul('opaski-sceny')
tl = modul('tekst-lektora')
SR, X = 48000, 0.014


def podklad(kat: Path, koniec: float, short: bool, nr: int) -> None:
    """Podkład filmu serwis-hc100 (takt 2 s): 0–4 bez zmian, od 4 s pełny rytm (w źródle od 22 s), na końcu ostatni akord (98 s)."""
    zr = YT / 'serwis-hc100/muzyka.mp3'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(zr), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).reshape(-1, 2)
    out = np.zeros((int(koniec * SR), 2), np.float32)
    ogon = 2 if short else 5  # ile sekund przed końcem pada ostatni akord
    p2 = koniec - ogon - 4  # cztery sekundy dojścia do akordu (źródło 94–98)
    start = 22 + 4 * (nr % 4)  # każdy film wchodzi w rytm w innym miejscu
    odc = [(0, 4, 0), (4, p2, start), (p2, koniec, 94)]
    for f0, f1, z in odc:
        n0, n1 = int((f0 - (X if f0 else 0)) * SR), min(len(out), int((f1 + X) * SR))
        s0 = int((z - (X if f0 else 0)) * SR)
        k = a[s0:s0 + n1 - n0].copy()
        m = int(2 * X * SR)
        r = np.sin(np.linspace(0, np.pi / 2, m))[:, None]
        if f0:
            k[:m] *= r
        if f1 < koniec:
            k[-m:] *= r[::-1]
        out[n0:n0 + len(k)] += k
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ar', '44100', '-b:a', '192k', str(kat / 'muzyka.mp3')], input=out.tobytes(), check=True)


def film(nazwa: str, m: dict, nr: int) -> str:
    kat = YT / nazwa
    short = nazwa.startswith('short-')
    subprocess.run(['curl', '-fsS', '-o', str(kat / 'lektor-surowy.mp3'), m['url']], check=True)
    slowa = kat / '.words.json'
    slowa.write_text(json.dumps({'words': [w for w in m['words'] if w['text'] not in ('[long', 'pause]')]}, ensure_ascii=False))
    log = ''
    for k in (['lektor-tempo.py', nazwa, '--tempo', '1.25', '--lufs', '-14', '--koniec', '1' if short else '5'],
              ['lektor-rytm.py', nazwa, '--koniec', '1.5' if short else '5'],
              ['slowa-sceny.py', nazwa, str(slowa)]):
        r = subprocess.run([sys.executable, str(WIDEO / 'scripts' / k[0]), *k[1:]], capture_output=True, text=True)
        log += r.stdout + r.stderr
        if r.returncode:
            return f'=== {nazwa} BŁĄD\n{log}'
    slowa.unlink()
    dane = json.loads((kat / 'sceny.json').read_text())
    # akord pada na początku taktu (parzysta sekunda): film kończy się 5 s (Short 2 s) po nim
    reszta = 0 if short else 1
    kon = math.ceil(dane['koniec'])
    kon += (kon - reszta) % 2
    dane['koniec'] = dane['sceny'][-1]['do'] = float(kon)
    dane['muzyka'] = 'muzyka.mp3'
    (kat / 'sceny.json').write_text(json.dumps(dane, ensure_ascii=False, indent=2) + '\n')
    podklad(kat, kon, short, nr)
    return f'=== {nazwa}  {kon} s\n{log}'


def main() -> None:
    media = json.loads(Path(sys.argv[1]).read_text())['media']
    slowa = json.loads((YT / 'wymowa.json').read_text())['slowa']
    zad = []
    for nr, f in enumerate(os_.FILMY):
        for model in os_.MODELE:
            tekst = ' [long pause] '.join(tl.wymowa(x, slowa) for x in os_.teksty(f, model))
            pas = [m for m in media if m['prompt'] == tekst]
            if pas and (len(sys.argv) < 3 or f'{f}-{model}' in sys.argv[2:]):
                zad.append((f'{f}-{model}', pas[-1], nr))
            elif not pas:
                print('brak nagrania:', f, model)
    with cf.ThreadPoolExecutor(7) as ex:
        for w in ex.map(lambda z: film(*z), zad):
            print(w)


if __name__ == '__main__':
    main()
