# Zebra ZT411: „Media Out”, a etykiety są założone

**Zlecenie:** Jakub, 20.12.2026 – wpis `serwis-drukarki-zebra-zt411-zt421-diagnostyka-naprawa`: „Robimy osobne na ZT411 i osobne dla ZT421. Trochę zmieniłbym styl, również efekt WOW. Wygeneruj jeden zobaczymy czy to dobry kierunek”. Film próbny: reszta serii dopiero po akceptacji stylu.
**Format:** 51,5 s, 1920×1080, 60 kl./s, kompozycja `ZT411-Media-Out` (`wideo/src/zt411/`: `model.ts` drukarka 3D w centymetrach, `ekrany.ts` ekrany drukarki, `Film.tsx` reżyseria; pierwszej, odrzuconej wersji reżyserii nie zachowano). Silnik wspólny z HC100: `wideo/src/hc100/silnik.ts`.
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, cięcia w `muzyka.json` (`wideo/scripts/zt-dzwiek.py`).
**Render:** `wideo/scripts/zt411-paczka.sh src/zt411/Wejscie.tsx <katalog roboczy>`, potem `zt231-render.sh`; podgląd `zt231-arkusz.sh` i `zt231-kadry.sh` (zmienne SERWIS i FILM).
**Źródła:** ZT411/ZT421 User Guide (Zebra): czujnik przesuwny, kolory ekranu, kalibracja ręczna.

## Styl: jak ZT231 (wersja 2)

Pierwsza wersja („film w ekranie drukarki”: nieskończone zanurzenie w ekran, kolor świata = kolor ekranu, podpisy jak kafle UI) została odrzucona 20.12.2026: „praktycznie jak tamten, ale nawet gorszy”. Jakub kazał zrobić film tak jak serię ZT231.

- jasne studio; kolor zalewa kadr kołem z jednego punktu: czerwień z napisu „Media Out” na ekranie, ciemność z plamki czujnika, błękit z ekranu po pauzie,
- wielkie słowa za drukarką: „ZT411” na początku, „MEDIA OUT” po zalaniu czerwienią i przy powrocie komunikatu,
- obudowa rozkłada się na części, głowica i taśma odlatują w górę, kamera wjeżdża do czujnika,
- ekrany menu wylatują z drukarki (Print › Sensors › Manual Calibration), kamera przelatuje przez wybraną pozycję,
- własny pomysł filmu: zielona plamka czujnika szuka etykiety; czujnik jeździ w poprzek toru na żółtym suwaku,
- podpisy jak w ZT231: jedna linia u góry, na jasnej płytce w jasnych scenach, biały tekst w ciemnych i kolorowych.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT411 pokazuje komunikat „Media Out”, a etykiety są założone? |
| 0:06 | W tej drukarce czujnik etykiet się przesuwa. Gdy stoi obok etykiet, drukarka ich nie widzi. |
| 0:11 | Otwórz pokrywę, podnieś głowicę i wyjmij taśmę barwiącą. |
| 0:15 | Znajdź zielone światło czujnika. Ma padać na etykiety i przechodzić tylko przez przerwę między nimi. |
| 0:21 | Jeśli świeci obok, przesuń czujnik żółtym suwakiem. |
| 0:25 | Przy etykietach z otworem ustaw światło dokładnie na otworze. |
| 0:29 | Załóż taśmę, zamknij głowicę i pokrywę. Na ekranie wybierz druk, czujniki i ręczną kalibrację. |
| 0:35 | Naciśnij pauzę. Niebieski ekran oznacza, że drukarka jest gotowa. |
| 0:39 | Komunikat wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |
