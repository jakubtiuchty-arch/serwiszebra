#!/usr/bin/env python3
"""Opisy YouTube, scenariusze i napisy SRT serii o drukarkach opasek (7 usterek × HC100 i ZD510-HC).
Użycie (z katalogu repo): python3 wideo/scripts/opaski-opisy.py"""
import difflib, json, re
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
YT = REPO / 'docs/youtube'
BLOG = 'https://www.serwis-zebry.pl/blog/serwis-drukarki-opasek-zebra-hc100-diagnostyka-naprawa'
SERWIS = 'https://www.serwis-zebry.pl/serwis-drukarek-zebra'
INSTR = 'https://www.serwis-zebry.pl/instrukcje/zd510'
# Linki i terminy z YouTube Studio (film wgrany = wpis w tym pliku)
PUB = json.loads((YT / 'opaski-youtube.json').read_text())
MODEL3D = 'Drukarka w filmie to model 3D wykonany na podstawie instrukcji i filmów Zebry. Dane na opaskach są przykładowe.'

def youtube(nazwa, short):
    p = PUB.get(nazwa)
    if not p:
        return '**Do zrobienia przy publikacji:** miniatura i termin od Jakuba.'
    r, mi, dz = p['publikacja'][:10].split('-')
    glowny = PUB['serwis-hc100' if nazwa.endswith('hc100') else 'opaski-1-miga-zd510']['link']
    return (f"**YouTube (wgrany 19.12.2026):** {p['link']}, publikacja {int(dz)}.{int(mi)}.{r} {p['publikacja'][11:]} (GMT+1). Opis, tagi, język polski i napisy PL ustawione"
            + (f"; playlista Shortów. **Po publikacji filmu głównego:** podpiąć „Podobny film” {glowny} (YouTube pokazuje na liście tylko filmy już opublikowane)." if short else
               "; miniatura `miniatura.jpg`, playlista „Drukarka Zebra drukuje źle?”" + (" i „Czyszczenie i konserwacja”" if 'blady' in nazwa else '')
               + ", ekran końcowy od 5 s przed końcem (subskrypcja + 8sGEOWW19oI + playlista). **Po publikacji serii:** karty do pozostałych filmów o tej samej drukarce."))

def m(zd, a, b):
    return b if zd else a

def filmy(zd):
    N = m(zd, 'Zebra HC100', 'Zebra ZD510-HC')
    K = m(zd, 'HC100', 'ZD510-HC')
    alk = m(zd, 'min. 90%', '99%')
    ug = m(zd, 'HC100 User Guide', 'ZD510-HC User Guide')
    return {
        'opaski-1-miga': dict(
            tytul=f'{N} miga na pomarańczowo i nie drukuje? Sprawdź kasetę i styki',
            opis=f"""Drukarka opasek {N} miga na pomarańczowo i nie drukuje? Gdy miga i pierścień wokół przycisków, i mała dioda nad nim, kłopot jest z kasetą. Najpierw sprawdź, czy są w niej opaski, potem wyczyść złote styki.

Co zrobić po kolei:
1. Naciśnij przycisk wysuwania, wyjmij kasetę i zajrzyj do okienka z boku. Puste? Włóż nową kasetę.
2. Są w nim opaski? Włóż tę samą kasetę jeszcze raz.
3. Dalej miga? Wyjmij kasetę, wyłącz drukarkę i odłącz zasilacz. Przetrzyj złoty chip z tyłu kasety i złote piny w gnieździe patyczkiem z alkoholem izopropylowym ({alk}).
4. Gdy alkohol wyschnie, podłącz drukarkę, włącz ją i włóż kasetę.
5. Miga tylko pierścień? Dociśnij górną pokrywę, aż kliknie{m(zd, '', ', i naciśnij pauzę')}.

⚠️ Piny w gnieździe przecieraj tylko ruchem góra–dół. Ruch na boki może je uszkodzić.

Jeśli drukarka nie widzi żadnej kasety, mógł się zepsuć czytnik. To już naprawa w serwisie.""",
            roz=m(zd, [(0, 'Miga pierścień i dioda: sprawdź kasetę'), (18, 'Dalej miga: wyczyść styki'), (36, 'Miga sam pierścień i kiedy do serwisu')],
                  [(0, 'Miga pierścień i dioda: sprawdź kasetę'), (19, 'Dalej miga: wyczyść styki'), (36, 'Miga sam pierścień i kiedy do serwisu')]),
            tagi=f'{N.lower()}, {N.lower()} miga, {N.lower()} nie drukuje, drukarka opasek miga na pomarańczowo, drukarka opasek nie drukuje, drukarka opasek zebra, kaseta opasek zebra, czyszczenie styków kasety zebra, drukarka opasek szpital, opaski identyfikacyjne pacjenta, serwis drukarki opasek, naprawa {N.lower()}',
            zrodla=f'{ug}: {m(zd, "znaczenie świateł s. 20–25, czyszczenie styków kasety i pinów s. 38–39", "alerty świetlne, czyszczenie styków kasety i pinów (alkohol 99%), zamykanie pokrywy i przycisk pauzy")}.'),
        'opaski-2-kaseta-nie-wychodzi': dict(
            tytul=f'{N}: kaseta z opaskami nie wychodzi? Co zrobić krok po kroku',
            opis=f"""Kaseta nie chce wyjść z drukarki opasek {N}? Nie wyrywaj jej. Oto co zrobić krok po kroku, od najprostszego.

1. Wyłącz drukarkę i włącz ją z powrotem. Gdy zaświeci na zielono, naciśnij przycisk wysuwania (EJECT).
2. Przytrzymaj EJECT przez 6 sekund i puść. {m(zd, 'Po dwóch sekundach pierścień zrobi się żółty, a po sześciu zacznie migać: to znak, że można puścić.', 'Drukarka wypchnie kasetę na siłę.')}
3. Opaska została w środku? Naciśnij przyciski po obu stronach, otwórz pokrywę i uwolnij opaskę. Wystający kawałek obetnij równo z kasetą.
4. Kaseta dalej siedzi? Wyłącz drukarkę, odłącz zasilacz i odwróć ją do góry nogami. W środkowej szczelinie jest zatrzask kasety. Popchnij go płaskim śrubokrętem w stronę tyłu drukarki.

⚠️ Opaski nigdy nie wyciągaj z kasety na siłę, bo uszkodzisz kasetę.
⚠️ Śrubokręta używaj tylko przy odłączonym zasilaczu. Ten krok podaje instrukcja Zebry ({ug}).

Kaseta zacina się znowu, nawet nowa? Wtedy potrzebny jest serwis.""",
            roz=m(zd, [(0, 'Wyłącz i włącz drukarkę'), (10, 'EJECT przez 6 sekund'), (26, 'Zatrzask od spodu drukarki'), (38, 'Kiedy potrzebny jest serwis')],
                  [(0, 'Wyłącz i włącz drukarkę'), (11, 'EJECT przez 6 sekund'), (26, 'Zatrzask od spodu drukarki'), (38, 'Kiedy potrzebny jest serwis')]),
            tagi=f'{N.lower()}, {N.lower()} kaseta, kaseta nie wychodzi zebra, zacięta kaseta drukarka opasek, {K.lower()} eject, jak wyjąć kasetę z drukarki opasek, zacięta opaska zebra, drukarka opasek zebra, drukarka opasek szpital, serwis drukarki opasek, naprawa {N.lower()}',
            zrodla=f'{ug}: {m(zd, "wysuwanie kasety i wymuszone wysuwanie s. 5 i 27", "wymuszone wysunięcie kasety")}; ręczne zwolnienie kasety od spodu według instrukcji i filmu Zebry „eject”.'),
        'opaski-3-opaska-wystaje': dict(
            tytul=f'Opaska wystaje z kasety {N}? Nie ciągnij, tylko obetnij',
            opis=f"""Z kasety do drukarki {N} wystaje kawałek opaski? Nie ciągnij za niego i nie wkładaj tak kasety do drukarki. Obetnij opaskę nożyczkami równo z krawędzią kasety.

Co dalej:
• {m(zd, 'Włóż kasetę. Drukarka sama wysunie uciętą resztkę. Oderwij ją i drukuj dalej.', 'Włóż kasetę. Jeśli świeci zielone światło, możesz drukować dalej.')}
• Skąd taki kawałek? Zostaje po przytrzymaniu przycisku wysuwania przez 6 sekund. Gdy naciśniesz go krótko, drukarka sama cofnie opaskę do kasety.
• Opaska dalej się zacina? Włóż inną kasetę.

⚠️ Pociągnięcie za opaskę może trwale uszkodzić kasetę.

Zacina się każda kaseta? Do sprawdzenia jest czujnik opasek w środku drukarki. Tym zajmie się serwis.""",
            roz=m(zd, [(0, 'Nie ciągnij, obetnij opaskę'), (20, 'Skąd bierze się taki kawałek'), (31, 'Zacina się każda kaseta')],
                  [(0, 'Nie ciągnij, obetnij opaskę'), (18, 'Skąd bierze się taki kawałek'), (29, 'Zacina się każda kaseta')]),
            tagi=f'{N.lower()}, opaska wystaje z kasety, zacięta opaska zebra, kaseta opasek zebra, {N.lower()} kaseta, opaska się zacina, drukarka opasek zebra, drukarka opasek szpital, z-band, opaski identyfikacyjne pacjenta, serwis drukarki opasek, naprawa {N.lower()}',
            zrodla=f'{ug}: {m(zd, "postępowanie z kasetą i obcinanie opaski s. 7 i 21", "wkładanie kasety, obcinanie wystającej opaski, krótkie naciśnięcie EJECT")}.'),
        'opaski-4-blady-wydruk': dict(
            tytul=f'{N} drukuje blado? Czyszczenie głowicy kartą czyszczącą',
            opis=f"""Opaski z drukarki {N} wychodzą blade albo z białymi paskami? Najpierw wyczyść głowicę kartą czyszczącą{m(zd, ' (Zebra 61332M)', '')}. Film pokazuje cały zabieg krok po kroku.

1. Wyjmij kasetę i wyłącz drukarkę. Naciśnij przyciski po obu stronach, a pokrywa odskoczy.
2. Od tyłu wsuń kartę pod głowicę, aż z przodu będzie wystawać {m(zd, 'ok. 6 mm', 'ok. 1 cm')}. Zamknij pokrywę.
3. Trzymaj przycisk wysuwania (EJECT) i włącz drukarkę. Puść po ok. 15 sekundach, gdy karta ruszy.
4. Gdy karta stanie, wyjmij ją{m(zd, '', ', odczekaj 2 minuty')} i włóż kasetę z powrotem.

Jak często? Zebra zaleca czyszczenie {m(zd, 'po każdej kasecie', 'co pięć kaset')}.

Dalej blado? Włóż inną kasetę, bo opaski też się starzeją. Jeśli to nic nie zmienia, głowica może być zużyta i trzeba ją wymienić.

⚠️ Głowica może być gorąca. Zanim jej dotkniesz, poczekaj, aż ostygnie.""",
            roz=m(zd, [(0, 'Blady wydruk: czego potrzebujesz'), (14, 'Jak włożyć kartę i włączyć drukarkę'), (26, 'Czyszczenie głowicy i wałka'), (37, 'Kiedy głowica jest zużyta')],
                  [(0, 'Blady wydruk: czego potrzebujesz'), (15, 'Jak włożyć kartę i włączyć drukarkę'), (26, 'Czyszczenie głowicy i wałka'), (38, 'Kiedy głowica jest zużyta')]),
            tagi=f'{N.lower()}, {N.lower()} blady wydruk, blady wydruk opaski, czyszczenie głowicy {N.lower()}, karta czyszcząca zebra{m(zd, ", 61332m", "")}, białe paski na wydruku, drukarka opasek zebra, drukarka opasek szpital, wymiana głowicy {K.lower()}, opaski identyfikacyjne pacjenta, serwis drukarki opasek, naprawa {N.lower()}',
            zrodla=f'{ug}: {m(zd, "czyszczenie kartą s. 30–31, przerwa między czyszczeniami s. 30", "czyszczenie kartą, 2 minuty przerwy, czyszczenie co pięć kaset")}; film Zebry „cleaning”.'),
        'opaski-5-uciety-tekst': dict(
            tytul=f'Ucięty tekst na opasce z {N}? Zostaw 2,5 cm marginesu',
            opis=f"""Na opasce z drukarki {N} brakuje początku tekstu? To nie usterka. Pierwsze 2,5 cm opaski zawsze zostaje puste, bo ten odcinek jest już przed głowicą, a drukarka nie cofa opaski.

Co zmienić w projekcie opaski:
• Przesuń tekst i kody co najmniej 2,5 cm od krawędzi, która wychodzi z drukarki pierwsza.
• Na długiej opasce zapinanej na klej (279 mm) zacznij ok. 11,5 cm od brzegu. Wtedy po założeniu koniec opaski nie zasłoni wydruku.""",
            roz=m(zd, [(0, 'Dlaczego brakuje początku tekstu'), (12, 'O ile przesunąć projekt'), (23, 'Inny kłopot z drukarką')],
                  [(0, 'Dlaczego brakuje początku tekstu'), (13, 'O ile przesunąć projekt'), (24, 'Inny kłopot z drukarką')]),
            tagi=f'{N.lower()}, ucięty tekst na opasce, ucięty wydruk zebra, projekt opaski zebra, margines opaski, obszar druku opaski, {N.lower()} ustawienia, drukarka opasek zebra, drukarka opasek szpital, opaski identyfikacyjne pacjenta, z-band direct, serwis drukarki opasek',
            zrodla=f'{ug}: obszar druku opaski (pierwsze 25 mm bez druku, zalecany początek 114 mm dla klejonej opaski 279 mm).'),
        'short-opaski-6-wiruje': dict(
            tytul=f'{N}: pomarańczowe światło wiruje? Oderwij opaskę',
            opis=f"""Pomarańczowe światło wiruje wokół przycisków drukarki opasek {N}? Z przodu wisi {m(zd, 'gotowa opaska i drukarka nie może przez nią wysunąć kasety. Oderwij ją i naciśnij przycisk wysuwania (EJECT) jeszcze raz.', 'jeszcze poprzednia opaska, więc drukarka nie zacznie następnej. Oderwij ją, poczekaj na zielone światło i wydrukuj jeszcze raz.')}

Opaski odrywaj od razu po wydruku, ale nie wcześniej, niż drukarka skończy.""",
            roz=None,
            tagi=f'{N.lower()}, {N.lower()} pomarańczowe światło, drukarka opasek zebra, drukarka opasek nie drukuje, opaski identyfikacyjne, serwis zebra',
            zrodla=f'{ug}: wirujące pomarańczowe światło („Rotating Orange”).'),
        'short-opaski-7-swieci': dict(
            tytul=f'{N} świeci na pomarańczowo bez przerwy? To temperatura',
            opis=f"""Pierścień w drukarce opasek {N} świeci na pomarańczowo i nie gaśnie? To ostrzeżenie o temperaturze: {m(zd, 'głowica jest za gorąca albo za zimna, albo przegrzał się silnik. Poczekaj kilka minut i sprawdź, czy nic nie leży pod drukarką ani za nią.', 'drukarce jest za gorąco albo za zimno. Daj jej chwilę, nie stawiaj jej w słońcu i nie podkładaj nic pod spód. Gdy ostygnie, druk ruszy sam.')}

Dalej świeci? {m(zd, 'Wyłącz drukarkę, poczekaj, aż głowica ostygnie, i włącz ją z powrotem.', 'Wyłącz drukarkę, trzymając wyłącznik przez 5 sekund, i włącz ją z powrotem.')}""",
            roz=None,
            tagi=f'{N.lower()}, {N.lower()} pomarańczowe światło, drukarka opasek przegrzewa się, drukarka opasek zebra, opaski identyfikacyjne, serwis zebra',
            zrodla=f'{ug}: {m(zd, "stałe pomarańczowe światło (Tabela 6)", "alert temperatury, zakres pracy drukarki i wyłączanie przez 5 sekund")}.'),
    }

LINKI = lambda zd: '\n'.join([
    *(['📖 Instrukcja Zebra ZD510-HC po polsku:', INSTR] if zd else []),
    *(['📖 Wszystkie usterki HC100 i różnice między HC100 a ZD510-HC:'] if not zd else ['📖 Poradnik o drukarkach opasek HC100 i ZD510-HC:']), BLOG,
    '🔧 Autoryzowany serwis drukarek Zebra – odbiór kurierem, wycena przed naprawą:', SERWIS])



def bloki(tekst, maks=74):
    """Zdania lektora, a długie zdanie podzielone blisko środka, najchętniej po przecinku."""
    wy = []
    for z in re.split(r'(?<=[.?!])\s+', tekst):
        if len(z) <= maks:
            wy.append(z)
            continue
        miejsca = [m.start() for m in re.finditer(' ', z) if min(m.start(), len(z) - m.start()) > 18
                   and not z[m.start() + 1:].startswith(('HC100', 'ZD510'))]
        m = min(miejsca, key=lambda i: abs(i - len(z) / 2) - (14 if z[i - 1] in ',:' else 0))
        wy += [z[:m], z[m + 1:]]
    # bardzo krótkie zdanie zostaje z sąsiednim, żeby napis nie mignął
    i = 0
    while i < len(wy):
        if len(wy[i]) < 15 and i + 1 < len(wy) and len(wy[i]) + len(wy[i + 1]) < maks:
            wy[i:i + 2] = [f'{wy[i]} {wy[i + 1]}']
        i += 1
    return wy


def srt(sceny, slowa):
    """Napisy z czasami prawdziwych słów (slowa.json); słowa zapisane inaczej niż w tekście dostają czas sąsiadów."""
    norm = lambda x: re.findall(r'[0-9a-ząćęłńóśźż]+', x.lower())
    lista = []
    for s, w in zip(sceny, slowa):
        czesci = bloki(s['tekst'])
        zet = [(i, x) for i, c in enumerate(czesci) for x in norm(c)]
        mow = [(''.join(norm(x['s'])), x) for x in w]
        para = {}
        for blok in difflib.SequenceMatcher(None, [x for _, x in zet], [x for x, _ in mow], autojunk=False).get_matching_blocks():
            for j in range(blok.size):
                para[blok.a + j] = blok.b + j
        for i, c in enumerate(czesci):
            idx = [j for j, (k, _) in enumerate(zet) if k == i]
            # „HC100” lektor czyta literami: wtedy liczy się słowo zaraz po ostatnim słowie poprzedniej części
            pierwsze = para.get(idx[0], para[idx[0] - 1] + 1 if idx[0] - 1 in para else None)
            assert i == 0 or pierwsze is not None, (c, 'brak pierwszego słowa w nagraniu')
            lista.append([s['tekstOd'] if i == 0 else mow[pierwsze][1]['t'], s['tekstDo'] if i == len(czesci) - 1 else None, c])
    for n, nast in zip(lista, lista[1:] + [None]):
        if n[1] is None:
            n[1] = nast[0] - 0.05
        # napis zostaje chwilę dłużej, jeśli po nim jest cisza
        n[1] = min(max(n[1] + 0.25, n[0] + 1.0), nast[0] - 0.05 if nast else n[1] + 0.25)
    cz = lambda t: (lambda ms: f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}')(round(t * 1000))
    return '\n'.join(f'{i}\n{cz(a)} --> {cz(b)}\n{c}\n' for i, (a, b, c) in enumerate(lista, 1))


for zd in (False, True):
    w = 'zd510' if zd else 'hc100'
    for f, o in filmy(zd).items():
        kat = YT / f'{f}-{w}'
        d = json.loads((kat / 'sceny.json').read_text())
        assert len(o['tytul']) <= 100, o['tytul']
        assert len(o['tagi']) <= 480, (len(o['tagi']), f)
        cz = lambda t: f'{int(t) // 60}:{int(t) % 60:02d}'
        t = o['opis'] + '\n\n'
        if not zd and o['roz']:
            t += 'Zebra zakończyła wsparcie HC100 w Europie 28.02.2022, ale my nadal ją naprawiamy.\n\n'
        t += LINKI(zd) + '\n\n'
        if o['roz']:
            r = [x for x, _ in o['roz']] + [d['koniec']]
            assert r[0] == 0 and all(b - a >= 10 for a, b in zip(r, r[1:])), (f, w, r)
            t += 'Rozdziały:\n' + '\n'.join(f'{cz(a)} {n}' for a, n in o['roz']) + '\n\n'
        t += MODEL3D + '\n\n' + ('#Zebra #ZD510 #drukarkaopasek' if zd else '#Zebra #HC100 #drukarkaopasek') + '\n'
        assert not any(x in t.lower() for x in ('darmow', 'bezpłat', 'gratis')), f
        (kat / 'opis-youtube.txt').write_text(t)
        short = f.startswith('short')
        sc = f"""# {o['tytul']}

**Zlecenie:** Jakub, 19.12.2026 – „każda usterka w tym filmie powinna mieć osobny film”, potem „Zrób wszystkie naraz + wszystkie o ZD510”. Siedem usterek, każda osobno dla HC100 i dla ZD510-HC.
**Format:** {int(d['koniec'])} s, {'1080×1920 (Short)' if short else '1920×1080'}, 60 kl./s, kompozycja z `wideo/src/opaski/lista.ts` (sceny: `filmy.tsx`, wspólne ruchy: `ruchy.ts`, model 3D: `wideo/src/hc100/`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: podkład ElevenLabs Music z `serwis-hc100`. Efekty: ElevenLabs (`docs/youtube/opaski-efekty/`, przygotowane przez `wideo/scripts/opaski-efekty.py`).
**Źródła:** {o['zrodla']}

## Sceny

| Czas | Lektor |
|---|---|
""" + '\n'.join(f"| {cz(s['od'])} | {s['tekst']} |" for s in d['sceny']) + f"""

## Tytuł

{o['tytul']}

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** {o['tagi']}

{youtube(kat.name, short)}
"""
        (kat / 'scenariusz.md').write_text(sc)
        (kat / 'napisy-pl.srt').write_text(srt(d['sceny'], json.loads((kat / 'slowa.json').read_text())['sceny']))
        print(f"{kat.name:42} {len(o['tytul']):3} zn. | {o['tytul']}")
