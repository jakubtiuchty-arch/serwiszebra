# Zebra ZT231: „Media Out”, chociaż etykiety są w środku

**Zlecenie:** Jakub, 19.12.2026 – „Lecimy z kolejnymi filmikami” (wpis `serwis-drukarki-zebra-zt231-zt231r-diagnostyka-naprawa`), „będę potrzebował jeden film na próbę. Chcę abyś też zmienił lekko styl motion na bardziej wow”. Wybrana jedna usterka, zgodnie z zasadą „każda usterka = osobny film”.
**Format:** 49 s, 1920×1080, 60 kl./s, kompozycja `ZT231-Media-Out` (`wideo/src/zt231/`: `model.ts` drukarka 3D w centymetrach, `ekrany.ts` ekrany drukarki, `Film.tsx` reżyseria). Silnik wspólny z HC100: `wideo/src/hc100/silnik.ts`.
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, montaż w `wideo/scripts/zt231-dzwiek.py`. Efekty: ElevenLabs (`efekty/` i wspólne `docs/youtube/opaski-efekty/`).
**Render:** `wideo/scripts/zt231-render.sh`, podgląd klatek `zt231-arkusz.sh` i `zt231-kadry.sh`.
**Źródła:** ZT231 User Guide (Zebra): znaczenie diod i ekran „Media Out”, zakładanie etykiet, czyszczenie czujników, Label Type, kalibracja ręczna.

## Co nowego w ruchu (wobec serii HC100)

- drukarka rozkłada się w powietrzu na części i składa z powrotem na „możesz drukować”,
- kolor zalewa kadr od diody SUPPLIES, wiązka czujnika otwiera kolejne ujęcia (przejścia kołem z konkretnego punktu w 3D),
- wielki napis stoi w przestrzeni za drukarką,
- jedno ujęcie bez cięcia: od otwarcia pokrywy przez szczelinę czujnika do prowadnicy,
- ekrany wylatują z drukarki i przelatują jak talia kart,
- bez poświat, rozmyć tła i sztucznej scenerii (uwagi Jakuba do reklamy TC201).

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT231 świeci na czerwono i zgłasza brak etykiet, chociaż rolka jest w środku? |
| 0:06 | Drukarka nie widzi rolki. Widzi tylko to, co przechodzi przez ten czujnik. |
| 0:10 | Otwórz pokrywę, podnieś głowicę i wsuń etykiety w szczelinę czujnika, do samego końca. |
| 0:15 | Potem dosuń prowadnicę. Ma tylko dotykać krawędzi etykiet. |
| 0:19 | W czujniku zbiera się kurz. Wydmuchaj go. |
| 0:22 | Na ekranie sprawdź rodzaj etykiet: ciągłe, z przerwami albo z czarnym znacznikiem. |
| 0:27 | Na koniec kalibracja. Wybierz menu druku, czujniki i kalibrację ręczną. Drukarka poprowadzi cię krok po kroku. |
| 0:34 | Naciśnij pauzę i możesz drukować. |
| 0:37 | Brak etykiet wraca? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Rozbieżności między wpisem a instrukcją Zebry

- wpis: „kalibracja PAUSE + CANCEL przez 2 s” – tej kombinacji nie ma w ZT231 User Guide; film pokazuje Print > Sensors > Manual Calibration,
- wpis: „bezpłatna diagnostyka” (lead, opis meta, FAQ, cennik) – niezgodne z zasadą „nic za darmo”,
- wpis: czyszczenie 200 zł, cennik na stronie 149 zł,
- wpis: kombinacje klawiszy do resetu – nie sprawdzone w instrukcji.

## Tytuł

Zebra ZT231 „Media Out”, a etykiety są w środku? Sprawdź czujnik i zrób kalibrację

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt231, zebra zt231 media out, zebra media out, zebra brak etykiet, zt231 nie drukuje, drukarka etykiet nie widzi etykiet, czujnik etykiet zebra, kalibracja zebra zt231, zebra zt231 kalibracja ręczna, zt231r, serwis drukarek zebra, naprawa zebra zt231

**Ocena:** 19.12.2026 Jakub: „No jest mega!!! Dawaj następny.” Styl przyjęty dla kolejnych filmów.
**Ponowny render:** 19.12.2026 na prośbę Jakuba, z dokładnymi pokrętłami docisku z filmu `zt231-docisk`; reszta bez zmian.
**Poprawka napisów:** 19.12.2026 Jakub: „Napis bardzo słabo wyszedł. Popraw i zwracaj na to uwagę” (ucięta „1” w „ZT231”). W tym filmie „ZT231” i „MEDIA OUT” są teraz całe i mniej zasłonięte przez drukarkę.
**YouTube:** opublikowany 20.12.2026: https://youtu.be/B1CS9Kv97tI, miniatura: `miniatura.jpg` (zbliżenie czujnika etykiet, wiązka obok taśmy).
