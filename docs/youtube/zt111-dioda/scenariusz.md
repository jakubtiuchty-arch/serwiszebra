# Zebra ZT111 nie drukuje i świeci na czerwono

**Zlecenie:** Jakub, 19.12.2026 – „OK, a później renderuj wszystko, następnie https://www.serwis-zebry.pl/blog/serwis-drukarki-zebra-zt111-diagnostyka-naprawa”. Jedna usterka = jeden film.
**Dlaczego ta usterka:** ZT111 nie ma ekranu, więc czerwona dioda to pierwsza rzecz, którą widzi użytkownik, a powód podaje dopiero druga dioda.
**Format:** 60,5 s, 1920×1080, 60 kl./s, kompozycja `ZT111-Dioda` (`wideo/src/zt231/Dioda.tsx`, model wspólny `model.ts` w wersji `'ZT111'`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, montaż w `wideo/scripts/zt111-dioda-dzwiek.py`. Efekty: ElevenLabs (`efekty/`, `../zt231-*/efekty/`, `../opaski-efekty/`).
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `FILM=ZT111-Dioda ./scripts/zt231-arkusz.sh` i `./scripts/zt231-kadry.sh ZT111-Dioda`.
**Źródła:** [ZT111 User Guide](https://docs.zebra.com/us/en/printers/industrial/zt111-industrial-printer-user-guide.html) (Zebra): Indicator Lights, Performing a Manual Calibration, Loading the Media, Loading the Ribbon.

## Pomysł na ruch (ten sam styl, własny motyw)

- pięć diod wychodzi z panelu i staje nad drukarką jako wielkie krążki; kolor kadru zawsze wychodzi z tej diody, o której mowa,
- numery 1–5 pod diodami, dioda z przyczyną rośnie,
- etykiety i taśma wjeżdżają na swoje miejsce w jednym ujęciu, wiązka czujnika zmienia kolor z czerwonego na zielony,
- kalibracja w podzielonym kadrze: po lewej czujnik, po prawej przyciski z odliczaniem 2 sekund.

Nowe w modelu 3D: wersja ZT111 (bez ekranu, inny panel, zawiasy i korpus według zdjęć Zebry), krążki diod.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy twoja Zebra ZT111 nie drukuje i świeci na czerwono? |
| 0:04 | Ta drukarka nie ma ekranu. Rozmawia z tobą pięcioma diodami. |
| 0:08 | Czerwony STATUS znaczy tylko: stop. Powód pokazuje druga zapalona dioda. |
| 0:13 | Czwarta dioda świeci bez przerwy? Drukarka nie widzi etykiet. Załóż rolkę i wsuń etykiety w szczelinę czujnika, do samego końca. |
| 0:20 | Czwarta dioda miga? Drukarka nie widzi taśmy barwiącej. Przeciągnij ją pod głowicą, tuż przy ściance, i napnij. |
| 0:27 | Obok STATUSU świeci żółta PAUSE? Głowica jest otwarta. Opuść dźwignię, aż się zablokuje. |
| 0:33 | Etykiety i taśma są na miejscu, a czerwona dioda dalej świeci? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy. |
| 0:40 | Wsuń w czujnik sam podkład i naciśnij PAUSE. Potem wsuń etykietę i znowu PAUSE. Trzecie PAUSE włącza drukowanie. |
| 0:47 | Zielony STATUS? Możesz drukować. |
| 0:50 | Czerwona dioda wraca? Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- STATUS czerwony + SUPPLIES czerwona stale = brak etykiet; SUPPLIES miga na czerwono = brak taśmy barwiącej; STATUS czerwony + PAUSE żółta = otwarta głowica,
- sam czerwony STATUS = błąd gilotyny (opcja), migający czerwony STATUS = drukarka nie odczytuje rozdzielczości głowicy, STATUS + PAUSE + DATA na czerwono = nieoryginalna głowica,
- kalibracja ręczna: PAUSE + CANCEL przez 2 s, w czujniku sam podkład, zamknąć głowicę, PAUSE; etykieta z powrotem, zamknąć głowicę, PAUSE; jeszcze raz PAUSE, żeby drukować.

## Do poprawy w serwisie (poza filmem)

- wpis o ZT111 pisze „bezpłatna diagnostyka”, a zasada to „nic za darmo”,
- polska instrukcja ZT111 na stronie (`lib/polish-manuals.ts`) tłumaczy czerwony STATUS jako „otwarta głowica” i podaje inną kombinację przycisków.

## Tytuł

Zebra ZT111 świeci na czerwono i nie drukuje? Co znaczą diody

Opis: `opis-youtube.txt`. Napisy: `napisy-pl.srt`.

**Tagi:** zebra zt111, zebra zt111 czerwona dioda, zebra zt111 nie drukuje, zt111 status czerwony, zt111 supplies, zt111 kalibracja, zebra zt111 kalibracja etykiet, diody zebra zt111, drukarka etykiet świeci na czerwono, serwis drukarek zebra, naprawa zebra zt111

**YouTube:** nieopublikowany, miniatury jeszcze nie ma.
