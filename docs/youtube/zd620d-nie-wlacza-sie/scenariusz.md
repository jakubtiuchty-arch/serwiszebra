# Zebra ZD620d: nie włącza się

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** drukarka bez jednej świecącej diody zatrzymuje pracę całego stanowiska, a przyczyną jest często niedociśnięta wtyczka, listwa albo cudzy zasilacz.
**Format:** 54 s, 1920×1080, 60 kl./s, kompozycja `zd620d-nie-wlacza-sie` (`wideo/src/zd62x/NieWlaczaSie.tsx`, eksport `Zd620dNieWlaczaSie`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD620d'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/NieWlaczaSie`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcje ZD620 i ZD621: podłączenie zasilacza i jego zielona dioda, włączanie przyciskiem zasilania, podstawa z akumulatorem.

## Pomysł na ruch

- droga prądu: jasna linia płynie kablem od gniazdka przez zasilacz do drukarki i diod; gdzie się urywa, tam film sprawdza ten element
- przycisk zasilania wciśnięty dwa razy bez skutku, kadr gaśnie razem z panelem: NIE WŁĄCZA SIĘ
- podzielony kadr: obie wtyczki wchodzą do końca naraz
- wtyczka wychodzi z listwy i trafia prosto do ściany, potem do drugiego gniazdka
- zielone zalanie z pierwszej diody i GOTOWE

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD620d nie włącza się i nie świeci żadna dioda? | nazwa modelu, przycisk zasilania wciśnięty dwa razy bez skutku; kadr ciemnieje, NIE WŁĄCZA SIĘ, z bliska pięć ciemnych diod |
| 0:05,5 | Zacznij od zasilacza. Ma dwa kable: jeden idzie do gniazdka, drugi do drukarki. Wciśnij oba do końca. | jeden lot dookoła drukarki na tył: zasilacz, kabel do gniazdka i kabel do drukarki; podzielony kadr, obie wtyczki do końca |
| 0:12,5 | Na zasilaczu świeci zielona dioda? Prąd do niego dochodzi. | linia prądu dochodzi do zasilacza i zapala się na nim zielona dioda |
| 0:16 | Nie świeci? Omiń listwę i przedłużacz. Podłącz zasilacz prosto do ściany, najlepiej do innego gniazdka. | dioda zasilacza gaśnie; listwa ze znakiem zakazu, wtyczka przechodzi prosto do ściany, potem do innego gniazdka |
| 0:22,5 | Użyj zasilacza, który był z drukarką. Inny może być za słaby. | oryginalny zasilacz z linią aż do drukarki, obok mniejszy: za słaby, linia staje na początku kabla |
| 0:26,5 | Teraz naciśnij przycisk zasilania i trzymaj, aż zaświecą się diody. | panel z bliska: przycisk zasilania przytrzymany, linia biegnie do diod i zapala je jedną po drugiej |
| 0:31 | Masz podstawę z akumulatorem? Podłącz do niej zasilacz. Na pustym akumulatorze drukarka nie ruszy. | drukarka na podstawie z akumulatorem: zasilacz podłączony do podstawy; na pustym akumulatorze przycisk nic nie daje |
| 0:37 | Pierwsza dioda świeci na zielono? Gotowe. | pierwsza dioda świeci na zielono, zielone zalanie, GOTOWE |
| 0:40 | Dalej nic? Uszkodzony może być zasilacz albo płyta główna. Nie otwieraj ich sam. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, diody ciemne; zasilacz i płyta główna ze znakami zakazu otwierania, plansza serwisu |

## Fakty

- zasilacz ma dwa kable: jeden do gniazdka, drugi do drukarki; zielona dioda na nim oznacza prąd w gniazdku
- drukarkę włącza się, trzymając przycisk zasilania, aż zaświecą się diody
- gotowa drukarka ma pierwszą diodę (STATUS) na zielono
- w podstawie z akumulatorem zasilacz podłącza się do podstawy; na pustym akumulatorze drukarka się nie włączy
- listwa, gniazdka i mniejszy zasilacz to rekwizyty, nie konkretne modele
