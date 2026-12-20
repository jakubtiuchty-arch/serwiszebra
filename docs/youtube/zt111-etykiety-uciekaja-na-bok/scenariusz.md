# Etykiety w Zebrze ZT111 uciekają na bok

**Zlecenie:** Jakub, 19.12.2026 – seria „jedna usterka = jeden film” o drukarkach ZT231 i ZT111.
**Dlaczego ta usterka:** pas etykiet schodzi z osi powoli, więc użytkownik widzi skutek (krzywe etykiety), a przyczyny są trzy: prowadnica, sposób odrywania i nierówny docisk głowicy.
**Format:** 47 s, 1920×1080, 60 kl./s, kompozycja `zt111-etykiety-uciekaja-na-bok` (`wideo/src/zt231/Bok.tsx`, ta sama choreografia dla ZT231 i ZT111, model wspólny `model.ts`).
**Lektor:** ElevenLabs „Piotr”, eleven_v4, 1,25×, −14 LUFS. Muzyka: ElevenLabs Music, 120 BPM, utwór „bok”, cięcia w `muzyka.json`, montaż `wideo/scripts/zt-dzwiek.py`. Efekty: `../zt-efekty/`, `../zt231-*/efekty/`, `../zt111-dioda/efekty/`, `../opaski-efekty/`.
**Render:** `wideo/scripts/zt231-render.sh`; podgląd: `wideo/scripts/zt-podglad.sh Bok <katalog>`, potem `zt231-arkusz.sh` i `zt231-kadry.sh`.
**Źródła:** ZT111 User Guide (Zebra): zakładanie etykiet i prowadnica, odrywanie etykiet, regulacja docisku głowicy.

## Pomysł na ruch (ten sam styl, własny motyw)

- cały kadr zjeżdża na boki: sceny zmieniają się poziomym przesuwem w tę stronę, w którą uciekają etykiety,
- każda etykieta wychodzi skokiem i za każdym razem jest bardziej w bok, a kadr jedzie za nią; „W BOK” na żółtym też odjeżdża,
- czerwona linia pomocnicza pokazuje, gdzie powinna iść krawędź; gdy pas do niej wraca, linia robi się zielona,
- żółty zalewa kadr, gdy etykiety uciekają, i znika, gdy docisk poprawiony; liczba na pokrętle zmienia się z 2 na 3,
- szarpnięcie w prawo szarpie całym kadrem, potem obudowa znika i widać cały pas zsunięty z toru,
- przy wydruku kontrolnym pas i kadr wahają się coraz mniej, aż wszystko staje na osi: „PROSTO” na zielonym.

## Sceny

| Czas | Lektor |
|---|---|
| 0:00 | Czy etykiety w twojej drukarce Zebra ZT111 uciekają na bok? |
| 0:04 | Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet. |
| 0:09 | Potem odrywanie. Ciągnij etykietę w dół i w lewo. Szarpnięcie w prawo przesuwa cały pas. |
| 0:15 | Dalej uciekają? Wyrównaj docisk głowicy dwoma żółtymi pokrętłami. |
| 0:19 | Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jeden. |
| 0:24 | Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance. |
| 0:28 | Po każdej zmianie wydrukuj kilka etykiet i sprawdź krawędź. |
| 0:31 | Etykiety idą prosto? Gotowe. |
| 0:34 | Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. |

## Fakty (ZT111 User Guide)

- prowadnica ma tylko dotykać krawędzi etykiet,
- etykietę odrywa się w dół i w lewo; szarpnięcie w prawo przesuwa pas,
- etykiety jadą w lewo → docisk na zewnętrznym pokrętle o jedną pozycję (pół działki) wyżej; jadą w prawo → na wewnętrznym, przy ściance,
- zewnętrzne pokrętło jest po stronie dźwigni, wewnętrzne przy ściance; skala 1–4,
- po każdej zmianie trzeba wydrukować kilka etykiet i sprawdzić krawędź.

W filmie odchylenie pasa i przekrzywienie głowicy oraz wałka są większe niż w rzeczywistości, żeby było je widać; linia pomocnicza to grafika, nie część drukarki.

## Tytuł

Etykiety uciekają na bok w Zebrze ZT111? Prowadnica i docisk głowicy

**YouTube:** opublikowany 20.12.2026: https://youtu.be/dpN-6Me3dKc, miniatura: `miniatura.jpg` (zbliżenie krzywo idących etykiet i prowadnika).
