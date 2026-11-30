"""Tekst dla ElevenLabs z sceny.json, z polską wymową (docs/youtube/wymowa.json).

- słowa ze słownika: PAUSE → pauza, FEED → fid, Sensors → sensor,
- numery modeli: ZD411 → „ZD czterysta jedenaście”, DS2208 → „DS dwa tysiące dwieście osiem”,
- sceny rozdzielone [long pause] (lektor-tempo.py tnie po tych pauzach).

Użycie: python3 scripts/tekst-lektora.py kalibracja-1-zd400-zd600 [numery scen od 1, domyślnie wszystkie]

--v2: tekst dla eleven_multilingual_v2 (od 30.11.2026 domyślny model serii — eleven_v4 czytał angielskie
słowa po angielsku mimo polskiej pisowni). v2 czyta tagi w nawiasach na głos, więc sceny rozdziela
<break time="1.8s" />, a tekst dzieli na nagrania po 5 scen (wiele przerw w jednym nagraniu rozstraja v2).
Nagrania skleja lektor-sklej.py.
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


def wymowa(tekst: str, slowa: dict[str, str]) -> str:
    for slowo, jak in sorted(slowa.items(), key=lambda kv: -len(kv[0])):
        # granice słowa jak \b, ale działają też dla haseł z ~ i ^ na brzegu (~WC, ^XA^JUS^XZ)
        tekst = re.sub(rf'(?<!\w){re.escape(slowo)}(?!\w)', jak, tekst)
    # ZD411, ZT230, DS2208, GK420d… → litery + liczba słownie (sufiks d/t/R odpada z wymowy)
    return re.sub(r'\b([A-Z]{2,3})(\d{3,4})[a-zA-Z]?\b', lambda m: f'{m[1]} {slownie(int(m[2]))}', tekst)


def main() -> None:
    argi = sys.argv[1:]
    v2 = '--v2' in argi
    film, *numery = [a for a in argi if a != '--v2']
    numery = [int(x) for x in numery]
    sceny = json.loads((YT / film / 'sceny.json').read_text())['sceny']
    slowa = json.loads((YT / 'wymowa.json').read_text())['slowa']
    nr = numery or list(range(1, len(sceny) + 1))
    teksty = [wymowa(sceny[i - 1]['tekst'], slowa) for i in nr]
    if not v2:
        print(' [long pause] '.join(teksty))
        return
    for k in range(0, len(teksty), 5):
        print(f'=== nagranie {k // 5 + 1}: sceny {nr[k]}–{nr[min(k + 5, len(nr)) - 1]} ===')
        print(' <break time="1.8s" /> '.join(teksty[k:k + 5]))


if __name__ == '__main__':
    main()
