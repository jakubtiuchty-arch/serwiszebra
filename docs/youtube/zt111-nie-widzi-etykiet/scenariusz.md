# Zebra ZT111 nie widzi etykiet

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” (ZT231 i ZT111).
**Dlaczego ta usterka:** rolka jest w środku, a drukarka twierdzi, że etykiet nie ma. ZT111 nie ma ekranu, więc jedyną wskazówką są dwie czerwone diody: STATUS i SUPPLIES.
**Format:** 55,5 s, 1920×1080, 60 kl./s, kompozycja `zt111-nie-widzi-etykiet` (`wideo/src/zt231/EtykietyOut.tsx`, model wspólny `model.ts` w wersji `'ZT111'`, zestaw ruchów `Zestaw.tsx`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, utwór `zt231-media-out`, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: ElevenLabs (`../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`).
**Render:** kompozycja z `wideo/src/zt231/Seria.ts`; podgląd: `./scripts/zt-podglad.sh EtykietyOut <katalog>`, potem `SERWIS=<paczka> node scripts/zt-kadry.mjs zt111-nie-widzi-etykiet <wynik.jpg> <klatki>`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra) oraz ustalenia z briefu serii.

## Pomysł na ruch (ten sam styl, własny motyw)

- motyw: „oko drukarki”. Okrągłe pole z wiązką czujnika pokazuje, co drukarka naprawdę widzi; wszystko poza nim to wiedza widza, nie drukarki,
- czerwień wchodzi z dwóch miejsc naraz: z diody STATUS i z diody SUPPLIES,
- oko zaciska się na czujniku, a rolka gaśnie w ciemności,
- potem schodzi do rogu kadru i na żywo reaguje na to, co dzieje się z taśmą etykiet: czerwona wiązka, zielona obręcz, kurz,
- przy kalibracji role się odwracają: czujnik zajmuje cały kadr, a w oku widać przycisk PAUSE i licznik naciśnięć.

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZT111 nie widzi etykiet, chociaż rolka jest w środku? | makro czujnika, etykiety schodzą z wiązki, odjazd do drukarki, dwa czerwone koła z diod, BRAK ETYKIET, w okrągłym wycinku „rolka jest” |
| 0:04 | Poznasz to po dwóch czerwonych diodach. STATUS i SUPPLIES świecą bez przerwy. | panel w ciemności, obręcze wokół dwóch diod, podpisy, czerwone linie biegną w dół i schodzą się w jedną |
| 0:09 | Drukarka nie widzi rolki. Widzi tylko to, co przechodzi przez ten czujnik. | kadr otwiera się od linii, oko zaciska się na czujniku, rolka gaśnie, „czujnik etykiet” |
| 0:13 | Otwórz pokrywę, podnieś głowicę i wsuń etykiety w szczelinę czujnika, do samego końca. | oko w rogu pokazuje wiązkę, obok pokrywa, głowica i taśma etykiet wsuwana w szczelinę; obręcz zielenieje |
| 0:19 | Potem dosuń prowadnicę. Ma tylko dotykać krawędzi etykiet. | widok z góry, prowadnica dojeżdża, zielona linia styku „tylko dotyka” |
| 0:23 | W czujniku zbiera się kurz. Wydmuchaj go sprężonym powietrzem. | oko rośnie na cały kadr: kurz, sprężone powietrze, etykieta wraca w wiązkę |
| 0:27 | Diody dalej świecą? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. | czerwień z dwóch diod, ramki wokół PAUSE i CANCEL wypełniają się przez 2 s |
| 0:33 | Wsuń w czujnik sam podkład, zamknij głowicę i naciśnij PAUSE. Potem to samo z etykietą. Trzecie naciśnięcie włącza drukowanie. | podkład, głowica, etykieta na całym kadrze; w oku przycisk PAUSE i licznik 1–2–3 |
| 0:41 | Został zielony STATUS? Gotowe. | druk, zieleń z diody STATUS, GOTOWE |
| 0:43 | Diody wracają? Czujnik może być uszkodzony. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | dwa czerwone koła, „czujnik do sprawdzenia”, plansza serwisu |

## Fakty

- brak etykiet w ZT111: STATUS i SUPPLIES świecą na czerwono bez przerwy; gotowa drukarka: zielony STATUS,
- po otwarciu pokrywy głowica może być gorąca (podpis w scenie 4),
- kalibracja ręczna: PAUSE + CANCEL przez 2 s; w czujniku sam podkład, głowica zamknięta, PAUSE; etykieta, głowica zamknięta, PAUSE; trzecie PAUSE włącza drukowanie,
- prowadnica ma dotykać krawędzi etykiet, a nie ich ściskać,
- czujnik czyści się sprężonym powietrzem.

## Tytuł i tagi

`tytul.txt`. Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**YouTube:** opublikowany 20.12.2026: https://youtu.be/BTDPhR_qLZw, miniatura: `miniatura.jpg` (zbliżenie czujnika, wiązka obok etykiet).
