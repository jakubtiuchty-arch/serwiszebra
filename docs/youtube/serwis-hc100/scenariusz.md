# Zebra HC100 – drukarka opasek miga na pomarańczowo i nie drukuje

**Zlecenie:** Jakub, 19.12.2026 – „przeanalizuj te wszystkie problemy i pod to, zbuduj nowy film używając nowych skilli” (wpis https://www.serwis-zebry.pl/blog/serwis-drukarki-opasek-zebra-hc100-diagnostyka-naprawa).
**Skill:** `cinetic-studio` (reżyseria, tempo, kontrola eksportu). Pierwszy film kanału w całości z modelem 3D.
**Format:** 1:43 (103 s), 1920×1080, 60 kl./s, kompozycja `Serwis-HC100` (`wideo/src/hc100/`).

## Pomysł

W HC100 o wszystkim mówi świecący **pierścień** wokół przycisków, więc to on prowadzi widza: jego kolor otwiera każdy problem, a w trzech przejściach obrys panelu rośnie i staje się następną sceną. Drugi motyw to biała **opaska**: staje w połowie wydruku, jest odrywana i obcinana, blednie, ma ucięty tekst, a na końcu drukuje „serwis-zebry.pl”.

Film zaczyna się w środku akcji (opaska się drukuje i staje), nie od planszy tytułowej. Jedna linia napisu naraz, zawsze u góry na środku; na szarym panelu i ciemnym blacie biała.

## Źródła

- **Zebra HC100 User Guide** 61207L-003 (07/17/12): https://www.zebra.com/content/dam/support-dam/en/documentation/unrestricted/guide/product/hc100-ug-en.pdf – diody s. 20–25, problemy s. 26–27, czyszczenie s. 30–39, strefa druku s. 10.
- **Oficjalne filmy Zebry** (hc100-02features, -03gs, -05cart, -07cleaning, -08eject) ze strony wsparcia HC100 – wygląd drukarki, kasety i mechanizmu, zachowanie pierścienia przy czyszczeniu kartą. Nagrania nie są użyte w filmie (800×600), służyły tylko jako wzór.
- Strona wsparcia HC100 u Zebry: następca ZD510-HC, koniec wsparcia w EMEA 28.02.2022. Karta ZD510-HC: posiadane kasety HC100 działają w ZD510-HC.

## Model 3D

`model.ts`: wymiary z instrukcji (127 × 178 × 242 mm), obrys panelu z rysunku „Figure 3”, kaseta, wałek z turkusowymi zaczepami, głowica, piny czytnika i tylne złącza według filmów Zebry. Opaska 25 × 279 mm drukuje się z prawdziwą prędkością 2 cale/s. To rekonstrukcja, nie CAD Zebry (dopisek w opisie filmu). Dane na opasce są przykładowe.
`silnik.ts`: każda klatka to średnia z 20 próbek (rozmycie ruchu, miękkie cienie, głębia ostrości, wygładzone krawędzie).

## Sceny

| Czas | Lektor | Obraz | Źródło |
|---|---|---|---|
| 0:00 | Czy twoja drukarka opasek Zebra HC100 miga na pomarańczowo i nie drukuje? | opaska drukuje się i staje, pierścień z zielonego na migający pomarańczowy | s. 22, 24 |
| 0:04 | Spójrz na pierścień… Zielony… Pomarańczowa dioda… około dwudziestu opasek. | najazd na panel, potem okienko kasety | Tabela 5 |
| 0:13 | Miga i dioda, i pierścień? … Pusta? Włóż nową. | wysunięcie kasety, puste okienko, nowa kaseta | Tabela 5 |
| 0:22 | Są w niej opaski? Wyłącz, odłącz zasilacz, przetrzyj złote styki… tylko góra-dół. | tył drukarki, styk kasety, piny w gnieździe | s. 38–39 |
| 0:33 | Pierścień wiruje? Oderwij gotową opaskę… | wirujący pierścień, oderwanie | Tabela 6 (Rotating Orange) |
| 0:38 | Opaska wystaje z samej kasety? Nie ciągnij… obetnij równo… | szarpnięcie, nożyczki, powrót do drukarki | s. 7, 21 |
| 0:46 | Kaseta nie wychodzi? Wyłącz i włącz… | kaseta drga, test kolorów po włączeniu | s. 27 |
| 0:51 | Przytrzymaj sześć sekund… miga na żółto, puść, otwórz pokrywę… | stoper, żółty od 2. sekundy, otwarcie pokrywy | s. 5, 27 |
| 0:59 | Wydruk jest blady? … karta czyszcząca… | blada opaska, karta 61332M, pierścień żółty → pomarańczowy → wirujący zielony | s. 30–31, film -07cleaning |
| 1:10 | Brakuje początku tekstu? … dwóch i pół centymetra… | strefa 2,5 cm, przesunięcie projektu | s. 10, 26 |
| 1:17 | Świeci bez przerwy? Zła temperatura… Poczekaj. | cień wędruje po stole, pierścień zielenieje | Tabela 6 (Steady Orange) |
| 1:23 | Nie działa żadna kaseta, głowica zużyta albo nie włącza się? Serwis. | drukarka rozkłada się: czytnik, głowica, płyta | s. 26, wpis |
| 1:30 | Zebra zakończyła wsparcie HC100, ale my nadal ją naprawiamy… | opaska z adresem; lewa połowa wolna na elementy YouTube | strona Zebry |

## Skróty świadome

- Na ekranie stoper biegnie szybciej niż w rzeczywistości (6 s w ok. 2,7 s); lektor mówi „sześć sekund”. Podobnie trzymanie przycisku przy karcie (ok. 15 s – w opisie filmu).
- Migający na pomarańczowo **sam pierścień** to też otwarta pokrywa – jest w opisie filmu, nie w lektorze.
- Wi-Fi, porty i sterowniki (problem 6 z wpisu) pominięte: to nie są usterki samej drukarki opasek i rozmyłyby film.
- Awaryjne zwolnienie kasety przez otwór w spodzie (film Zebry -08eject) pominięte: wymaga odwrócenia drukarki i łatwo coś uszkodzić, lepiej zostawić serwisowi.
- Bez cen: wpis podaje czyszczenie od 200 zł, a cennik serwisu konserwację 149 zł.

## Rozbieżności wpisu z instrukcją Zebry (poprawione we wpisie 19.12.2026 na polecenie Jakuba: „Popraw wpis”)

1. **Czerwonej diody nie ma.** Instrukcja zna tylko zielony, żółty i pomarańczowy. Wpis podaje czerwoną Printer („błąd krytyczny”) i czerwoną Media.
2. **Dioda mediów nie świeci na zielono.** Przy dobrej kasecie jest zgaszona; wpis: „zielona ciągła = Media OK”, „wygaszona = brak kasety”. Brak kasety to miganie obu na pomarańczowo.
3. **Wiruje pierścień drukarki**, a nie dioda mediów.
4. **Stały pomarańczowy** to temperatura głowicy lub silnika, a nie „błąd drukarki / pauza”. Pauza = zielony z dwoma mignięciami.
5. **Karta czyszcząca:** najpierw wyłącz drukarkę, potem włóż kartę; EJECT trzeba trzymać **już przy włączaniu**, nie dopiero podczas autotestu.
6. **Krok 4 wysuwania kasety** (EJECT 6 s przy wyłączonej drukarce) nie występuje w instrukcji. Po wymuszonym wysunięciu otwiera się pokrywę i uwalnia opaskę.
7. Brak ostrzeżeń: piny tylko w pionie, odłączyć zasilacz, nie ciągnąć opaski z kasety. „~80% problemów” nie ma źródła.
8. Dioda Wi-Fi ma też stany pomarańczowe (słaby sygnał), a miganie = brak połączenia.
9. „Bezpłatna diagnostyka” w opisie, FAQ i cenniku – sprzeczne z zasadą „nic za darmo” (29.11).
10. Opaska konfiguracyjna: PAUSE/FEED trzyma się na **włączonej** drukarce i puszcza po pierwszym pomarańczowym mignięciu. Trzymanie przy włączaniu uruchamia tryb wgrywania oprogramowania.

Ceny we wpisie zostały bez zmian (czyszczenie od 200 zł, cennik serwisu: 149 zł) – decyzja Jakuba.

## Czy film pasuje do ZD510-HC (pytanie Jakuba, 19.12.2026)

Źródła: ZD510 User Guide P1099655-04EN Rev. A (10.2025), karta ZD510-HC (20.10.2025), katalog części ZD510, filmy Zebry zd510-07cleanmp i zd510-08eject.

**Nie jako film „o ZD510”, tak jako pomoc z dopiskiem w opisie.** Obudowa (127 × 178 × 242 mm), panel, kasety i obsługa są takie same.

| Zdanie | ZD510-HC |
|---|---|
| 2–7, 9, 12 (światła, kaseta, styki, opaska, wysuwanie, karta 61332M, serwis) | zgadza się |
| 8 (EJECT 6 s) | zgadza się, ale instrukcja ZD510 nie opisuje żółtego migania – sprawdzić na drukarce |
| 10 (2,5 cm bez druku) | zasada ta sama, pada nazwa „HC100” |
| 11 (stały pomarańczowy) | też temperatura: instrukcja mówi o zakresie pracy drukarki, druk rusza sam |
| 1 (nazwa modelu) | nie pasuje |
| 13 („Zebra zakończyła wsparcie HC100”) | **nieprawda dla ZD510-HC**: model jest w ofercie i ma wsparcie |

Na wersję ZD510 trzeba: nowych zdań 1, 10 i 13, napisu „ZD510-HC” na modelu, znaku Print Touch tylko jeśli ma go wersja europejska (karta: NFC i BLE niedostępne w EMEA), alkoholu 99% zamiast „min. 90%” na planszy oraz czyszczenia ścieżki co 5 kaset (nie po każdej) w opisie.

## YouTube

**Opublikowany 19.12.2026:** https://youtu.be/sr-lzUn_16o. Ustawione: opis z rozdziałami i linkami do filmów serii, tagi, język polski, napisy PL, miniatura `miniatura.jpg`, playlisty, ekran końcowy. **Karty:** 0:14 miga, 0:40 opaska wystaje, 0:47 kaseta, 1:00 blady wydruk, 1:11 ucięty tekst (filmy HC100).

**Rola (od 19.12.2026):** film przeglądowy. Jakub: „każda usterka w tym filmie powinna mieć osobny film”, więc każda z siedmiu usterek ma własny film `docs/youtube/(short-)opaski-*-hc100` (i bliźniaczy `-zd510`). Tytuł zmieniony, żeby nie konkurował z `opaski-1-miga-hc100`.

**Tytuł:** Zebra HC100: 7 najczęstszych usterek drukarki opasek – co zrobisz sam

**Opis z rozdziałami:** `opis-youtube.txt`. **Napisy:** `napisy-pl.srt`.

**Tagi:** zebra hc100, drukarka opasek zebra, zebra hc100 nie drukuje, zebra hc100 miga na pomarańczowo, zebra hc100 kaseta, zebra hc100 serwis, naprawa zebra hc100, drukarka opasek szpital, opaski identyfikacyjne pacjenta, karta czyszcząca zebra, z-band direct, zebra zd510-hc

**Ekran końcowy (od 1:38):** lewa połowa: subskrypcja + serwis online 8sGEOWW19oI + playlista „Zebra HC100 i ZD510-HC”.
**Playlisty:** Zebra HC100 i ZD510-HC (PLEIz95PYI7EA), Drukarka Zebra drukuje źle? (PLBfeXkZJ6KdE), Czyszczenie i konserwacja (PLJGxHYQG3Xg8).
**Na blogu:** osadzony 19.12.2026 we wpisie serwis-drukarki-opasek-zebra-hc100-diagnostyka-naprawa pod tabelą „TL;DR — Serwis Zebra HC100 w pigułce”, z linkiem do playlisty PLEIz95PYI7EA (kadr: `public/wideo/serwis-zebra-hc100.jpg`).

## Dźwięk

- **Lektor:** ElevenLabs „Piotr”, eleven_v4, wersja 1 z 2, tempo 1,25×, −14 LUFS. „HC” → „ha ce” w `wymowa.json`. Sceny zaczynają się na uderzeniach muzyki (`wideo/scripts/lektor-rytm.py`, siatka 0,5 s).
- **Podkład:** ElevenLabs Music v2.5, wersja 2 z 2, 120 BPM, montaż `wideo/scripts/muzyka-hc100.py`: groove wchodzi w 0:22, gdy zaczynają się rozwiązania, pauza w 1:10, ostatni akord w 1:38.
- **Efekty:** Epidemic Sound przez Higgsfield, licencja na ten film (`dzwieki/`, poza gitem): Dymo 4XL Print Or Label Feed, Scissors Cut Paper Close Up 05, Plastic Toy Magazine Insert Short 01, Gameboy Cartridge Insert/Remove, Click Button Small Plastic 05, Plaster Strip Tear Snap Off Roll 01, Whoosh Softs, Button Or Battery Compartment Close.

## Render

```bash
cd wideo
./scripts/hc100-podglad.sh                # szybki podgląd: ok. 1,5 min
npx remotion render src/index.ts Serwis-HC100 out/serwis-hc100.mp4 --gl=angle --concurrency=6 --crf=16 --color-space=bt709
```

- **`--color-space=bt709` jest ważne:** bez tego Remotion koduje kolory starszą macierzą bt601 bez oznaczenia, a odtwarzacze HD czytają je jako bt709 (zielony #35C35A wychodził #33B95B). Dotyczy wszystkich filmów kanału renderowanych w Remotion.
- **Głośność po renderze:** wzmocnienie do −14 LUFS i limiter (`alimiter=limit=0.84` przy 192 kHz), obraz kopiowany bez zmian.

Obrazy i fonty: `obrazy/` (logotypy), `fonty/` (Inter, OFL).
