"""Czasy słów lektora w czasie filmu → docs/youtube/<film>/slowa.json.

Wejście: words.json z transkrypcji Scribe nagrania źródłowego (lektor-surowy.mp3, przed lektor-tempo.py).
Nagranie dzielone na sceny tak samo jak w lektor-podmien.py (po najdłuższych pauzach), a czas słowa
przeliczany jak w pojawia.py: tekstOd sceny + (słowo − początek odcinka) / tempo.

Wynik: {"sceny": [[{"s": "słowo", "t": 12.34}, …], …]} — t w sekundach filmu (początek słowa).
Kompozycja szuka w nim chwil, w których mają wchodzić animacje (np. „żółty” → mignięcie przycisku).

Użycie: python3 scripts/slowa-sceny.py tc22-produkt /ścieżka/words.json
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

WIDEO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('pm', WIDEO / 'scripts/lektor-podmien.py')
pm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pm)


def norm(t: str) -> str:
    return re.sub(r'[^\wąćęłńóśźż]', '', t.lower())


def main() -> None:
    film, plik_slow = sys.argv[1], Path(sys.argv[2])
    kat = WIDEO.parent / 'docs/youtube' / film
    dane = json.loads((kat / 'sceny.json').read_text())
    tempo = dane.get('tempoLektora', 1.25)
    sceny = dane['sceny']
    odc = pm.odcinki(kat / 'lektor-surowy.mp3', len(sceny))
    slowa = [w for w in json.loads(plik_slow.read_text())['words'] if w.get('type', 'word') == 'word']
    wynik = []
    for s, (a, b) in zip(sceny, odc):
        lista = []
        for w in slowa:
            if a - 0.15 <= w['start'] < b + 0.1 and norm(w['text']):
                lista.append({'s': norm(w['text']), 't': round(s['tekstOd'] + (w['start'] - a) / tempo, 3)})
        wynik.append(lista)
        print(f"{len(wynik):2} {s['tekstOd']:6.2f}–{s['tekstDo']:6.2f}  {len(lista):3} słów  "
              f"{lista[0]['s'] if lista else '-'} {lista[0]['t'] if lista else ''} … {lista[-1]['s'] if lista else ''} {lista[-1]['t'] if lista else ''}")
    (kat / 'slowa.json').write_text(json.dumps({'sceny': wynik}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
