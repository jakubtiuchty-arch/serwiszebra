"""Podmiana wybranych scen w lektor-surowy.mp3 bez nagrywania całości od nowa.

Nowe sceny nagrywa się w ElevenLabs tym samym głosem jako jedno nagranie, rozdzielone
tagiem [long pause]. Skrypt tnie stary lektor-surowy.mp3 na sceny (N-1 najdłuższych pauz),
nowe nagranie na podmieniane sceny i skleja wszystko z powrotem z pauzą 1,5 s, tak że
lektor-tempo.py dalej znajduje granice scen.

Użycie: python3 scripts/lektor-podmien.py kalibracja-1-zd400-zd600 nowe.mp3 1 7
        (numery scen od 1, w tej kolejności, w jakiej są w nowym nagraniu)
Potem: python3 scripts/lektor-tempo.py kalibracja-1-zd400-zd600 --tempo 1.25
"""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path

import importlib.util

WIDEO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('tempo', WIDEO / 'scripts/lektor-tempo.py')
tempo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tempo)

PAUZA = 1.5


def odcinki(plik: Path, ile: int) -> list[tuple[float, float]]:
    """Podział nagrania na `ile` scen po ile-1 najdłuższych pauzach."""
    if ile == 1:
        return [(0.0, tempo.dlugosc(plik))]
    wszystkie = sorted(tempo.pauzy(plik, 0.6), key=lambda p: p[1] - p[0], reverse=True)
    granice = sorted(wszystkie[: ile - 1])
    return list(zip([0.0] + [b for _, b in granice], [s for s, _ in granice] + [tempo.dlugosc(plik)]))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('film')
    ap.add_argument('nowe', type=Path)
    ap.add_argument('sceny', type=int, nargs='+')
    a = ap.parse_args()

    katalog = WIDEO.parent / 'docs/youtube' / a.film
    surowy = katalog / 'lektor-surowy.mp3'
    n = len(json.loads((katalog / 'sceny.json').read_text())['sceny'])
    stare = odcinki(surowy, n)
    nowe = odcinki(a.nowe, len(a.sceny))
    zrodla = {i: (surowy, od, do) for i, (od, do) in enumerate(stare, 1)}
    for nr, (od, do) in zip(a.sceny, nowe):
        zrodla[nr] = (a.nowe, od, do)

    with tempfile.TemporaryDirectory() as tmp:
        cisza = Path(tmp, 'cisza.wav')
        tempo.ffmpeg('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(PAUZA), str(cisza))
        lista = []
        for nr in range(1, n + 1):
            plik, od, do = zrodla[nr]
            kawalek = Path(tmp, f'{nr:02d}.wav')
            tempo.ffmpeg('-ss', f'{od:.3f}', '-to', f'{do:.3f}', '-i', str(plik), '-ar', '44100', '-ac', '1', str(kawalek))
            if lista:
                lista.append(cisza)
            lista.append(kawalek)
        spis = Path(tmp, 'lista.txt')
        spis.write_text(''.join(f"file '{p}'\n" for p in lista))
        tempo.ffmpeg('-f', 'concat', '-safe', '0', '-i', str(spis), '-c:a', 'libmp3lame', '-b:a', '192k', str(surowy))
    print(f'lektor-surowy.mp3: podmienione sceny {a.sceny}, reszta bez zmian')


if __name__ == '__main__':
    main()
