"""Tekst dla ElevenLabs z sceny.json, z polską wymową (docs/youtube/wymowa.json).

- słowa ze słownika: PAUSE → pauza, FEED → fid, Sensors → sensor,
- numery modeli: trzycyfrowe słownie (ZD411 → „ZD czterysta jedenaście”),
  czterocyfrowe cyframi (DS2208 → „DS dwa dwa zero osiem”, Jakub 3.12.2026),
- sceny rozdzielone [long pause] (lektor-tempo.py tnie po tych pauzach).

Użycie: python3 scripts/tekst-lektora.py kalibracja-1-zd400-zd600 [numery scen od 1, domyślnie wszystkie]
"""
import json
import re
import sys
from pathlib import Path

YT = Path(__file__).resolve().parent.parent.parent / 'docs/youtube'

JEDN = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć']
NAST = ['dziesięć', 'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście',
        'siedemnaście', 'osiemnaście', 'dziewiętnaście']
DZIES = ['', '', 'dwadzieścia', 'trzydzieści', 'czterdzieści', 'pięćdziesiąt', 'sześćdziesiąt',
         'siedemdziesiąt', 'osiemdziesiąt', 'dziewięćdziesiąt']
SETKI = ['', 'sto', 'dwieście', 'trzysta', 'czterysta', 'pięćset', 'sześćset', 'siedemset', 'osiemset',
         'dziewięćset']
TYS = {1: 'tysiąc', 2: 'dwa tysiące', 3: 'trzy tysiące', 4: 'cztery tysiące', 5: 'pięć tysięcy',
       6: 'sześć tysięcy', 7: 'siedem tysięcy', 8: 'osiem tysięcy', 9: 'dziewięć tysięcy'}


def slownie(n: int) -> str:
    if n == 0:
        return 'zero'
    czesci = []
    if n >= 1000:
        czesci.append(TYS[n // 1000])
        n %= 1000
    czesci.append(SETKI[n // 100])
    n %= 100
    if 10 <= n < 20:
        czesci.append(NAST[n - 10])
    else:
        czesci += [DZIES[n // 10], JEDN[n % 10]]
    return ' '.join(c for c in czesci if c)


def numer_modelu(cyfry: str) -> str:
    if len(cyfry) == 4:
        return ' '.join('zero' if c == '0' else JEDN[int(c)] for c in cyfry)
    return slownie(int(cyfry))


def wymowa(tekst: str, slowa: dict[str, str]) -> str:
    for slowo, jak in sorted(slowa.items(), key=lambda kv: -len(kv[0])):
        # granice słowa jak \b, ale działają też dla haseł z ~ i ^ na brzegu (~WC, ^XA^JUS^XZ)
        tekst = re.sub(rf'(?<!\w){re.escape(slowo)}(?!\w)', jak, tekst)
    # ZD411, ZT230, GK420d… → litery + liczba słownie (sufiks d/t/R odpada z wymowy);
    # DS2208, LS2208, LI4278… (cztery cyfry) → litery + cyfry po kolei: „de es dwa dwa zero osiem”
    # (litery wg wymowa.json, jeśli tam są: DS → de es, LS → el es, LI → el i)
    return re.sub(r'\b([A-Z]{2,3})(\d{3,4})[a-zA-Z]?\b', lambda m: f'{slowa.get(m[1], m[1])} {numer_modelu(m[2])}', tekst)


def main() -> None:
    film = sys.argv[1]
    numery = [int(x) for x in sys.argv[2:]]
    sceny = json.loads((YT / film / 'sceny.json').read_text())['sceny']
    slowa = json.loads((YT / 'wymowa.json').read_text())['slowa']
    wybrane = [sceny[i - 1] for i in numery] if numery else sceny
    print(' [long pause] '.join(wymowa(s['tekst'], slowa) for s in wybrane))


if __name__ == '__main__':
    main()
