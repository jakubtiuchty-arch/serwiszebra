# Zebra ZD621t: nie zapisuje ustawień

**Zlecenie:** seria „jedna usterka = jeden film” na ZD620d, ZD620t, ZD621d i ZD621t.
**Dlaczego ta usterka:** usterka niewidoczna z zewnątrz: diody i ekran pokazują gotowość, a wartości po wyłączeniu wracają do starych. Film pokazuje pamięć drukarki jako tablicę i cztery przyczyny po kolei.
**Format:** 1:01 s, 1920×1080, 60 kl./s, kompozycja `zd621t-nie-zapisuje-ustawien` (`wideo/src/zd62x/NieZapisujeUstawien.tsx`, eksport `Zd621tNieZapisujeUstawien`, zestaw `Zestaw.tsx`, model `model.ts` + `skorupa.ts` + `panele.ts`, wersja `'ZD621t'`).
**Lektor:** `lektor.mp3`. Muzyka: `muzyka.mp3`, cięcia w `muzyka.json`. Napisy tylko jako `napisy-pl.srt`.
**Render:** `wideo/scripts/zt-final.sh <katalog> <gotowe> zd62x/NieZapisujeUstawien`; lista filmów serii: `ZT_KAT=zd62x node scripts/zt-seria.mjs` (pisze `src/zd62x/Seria.ts`).
**Źródła:** ZD620 User Guide i ZD621 User Guide (Zebra): instrukcja ZD620/ZD621: „Issue: Settings are Lost or Ignored”, polecenie ^JUS, raport konfiguracji (wysuw i anulowanie przez 2 s), ustawienia fabryczne (pauza i wysuw przy włączaniu, aż świeci sama dioda STATUS), wysyłanie pliku w Zebra Setup Utilities; okno sterownika ZDesigner; strona serwis-zebry.pl/sterowniki.

## Pomysł na ruch

- pamięć drukarki to tablica z trzema suwakami na sprężynach: bez zapisu sprężyny ściągają je po wyłączeniu do starych wartości
- polecenie zapisu zatrzaskuje zielone zapadki, na końcu sprężyny szarpią, a zapadki trzymają
- dwie etykiety z ustawieniami porównane wiersz po wierszu, znaki równości i nierówności
- zielone zalanie zaraz po włączeniu, gdy suwaki zostały na miejscu

## Sceny

| Czas | Lektor | Obraz |
|---|---|---|
| 0:00 | Czy twoja Zebra ZD621t gubi ustawienia po wyłączeniu? | nazwa modelu, z drukarki wyjeżdża tablica pamięci, suwaki ustawione; wyłączenie: czerwone zalanie i suwaki wracają do starych wartości |
| 0:05 | Najpierw zobacz, co drukarka ma w pamięci. Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. | suwaki ustawione drugi raz, przycisk wysuwu i anulowania przez 2 s |
| 0:11 | Wyjdzie etykieta z ustawieniami. Wyłącz drukarkę, włącz ją i wydrukuj drugą. Porównaj obie. | pierwsza etykieta z ustawieniami, wyłączenie i włączenie, druga etykieta, obie obok siebie |
| 0:17,5 | Różnią się? Program zmienił ustawienia, ale ich nie zapisał. Na końcu musi wysłać polecenie zapisu: ^JUS. | żółte zalanie, wiersze się różnią; karta programu bez polecenia zapisu i z nim, zapadki zatrzaskują się |
| 0:24 | Są takie same, a wydruk jest inny? To sterownik nadpisuje zaczernienie i prędkość. Zmień je właśnie tam. | etykiety takie same, wydruk inny; okno sterownika, wartości sterownika jako niebieskie płytki na suwakach, zmiana w sterowniku |
| 0:30,5 | Znikają dalej? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski pauzy i wysuwu i włącz ją. | żółte zalanie, ustawienia znowu znikają; znaczniki fabryczne, wyłączenie, pauza i wysuw przytrzymane przy włączaniu do samej diody STATUS |
| 0:37,5 | Możesz też wgrać oprogramowanie drukarki jeszcze raz. Program znajdziesz na naszej stronie, w zakładce Sterowniki. | suwaki przy znacznikach, wysłanie pliku oprogramowania z Zebra Setup Utilities, strona ze sterownikami i zakładka Firmware |
| 0:43,5 | Ustaw wszystko od nowa, wyłącz drukarkę i włącz ją. Ustawienia zostały? Gotowe. | ustawienia od nowa z zapisem, wyłączenie i włączenie, zielone zalanie, GOTOWE |
| 0:49 | Znikają dalej? Uszkodzona może być płyta główna. Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie. | czerwone zalanie, suwaki spadają, schemat pękniętej płyty głównej, plansza serwisu |

## Fakty

- raport konfiguracji: wysuw i anulowanie przez 2 sekundy
- ustawienia fabryczne: pauza i wysuw przytrzymane przy włączaniu, aż świeci sama dioda STATUS
- zapis w pamięci: polecenie ^JUS na końcu
- sterownik wysyła własną prędkość i zaczernienie
- wartości na tablicy i etykietach są przykładowe
