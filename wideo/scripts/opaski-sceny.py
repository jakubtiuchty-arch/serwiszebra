"""Scenariusze serii „jedna usterka = jeden film” o drukarkach opasek Zebra HC100 i ZD510-HC.

Każdy film ma dwie wersje (osobne nagranie lektora), bo instrukcje Zebry różnią się szczegółami:
HC100 User Guide 61207L-003 i ZD510 User Guide P1099655-04EN. Tekst jednakowy dla obu modeli zapisany jest raz,
różny jako para (HC100, ZD510). {M} = nazwa modelu czytana przez lektora.

Skrypt zakłada katalogi docs/youtube/<film>-<model>/ i pisze w nich sceny.json (nie rusza gotowych czasów,
jeśli teksty się nie zmieniły). Użycie: python3 scripts/opaski-sceny.py [--lektor]  (--lektor: tekst do ElevenLabs)
"""
import importlib.util
import json
import sys
from pathlib import Path

WIDEO = Path(__file__).resolve().parent.parent
YT = WIDEO.parent / 'docs/youtube'

FILMY = {
    'opaski-1-miga': [
        'Czy twoja drukarka opasek Zebra {M} miga na pomarańczowo i nie drukuje?',
        'Gdy miga i pierścień, i dioda nad nim, kłopot jest z kasetą.',
        'Naciśnij przycisk wysuwania, wyjmij kasetę i zajrzyj do okienka z boku. Jest puste? Włóż nową kasetę.',
        'Widzisz w nim opaski? Włóż tę samą kasetę jeszcze raz.',
        'Dalej miga? Wyjmij kasetę, wyłącz drukarkę i odłącz zasilacz.',
        'Patyczkiem z alkoholem izopropylowym przetrzyj złoty chip z tyłu kasety.',
        'Potem złote piny w gnieździe. Tylko ruchem góra-dół, bo na boki łatwo je uszkodzić.',
        'Gdy alkohol wyschnie, podłącz drukarkę, włącz ją i włóż kasetę.',
        ('A jeśli miga sam pierścień, sprawdź pokrywę. Dociśnij ją, aż kliknie.',
         'A jeśli miga sam pierścień, sprawdź pokrywę. Dociśnij ją, aż kliknie, i naciśnij pauzę.'),
        'Drukarka nie widzi żadnej kasety? Mógł się zepsuć czytnik. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.',
    ],
    'opaski-2-kaseta-nie-wychodzi': [
        'Czy kaseta nie chce wyjść z twojej drukarki opasek Zebra {M}?',
        'Najpierw wyłącz drukarkę i włącz ją z powrotem. Gdy zaświeci na zielono, naciśnij przycisk wysuwania jeszcze raz.',
        ('Nadal siedzi? Przytrzymaj ten przycisk przez sześć sekund. Pierścień zrobi się żółty, a gdy zacznie migać, puść.',
         'Nadal siedzi? Przytrzymaj ten przycisk przez sześć sekund i puść. Drukarka wypchnie kasetę na siłę.'),
        'Opaska została w środku? Naciśnij przyciski po obu stronach, otwórz pokrywę i ją uwolnij.',
        'Wystający kawałek obetnij równo z kasetą. Nigdy go nie wyciągaj.',
        'Kaseta dalej nie wychodzi? Wyłącz drukarkę, odłącz zasilacz i odwróć ją do góry nogami.',
        'W środkowej szczelinie jest zatrzask. Popchnij go płaskim śrubokrętem w stronę tyłu drukarki, a kaseta się zwolni.',
        'Zacina się znowu, nawet z nową kasetą? Wtedy potrzebny jest serwis. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.',
    ],
    'opaski-3-opaska-wystaje': [
        'Czy z kasety do drukarki Zebra {M} wystaje kawałek opaski?',
        'Nie ciągnij za niego. W ten sposób łatwo uszkodzić kasetę na dobre.',
        'Nie wkładaj jej też w takim stanie do drukarki. Weź nożyczki i obetnij opaskę równo z krawędzią kasety.',
        ('Teraz włóż kasetę. Drukarka sama wysunie uciętą resztkę. Oderwij ją i drukuj dalej.',
         'Teraz włóż kasetę. Świeci zielone światło? Możesz drukować dalej.'),
        'Skąd taki kawałek? Zostaje, gdy przytrzymasz przycisk wysuwania przez sześć sekund. '
        'Naciśnij go krótko, a drukarka sama cofnie opaskę do kasety.',
        'Opaska dalej się zacina? Włóż inną kasetę.',
        'Zacina się każda? Wtedy do sprawdzenia jest czujnik opasek. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.',
    ],
    'opaski-4-blady-wydruk': [
        'Czy opaski z drukarki Zebra {M} wychodzą blade albo z białymi paskami?',
        'Najpierw wyczyść głowicę. Potrzebujesz tylko karty czyszczącej.',
        'Wyjmij kasetę i wyłącz drukarkę. Naciśnij przyciski po obu stronach, a pokrywa odskoczy.',
        'Od tyłu wsuń kartę pod głowicę, aż jej brzeg pokaże się z przodu, i zamknij pokrywę.',
        'Trzymaj przycisk wysuwania i włącz drukarkę. Puść dopiero po około piętnastu sekundach, gdy karta ruszy.',
        ('Karta sama wyczyści głowicę i wałek. Gdy stanie, wyjmij ją i włóż kasetę z powrotem.',
         'Karta sama wyczyści głowicę i wałek. Gdy stanie, wyjmij ją i odczekaj dwie minuty, zanim włożysz kasetę.'),
        ('Rób tak po każdej kasecie.', 'Rób tak co pięć kaset.'),
        'Dalej blado? Włóż inną kasetę, bo opaski też się starzeją.',
        'Nic to nie zmienia? Głowica może być zużyta. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.',
    ],
    'opaski-5-uciety-tekst': [
        'Czy na opasce z drukarki Zebra {M} brakuje początku tekstu?',
        'To nie usterka. Pierwsze dwa i pół centymetra opaski zawsze zostaje puste.',
        'Ten odcinek jest już przed głowicą, a drukarka nie cofa opaski.',
        'Przesuń więc projekt co najmniej dwa i pół centymetra od krawędzi.',
        'Najlepiej jeszcze dalej. Na długiej opasce zapinanej na klej zacznij około jedenastu i pół centymetra od brzegu. '
        'Wtedy wydruk widać po założeniu.',
        'Drukarka ma inny kłopot? Zgłoś ją na serwis-zebry.pl. Link masz w opisie.',
    ],
    'short-opaski-6-wiruje': [
        'Czy w twojej drukarce opasek Zebra {M} wiruje pomarańczowe światło?',
        ('Z przodu wisi gotowa opaska i drukarka nie może przez nią wysunąć kasety.',
         'Z przodu wisi jeszcze poprzednia opaska, więc drukarka nie zacznie następnej.'),
        ('Oderwij ją i naciśnij przycisk wysuwania jeszcze raz.',
         'Oderwij ją, poczekaj na zielone światło i wydrukuj jeszcze raz.'),
        'Na przyszłość odrywaj każdą opaskę od razu po wydruku. Ale nie wcześniej, niż drukarka skończy.',
        'Dalej wiruje? Zgłoś drukarkę na serwis-zebry.pl.',
    ],
    'short-opaski-7-swieci': [
        'Czy pierścień w drukarce opasek Zebra {M} świeci na pomarańczowo bez przerwy?',
        ('To ostrzeżenie o temperaturze. Głowica jest za gorąca albo za zimna, albo przegrzał się silnik.',
         'To ostrzeżenie o temperaturze. Drukarce jest za gorąco albo za zimno.'),
        ('Poczekaj kilka minut. Sprawdź, czy nic nie leży pod drukarką ani za nią, bo wtedy się przegrzewa.',
         'Daj jej chwilę. Sprawdź, czy nie stoi w słońcu i czy nic pod nią nie leży. Gdy ostygnie, druk ruszy sam.'),
        ('Dalej świeci? Wyłącz ją, poczekaj, aż głowica ostygnie, i włącz z powrotem.',
         'Dalej świeci? Wyłącz ją, trzymając wyłącznik przez pięć sekund, i włącz z powrotem.'),
        'Nie pomogło? Zgłoś drukarkę na serwis-zebry.pl.',
    ],
}
MODELE = {'hc100': 'HC100', 'zd510': 'ZD510'}


def teksty(film: str, model: str) -> list[str]:
    i = list(MODELE).index(model)
    return [(t if isinstance(t, str) else t[i]).replace('{M}', MODELE[model]) for t in FILMY[film]]


def main() -> None:
    spec = importlib.util.spec_from_file_location('tl', WIDEO / 'scripts/tekst-lektora.py')
    tl = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tl)
    slowa = json.loads((YT / 'wymowa.json').read_text())['slowa']
    for film in FILMY:
        for model in MODELE:
            t = teksty(film, model)
            kat = YT / f'{film}-{model}'
            kat.mkdir(exist_ok=True)
            plik = kat / 'sceny.json'
            stare = json.loads(plik.read_text()) if plik.exists() else None
            if not stare or [s['tekst'] for s in stare['sceny']] != t:
                plik.write_text(json.dumps({'sceny': [{'tekst': x} for x in t]}, ensure_ascii=False, indent=2) + '\n')
            n = sum(len(x.split()) for x in t)
            if '--lektor' in sys.argv:
                print(f'### {kat.name}\n' + ' [long pause] '.join(tl.wymowa(x, slowa) for x in t) + '\n')
            else:
                print(f'{kat.name:42} {len(t):2} scen, {n:3} słów, ok. {n / 3.1:.0f} s mowy')


if __name__ == '__main__':
    main()
