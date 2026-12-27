#!/usr/bin/env python3
"""Scenariusze serii „jedna usterka = jeden film” o drukarkach Zebra ZT231 i ZT111 (zlecenie Jakuba, 19.12.2026).

Źródło faktów: ZT231 User Guide i ZT111 User Guide (docs.zebra.com) oraz wpisy na blogu serwis-zebry.pl.
Każda scena to tekst na ekran i do napisów; gdy lektor ma powiedzieć to inaczej, scena jest parą (tekst, mowa).
Wymowę nazw załatwia docs/youtube/wymowa.json (wideo/scripts/tekst-lektora.py).
Zasada Jakuba (20.12.2026: „Czytanie angielskich nazw (…) Musi mówić bardzo dokładnie”): lektor czyta po angielsku tylko
komunikaty z ekranu drukarki, w mowie ujęte w {klamry}: idą w oryginalnej pisowni, po dwukropku, bez przyspieszenia
(lektor-nazwy.py). Przyciski, menu i diody lektor mówi po polsku, a na ekranie i w SRT zostają nazwy jak na drukarce.

Użycie: zt-usterki-sceny.py [slug …]  – zapisuje docs/youtube/<slug>/sceny.json (tylko gdy jeszcze nie ma czasów)
        zt-usterki-sceny.py --lektor <slug>  – wypisuje tekst dla ElevenLabs
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

WIDEO = Path(__file__).resolve().parent.parent
YT = WIDEO.parent / 'docs/youtube'
KON = 'Zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.'

FILMY: dict[str, list] = {
    # ═════ ZT231 ═════
    'zt231-ribbon-out': [
        ('Czy twoja Zebra ZT231 pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku?', 'Czy twoja Zebra ZT231 pokazuje komunikat: {Ribbon Out}, chociaż taśma barwiąca jest w środku?'),
        'Ten komunikat znaczy: brak taśmy. Czujnik po prostu jej nie widzi.',
        'Otwórz głowicę. Rolkę i pustą gilzę wsuń na trzpienie aż do samej ścianki.',
        'Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik.',
        'Nawiń taśmę na gilzę, zrób kilka obrotów i opuść dźwignię, aż się zablokuje.',
        ('Komunikat zostaje? Skalibruj drukarkę: Menu, Print, Sensors, Manual Calibration. Dalej prowadzi cię ekran.', 'Komunikat zostaje? Skalibruj drukarkę: menu, druk, czujniki, ręczna kalibracja. Dalej prowadzi cię ekran.'),
        ('Masz etykiety termiczne i drukujesz bez taśmy? Zmień Print Type na Direct Thermal.', 'Masz etykiety termiczne i drukujesz bez taśmy? Zmień rodzaj druku na termiczny.'),
        ('A komunikat „Ribbon In”? To odwrotna sytuacja: tryb bez taśmy, a taśma jest założona. Wyjmij ją.', 'A komunikat: {Ribbon In}? To odwrotna sytuacja: tryb bez taśmy, a taśma jest założona. Wyjmij ją.'),
        ('STATUS świeci na zielono? Możesz drukować.', 'Status świeci na zielono? Możesz drukować.'),
        f'Komunikat dalej wraca? {KON}',
    ],
    'zt231-head-open': [
        ('Czy twoja Zebra ZT231 pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta?', 'Czy twoja Zebra ZT231 pokazuje komunikat: {Head Open}, chociaż głowica jest zamknięta?'),
        'Ten komunikat znaczy: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.',
        'Otwórz pokrywę i podnieś głowicę dźwignią. Uważaj, może być gorąca.',
        'Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę.',
        'Teraz opuść dźwignię mocno, do samego końca. Ma się zablokować.',
        'Komunikat zniknął? Naciśnij PAUSE i drukuj dalej.',
        'Komunikat nie znika? Obejrzyj zaczep na dźwigni. To on wchodzi w czujnik i mówi drukarce: zamknięte.',
        f'Zaczep jest pęknięty albo czujnik nie działa? To naprawa w serwisie. {KON}',
    ],
    'zt231-nie-wlacza-sie': [
        'Czy twoja Zebra ZT231 nie włącza się, a ekran jest czarny?',
        'Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona.',
        'Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko.',
        'Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę.',
        'Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany.',
        'Włącz drukarkę. Zapalają się diody, a po chwili ekran? Gotowe.',
        'Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna.',
        f'Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. {KON}',
    ],
    'zt231-nie-podaje-etykiet': [
        ('Czy twoja Zebra ZT231 nie podaje etykiet albo pokazuje komunikat „Paper Jam”?', 'Czy twoja Zebra ZT231 nie podaje etykiet albo pokazuje komunikat: {Paper Jam}?'),
        ('Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę.', 'Naciśnij przycisk wysuwu. Drukarka powinna wysunąć jedną pustą etykietę.'),
        'Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę.',
        'Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca.',
        'Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów.',
        'Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką.',
        ('Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij FEED.', 'Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij przycisk wysuwu.'),
        'Etykieta wychodzi równo? Gotowe.',
        f'Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. {KON}',
    ],
    'zt231-head-over-temp': [
        'Czy twoja Zebra ZT231 stanęła w połowie pracy i świeci na żółto?',
        ('Na ekranie jest komunikat „Head Over Temp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę.', 'Na ekranie jest komunikat: {Head Over Temp}. Głowica jest za gorąca, więc drukarka zrobiła przerwę.'),
        'Poczekaj i nie dotykaj głowicy, bo może poparzyć. Kiedy ostygnie, drukarka sama ruszy dalej.',
        'Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce z każdej strony i nic pod nią nie wkładaj.',
        'W pomieszczeniu może być najwyżej czterdzieści stopni.',
        ('Potem zwolnij drukowanie. Wejdź w Menu, Print, Print Quality, Print Speed i wybierz mniejszą liczbę.', 'Potem zwolnij drukowanie. Wejdź w menu, druk, jakość druku, prędkość druku i wybierz mniejszą liczbę.'),
        ('Sprawdź też Darkness, czyli temperaturę druku. Ustaw najniższą, przy której druk jest wyraźny.', 'Sprawdź też zaczernienie, czyli temperaturę druku. Ustaw najniższą, przy której druk jest wyraźny.'),
        ('STATUS znowu jest zielony? Drukuj dalej.', 'Status znowu jest zielony? Drukuj dalej.'),
        f'Komunikat wraca, chociaż głowica jest chłodna? {KON}',
    ],
    'zt231-nie-rozpoznaje-glowicy': [
        ('Czy twoja Zebra ZT231 pokazuje komunikat „Head Identification Failed”?', 'Czy twoja Zebra ZT231 pokazuje komunikat: {Head Identification Failed}?'),
        'Drukarka nie rozpoznaje głowicy. Uważa, że to nie jest część Zebry.',
        'Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz.',
        'Komunikat wraca? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Potrzebna jest oryginalna głowica Zebry.',
        'Są dwie wersje: 203 i 300 dpi. Weź taką samą, jaka była.',
        ('Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: „Head Under Temp” albo „Head Thermistor Fault”.', 'Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: {Head Under Temp}, albo: {Head Thermistor Fault}.'),
        ('Nie ma komunikatu, ale STATUS miga na czerwono? Drukarka nie może odczytać, jaka to głowica.',
         'Nie ma komunikatu, ale status miga na czerwono? Drukarka nie może odczytać, jaka to głowica.'),
        f'Głowicę i kabel wymienisz w serwisie. {KON}',
    ],
    'zt231-cutter-error': [
        ('Czy twoja Zebra ZT231 z gilotyną pokazuje komunikat „Cutter Error”?', 'Czy twoja Zebra ZT231 z gilotyną pokazuje komunikat: {Cutter Error}?'),
        'Ostrze zatrzymało się na drodze etykiet. Drukarka czeka, aż je odblokujesz.',
        'Najpierw wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami.',
        'Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i wysuń osłonę do góry.',
        'Patyczkiem z alkoholem izopropylowym zetrzyj klej z obu ostrzy. Poczekaj, aż wyschną.',
        'Nałóż na ostrza cienką warstwę oleju silikonowego. Nadmiar zetrzyj.',
        'Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce.',
        'Komunikat zniknął? Gotowe. Czyść gilotynę co dwie, trzy rolki etykiet.',
        f'Błąd wraca? Gilotyna wymaga naprawy. {KON}',
    ],
    'zt231-kody-sie-nie-skanuja': [
        'Czy skaner nie czyta kodów z twojej drukarki Zebra ZT231?',
        'Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny.',
        'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
        ('Wejdź w Menu, Print, Print Quality, Darkness. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę.', 'Wejdź w menu, druk, jakość druku, zaczernienie. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę.'),
        'Zostaw najniższą liczbę, przy której kreski są czarne i równe.',
        ('Dalej nieostro? Zwolnij drukowanie. Print Speed jest w tym samym menu.', 'Dalej nieostro? Zwolnij drukowanie. Prędkość druku jest w tym samym menu.'),
        'Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
        'Skaner pika? Gotowe.',
        f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
    ],
    'zt231-biale-linie': [
        'Czy twoja Zebra ZT231 zostawia na etykietach białe linie?',
        'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
        'Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety.',
        'Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę.',
        'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca.',
        'Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje.',
        'Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet.',
        'Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy.',
        f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
    ],
    'zt231-etykiety-uciekaja-na-bok': [
        'Czy etykiety w twojej drukarce Zebra ZT231 uciekają na bok?',
        'Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet.',
        'Potem odrywanie. Ciągnij etykietę w dół i w lewo. Szarpnięcie w prawo przesuwa cały pas.',
        'Dalej uciekają? Wyrównaj docisk głowicy dwoma żółtymi pokrętłami.',
        'Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jeden.',
        'Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance.',
        'Po każdej zmianie wydrukuj kilka etykiet i sprawdź krawędź.',
        'Etykiety idą prosto? Gotowe.',
        f'Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. {KON}',
    ],
    'zt231-drukuje-co-druga-etykiete': [
        'Czy twoja Zebra ZT231 pomija co drugą etykietę albo drukuje na przerwie?',
        'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
        ('Wejdź w Menu, Print, Sensors. Label Type ma pasować do etykiet. Te z przerwami to Gap/Notch.', 'Wejdź w menu, druk, czujniki. Rodzaj etykiet ma pasować do tych, które masz. Te z przerwami to: {Gap Notch}.'),
        ('Teraz wybierz Manual Calibration i Start Calibration. Ekran poprowadzi cię krok po kroku.', 'Teraz wybierz ręczną kalibrację i start. Ekran poprowadzi cię krok po kroku.'),
        'Najważniejsza chwila: w czujniku leży sam podkład, bez etykiety. Drukarka mierzy przerwę.',
        'Potem wraca etykieta. Od teraz drukarka widzi różnicę i wie, gdzie zacząć.',
        'Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga.',
        'Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów.',
        'Każda etykieta trafia w swoje miejsce? Gotowe.',
        f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
    ],
    'zt231-brak-sieci': [
        'Czy twoja Zebra ZT231 nie ma sieci, a zamiast adresu pokazuje same zera?',
        ('Adres sprawdzisz na ekranie, w zakładce Printer Info. Same zera znaczą: drukarka nie dostała adresu.', 'Adres sprawdzisz na ekranie, w zakładce z informacjami o drukarce. Same zera znaczą: drukarka nie dostała adresu.'),
        ('Spójrz na diodę NETWORK. Nie świeci? Drukarka nie czuje kabla.', 'Spójrz na diodę sieci. Nie świeci? Drukarka nie czuje kabla.'),
        'Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu.',
        ('NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Wybierz Connection, Networks, Reset Network.', 'Dioda sieci świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Wybierz połączenie, sieci i reset sieci.'),
        ('Potrzebujesz stałego adresu? Ustaw Wired IP Protocol na Permanent, wpisz adres i znowu zrób Reset Network.', 'Potrzebujesz stałego adresu? Ustaw protokół sieci na stały, wpisz adres i znowu zrób reset sieci.'),
        'Nie możesz nic zmienić? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło.',
        ('NETWORK świeci na zielono i jest adres? Gotowe.', 'Dioda sieci świeci na zielono i jest adres? Gotowe.'),
        f'Dalej same zera? Karta sieciowa może być uszkodzona. {KON}',
    ],
    'zt231-wifi': [
        'Czy twoja Zebra ZT231 nie łączy się z Wi-Fi?',
        ('Popatrz na diodę NETWORK. Pokazuje, na którym etapie drukarka utknęła.', 'Popatrz na diodę sieci. Pokazuje, na którym etapie drukarka utknęła.'),
        ('Miga na czerwono? Szuka sieci. Sprawdź nazwę sieci (ESSID). Musi się zgadzać co do litery.', 'Miga na czerwono? Szuka sieci. Sprawdź nazwę sieci. Musi się zgadzać co do litery.'),
        'Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń.',
        'Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę.',
        ('Po każdej zmianie wybierz Connection, Networks, Reset Network. Bez tego nic się nie zmieni.', 'Po każdej zmianie wybierz połączenie, sieci i reset sieci. Bez tego nic się nie zmieni.'),
        'Ustawienia są zablokowane? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło.',
        'Dioda świeci na zielono i już nie miga? Gotowe.',
        f'Świeci na czerwono bez przerwy? Moduł Wi-Fi może być uszkodzony. {KON}',
    ],
    'zt231r-rfid-void': [
        ('Czy twoja Zebra ZT231R drukuje napis „VOID” na każdej etykiecie?', 'Czy twoja Zebra ZT231R drukuje napis: {Void}, na każdej etykiecie?'),
        'To znaczy, że drukarka nie zapisała chipa w etykiecie i oznacza ją jako nieudaną.',
        ('Najpierw etykiety. W każdej musi być chip RFID w standardzie Gen 2.', 'Najpierw etykiety. W każdej musi być chip RFID w standardzie drugiej generacji.'),
        ('Potem kalibracja etykiet: Menu, Print, Sensors, Manual Calibration.', 'Potem kalibracja etykiet: menu, druk, czujniki, ręczna kalibracja.'),
        ('Teraz kalibracja RFID. Naciśnij FEED, niech wysunie się jedna etykieta. Nie odrywaj jej.', 'Teraz kalibracja RFID. Naciśnij przycisk wysuwu, niech wysunie się jedna etykieta. Nie odrywaj jej.'),
        ('Wejdź w menu RFID i wybierz RFID Calibrate. Drukarka sama znajdzie miejsce, w którym chip leży nad anteną.', 'Wejdź w menu RFID i wybierz kalibrację. Drukarka sama znajdzie miejsce, w którym chip leży nad anteną.'),
        ('Sprawdź wynik w RFID Test. Odczyt OK i zapis OK? Gotowe.', 'Sprawdź wynik w teście RFID. Odczyt okej i zapis okej? Gotowe.'),
        'Napis dalej jest? Zamknij pokrywę i odsuń od drukarki inne czytniki RFID.',
        f'Nie pomogło? Moduł RFID wymaga naprawy. {KON}',
    ],
    # ═════ ZT111 ═════
    'zt111-nie-wlacza-sie': [
        'Czy twoja Zebra ZT111 nie włącza się i nie świeci żadna dioda?',
        'Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona.',
        'Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko.',
        'Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę.',
        'Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany.',
        ('Włącz drukarkę. Diody świecą na żółto, a po dwóch sekundach zostaje zielony STATUS? Gotowe.',
         'Włącz drukarkę. Diody świecą na żółto, a po dwóch sekundach zostaje zielony status? Gotowe.'),
        'Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna.',
        f'Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. {KON}',
    ],
    'zt111-puste-etykiety': [
        'Czy twoja Zebra ZT111 wysuwa etykiety, ale wszystkie są puste?',
        ('Zrób test bez komputera. Wyłącz drukarkę, przytrzymaj CANCEL i włącz ją. Puść, kiedy zgaśnie pierwsza dioda.', 'Zrób test bez komputera. Wyłącz drukarkę, przytrzymaj przycisk anulowania i włącz ją. Puść, kiedy zgaśnie pierwsza dioda.'),
        'Wyszła etykieta pełna tekstu? Drukarka jest sprawna. Szukaj błędu w komputerze, w sterowniku albo w projekcie etykiety.',
        'Test też jest pusty? Sprawdź, czy etykiety potrzebują taśmy barwiącej. Zadrap jedną paznokciem.',
        'Została ciemna kreska? To etykieta termiczna, drukuje bez taśmy.',
        'Nie ma kreski? Załóż taśmę. Barwiąca strona musi dotykać etykiety.',
        'Przeciągnij ją pod głowicą, nawiń na gilzę i opuść dźwignię, aż się zablokuje.',
        'Tekst jest na etykiecie? Gotowe.',
        f'Dalej pusto? Głowica albo jej kabel mogą być uszkodzone. {KON}',
    ],
    'zt111-nie-widzi-etykiet': [
        'Czy twoja Zebra ZT111 nie widzi etykiet, chociaż rolka jest w środku?',
        ('Poznasz to po dwóch czerwonych diodach. STATUS i SUPPLIES świecą bez przerwy.', 'Poznasz to po dwóch czerwonych diodach. Pierwsza i czwarta świecą bez przerwy.'),
        'Drukarka nie widzi rolki. Widzi tylko to, co przechodzi przez ten czujnik.',
        'Otwórz pokrywę, podnieś głowicę i wsuń etykiety w szczelinę czujnika, do samego końca.',
        'Potem dosuń prowadnicę. Ma tylko dotykać krawędzi etykiet.',
        'W czujniku zbiera się kurz. Wydmuchaj go sprężonym powietrzem.',
        ('Diody dalej świecą? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy.', 'Diody dalej świecą? Skalibruj drukarkę. Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy.'),
        'Wsuń w czujnik sam podkład, zamknij głowicę i naciśnij PAUSE. Potem to samo z etykietą. Trzecie naciśnięcie włącza drukowanie.',
        'Został zielony STATUS? Gotowe.',
        f'Diody wracają? Czujnik może być uszkodzony. {KON}',
    ],
    'zt111-nie-widzi-tasmy': [
        'Czy w twojej drukarce Zebra ZT111 miga czerwona dioda, chociaż taśma barwiąca jest w środku?',
        ('Miga czwarta dioda, SUPPLIES. To znaczy: brak taśmy. Czujnik po prostu jej nie widzi.', 'Miga czwarta dioda. To znaczy: brak taśmy. Czujnik po prostu jej nie widzi.'),
        'Otwórz głowicę. Rolkę i pustą gilzę wsuń na trzpienie aż do samej ścianki.',
        'Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik.',
        'Nawiń taśmę na gilzę, zrób kilka obrotów i opuść dźwignię, aż się zablokuje.',
        ('Dioda dalej miga? Skalibruj drukarkę. Przytrzymaj PAUSE i CANCEL przez dwie sekundy.', 'Dioda dalej miga? Skalibruj drukarkę. Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy.'),
        'Najpierw sam podkład i taśma odsunięta na bok. Potem etykieta i taśma na miejscu. Za każdym razem zamknij głowicę i naciśnij PAUSE.',
        ('SUPPLIES miga na żółto? Drukarka ma ustawiony druk bez taśmy, a taśma jest założona. Wyjmij ją.', 'Miga na żółto? Drukarka ma ustawiony druk bez taśmy, a taśma jest założona. Wyjmij ją.'),
        'Został zielony STATUS? Gotowe.',
        f'Dioda dalej miga? Czujnik taśmy może być uszkodzony. {KON}',
    ],
    'zt111-glowica-otwarta': [
        'Czy twoja Zebra ZT111 świeci naraz na czerwono i na żółto?',
        ('Czerwony STATUS i żółta PAUSE znaczą: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.',
         'Czerwony status i żółta pauza znaczą: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.'),
        'Otwórz pokrywę i podnieś głowicę dźwignią. Uważaj, może być gorąca.',
        'Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę.',
        'Teraz opuść dźwignię mocno, do samego końca. Ma się zablokować.',
        ('STATUS jest zielony? Naciśnij PAUSE i drukuj dalej.', 'Status jest zielony? Naciśnij pauzę i drukuj dalej.'),
        'Diody dalej świecą? Obejrzyj zaczep na dźwigni. To on wchodzi w czujnik i mówi drukarce: zamknięte.',
        f'Zaczep jest pęknięty albo czujnik nie działa? To naprawa w serwisie. {KON}',
    ],
    'zt111-zolta-dioda': [
        'Czy twoja Zebra ZT111 stanęła w połowie pracy i świeci na żółto?',
        ('Sam żółty STATUS znaczy: głowica jest za gorąca. Drukarka zrobiła sobie przerwę.', 'Sam żółty status znaczy: głowica jest za gorąca. Drukarka zrobiła sobie przerwę.'),
        'Poczekaj i nie dotykaj głowicy, bo może poparzyć. Kiedy ostygnie, drukarka sama ruszy dalej.',
        'Dioda wraca? Daj drukarce powietrze. Zostaw wolne miejsce z każdej strony i nic pod nią nie wkładaj.',
        'W pomieszczeniu może być najwyżej czterdzieści stopni.',
        'Potem zwolnij drukowanie. Prędkość i temperaturę druku zmienisz na komputerze, w ustawieniach sterownika.',
        ('STATUS znowu jest zielony? Drukuj dalej.', 'Status znowu jest zielony? Drukuj dalej.'),
        ('A jeśli żółty STATUS miga? Głowica jest za zimna albo przegrzewa się elektronika. Uważaj, głowica i tak może być gorąca.',
         'A jeśli żółty status miga? Głowica jest za zimna albo przegrzewa się elektronika. Uważaj, głowica i tak może być gorąca.'),
        f'Żółta dioda wraca? {KON}',
    ],
    'zt111-nie-rozpoznaje-glowicy': [
        ('Czy w twojej drukarce Zebra ZT111 STATUS miga na czerwono?', 'Czy w twojej drukarce Zebra ZT111 status miga na czerwono?'),
        'Drukarka nie może odczytać, jaka głowica jest w środku.',
        'Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz.',
        ('A może świecą na czerwono trzy diody: STATUS, PAUSE i DATA? Wtedy głowica nie jest oryginalna.', 'A może świecą na czerwono trzy diody: status, pauza i dane? Wtedy głowica nie jest oryginalna.'),
        'Potrzebna jest głowica Zebry, w wersji 203 albo 300 dpi. Weź taką samą, jaka była.',
        'Głowica jest oryginalna? Winny bywa jej kabel: luźny albo uszkodzony.',
        f'Głowicę i kabel wymienisz w serwisie. {KON}',
    ],
    'zt111-gilotyna': [
        'Czy twoja Zebra ZT111 z gilotyną świeci na czerwono i nie tnie etykiet?',
        ('Świeci tylko jedna dioda: czerwony STATUS. Ostrze zatrzymało się na drodze etykiet.', 'Świeci tylko jedna dioda: czerwony status. Ostrze zatrzymało się na drodze etykiet.'),
        'Najpierw wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami.',
        'Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i wysuń osłonę do góry.',
        'Patyczkiem z alkoholem izopropylowym zetrzyj klej z obu ostrzy. Poczekaj, aż wyschną.',
        'Nałóż na ostrza cienką warstwę oleju silikonowego. Nadmiar zetrzyj.',
        'Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce.',
        ('STATUS jest zielony? Gotowe. Czyść gilotynę co dwie, trzy rolki etykiet.', 'Status jest zielony? Gotowe. Czyść gilotynę co dwie, trzy rolki etykiet.'),
        f'Czerwona dioda wraca? Gilotyna wymaga naprawy. {KON}',
    ],
    'zt111-blado-z-jednej-strony': [
        'Czy twoja Zebra ZT111 drukuje blado z jednej strony etykiety?',
        'To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej.',
        'Otwórz pokrywę. Docisk ustawiasz dwoma żółtymi pokrętłami. Wewnętrzne jest przy ściance, a zewnętrzne przy dźwigni.',
        'Zacznij od szerokości etykiet. Dziewięć centymetrów i więcej? Ustaw oba na dwa.',
        'Im węższe etykiety, tym wyżej wewnętrzne, a niżej zewnętrzne. Przy pięciu centymetrach ustaw trzy i jeden.',
        'Teraz wydrukuj etykietę. Blado po lewej? Przekręć wewnętrzne o jedną pozycję wyżej. Blado po prawej? Zewnętrzne.',
        'Nie dokręcaj na zapas. Zbyt mocny docisk szybciej zużywa głowicę.',
        'Druk jest równy od brzegu do brzegu? Gotowe.',
        f'Dalej blado? Wyczyść głowicę. Jeśli to nie pomoże, zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.',
    ],
    'zt111-ukosne-kreski': [
        'Czy twoja Zebra ZT111 zostawia na etykietach cienkie, ukośne kreski?',
        'To marszczy się taśma barwiąca. Każda zmarszczka odbija się na etykiecie.',
        'Otwórz pokrywę i załóż taśmę od nowa. Rolkę i pustą gilzę wsuń na trzpienie do samego końca.',
        'Przeciągnij taśmę pod głowicą i nawiń ją na gilzę. Zrób kilka obrotów, aż będzie gładka i napięta.',
        'Wyciągnij końcówki obu trzpieni, aż klikną. Wąska taśma? Wciśnij obie. Zawsze tak samo.',
        'Teraz temperatura druku. W ustawieniach sterownika wybierz najniższą, przy której druk jest wyraźny.',
        'Etykiety nie mogą jeździć na boki. Dosuń prowadnicę do ich krawędzi i wyrównaj docisk głowicy.',
        'Taśma jest gładka, a etykieta czysta? Gotowe.',
        f'Dalej się marszczy? Głowica albo wałek dociskowy mogą być źle zamontowane. {KON}',
    ],
    'zt111-biale-linie': [
        'Czy twoja Zebra ZT111 zostawia na etykietach białe linie?',
        'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
        'Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety.',
        'Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę.',
        'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca.',
        'Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje.',
        'Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet.',
        'Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy.',
        f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
    ],
    'zt111-kody-sie-nie-skanuja': [
        'Czy skaner nie czyta kodów z twojej drukarki Zebra ZT111?',
        'Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny.',
        'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
        ('Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj FEED i włącz.', 'Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj przycisk wysuwu i włącz.'),
        'Wydrukuje serię etykiet, od jasnych do ciemnych. Zeskanuj je i wybierz najlepszą.',
        'Na etykiecie jest poprawka temperatury, na przykład plus dwa. Wpisz ją w ustawieniach sterownika.',
        'Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
        'Skaner pika? Gotowe.',
        f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
    ],
    'zt111-etykiety-uciekaja-na-bok': [
        'Czy etykiety w twojej drukarce Zebra ZT111 uciekają na bok?',
        'Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet.',
        'Potem odrywanie. Ciągnij etykietę w dół i w lewo. Szarpnięcie w prawo przesuwa cały pas.',
        'Dalej uciekają? Wyrównaj docisk głowicy dwoma żółtymi pokrętłami.',
        'Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jeden.',
        'Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance.',
        'Po każdej zmianie wydrukuj kilka etykiet i sprawdź krawędź.',
        'Etykiety idą prosto? Gotowe.',
        f'Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. {KON}',
    ],
    'zt111-drukuje-co-druga-etykiete': [
        'Czy twoja Zebra ZT111 pomija co drugą etykietę albo drukuje na przerwie?',
        'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
        ('Przytrzymaj PAUSE i CANCEL przez dwie sekundy. Zaczyna się kalibracja.', 'Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Zaczyna się kalibracja.'),
        'Otwórz głowicę i odklej kilka etykiet. W czujniku ma leżeć sam podkład, a taśma obok.',
        'Zamknij głowicę i naciśnij PAUSE. Drukarka mierzy przerwę.',
        'Potem wsuń etykietę i taśmę z powrotem, zamknij głowicę i znowu naciśnij PAUSE. Trzecie naciśnięcie włącza drukowanie.',
        'Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga.',
        'Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów.',
        'Każda etykieta trafia w swoje miejsce? Gotowe.',
        f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
    ],
    'zt111-nie-podaje-etykiet': [
        'Czy twoja Zebra ZT111 nie podaje etykiet?',
        ('Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę.', 'Naciśnij przycisk wysuwu. Drukarka powinna wysunąć jedną pustą etykietę.'),
        'Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę.',
        'Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca.',
        'Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów.',
        'Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką.',
        ('Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij FEED.', 'Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij przycisk wysuwu.'),
        'Etykieta wychodzi równo? Gotowe.',
        f'Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. {KON}',
    ],
    'zt111-brak-sieci': [
        'Czy twojej drukarki Zebra ZT111 nie widać w sieci?',
        ('Spójrz na ostatnią diodę, NETWORK. Nie świeci? Drukarka nie czuje kabla.', 'Spójrz na ostatnią diodę, to dioda sieci. Nie świeci? Drukarka nie czuje kabla.'),
        'Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu.',
        ('NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Zresetuj ustawienia sieci.', 'Dioda sieci świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Zresetuj ustawienia sieci.'),
        ('Wyłącz drukarkę, przytrzymaj CANCEL i PAUSE i włącz ją.', 'Wyłącz drukarkę, przytrzymaj przyciski anulowania i pauzy i włącz ją.'),
        ('Teraz sprawdź adres. Przytrzymaj FEED i CANCEL przez dwie sekundy. Na drugiej etykiecie zobaczysz adres IP.', 'Teraz sprawdź adres. Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. Na drugiej etykiecie zobaczysz adres.'),
        'Same zera? Router nie dał adresu. Nowsze drukarki mają też tryb chroniony i najpierw trzeba ustawić w nich hasło.',
        ('NETWORK świeci na zielono i jest adres? Gotowe.', 'Dioda sieci świeci na zielono i jest adres? Gotowe.'),
        f'Dalej nic? Karta sieciowa może być uszkodzona. {KON}',
    ],
    'zt111-wifi': [
        'Czy twoja Zebra ZT111 nie łączy się z Wi-Fi?',
        ('Popatrz na ostatnią diodę, NETWORK. Pokazuje, na którym etapie drukarka utknęła.', 'Popatrz na ostatnią diodę, to dioda sieci. Pokazuje, na którym etapie drukarka utknęła.'),
        ('Miga na czerwono? Szuka sieci. Nazwa sieci (ESSID) musi się zgadzać co do litery.', 'Miga na czerwono? Szuka sieci. Nazwa sieci musi się zgadzać co do litery.'),
        'Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń.',
        'Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę.',
        'Te ustawienia zmienisz z komputera. Na czas konfiguracji podłącz drukarkę kablem USB.',
        'Ustawienia są zablokowane? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło.',
        'Dioda świeci na zielono i już nie miga? Gotowe.',
        f'Świeci na czerwono bez przerwy? Moduł Wi-Fi może być uszkodzony. {KON}',
    ],
    'zt111-nie-odkleja-etykiet': [
        'Czy twoja Zebra ZT111 nie odkleja etykiet od podkładu?',
        'W trybie odklejania podkład zawija się do tyłu, a etykieta wychodzi sama. Wystarczy trochę kleju, żeby to stanęło.',
        'Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca.',
        'Naciśnij w dół dźwignię odklejania. Otworzy się klapka z wałkiem.',
        'Wyjmij podkład i wyczyść wałek patyczkiem z alkoholem izopropylowym. Obracaj go ręką.',
        'Zetrzyj klej z listwy. Rób to lekko, bo mocny nacisk ją wygnie.',
        'Odklej etykiety z pół metra podkładu i przełóż go za klapką. Zamknij ją dźwignią, tylko prawą ręką.',
        'Etykieta sama się odkleja? Gotowe.',
        f'Dalej nic? Moduł odklejania albo jego czujnik wymaga naprawy. {KON}',
    ],
    'zt111-komputer-nie-widzi-drukarki': [
        'Czy twój komputer nie widzi drukarki Zebra ZT111?',
        ('Najpierw sprawdź samą drukarkę. Przytrzymaj FEED i CANCEL przez dwie sekundy. Wyszła etykieta z ustawieniami? Drukarka jest sprawna.', 'Najpierw sprawdź samą drukarkę. Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy. Wyszła etykieta z ustawieniami? Drukarka jest sprawna.'),
        'Wciśnij kabel USB z obu stron. Podłącz go prosto do komputera, bez rozgałęziacza.',
        'Windows pokazuje nieznane urządzenie? Brakuje sterownika. Zainstaluj sterownik Zebry i podłącz drukarkę jeszcze raz.',
        ('Teraz wyślij etykietę i patrz na diodę DATA. Nie miga? Dane nie docierają. Sprawdź, czy w sterowniku jest wybrany dobry port.', 'Teraz wyślij etykietę i patrz na diodę danych. Nie miga? Dane nie docierają. Sprawdź, czy w sterowniku jest wybrany dobry port.'),
        ('DATA miga, a nic się nie drukuje? Sterownik nie pasuje do drukarki. Wybierz ZT111, w wersji ZPL.', 'Dioda danych miga, a nic się nie drukuje? Sterownik nie pasuje do drukarki. Wybierz ZT111, w wersji ZPL.'),
        'Etykieta wyszła? Gotowe.',
        f'Nie działa z żadnym komputerem? Gniazdo albo płyta główna mogą być uszkodzone. {KON}',
    ],
}


def zt4x1(m: str) -> dict[str, list]:
    """Seria ZT411 i ZT421 (zlecenie Jakuba, 20.12.2026: „Robimy osobne na ZT411 i osobne dla ZT421”).

    Fakty z ZT411/ZT421 User Guide (docs.zebra.com/us/en/printers/industrial/zt411-zt421-ug): diody jak w ZT231, docisk z tabeli
    „Adjust the Printhead Pressure” (dla każdego modelu inna), menu Print > Print Quality > Label Type, test PAUSE (15 etykiet),
    czyszczenie gilotyny po każdej rolce, odrywanie w dół i w lewo. ZT411 nie ma regulacji naciągu taśmy (końcówek trzpieni).
    """
    s = m.lower()
    z421 = m == 'ZT421'
    dpi = ('Są dwie wersje: 203 i 300 dpi.', 'Są dwie wersje: dwieście trzy i trzysta dpi.') if z421 else ('Są trzy wersje: 203, 300 i 600 dpi.', 'Są trzy wersje: dwieście trzy, trzysta i sześćset dpi.')
    szer, waska = ('Trzynaście centymetrów i więcej? Ustaw oba na dwa i pół.', 'cztery i jeden') if z421 else ('Dziewięć centymetrów i więcej? Ustaw oba na dwa.', 'trzy i jeden')
    return {
        f'{s}-media-out': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Media Out”, a etykiety są założone?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Media Out}}, a etykiety są założone?'),
            'W tej drukarce czujnik etykiet się przesuwa. Gdy stoi obok etykiet, drukarka ich nie widzi.',
            'Otwórz pokrywę, podnieś głowicę i wyjmij taśmę barwiącą.',
            'Znajdź zielone światło czujnika. Ma padać na etykiety i przechodzić tylko przez przerwę między nimi.',
            'Jeśli świeci obok, przesuń czujnik żółtym suwakiem.',
            'Przy etykietach z otworem ustaw światło dokładnie na otworze.',
            ('Załóż taśmę, zamknij głowicę i pokrywę. Na ekranie wybierz Print, Sensors i Manual Calibration.', 'Załóż taśmę, zamknij głowicę i pokrywę. Na ekranie wybierz druk, czujniki i ręczną kalibrację.'),
            ('Naciśnij PAUSE. Niebieski ekran oznacza, że drukarka jest gotowa.', 'Naciśnij pauzę. Niebieski ekran oznacza, że drukarka jest gotowa.'),
            f'Komunikat wraca? Czujnik może być uszkodzony. {KON}',
        ],
        f'{s}-ribbon-out': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Ribbon Out}}, chociaż taśma barwiąca jest w środku?'),
            'Ten komunikat znaczy: brak taśmy. Czujnik po prostu jej nie widzi.',
            'Otwórz pokrywę i podnieś głowicę. Rolkę i pustą gilzę wsuń na trzpienie aż do samej ścianki.',
            'Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik.',
            'Nawiń taśmę na gilzę, zrób kilka obrotów i opuść dźwignię, aż się zablokuje.',
            ('Komunikat zostaje? Skalibruj drukarkę: Menu, Print, Sensors, Manual Calibration. Dalej prowadzi cię ekran.', 'Komunikat zostaje? Skalibruj drukarkę: menu, druk, czujniki, ręczna kalibracja. Dalej prowadzi cię ekran.'),
            ('Masz etykiety termiczne i drukujesz bez taśmy? Zmień Print Type na Direct Thermal.', 'Masz etykiety termiczne i drukujesz bez taśmy? Zmień rodzaj druku na termiczny.'),
            ('A komunikat „Ribbon In”? To odwrotna sytuacja: tryb bez taśmy, a taśma jest założona. Wyjmij ją.', 'A komunikat: {Ribbon In}? To odwrotna sytuacja: tryb bez taśmy, a taśma jest założona. Wyjmij ją.'),
            ('STATUS świeci na zielono? Możesz drukować.', 'Status świeci na zielono? Możesz drukować.'),
            f'Komunikat dalej wraca? {KON}',
        ],
        f'{s}-head-open': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Head Open}}, chociaż głowica jest zamknięta?'),
            'Ten komunikat znaczy: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.',
            'Otwórz pokrywę i podnieś głowicę dźwignią. Uważaj, może być gorąca.',
            'Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę.',
            'Teraz opuść dźwignię mocno, do samego końca. Ma się zablokować.',
            ('Komunikat zniknął? Naciśnij PAUSE i drukuj dalej.', 'Komunikat zniknął? Naciśnij pauzę i drukuj dalej.'),
            'Komunikat nie znika? Drukarka nie widzi zamkniętej głowicy. Winny bywa jej zamek albo czujnik.',
            f'To naprawa w serwisie. {KON}',
        ],
        f'{s}-nie-wlacza-sie': [
            f'Czy twoja Zebra {m} nie włącza się, a ekran jest czarny?',
            'Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona.',
            'Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko.',
            'Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę.',
            'Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany.',
            'Włącz drukarkę. Zapalają się diody, a po chwili ekran? Gotowe.',
            'Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna.',
            f'Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. {KON}',
        ],
        f'{s}-nie-podaje-etykiet': [
            (f'Czy twoja Zebra {m} nie podaje etykiet albo pokazuje komunikat „Paper Jam”?', f'Czy twoja Zebra {m} nie podaje etykiet albo pokazuje komunikat: {{Paper Jam}}?'),
            ('Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę.', 'Naciśnij przycisk wysuwu. Drukarka powinna wysunąć jedną pustą etykietę.'),
            'Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę.',
            'Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca.',
            'Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów.',
            'Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką.',
            ('Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij FEED.', 'Załóż etykiety od nowa: z rolki przez czujnik, pod głowicą i na wałek. Zamknij głowicę i naciśnij przycisk wysuwu.'),
            'Etykieta wychodzi równo? Gotowe.',
            f'Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. {KON}',
        ],
        f'{s}-head-over-temp': [
            f'Czy twoja Zebra {m} stanęła w połowie pracy i świeci na żółto?',
            ('Na ekranie jest komunikat „Head Over Temp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę.', 'Na ekranie jest komunikat: {Head Over Temp}. Głowica jest za gorąca, więc drukarka zrobiła przerwę.'),
            'Poczekaj i nie dotykaj głowicy, bo może poparzyć. Kiedy ostygnie, drukarka sama ruszy dalej.',
            'Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce z każdej strony i nic pod nią nie wkładaj.',
            'W pomieszczeniu może być najwyżej czterdzieści stopni.',
            ('Potem zwolnij drukowanie. Wejdź w Menu, Print, Print Quality, Print Speed i wybierz mniejszą liczbę.', 'Potem zwolnij drukowanie. Wejdź w menu, druk, jakość druku, prędkość druku i wybierz mniejszą liczbę.'),
            ('Sprawdź też Darkness, czyli temperaturę druku. Ustaw najniższą, przy której druk jest wyraźny.', 'Sprawdź też zaczernienie, czyli temperaturę druku. Ustaw najniższą, przy której druk jest wyraźny.'),
            ('STATUS znowu jest zielony? Drukuj dalej.', 'Status znowu jest zielony? Drukuj dalej.'),
            f'Komunikat wraca, chociaż głowica jest chłodna? {KON}',
        ],
        f'{s}-nie-rozpoznaje-glowicy': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Head Identification Failed”?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Head Identification Failed}}?'),
            'Drukarka nie rozpoznaje głowicy. Uważa, że to nie jest część Zebry.',
            'Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz.',
            'Komunikat wraca? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Potrzebna jest oryginalna głowica Zebry.',
            (f'{dpi[0]} Weź taką samą, jaka była.', f'{dpi[1]} Weź taką samą, jaka była.'),
            ('Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: „Head Under Temp” albo „Head Thermistor Fault”.', 'Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: {Head Under Temp}, albo: {Head Thermistor Fault}.'),
            ('Nie ma komunikatu, ale STATUS miga na czerwono? Drukarka nie może odczytać, jaka to głowica.', 'Nie ma komunikatu, ale status miga na czerwono? Drukarka nie może odczytać, jaka to głowica.'),
            f'Głowicę i kabel wymienisz w serwisie. {KON}',
        ],
        f'{s}-cutter-error': [
            (f'Czy twoja Zebra {m} z gilotyną pokazuje komunikat „Cutter Error”?', f'Czy twoja Zebra {m} z gilotyną pokazuje komunikat: {{Cutter Error}}?'),
            'Ostrze zatrzymało się na drodze etykiet. Drukarka czeka, aż je odblokujesz.',
            'Najpierw wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami.',
            'Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę.',
            'Patyczkiem z alkoholem izopropylowym zetrzyj klej z ostrza. Poczekaj, aż wyschnie.',
            'Nałóż na ostrze cienką warstwę oleju silikonowego. Nadmiar zetrzyj.',
            'Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce.',
            'Komunikat zniknął? Gotowe. Czyść gilotynę po każdej rolce etykiet.',
            f'Błąd wraca? Gilotyna wymaga naprawy. {KON}',
        ],
        f'{s}-kody-sie-nie-skanuja': [
            f'Czy skaner nie czyta kodów z twojej drukarki Zebra {m}?',
            'Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny.',
            'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
            ('Wejdź w Menu, Print, Print Quality, Darkness. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę.', 'Wejdź w menu, druk, jakość druku, zaczernienie. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę.'),
            'Zostaw najniższą liczbę, przy której kreski są czarne i równe.',
            ('Dalej nieostro? Zwolnij drukowanie. Print Speed jest w tym samym menu.', 'Dalej nieostro? Zwolnij drukowanie. Prędkość druku jest w tym samym menu.'),
            'Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
            'Skaner pika? Gotowe.',
            f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
        ],
        f'{s}-biale-linie': [
            f'Czy twoja Zebra {m} zostawia na etykietach białe linie?',
            'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
            'Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety.',
            'Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę.',
            'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca.',
            'Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje.',
            ('Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet.', 'Teraz test. Wyłącz drukarkę, przytrzymaj pauzę i włącz ją. Wydrukuje piętnaście etykiet.'),
            'Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy.',
            f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
        ],
        f'{s}-etykiety-uciekaja-na-bok': [
            f'Czy etykiety w twojej drukarce Zebra {m} uciekają na bok?',
            'Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet.',
            'Potem odrywanie. Ciągnij etykietę w dół i w lewo. Szarpnięcie w prawo przesuwa cały pas.',
            'Dalej uciekają? Wyrównaj docisk głowicy dwoma żółtymi pokrętłami.',
            'Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jeden.',
            'Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance.',
            'Po każdej zmianie wydrukuj kilka etykiet i sprawdź krawędź.',
            'Etykiety idą prosto? Gotowe.',
            f'Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. {KON}',
        ],
        f'{s}-drukuje-co-druga-etykiete': [
            f'Czy twoja Zebra {m} pomija co drugą etykietę albo drukuje na przerwie?',
            'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
            ('Wejdź w Menu, Print, Print Quality. Label Type ma pasować do etykiet. Te z przerwami to Gap/Notch.', 'Wejdź w menu, druk, jakość druku. Rodzaj etykiet ma pasować do tych, które masz. Te z przerwami to: {Gap Notch}.'),
            ('Teraz w Sensors wybierz Manual Calibration i Start Calibration. Ekran poprowadzi cię krok po kroku.', 'Teraz w czujnikach wybierz ręczną kalibrację i start. Ekran poprowadzi cię krok po kroku.'),
            'Najważniejsza chwila: w czujniku leży sam podkład, bez etykiety. Drukarka mierzy przerwę.',
            'Potem wraca etykieta. Od teraz drukarka widzi różnicę i wie, gdzie zacząć.',
            'Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga.',
            'Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów.',
            'Każda etykieta trafia w swoje miejsce? Gotowe.',
            f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
        ],
        f'{s}-brak-sieci': [
            f'Czy twoja Zebra {m} nie ma sieci, a zamiast adresu pokazuje same zera?',
            ('Adres sprawdzisz na ekranie, w zakładce Printer Info. Same zera znaczą: drukarka nie dostała adresu.', 'Adres sprawdzisz na ekranie, w zakładce z informacjami o drukarce. Same zera znaczą: drukarka nie dostała adresu.'),
            ('Spójrz na diodę NETWORK. Nie świeci? Drukarka nie czuje kabla.', 'Spójrz na diodę sieci. Nie świeci? Drukarka nie czuje kabla.'),
            'Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu.',
            ('NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Wybierz Connection, Networks, Reset Network.', 'Dioda sieci świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Wybierz połączenie, sieci i reset sieci.'),
            ('Potrzebujesz stałego adresu? Ustaw Wired IP Protocol na Permanent, wpisz adres i znowu zrób Reset Network.', 'Potrzebujesz stałego adresu? Ustaw protokół sieci na stały, wpisz adres i znowu zrób reset sieci.'),
            'Nie możesz nic zmienić? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło.',
            ('NETWORK świeci na zielono i jest adres? Gotowe.', 'Dioda sieci świeci na zielono i jest adres? Gotowe.'),
            f'Dalej same zera? Karta sieciowa może być uszkodzona. {KON}',
        ],
        f'{s}-wifi': [
            f'Czy twoja Zebra {m} nie łączy się z Wi-Fi?',
            ('Popatrz na diodę NETWORK. Pokazuje, na którym etapie drukarka utknęła.', 'Popatrz na diodę sieci. Pokazuje, na którym etapie drukarka utknęła.'),
            ('Miga na czerwono? Szuka sieci. Sprawdź nazwę sieci (ESSID). Musi się zgadzać co do litery.', 'Miga na czerwono? Szuka sieci. Sprawdź nazwę sieci. Musi się zgadzać co do litery.'),
            'Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń.',
            'Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę.',
            ('Po każdej zmianie wybierz Connection, Networks, Reset Network. Bez tego nic się nie zmieni.', 'Po każdej zmianie wybierz połączenie, sieci i reset sieci. Bez tego nic się nie zmieni.'),
            'Ustawienia są zablokowane? Nowsze drukarki mają tryb chroniony. Najpierw trzeba ustawić w nich hasło.',
            'Dioda świeci na zielono i już nie miga? Gotowe.',
            f'Świeci na czerwono bez przerwy? Moduł Wi-Fi może być uszkodzony. {KON}',
        ],
        f'{s}-docisk': [
            f'Czy twoja Zebra {m} drukuje blado z jednej strony etykiety?',
            'To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej.',
            'Otwórz pokrywę. Docisk ustawiasz dwoma żółtymi pokrętłami. Wewnętrzne jest przy ściance, a zewnętrzne bliżej ciebie.',
            f'Zacznij od szerokości etykiet. {szer}',
            f'Im węższe etykiety, tym wyżej wewnętrzne, a niżej zewnętrzne. Przy pięciu centymetrach ustaw {waska}.',
            'Teraz wydrukuj etykietę. Blado po lewej? Przekręć wewnętrzne o jedną pozycję wyżej. Blado po prawej? Zewnętrzne.',
            'Nie dokręcaj na zapas. Zbyt mocny docisk szybciej zużywa głowicę.',
            'Druk jest równy od brzegu do brzegu? Gotowe.',
            f'Dalej blado? Wyczyść głowicę. Jeśli to nie pomoże, {KON[0].lower()}{KON[1:]}',
        ],
        f'{s}-kreski': [
            f'Czy twoja Zebra {m} zostawia na etykietach cienkie, ukośne kreski?',
            'To marszczy się taśma barwiąca. Każda zmarszczka odbija się na etykiecie.',
            'Otwórz pokrywę i załóż taśmę od nowa. Rolkę i pustą gilzę wsuń na trzpienie do samego końca.',
            'Przeciągnij taśmę pod głowicą i nawiń ją na gilzę. Zrób kilka obrotów, aż będzie gładka i napięta.',
            'Teraz temperatura druku. Ustaw najniższą, przy której druk jest wyraźny, i zwolnij drukowanie.',
            'Docisk głowicy też zmniejsz do najniższego, przy którym druk jest równy.',
            'Etykiety nie mogą jeździć na boki. Dosuń prowadnicę tak, żeby tylko dotykała ich krawędzi.',
            'Taśma jest gładka, a etykieta czysta? Gotowe.',
            f'Dalej się marszczy? Głowica albo wałek dociskowy mogą być źle zamontowane. {KON}',
        ],
        # RFID (Jakub 21.12.2026: „Tak, RFID”): ten sam przebieg co zaakceptowany zt231r-rfid-void; fakty z rozdziałów
        # „RFID Issues” i „RFID Menu” instrukcji ZT411/ZT421 (tylko Gen 2, RFID Calibrate po kalibracji etykiet i wysunięciu
        # jednej etykiety, RFID Test, zamknięta pokrywa i z dala od innych czytników, uszkodzony czytnik = serwis)
        f'{s}-rfid-void': [
            (f'Czy twoja Zebra {m} RFID drukuje napis „VOID” na każdej etykiecie?', f'Czy twoja Zebra {m} RFID drukuje napis: {{Void}}, na każdej etykiecie?'),
            'To znaczy, że drukarka nie zapisała chipa w etykiecie i oznacza ją jako nieudaną.',
            ('Najpierw etykiety. W każdej musi być chip RFID w standardzie Gen 2.', 'Najpierw etykiety. W każdej musi być chip RFID w standardzie drugiej generacji.'),
            ('Potem kalibracja etykiet: Menu, Print, Sensors, Manual Calibration.', 'Potem kalibracja etykiet: menu, druk, czujniki, ręczna kalibracja.'),
            ('Teraz kalibracja RFID. Naciśnij FEED, niech wysunie się jedna etykieta. Nie odrywaj jej.', 'Teraz kalibracja RFID. Naciśnij przycisk wysuwu, niech wysunie się jedna etykieta. Nie odrywaj jej.'),
            ('Wejdź w menu RFID i wybierz RFID Calibrate. Drukarka sama znajdzie miejsce, w którym chip leży nad anteną.', 'Wejdź w menu RFID i wybierz kalibrację. Drukarka sama znajdzie miejsce, w którym chip leży nad anteną.'),
            ('Sprawdź wynik w RFID Test. Odczyt OK i zapis OK? Gotowe.', 'Sprawdź wynik w teście RFID. Odczyt okej i zapis okej? Gotowe.'),
            'Napis dalej jest? Zamknij pokrywę i odsuń od drukarki inne czytniki RFID.',
            f'Nie pomogło? Moduł RFID wymaga naprawy. {KON}',
        ],
    }


def zt510() -> dict[str, list]:
    """Seria ZT510 (zlecenie Jakuba, 21.12.2026: „lecimy z następnym”, wpis serwis-drukarki-zebra-zt510-diagnostyka-naprawa).

    Fakty z ZT510 Industrial Printer User Guide (zebra.com, zt510-ug-en.pdf): ekran LCD z komunikatami wielkimi literami
    („ALERT / RIBBON OUT”, STATUS czerwony + SUPPLIES miga na żółto), etykiety pod rolką napinacza (media dancer assembly),
    pod rolką prowadzącą i pod górnym czujnikiem – założone górą zasłaniają czujnik taśmy i dają fałszywy RIBBON OUT (s. 49, 184);
    taśma pod głowicą aż do ścianki (s. 191); kalibracja: PAUSE + CANCEL przez 2 s (s. 137); PRINT METHOD w SETTINGS (s. 95).
    """
    return {
        'zt510-ribbon-out': [
            ('Czy twoja Zebra ZT510 pokazuje komunikat „RIBBON OUT”, chociaż taśma barwiąca jest w środku?', 'Czy twoja Zebra ZT510 pokazuje komunikat: {Ribbon Out}, chociaż taśma barwiąca jest w środku?'),
            'W tym modelu najczęściej winne są etykiety założone górą. Zasłaniają wtedy czujnik taśmy.',
            'Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca.',
            'Etykiety prowadź dołem: pod rolką napinacza, pod rolką prowadzącą i pod górnym czujnikiem.',
            'Taśma barwiąca też idzie pod głowicą, aż do ścianki. Tylko tam widzi ją czujnik.',
            'Dosuń prowadnicę do etykiet, dokręć śrubę i opuść dźwignię, aż zablokuje głowicę.',
            ('Komunikat zostaje? Przytrzymaj PAUSE i CANCEL przez dwie sekundy. Ruszy kalibracja, a ekran powie, co dalej.', 'Komunikat zostaje? Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Ruszy kalibracja, a ekran powie, co dalej.'),
            ('Drukujesz bez taśmy, na etykietach termicznych? W SETTINGS ustaw PRINT METHOD na DIRECT THERMAL.', 'Drukujesz bez taśmy, na etykietach termicznych? W ustawieniach zmień metodę druku na termiczną.'),
            ('STATUS świeci na zielono? Możesz drukować.', 'Status świeci na zielono? Możesz drukować.'),
            f'Komunikat dalej wraca? {KON}',
        ],
        # s. 184 (MEDIA OUT: STATUS + SUPPLIES czerwone), s. 146–148 (górny czujnik: oko pod łbem śruby, przesuw w szczelinie;
        # dolny pod tylną rolką, ma stać pod górnym; otwór/nacięcie – czujnik nad nim), s. 109 (PAUSE + CANCEL 2 s), s. 95 (MEDIA TYPE)
        'zt510-media-out': [
            ('Czy twoja Zebra ZT510 pokazuje komunikat „MEDIA OUT”, a etykiety są założone?', 'Czy twoja Zebra ZT510 pokazuje komunikat: {Media Out}, a etykiety są założone?'),
            'Drukarka nie widzi etykiet. Zwykle czujnik stoi obok nich albo etykiety idą złą drogą.',
            'Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę barwiącą.',
            'Etykiety prowadź dołem: pod rolką napinacza, pod rolką prowadzącą i pod górnym czujnikiem.',
            'Oko czujnika jest tuż pod łbem jego śruby. Przesuń czujnik tak, żeby stał nad etykietami.',
            'Etykiety z otworem? Ustaw oko dokładnie nad otworem. Dolną część czujnika przesuń pod górną.',
            ('Załóż taśmę, opuść dźwignię i przytrzymaj PAUSE i CANCEL przez dwie sekundy. Ruszy kalibracja.', 'Załóż taśmę, opuść dźwignię i przytrzymaj przyciski pauzy i anulowania przez dwie sekundy. Ruszy kalibracja.'),
            ('Sprawdź też w SETTINGS pozycję MEDIA TYPE. Etykiety z przerwami to GAP/NOTCH.', 'Sprawdź też w ustawieniach rodzaj etykiet. Etykiety z przerwami to: {Gap Notch}.'),
            ('STATUS świeci na zielono? Możesz drukować.', 'Status świeci na zielono? Możesz drukować.'),
            f'Komunikat wraca? Czujnik może być uszkodzony. {KON}',
        ],
        # s. 183 (HEAD OPEN / CLOSE HEAD: STATUS czerwony + PAUSE żółty; zamknij do końca, inaczej czujnik → serwis)
        'zt510-head-open': [
            ('Czy twoja Zebra ZT510 pokazuje komunikat „HEAD OPEN”, chociaż głowica jest zamknięta?', 'Czy twoja Zebra ZT510 pokazuje komunikat: {Head Open}, chociaż głowica jest zamknięta?'),
            ('Ten komunikat znaczy: głowica jest otwarta. STATUS świeci na czerwono, PAUSE na żółto.', 'Ten komunikat znaczy: głowica jest otwarta. Status świeci na czerwono, pauza na żółto.'),
            'Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca.',
            'Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę.',
            'Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę.',
            ('Komunikat zniknął? Naciśnij PAUSE i drukuj dalej.', 'Komunikat zniknął? Naciśnij pauzę i drukuj dalej.'),
            'Komunikat nie znika? Nie działa czujnik zamknięcia głowicy.',
            f'Czujnik wymienisz w serwisie. {KON}',
        ],
        # s. 157–159 (czyszczenie: ESD, brązowy pasek, IPA 99,7%, wałek), s. 94 (DARKNESS 0–30, PRINT SPEED), s. 177 (FEED Self Test)
        'zt510-blady-wydruk': [
            'Czy twoja Zebra ZT510 drukuje blado, a kody ledwo widać?',
            'Zacznij od głowicy. Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę oraz etykiety.',
            'Dotknij metalowej ramy. Potem patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek głowicy.',
            'Wyczyść też wałek, obracając go ręką. Poczekaj, aż alkohol odparuje.',
            ('Dalej blado? Wejdź w SETTINGS i podnieś DARKNESS o kilka kroków. Skala ma od zera do trzydziestu.', 'Dalej blado? Wejdź w ustawienia i podnieś zaczernienie o kilka kroków. Skala ma od zera do trzydziestu.'),
            ('Zwolnij też druk. PRINT SPEED jest w tym samym menu.', 'Zwolnij też druk. Prędkość druku jest w tym samym menu.'),
            ('Najlepsze ustawienia pokaże test. Wyłącz drukarkę, przytrzymaj FEED i włącz ją. Puść, gdy zgaśnie pierwsza dioda.', 'Najlepsze ustawienia pokaże test. Wyłącz drukarkę, przytrzymaj przycisk wysuwu i włącz ją. Puść, gdy zgaśnie pierwsza dioda.'),
            'Drukarka wydrukuje etykiety z różnym zaczernieniem i prędkością. Wybierz najostrzejszą i ustaw jej wartości.',
            f'Dalej blado? Głowica może być zużyta. {KON}',
        ],
        # s. 143–146 (dociski: wewnętrzny/zewnętrzny, nakrętka blokująca, 30 mm, tabela: w lewo/w prawo, jaśniej z lewej/prawej),
        # s. 191 (etykiety „chodzą” na boki → prowadnica ciasno)
        'zt510-docisk': [
            'Czy w twojej Zebrze ZT510 etykiety uciekają na bok albo jedna strona druku jest jaśniejsza?',
            'Najpierw prowadnica. Dosuń ją do etykiet i dokręć śrubę.',
            'Dalej to samo? Ustaw docisk głowicy. Nad głowicą są dwa dociski: wewnętrzny przy ściance i zewnętrzny.',
            'Obróć dźwignię do góry. Rozstaw dociski równo na szerokości etykiet i dokręć ich nakrętki.',
            'Etykiety jadą w lewo? Zwiększ docisk zewnętrzny. Jadą w prawo? Zwiększ wewnętrzny.',
            'Druk jest jaśniejszy po lewej? Zwiększ wewnętrzny. Po prawej? Zwiększ zewnętrzny.',
            'Ustawienie zablokuj górną nakrętką i wydrukuj kilka etykiet.',
            'Docisk ma być najmniejszy, przy którym druk jest wyraźny. Za mocny zużywa głowicę.',
            'Etykiety idą prosto, a druk jest równy? Gotowe.',
            f'Nic nie pomaga? Głowica albo wałek mogą być źle zamontowane. {KON}',
        ],
        # s. 189 (szare skośne kreski = pomarszczona taśma), s. 191 (przyczyny), s. 74–77 (zakładanie: szersza od etykiet,
        # farba na zewnątrz, segmenty trzpienia, do końca; początek 100–150 mm), s. 155 (taśma co najmniej tak szeroka jak etykiety)
        'zt510-marszczenie-tasmy': [
            'Czy taśma barwiąca w twojej Zebrze ZT510 się marszczy, a na etykietach są szare skośne kreski?',
            'Najczęściej taśma jest źle założona. Podnieś pokrywę i obróć dźwignię do góry.',
            'Taśma ma być szersza niż etykiety, a farba ma być na zewnątrz rolki.',
            'Wyrównaj segmenty trzpienia i wsuń rolkę do samego końca, aż do ścianki.',
            'Przeprowadź taśmę pod głowicą, nad górną rolką i nawiń na trzpień nawijający. Zrób kilka obrotów.',
            'Taśma nie ma papierowego początku? Doklej do niej pasek podkładu, od dziesięciu do piętnastu centymetrów.',
            ('Dalej się marszczy? Obniż DARKNESS w SETTINGS. Za gorąca głowica marszczy taśmę.', 'Dalej się marszczy? Obniż zaczernienie w ustawieniach. Za gorąca głowica marszczy taśmę.'),
            'Sprawdź też dociski głowicy. Mają naciskać równo, a prowadnica ma trzymać etykiety ciasno.',
            'Taśma jest gładka? Gotowe.',
            f'Dalej się marszczy? Głowica albo wałek mogą być źle zamontowane. {KON}',
        ],
        # s. 186 (PRINT HEAD OVERTEMP / PRINTING HALTED, STATUS żółty, sama rusza po ostygnięciu; miejsce, wolniejszy druk),
        # s. 21 (wolne miejsce dookoła, nic miękkiego pod i za drukarką; 5–40 °C), s. 155 (najniższy DARKNESS)
        'zt510-head-over-temp': [
            ('Czy twoja Zebra ZT510 stanęła w połowie pracy, a STATUS świeci na żółto?', 'Czy twoja Zebra ZT510 stanęła w połowie pracy, a status świeci na żółto?'),
            ('Na ekranie jest komunikat „PRINT HEAD OVERTEMP”. Głowica jest za gorąca, więc druk stanął.', 'Na ekranie jest komunikat: {Print Head Overtemp}. Głowica jest za gorąca, więc druk stanął.'),
            'Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej.',
            'Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce dookoła i nie podkładaj pod nią nic miękkiego.',
            'W pomieszczeniu może być najwyżej czterdzieści stopni.',
            ('Potem zwolnij druk. W SETTINGS wybierz PRINT SPEED i ustaw mniejszą liczbę.', 'Potem zwolnij druk. W ustawieniach wybierz prędkość druku i ustaw mniejszą liczbę.'),
            ('Sprawdź też DARKNESS. Ustaw najniższe, przy którym druk jest wyraźny.', 'Sprawdź też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny.'),
            ('STATUS znowu jest zielony? Drukuj dalej.', 'Status znowu jest zielony? Drukuj dalej.'),
            f'Komunikat wraca, chociaż głowica jest chłodna? {KON}',
        ],
        # s. 186 (HEAD COLD: STATUS miga na żółto = głowica blisko dolnej granicy, drukuj dalej, za zimno → cieplej;
        # STATUS stały żółty + HEAD COLD / THERMISTOR = kabel albo termistor → serwis), s. 21 (TT 5–40 °C, DT 0–40 °C)
        'zt510-head-cold': [
            ('Czy twoja Zebra ZT510 pokazuje komunikat „HEAD COLD”, a STATUS miga na żółto?', 'Czy twoja Zebra ZT510 pokazuje komunikat: {Head Cold}, a status miga na żółto?'),
            'Głowica jest za zimna. Najczęściej w pomieszczeniu jest po prostu za chłodno.',
            'Drukuj dalej. Głowica nagrzeje się w trakcie pracy, a komunikat zniknie.',
            'Komunikat zostaje? Przenieś drukarkę w cieplejsze miejsce. Z taśmą barwiącą potrzebuje co najmniej pięciu stopni.',
            'Bez taśmy, na etykietach termicznych, wystarczy zero stopni.',
            ('STATUS świeci na żółto bez migania, a ekran pokazuje „HEAD COLD” albo „THERMISTOR”?', 'Status świeci na żółto bez migania, a ekran pokazuje: {Head Cold}, albo: {Thermistor}?'),
            'Winny jest kabel głowicy albo jej czujnik temperatury. Nie dotykaj głowicy, może być bardzo gorąca.',
            f'To naprawa w serwisie. {KON}',
        ],
        # s. 187 (CUT ERROR: STATUS czerwony + PAUSE żółty), s. 161–167 (wyłącz i odłącz, wyjmij etykiety z noża, śruba i podkładka
        # osłony, IPA, olej silikonowy lub PTFE, nadmiar zetrzeć – nie na głowicę ani wałek, osłona z powrotem)
        'zt510-cut-error': [
            ('Czy twoja Zebra ZT510 z gilotyną pokazuje komunikat „CUT ERROR”?', 'Czy twoja Zebra ZT510 z gilotyną pokazuje komunikat: {Cut Error}?'),
            ('Ostrze stanęło na drodze etykiet. STATUS świeci na czerwono, PAUSE na żółto.', 'Ostrze stanęło na drodze etykiet. Status świeci na czerwono, pauza na żółto.'),
            'Wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami.',
            'Podnieś pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę.',
            'Patyczkiem z alkoholem izopropylowym przetrzyj ostrze i górną krawędź tnącą. Poczekaj, aż wyschnie.',
            'Potem nałóż cienką warstwę oleju silikonowego. Nadmiar zetrzyj, żeby nie trafił na głowicę ani wałek.',
            'Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę.',
            'Komunikat zniknął? Gotowe.',
            f'Błąd wraca? Gilotyna wymaga naprawy. {KON}',
        ],
        # s. 189 (długie pasy bez druku: uszkodzony element albo pomarszczona taśma), s. 157–159 (czyszczenie), s. 116 (PRINT LINE:
        # PAUSE przy włączaniu, puść gdy zgaśnie pierwsza dioda), s. 155 (głowica po każdej rolce taśmy)
        'zt510-biale-linie': [
            'Czy twoja Zebra ZT510 zostawia na etykietach białe pionowe linie?',
            'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
            'Czasem jest tylko brudny. Podnieś pokrywę, obróć dźwignię do góry, wyjmij taśmę i etykiety.',
            'Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę.',
            'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. Wyczyść też wałek.',
            'Obejrzyj też taśmę barwiącą. Pomarszczona zostawia puste pasy.',
            ('Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Puść, gdy zgaśnie pierwsza dioda.', 'Teraz test. Wyłącz drukarkę, przytrzymaj pauzę i włącz ją. Puść, gdy zgaśnie pierwsza dioda.'),
            'Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy.',
            f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
        ],
        # s. 16 (ekran bezczynności: wersja i adres), s. 182 (NETWORK przewodowy: nie świeci = brak łącza, czerwony = błąd),
        # s. 119 (WIRED IP PROTOCOL, PERMANENT), s. 125 (RESET NETWORK), s. 192 (kabel, protokół, Protected Mode – EMEA od 1.08.2025)
        'zt510-brak-sieci': [
            'Czy twoja Zebra ZT510 nie ma sieci, a zamiast adresu pokazuje same zera?',
            'Adres widać na ekranie, pod wersją oprogramowania. Same zera znaczą: drukarka nie dostała adresu.',
            ('Spójrz na diodę NETWORK. Nie świeci? Drukarka nie widzi kabla.', 'Spójrz na diodę sieci. Nie świeci? Drukarka nie widzi kabla.'),
            'Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla.',
            ('NETWORK świeci na czerwono? Kabel jest, ale sieć nie działa.', 'Dioda sieci świeci na czerwono? Kabel jest, ale sieć nie działa.'),
            ('W menu NETWORK sprawdź WIRED IP PROTOCOL. Zwykle ma być DHCP.', 'W menu sieci sprawdź protokół adresu. Zwykle ma być DHCP.'),
            ('Potrzebujesz stałego adresu? Ustaw PERMANENT, wpisz adres i wybierz RESET NETWORK.', 'Potrzebujesz stałego adresu? Ustaw adres stały, wpisz go i wybierz reset sieci.'),
            ('Nie możesz nic zmienić? Drukarki kupione od sierpnia 2025 roku mają tryb chroniony. Potrzebne jest hasło.', 'Nie możesz nic zmienić? Drukarki kupione od sierpnia dwa tysiące dwudziestego piątego roku mają tryb chroniony. Potrzebne jest hasło.'),
            f'Sieć dalej nie działa? {KON}',
        ],
        # s. 187 (OUT OF MEMORY + drugi wiersz STORING GRAPHIC/FORMAT/BITMAP/FONT; PRINT WIDTH = szerokość etykiety,
        # mniejszy format, dane nie do nieistniejącej pamięci), s. 97 (PRINT WIDTH w SETTINGS)
        'zt510-out-of-memory': [
            ('Czy twoja Zebra ZT510 pokazuje komunikat „OUT OF MEMORY”?', 'Czy twoja Zebra ZT510 pokazuje komunikat: {Out Of Memory}?'),
            'Drukarce zabrakło pamięci. Drugi wiersz ekranu mówi, czego nie zmieściła: grafiki, formatu albo czcionki.',
            ('Najczęściej szerokość druku obejmuje całą głowicę. Wejdź w SETTINGS i ustaw PRINT WIDTH na szerokość etykiety.', 'Najczęściej szerokość druku obejmuje całą głowicę. Wejdź w ustawienia i ustaw szerokość druku na szerokość etykiety.'),
            'Odchudź też projekt etykiety: mniej dużych grafik i czcionek.',
            'Sprawdź, czy program nie zapisuje danych w pamięci, której drukarka nie ma, na przykład na karcie.',
            'Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe.',
            f'Komunikat wraca? {KON}',
        ],
    }


def zt6x0(m: str) -> dict[str, list]:
    """Seria ZT610 i ZT620 (zlecenie Jakuba, 22.12.2026: „teraz ZT610/ZT620”; lista 12 tematów na model zaakceptowana).

    Fakty z „ZT610/ZT620 Industrial Printer with Color Touch Display User Guide” (docs.zebra.com): Alerts and Error Messages,
    Indicator Lights, Loading the Media/Ribbon, Adjusting the Sensor Position (złote pokrętło, zielone światło), Toggle Position
    i Printhead Pressure, Ribbon Issues, Cleaning the Printhead / Cutter Module, PAUSE Self-Test, Print Menu (Darkness, Print Speed,
    Print Type, Label Type, Label Width – wszystko w Print Quality), Connection Menu, Selecting a Location.
    Teksty są te same dla obu modeli: ZT620 różni się tylko szerokością.
    """
    s = m.lower()
    dpi = ('Są dwie wersje: 203 i 300 dpi.', 'Są dwie wersje: dwieście trzy i trzysta dpi.') if m == 'ZT620' else ('Są trzy wersje: 203, 300 i 600 dpi.', 'Są trzy wersje: dwieście trzy, trzysta i sześćset dpi.')
    return {
        f'{s}-ribbon-out': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Ribbon Out}}, chociaż taśma barwiąca jest w środku?'),
            'Sprawdź najpierw etykiety. Założone górą zasłaniają czujnik taśmy.',
            'Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca.',
            'Etykiety prowadź dołem: pod napinaczem, przez czujnik etykiet i pod głowicą.',
            'Taśma barwiąca też idzie pod głowicą, aż do ścianki. Tylko tam widzi ją czujnik.',
            'Dosuń prowadnicę do etykiet i opuść dźwignię, aż zablokuje głowicę.',
            ('Komunikat zostaje? Skalibruj drukarkę: Menu, Print, Sensors, Manual Calibration. Dalej prowadzi cię ekran.', 'Komunikat zostaje? Skalibruj drukarkę: menu, druk, czujniki, ręczna kalibracja. Dalej prowadzi cię ekran.'),
            ('Masz etykiety termiczne i drukujesz bez taśmy? Zmień Print Type na Direct Thermal.', 'Masz etykiety termiczne i drukujesz bez taśmy? Zmień rodzaj druku na termiczny.'),
            ('STATUS świeci na zielono? Możesz drukować.', 'Status świeci na zielono? Możesz drukować.'),
            f'Komunikat dalej wraca? {KON}',
        ],
        f'{s}-media-out': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Media Out”, a etykiety są założone?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Media Out}}, a etykiety są założone?'),
            'Drukarka nie widzi etykiet. Zwykle idą złą drogą albo czujnik stoi obok nich.',
            'Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę barwiącą.',
            'Etykiety prowadź z rolki pod napinaczem, przez czujnik i pod głowicą. Dosuń prowadnicę do krawędzi.',
            'Znajdź zielone światło czujnika. Ma padać na etykiety. Czujnik przesuwasz złotym pokrętłem.',
            'Etykiety z otworem? Ustaw światło dokładnie na otworze.',
            ('Załóż taśmę i opuść dźwignię. Na ekranie wybierz Print, Sensors i Manual Calibration.', 'Załóż taśmę i opuść dźwignię. Na ekranie wybierz druk, czujniki i ręczną kalibrację.'),
            ('Sprawdź też Label Type. Etykiety z przerwami to Gap/Notch.', 'Sprawdź też rodzaj etykiet. Etykiety z przerwami to: {Gap Notch}.'),
            ('STATUS świeci na zielono? Możesz drukować.', 'Status świeci na zielono? Możesz drukować.'),
            f'Komunikat wraca? Czujnik może być uszkodzony. {KON}',
        ],
        f'{s}-head-open': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Head Open}}, chociaż głowica jest zamknięta?'),
            ('Ten komunikat znaczy: głowica jest otwarta. STATUS świeci na czerwono, PAUSE na żółto.', 'Ten komunikat znaczy: głowica jest otwarta. Status świeci na czerwono, pauza na żółto.'),
            'Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca.',
            'Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę.',
            'Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę.',
            ('Komunikat zniknął? Naciśnij PAUSE i drukuj dalej.', 'Komunikat zniknął? Naciśnij pauzę i drukuj dalej.'),
            'Komunikat nie znika? Nie działa czujnik zamknięcia głowicy.',
            f'Czujnik wymienisz w serwisie. {KON}',
        ],
        f'{s}-blady-wydruk': [
            f'Czy twoja Zebra {m} drukuje blado, a kody ledwo widać?',
            'Zacznij od głowicy. Podnieś pokrywę, obróć dźwignię do góry i wyjmij taśmę oraz etykiety.',
            'Dotknij metalowej ramy. Potem patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek głowicy.',
            'Wyczyść też wałek, obracając go ręką. Poczekaj, aż alkohol odparuje.',
            ('Dalej blado? Wybierz Print, Print Quality, Darkness i podnieś liczbę o kilka kroków. Skala ma od zera do trzydziestu.', 'Dalej blado? Wybierz druk, jakość druku, zaczernienie i podnieś liczbę o kilka kroków. Skala ma od zera do trzydziestu.'),
            ('Zwolnij też druk. Print Speed jest w tym samym menu.', 'Zwolnij też druk. Prędkość druku jest w tym samym menu.'),
            ('Sprawdź również Print Type. Z taśmą barwiącą ma być Thermal Transfer, bez taśmy Direct Thermal.', 'Sprawdź również rodzaj druku. Z taśmą barwiącą ma być termotransferowy, bez taśmy termiczny.'),
            'Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny.',
            f'Dalej blado? Głowica może być zużyta. {KON}',
        ],
        f'{s}-docisk': [
            f'Czy w twojej Zebrze {m} etykiety uciekają na bok albo jedna strona druku jest jaśniejsza?',
            'Najpierw prowadnica. Dosuń ją tak, żeby tylko dotykała krawędzi etykiet.',
            'Dalej to samo? Ustaw docisk głowicy. Nad głowicą są dwa dociski: wewnętrzny przy ściance i zewnętrzny.',
            'Obróć dźwignię do góry. Rozstaw dociski dwa i pół centymetra od brzegów etykiet i dokręć ich nakrętki.',
            'Etykiety jadą w lewo? Zwiększ docisk zewnętrzny. Jadą w prawo? Zwiększ wewnętrzny.',
            'Druk jest jaśniejszy po lewej? Zwiększ wewnętrzny. Po prawej? Zwiększ zewnętrzny.',
            'Poluzuj górną nakrętkę i obróć dolną w prawo. Potem przytrzymaj dolną i dokręć górną.',
            'Docisk ma być najmniejszy, przy którym druk jest wyraźny. Za mocny zużywa głowicę.',
            'Etykiety idą prosto, a druk jest równy? Gotowe.',
            f'Nic nie pomaga? Głowica albo wałek mogą być źle zamontowane. {KON}',
        ],
        f'{s}-marszczenie-tasmy': [
            f'Czy taśma barwiąca w twojej Zebrze {m} się marszczy, a na etykietach są szare skośne kreski?',
            'Najpierw załóż taśmę od nowa. Podnieś pokrywę i obróć dźwignię do góry.',
            'Taśma ma być szersza niż etykiety, a farba ma być na zewnątrz rolki.',
            'Wsuń rolkę aż do ścianki. Przeprowadź taśmę pod głowicą i nawiń na drugi trzpień. Zrób kilka obrotów.',
            'Dalej się marszczy? Zobacz, w którą stronę biegną zmarszczki.',
            'Od lewego dołu do prawej góry? Zwiększ docisk zewnętrzny. Od lewej góry do prawego dołu? Wewnętrzny.',
            'Zmarszczki są w środku? Przesuń oba dociski bliżej środka etykiety.',
            ('Obniż też Darkness. Za wysokie zaczernienie może przepalić taśmę.', 'Obniż też zaczernienie. Za wysokie może przepalić taśmę.'),
            'Taśma jest gładka? Gotowe.',
            f'Dalej się marszczy? Głowica albo wałek mogą być źle zamontowane. {KON}',
        ],
        f'{s}-head-over-temp': [
            (f'Czy twoja Zebra {m} stanęła w połowie pracy, a STATUS świeci na żółto?', f'Czy twoja Zebra {m} stanęła w połowie pracy, a status świeci na żółto?'),
            ('Na ekranie jest komunikat „Head Over Temp”. Głowica jest za gorąca, więc druk stanął.', 'Na ekranie jest komunikat: {Head Over Temp}. Głowica jest za gorąca, więc druk stanął.'),
            'Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej.',
            'Komunikat wraca? Daj drukarce powietrze. Zostaw wolne miejsce dookoła i nie podkładaj pod nią nic miękkiego.',
            'W pomieszczeniu może być najwyżej czterdzieści stopni.',
            ('Potem zwolnij druk. Wybierz Print, Print Quality, Print Speed i ustaw mniejszą liczbę.', 'Potem zwolnij druk. Wybierz druk, jakość druku, prędkość druku i ustaw mniejszą liczbę.'),
            ('Sprawdź też Darkness. Ustaw najniższe, przy którym druk jest wyraźny.', 'Sprawdź też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny.'),
            ('STATUS znowu jest zielony? Drukuj dalej.', 'Status znowu jest zielony? Drukuj dalej.'),
            f'Komunikat wraca, chociaż głowica jest chłodna? {KON}',
        ],
        f'{s}-head-under-temp': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Head Under Temp”, a STATUS miga na żółto?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Head Under Temp}}, a status miga na żółto?'),
            'Głowica jest za zimna. Najczęściej w pomieszczeniu jest po prostu za chłodno.',
            'Drukuj dalej. Głowica nagrzeje się w trakcie pracy, a komunikat zniknie.',
            'Komunikat zostaje? Przenieś drukarkę w cieplejsze miejsce. Z taśmą barwiącą potrzebuje co najmniej pięciu stopni.',
            'Bez taśmy, na etykietach termicznych, wystarczy zero stopni.',
            ('Ekran pokazuje na zmianę „Head Under Temp” i „Head Thermistor Fault”?', 'Ekran pokazuje na zmianę: {Head Under Temp}, i: {Head Thermistor Fault}?'),
            'Winny jest kabel głowicy albo jej czujnik temperatury. Nie dotykaj głowicy, może być bardzo gorąca.',
            f'To naprawa w serwisie. {KON}',
        ],
        f'{s}-cutter-error': [
            (f'Czy twoja Zebra {m} z gilotyną pokazuje komunikat „Cutter Error”?', f'Czy twoja Zebra {m} z gilotyną pokazuje komunikat: {{Cutter Error}}?'),
            ('Ostrze stanęło na drodze etykiet, a STATUS świeci na czerwono.', 'Ostrze stanęło na drodze etykiet, a status świeci na czerwono.'),
            'Wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami.',
            'Podnieś pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę.',
            'Patyczkiem z alkoholem izopropylowym przetrzyj ostrze i górną krawędź tnącą. Poczekaj, aż wyschnie.',
            'Potem nałóż cienką warstwę oleju silikonowego. Nadmiar zetrzyj, żeby nie trafił na głowicę ani wałek.',
            'Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce.',
            'Komunikat zniknął? Gotowe.',
            f'Błąd wraca? Gilotyna wymaga naprawy. {KON}',
        ],
        f'{s}-biale-linie': [
            f'Czy twoja Zebra {m} zostawia na etykietach białe pionowe linie?',
            'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
            'Czasem jest tylko brudny. Podnieś pokrywę, obróć dźwignię do góry, wyjmij taśmę i etykiety.',
            'Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę.',
            'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca. Wyczyść też wałek.',
            'Obejrzyj też taśmę barwiącą. Pomarszczona zostawia puste pasy.',
            ('Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet.', 'Teraz test. Wyłącz drukarkę, przytrzymaj pauzę i włącz ją. Wydrukuje piętnaście etykiet.'),
            'Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy.',
            f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
        ],
        f'{s}-out-of-memory': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Out of Memory”?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Out Of Memory}}?'),
            'Drukarce zabrakło pamięci. Ekran mówi, czego nie zapisała: grafiki, formatu albo czcionki.',
            'Sprawdź szerokość druku. Fabrycznie obejmuje całą głowicę i zajmuje pamięć na próżno.',
            ('Wybierz Print, Print Quality, Label Width i wpisz szerokość swojej etykiety.', 'Wybierz druk, jakość druku, szerokość etykiety i wpisz szerokość swojej etykiety.'),
            'Odchudź też projekt etykiety: mniej dużych grafik i czcionek.',
            'Sprawdź, czy program nie zapisuje danych w pamięci, której drukarka nie ma, na przykład na karcie.',
            'Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe.',
            f'Komunikat wraca? {KON}',
        ],
        f'{s}-brak-sieci': [
            f'Czy twoja Zebra {m} nie ma sieci, a zamiast adresu pokazuje same zera?',
            ('Adres sprawdzisz na ekranie, w zakładce Printer Info. Same zera znaczą: drukarka nie dostała adresu.', 'Adres sprawdzisz na ekranie, w zakładce z informacjami o drukarce. Same zera znaczą: drukarka nie dostała adresu.'),
            ('Spójrz na diodę NETWORK. Nie świeci? Drukarka nie widzi kabla.', 'Spójrz na diodę sieci. Nie świeci? Drukarka nie widzi kabla.'),
            'Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla.',
            ('NETWORK świeci na czerwono? Kabel jest, ale sieć nie działa.', 'Dioda sieci świeci na czerwono? Kabel jest, ale sieć nie działa.'),
            ('Wybierz Connection, Wired i sprawdź Wired IP Protocol. Zwykle ma być DHCP.', 'Wybierz połączenie, sieć przewodową i sprawdź protokół adresu. Zwykle ma być DHCP.'),
            ('Potrzebujesz stałego adresu? Ustaw Permanent i wpisz adres. Na koniec zrób Reset Network.', 'Potrzebujesz stałego adresu? Ustaw adres stały i wpisz go. Na koniec zrób reset sieci.'),
            ('Nie możesz nic zmienić? Drukarki kupione od sierpnia 2025 roku mają tryb chroniony. Potrzebne jest hasło.', 'Nie możesz nic zmienić? Drukarki kupione od sierpnia dwa tysiące dwudziestego piątego roku mają tryb chroniony. Potrzebne jest hasło.'),
            f'Sieć dalej nie działa? {KON}',
        ],
        # Dorobione 22.12.2026 na prośbę Jakuba („Tak, dorób”): pięć usterek, które miała seria ZT411, a których brakowało tutaj
        f'{s}-nie-wlacza-sie': [
            f'Czy twoja Zebra {m} nie włącza się, a ekran jest czarny?',
            'Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona.',
            'Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko.',
            'Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę.',
            'Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany.',
            'Włącz drukarkę. Zapalają się diody, a po chwili ekran? Gotowe.',
            'Świecą wszystkie diody, a ekran jest pusty? Wyłącz drukarkę i włącz ją jeszcze raz.',
            'Dalej nic? W środku mógł poluzować się kabel panelu. Mógł też zepsuć się zasilacz albo płyta główna.',
            f'Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. {KON}',
        ],
        f'{s}-nie-podaje-etykiet': [
            (f'Czy twoja Zebra {m} nie podaje etykiet albo pokazuje komunikat „Paper Jam”?', f'Czy twoja Zebra {m} nie podaje etykiet albo pokazuje komunikat: {{Paper Jam}}?'),
            ('Naciśnij FEED. Drukarka powinna wysunąć jedną pustą etykietę.', 'Naciśnij przycisk wysuwu. Drukarka powinna wysunąć jedną pustą etykietę.'),
            'Wałek się kręci, a etykieta stoi? Coś blokuje jej drogę.',
            'Podnieś pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca.',
            'Etykieta owinęła się na wałku? Odwiń ją powoli palcami. Żadnych noży ani śrubokrętów.',
            'Potem zetrzyj klej patyczkiem z alkoholem izopropylowym. Obracaj przy tym wałek ręką.',
            ('Załóż etykiety od nowa: z rolki pod napinaczem, przez czujnik i pod głowicą. Obróć dźwignię w dół i naciśnij FEED.', 'Załóż etykiety od nowa: z rolki pod napinaczem, przez czujnik i pod głowicą. Obróć dźwignię w dół i naciśnij przycisk wysuwu.'),
            'Etykieta wychodzi równo? Gotowe.',
            f'Wałek w ogóle się nie kręci? To silnik, koła zębate albo elektronika. {KON}',
        ],
        f'{s}-kody-sie-nie-skanuja': [
            f'Czy skaner nie czyta kodów z twojej drukarki Zebra {m}?',
            'Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny.',
            'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
            ('Wejdź w Menu, Print, Print Quality, Darkness. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę.', 'Wejdź w menu, druk, jakość druku, zaczernienie. Zmieniaj liczbę po trochu i po każdej zmianie wydrukuj etykietę.'),
            'Zostaw najniższą liczbę, przy której kreski są czarne i równe.',
            ('Dalej nieostro? Zwolnij drukowanie. Print Speed jest w tym samym menu.', 'Dalej nieostro? Zwolnij drukowanie. Prędkość druku jest w tym samym menu.'),
            'Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
            'Skaner pika? Gotowe.',
            f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
        ],
        f'{s}-drukuje-co-druga-etykiete': [
            f'Czy twoja Zebra {m} pomija co drugą etykietę albo drukuje na przerwie?',
            'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
            ('Wejdź w Menu, Print, Print Quality. Label Type ma pasować do etykiet. Te z przerwami to Gap/Notch.', 'Wejdź w menu, druk, jakość druku. Rodzaj etykiet ma pasować do tych, które masz. Te z przerwami to: {Gap Notch}.'),
            ('Teraz w Sensors wybierz Manual Calibration i Start Calibration. Ekran poprowadzi cię krok po kroku.', 'Teraz w czujnikach wybierz ręczną kalibrację i start. Ekran poprowadzi cię krok po kroku.'),
            'Najważniejsza chwila: w czujniku leży sam podkład, bez etykiety. Drukarka mierzy przerwę.',
            'Potem wraca etykieta. Od teraz drukarka widzi różnicę i wie, gdzie zacząć.',
            'Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga.',
            'Sprawdź też etykiety. Przerwa między nimi musi mieć od dwóch do czterech milimetrów.',
            'Każda etykieta trafia w swoje miejsce? Gotowe.',
            f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
        ],
        f'{s}-nie-rozpoznaje-glowicy': [
            (f'Czy twoja Zebra {m} pokazuje komunikat „Head Identification Failed”?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Head Identification Failed}}?'),
            ('Drukarka nie rozpoznaje głowicy. Diody STATUS, PAUSE i DATA świecą na czerwono.', 'Drukarka nie rozpoznaje głowicy. Trzy diody: status, pauza i dane, świecą na czerwono.'),
            'Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz.',
            'Komunikat wraca? Sprawdź, czy ktoś ostatnio wymieniał głowicę. Potrzebna jest oryginalna głowica Zebry.',
            (f'{dpi[0]} Weź taką samą, jaka była.', f'{dpi[1]} Weź taką samą, jaka była.'),
            ('Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: „Head Under Temp” albo „Head Thermistor Fault”.', 'Głowica jest oryginalna? Winny bywa też jej kabel. Luźny albo uszkodzony daje błędy: {Head Under Temp}, albo: {Head Thermistor Fault}.'),
            ('Nie ma komunikatu, ale STATUS miga na czerwono? Drukarka nie może odczytać, jaka to głowica.', 'Nie ma komunikatu, ale status miga na czerwono? Drukarka nie może odczytać, jaka to głowica.'),
            f'Głowicę i kabel wymienisz w serwisie. {KON}',
        ],
    }


def zd2x0(m: str) -> dict[str, list]:
    """Seria ZD220d, ZD220t, ZD230d i ZD230t (zlecenie Jakuba, 22.12.2026; model i lista 56 filmów zaakceptowane: „Akceptuję, rób filmy”).

    Fakty z „ZD200 Series Direct Thermal / Thermal Transfer Printer User Guide” (docs.zebra.com): Status Indicator, POWER/FEED Button Modes,
    Troubleshooting (Alert: Media Out, Printhead Open, Cut Error, Over Temp, Shutdown, Under Temp; Print Quality; Printer Locks-Up;
    Connectivity), Using the Movable Sensor, Loading Zebra Transfer Roll Ribbon, Out of Ribbon Detected, Cleaning.
    Drukarka nie ma ekranu ani podpisanych przycisków: FEED to przycisk ze strzałką, POWER to przycisk zasilania.
    Różnice: „d” drukuje bez taśmy barwiącej, „t” ma taśmę; tylko ZD230 bywa z obcinakiem i gniazdem sieciowym.
    """
    s = m.lower()
    t = m.endswith('t')
    KAL = 'Przytrzymaj przycisk ze strzałką. Dioda mignie raz, a potem dwa razy. Wtedy puść.'
    TEST = 'Przytrzymaj przycisk ze strzałką i puść po pierwszym mignięciu.'
    f = {
        f'{s}-brak-etykiet': [
            f'Czy twoja Zebra {m} miga na czerwono, a etykiety są w środku?',
            'Drukarka ich nie widzi. Winny bywa podkład albo czujnik.',
            'Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. Pociągnij dwa żółte zatrzaski i otwórz pokrywę.',
            'Czy na podkładzie nie brakuje etykiety? Jeśli tak, przeciągnij go dalej, aż następna przykryje wałek.',
            'Teraz czujnik. To mały żółty suwak pod etykietami. Przy etykietach z przerwami ma stać na środku.',
            'Etykiety mają czarny znacznik albo wycięcie? Ustaw czujnik dokładnie pod nim.',
            'Przetrzyj czujnik suchym patyczkiem. Dosuń żółte prowadnice do rolki i zamknij pokrywę.',
            f'Drukarka musi zmierzyć etykiety. {KAL}',
            'Dioda świeci na zielono? Możesz drukować.',
            f'Dalej miga? Czujnik może być uszkodzony. {KON}',
        ],
        f'{s}-otwarta-pokrywa': [
            f'Czy twoja Zebra {m} miga na czerwono, chociaż pokrywa jest zamknięta?',
            'Zatrzaski są dwa, po jednym z każdej strony. Wystarczy, że jeden nie trzyma, i drukarka stoi.',
            'Połóż dłonie na przednich rogach pokrywy i naciśnij oba naraz. Mają kliknąć dwa zatrzaski.',
            'Nie klika? Pociągnij żółte zatrzaski do siebie i otwórz pokrywę.',
            ('Sprawdź rolkę. Może mieć najwyżej 12,7 centymetra średnicy. Większa nie zmieści się pod pokrywą.', 'Sprawdź rolkę. Może mieć najwyżej dwanaście i siedem dziesiątych centymetra średnicy. Większa nie zmieści się pod pokrywą.'),
            'Zobacz też, czy rolka i taśma barwiąca siedzą do końca na swoich miejscach.' if t else 'Zobacz też, czy rolka siedzi między uchwytami, a etykiety leżą płasko.',
            'Zamknij pokrywę i jeszcze raz dociśnij oba przednie rogi.',
            'Dioda świeci na zielono? Możesz drukować.',
            f'Dalej miga na czerwono? Zatrzask albo czujnik pokrywy może być uszkodzony. {KON}',
        ],
        f'{s}-puste-etykiety': [
            f'Czy twoja Zebra {m} wysuwa etykiety, ale są całkiem puste?',
            'Zacznij od taśmy barwiącej. To z niej farba przechodzi na etykietę.',
            'Otwórz pokrywę. Taśma się skończyła? Nowa rolka idzie na dół, a pusta gilza na górę.',
            'Taśma jest, a druku nie ma? Może leżeć odwrotnie. Farba ma dotykać etykiety, a nie głowicy.',
            'Zrób test. Połóż taśmę na kartce i zarysuj ją paznokciem. Ślad zostawia strona z farbą.',
            'Sprawdź sterownik w komputerze. Z taśmą barwiącą druk ma być termotransferowy.',
            'Masz etykiety termiczne? Wyjmij taśmę i wybierz druk termiczny.',
            f'Zamknij pokrywę i wydrukuj test. {TEST}',
            'Na etykiecie są napisy? Gotowe.',
            f'Test też jest pusty? Nie działa głowica albo elektronika. {KON}',
        ] if t else [
            f'Czy twoja Zebra {m} wysuwa etykiety, ale są całkiem puste?',
            'Ta drukarka nie używa farby. Grzeje etykietę, a ona sama ciemnieje. Potrzebuje etykiet termicznych.',
            'Zrób test. Szybko i mocno zarysuj etykietę paznokciem.',
            'Jest czarny ślad? Etykieta jest dobra. Nie ma śladu? Załóż etykiety termiczne.',
            'Ślad jest, a wydruk pusty? Rolka może leżeć odwrotnie. Otwórz pokrywę.',
            'Strona do druku ma być na górze, od strony głowicy. Obróć rolkę i załóż ją od nowa.',
            'Przetrzyj głowicę patyczkiem z alkoholem, od środka na zewnątrz. Odczekaj minutę.',
            f'Zamknij pokrywę i wydrukuj test. {TEST}',
            'Na etykiecie są napisy? Gotowe.',
            f'Test też jest pusty? Nie działa głowica albo elektronika. {KON}',
        ],
        f'{s}-blady-wydruk': [
            f'Czy twoja Zebra {m} drukuje blado, a kody ledwo widać?',
            'Zacznij od głowicy. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca.',
            'Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Potem odczekaj minutę.',
            'Czyść głowicę co pięć rolek etykiet.',
            'Dalej blado? W sterowniku podnieś zaczernienie o kilka kroków i zmniejsz prędkość druku.',
            'Sprawdź też taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii.' if t else 'Sprawdź też etykiety. Załóż nową rolkę i porównaj wydruk.',
            'Obejrzyj zasilacz. Ma być ten, który był z drukarką. Inny może być za słaby.',
            'Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny.',
            f'Dalej blado? Głowica może być zużyta. {KON}',
        ],
        f'{s}-biale-linie': [
            f'Czy twoja Zebra {m} zostawia na etykietach białe linie?',
            'Głowica drukuje rzędem ponad ośmiuset małych punktów. Biała linia to punkt, który nie grzeje.',
            'Czasem jest tylko brudny. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca.',
            'Patyczkiem z alkoholem przetrzyj głowicę od środka na zewnątrz.',
            'Wyczyść też wałek. Obracaj go i zbieraj klej.',
            'Obejrzyj taśmę barwiącą. Pomarszczona też zostawia białe miejsca.' if t else 'Odczekaj minutę, aż alkohol wyschnie.',
            f'Zamknij pokrywę i wydrukuj test. {TEST}',
            'Linia zniknęła? Gotowe. Czyść głowicę co pięć rolek etykiet.',
            f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
        ],
        f'{s}-przegrzana-glowica': [
            f'Czy twoja Zebra {m} stanęła w połowie pracy i miga na żółto?',
            'Głowica jest za gorąca. Drukarka zrobiła przerwę, żeby ostygła.',
            'Nic nie wyłączaj. Gdy głowica ostygnie, drukarka sama ruszy dalej.',
            'Nie dotykaj teraz głowicy, bo może poparzyć.',
            'Dzieje się to często? Podziel duże zadania na mniejsze.',
            'Odsuń drukarkę od słońca. W pomieszczeniu może być najwyżej czterdzieści stopni.',
            'Zostaw też wolne miejsce dookoła i nie podkładaj pod drukarkę nic miękkiego.',
            'Dioda świeci na zielono? Drukuj dalej.',
            f'Dioda miga dwa razy na czerwono i raz na zielono? To już awaria. {KON}',
        ],
        f'{s}-zimna-glowica': [
            f'Czy twoja Zebra {m} stoi w zimnym pomieszczeniu i nie drukuje?',
            'Głowica może być za zimna. Drukarka potrzebuje co najmniej pięciu stopni.',
            'Wyłącz ją. Przytrzymaj przycisk zasilania przez pięć sekund.',
            'Przenieś drukarkę w cieplejsze miejsce i zostaw, niech ogrzeje się sama.',
            'Nie używaj suszarki ani grzejnika. Przy nagłym ogrzaniu w środku skrapla się woda.',
            'Dopiero ciepłą drukarkę włącz krótkim naciśnięciem.',
            'Wydruk jest wyraźny? Gotowe.',
            'Drukarka jest ciepła, a błąd wraca? Wyłącz ją i włącz jeszcze raz.',
            f'To nie pomaga? Uszkodzony może być czujnik temperatury w głowicy. {KON}',
        ],
        f'{s}-awaria-glowicy': [
            f'Czy dioda w twojej drukarce Zebra {m} miga dwa razy na czerwono i raz na zielono?',
            'To poważny błąd. Głowica jest mocno przegrzana albo zepsuła się głowica lub silnik.',
            'Drukarka sama już nie ruszy. Trzeba ją wyłączyć.',
            'Przytrzymaj przycisk zasilania przez pięć sekund. Poczekaj, aż dioda zgaśnie.',
            'Daj drukarce ostygnąć i nie dotykaj głowicy.',
            'Teraz włącz drukarkę krótkim naciśnięciem.',
            'Dioda świeci na zielono? Wydrukuj jedną etykietę na próbę.',
            'Duże zadania dziel na mniejsze i nie stawiaj drukarki w słońcu.',
            f'Te same błyski wracają? Tego nie naprawisz sam. {KON}',
        ],
        f'{s}-co-druga-etykieta': [
            f'Czy twoja Zebra {m} pomija co drugą etykietę?',
            'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
            'Otwórz pokrywę i znajdź czujnik, mały żółty suwak. Przy etykietach z przerwami ma stać na środku.',
            'Zamknij pokrywę, aż klikną oba zatrzaski.',
            KAL,
            'Drukarka wysuwa etykiety i mierzy przerwy między nimi.',
            'Nie trzymaj dłużej. Po trzech kolejnych mignięciach wracają ustawienia fabryczne.',
            'Sprawdź też wysokość etykiety w sterowniku. Ma być taka jak na rolce.',
            'Każda etykieta jest zadrukowana? Gotowe.',
            f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
        ],
        f'{s}-przesuniety-wydruk': [
            f'Czy w twojej drukarce Zebra {m} wydruk przesuwa się i wchodzi na następną etykietę?',
            'Winna jest zwykle jedna z trzech rzeczy: rolka, czujnik albo wałek.',
            'Otwórz pokrywę i dosuń prowadnice do rolki, ale jej nie ściskaj.',
            'Ustaw czujnik. Przy przerwach między etykietami na środku, przy czarnym znaczniku dokładnie pod nim.',
            'Wyczyść wałek patyczkiem z alkoholem. Brudny się ślizga, a wydruk jest ściśnięty.',
            f'Zamknij pokrywę i skalibruj drukarkę. {KAL}',
            'Sprawdź też rozmiar etykiety w sterowniku. Ma być taki jak na rolce.',
            'Wydruk trafia w etykietę? Gotowe.',
            f'Dalej się przesuwa? Wałek może być zużyty. {KON}',
        ],
        f'{s}-zawieszona': [
            f'Czy twoja drukarka Zebra {m} świeci na żółto i na nic nie reaguje?',
            'Drukarka się zawiesiła. Przytrzymaj przycisk zasilania przez pięć sekund, aż zgaśnie.',
            'Nie gaśnie? Wyjmij kabel zasilania, poczekaj chwilę i podłącz go z powrotem.',
            'Włącz drukarkę krótkim naciśnięciem.',
            'Zawiesza się znowu? Przywróć ustawienia fabryczne. Przytrzymaj przycisk ze strzałką.',
            'Dioda mignie raz, potem dwa razy, a na końcu trzy razy. Dopiero wtedy puść.',
            'To kasuje twoje ustawienia, więc potem skalibruj etykiety od nowa.',
            'Nie pomogło? Wgraj oprogramowanie drukarki jeszcze raz, programem z naszej strony.',
            'Dioda świeci na zielono, a drukarka drukuje? Gotowe.',
            f'Dalej się zawiesza? Uszkodzona może być płyta główna. {KON}',
        ],
        f'{s}-nie-widzi-usb': [
            f'Czy komputer nie widzi twojej drukarki Zebra {m}, podłączonej kablem USB?',
            'Zacznij od kabla. Wciśnij go do końca z obu stron: w drukarkę i w komputer.',
            'Omiń rozgałęziacz i spróbuj innego kabla. Najlepiej krótkiego, do dwóch metrów.',
            'Dalej nic? Winny bywa sterownik. Ważna jest kolejność: najpierw sterownik, potem drukarka.',
            'Wyłącz drukarkę i odłącz kabel USB.',
            ('Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Zainstaluj na komputerze program Zebry. Znajdziesz go na naszej stronie, w zakładce Sterowniki.'),
            'Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście.',
            'Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB.',
            'Wydrukuj etykietę testową. Dioda miga na zielono? Dane dochodzą do drukarki.',
            'Etykieta wyszła? Gotowe.',
            f'Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. {KON}',
        ],
    }
    if t:
        f |= {
            f'{s}-brak-tasmy': [
                f'Czy w twojej drukarce Zebra {m} skończyła się taśma barwiąca, a dioda miga na czerwono?',
                'Koniec taśmy jest srebrny. Drukarka go widzi i zatrzymuje druk.',
                'Nie wyłączaj jej, bo stracisz zaczęty wydruk. Pociągnij żółte zatrzaski i otwórz pokrywę.',
                'Zdejmij pełną rolkę z góry. Na jej miejsce przełóż pustą gilzę z dołu.',
                'Nową taśmę załóż na dół. Najpierw prawa strona, potem lewa, aż wycięcia wskoczą na miejsce.',
                'Przeprowadź taśmę przed głowicą i przyklej ją do górnej gilzy.',
                'Obróć górne pokrętło do tyłu, aż taśma będzie napięta.',
                'Zamknij pokrywę i raz naciśnij przycisk ze strzałką. Drukarka dokończy wydruk.',
                'Drukujesz na etykietach termicznych? Wyjmij taśmę i ustaw w sterowniku druk termiczny.',
                f'Taśma jest nowa, a dioda dalej miga? Czujnik może być uszkodzony. {KON}',
            ],
            f'{s}-marszczenie-tasmy': [
                f'Czy taśma barwiąca w twojej drukarce Zebra {m} marszczy się? Na etykietach widać wtedy ukośne kreski.',
                'W zmarszczce farba nie dotyka etykiety. Zostaje po niej jasny ślad.',
                'Otwórz pokrywę i obróć górne pokrętło do tyłu, aż taśma będzie gładka i napięta.',
                'Dalej się marszczy? Wyjmij taśmę i obejrzyj wycięcia w gilzach. Wytarte ślizgają się na trzpieniu.',
                'Pusta gilza na górze musi mieć taką samą średnicę w środku jak gilza nowej taśmy.',
                'Taśma ma być szersza niż etykiety. Załóż ją prosto: prawa strona, potem lewa.',
                'Zamknij pokrywę i naciśnij przycisk ze strzałką. Po dwudziestu centymetrach taśma się wyprostuje.',
                'Kreski zniknęły? Gotowe.',
                f'Dalej się marszczy? Głowica może dociskać nierówno. {KON}',
            ],
        }
    if m.startswith('ZD230'):
        f |= {
            f'{s}-blad-obcinaka': [
                f'Czy twoja Zebra {m} z obcinakiem stanęła i miga na czerwono?',
                'Nóż stanął w połowie drogi. Zatrzymała go etykieta, klej albo coś obcego.',
                'Przytrzymaj przycisk zasilania przez pięć sekund. Poczekaj, aż drukarka całkiem się wyłączy.',
                'Włącz ją krótkim naciśnięciem. Nóż sprawdzi, czy droga jest wolna.',
                'Nie wkładaj do szczeliny palców, patyczka ani śrubokręta. Alkoholu też nie.',
                'Dioda świeci na zielono? Wydrukuj i utnij jedną etykietę na próbę.',
                'Nóż ma ciąć w przerwie między etykietami. Gdy tnie przez etykietę, zbiera się na nim klej.',
                'Każdy odcinek ma mieć co najmniej dwa i pół centymetra.',
                f'Błąd wraca? W środku nie ma części, które wymienisz sam. {KON}',
            ],
            f'{s}-brak-sieci': [
                f'Czy twoja Zebra {m} jest podłączona kablem do sieci, ale komputery jej nie widzą?',
                'Spójrz na dwie małe diody przy gnieździe z tyłu. Nie świecą? Drukarka nie widzi kabla.',
                'Wciśnij kabel z obu stron, aż kliknie. Spróbuj też innego kabla i innego gniazda w routerze.',
                'Zielona świeci, a żółta miga? Kabel działa.',
                f'Teraz adres. {TEST} Wyjdzie raport z adresem drukarki.',
                ('Same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP.', 'Są same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP.'),
                ('Nie możesz zmienić ustawień? Drukarki kupione po 1 sierpnia 2025 roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło.', 'Nie możesz zmienić ustawień? Drukarki kupione po pierwszym sierpnia dwa tysiące dwudziestego piątego roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło.'),
                'Adres jest? Dodaj pod nim drukarkę w komputerze. Gotowe.',
                f'Sieć dalej nie działa? {KON}',
            ],
        }
    return f


def zt2x0(m: str) -> dict[str, list]:
    """Seria ZT220 i ZT230 (Jakub, 24.12.2026: „rozpoczęcie generowania wszystkich filmów”; wzór: zt230-brak-etykiet).

    Fakty: „ZT200 Series Industrial Printer User Guide” (docs.zebra.com) i artykuły pomocy Zebry (stare oprogramowanie, błąd zasilania).
    ZT230 ma jednobarwny ekran (dwa wiersze) i menu z ikonami, ZT220 tylko pięć diod: STATUS, PAUSE, DATA, SUPPLIES, NETWORK, i trzy przyciski.
    W każdym temacie oba modele mają tyle samo scen: jedna choreografia i jedno wspólne nagranie.
    """
    s = m.lower()
    e = m == 'ZT230'  # ma ekran

    def P(*cz):  # sklejenie kawałków; kawałek = tekst albo (na ekranie, czytane)
        x = [(c, c) if isinstance(c, str) else c for c in cz if c]
        a, b = ' '.join(c[0] for c in x), ' '.join(c[1] for c in x)
        return a if a == b else (a, b)

    KAL = ('Przytrzymaj PAUSE i CANCEL przez dwie sekundy.', 'Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy.')
    RAPORT = ('Przytrzymaj FEED i CANCEL przez dwie sekundy.', 'Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy.')
    OTW = 'Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca.'
    READY = ('Na ekranie jest „Printer Ready”? Gotowe.', 'Na ekranie jest komunikat: {Printer Ready}? Gotowe.') if e else ('Świeci tylko zielony STATUS? Gotowe.', 'Świeci tylko zielony status? Gotowe.')
    MENU = 'Naciśnij lewy przycisk pod ekranem i wejdź w ustawienia.'
    WERSJA = ('wersja 72.18.4 albo wcześniejsza.', 'wersja siedemdziesiąt dwa, osiemnaście, cztery, albo wcześniejsza.')

    f: dict[str, list] = {}
    # ---- A. drukarka zgłasza błąd ----
    f[f'{s}-brak-etykiet'] = [
        (f'Czy twoja Zebra {m} świeci na czerwono i pokazuje komunikat „Media Out”, chociaż etykiety są w środku?', f'Czy twoja Zebra {m} świeci na czerwono i pokazuje komunikat: {{Media Out}}, chociaż etykiety są w środku?')
        if e else f'Czy w twojej drukarce Zebra {m} świecą dwie czerwone diody, chociaż etykiety są w środku?',
        'To znaczy: brak etykiet. Drukarka nie widzi rolki. Widzi tylko to, co przechodzi przez ten czujnik.',
        OTW,
        'Wsuń etykiety w szczelinę czujnika, do samego końca. Potem dosuń prowadnicę, żeby tylko dotykała etykiet.',
        'W czujniku zbiera się kurz. Wydmuchaj go sprężonym powietrzem.',
        P(('Zamknij głowicę i naciśnij PAUSE.', 'Zamknij głowicę i naciśnij przycisk pauzy.'), 'Komunikat zniknął? Drukuj dalej.' if e else 'Czerwone diody zgasły? Drukuj dalej.'),
        P('Komunikat wraca?' if e else 'Diody wracają?', 'Skalibruj drukarkę.', KAL),
        ('Zdejmij kilka etykiet i wsuń w czujnik sam podkład. Wyjmij taśmę barwiącą, zamknij głowicę i naciśnij PAUSE.', 'Zdejmij kilka etykiet i wsuń w czujnik sam podkład. Wyjmij taśmę barwiącą, zamknij głowicę i naciśnij pauzę.'),
        ('Teraz wsuń w czujnik etykietę i załóż taśmę z powrotem. Zamknij głowicę i jeszcze raz naciśnij PAUSE.', 'Teraz wsuń w czujnik etykietę i załóż taśmę z powrotem. Zamknij głowicę i jeszcze raz naciśnij pauzę.'),
        READY,
        P('Komunikat dalej wraca?' if e else 'Czerwone diody dalej świecą?', f'Czujnik może być uszkodzony. {KON}'),
    ]
    f[f'{s}-brak-tasmy'] = [
        (f'Czy twoja Zebra {m} miga na czerwono i pokazuje komunikat „Ribbon Out”, chociaż taśma barwiąca jest w środku?', f'Czy twoja Zebra {m} miga na czerwono i pokazuje komunikat: {{Ribbon Out}}, chociaż taśma barwiąca jest w środku?')
        if e else f'Czy w twojej drukarce Zebra {m} miga czerwona dioda, chociaż taśma barwiąca jest w środku?',
        'To znaczy: brak taśmy. Czujnik po prostu jej nie widzi.' if e else ('Miga czwarta dioda, SUPPLIES. To znaczy: brak taśmy. Czujnik po prostu jej nie widzi.', 'Miga czwarta dioda. To znaczy: brak taśmy. Czujnik po prostu jej nie widzi.'),
        OTW,
        'Rolkę taśmy i pustą gilzę wsuń na trzpienie, aż do samej ścianki.',
        'Przeciągnij taśmę pod głowicą, tuż przy ściance. Tylko tam widzi ją czujnik.',
        ('Nawiń ją na gilzę i zrób kilka obrotów. Opuść dźwignię, aż zablokuje głowicę, i naciśnij PAUSE.', 'Nawiń ją na gilzę i zrób kilka obrotów. Opuść dźwignię, aż zablokuje głowicę, i naciśnij pauzę.'),
        P('Komunikat wraca?' if e else 'Dioda dalej miga?', 'Skalibruj drukarkę.', KAL),
        ('Najpierw sam podkład w czujniku i taśma odłożona na bok. Potem etykieta i taśma na miejscu. Za każdym razem zamknij głowicę i naciśnij PAUSE.', 'Najpierw sam podkład w czujniku i taśma odłożona na bok. Potem etykieta i taśma na miejscu. Za każdym razem zamknij głowicę i naciśnij pauzę.'),
        P('Masz etykiety termiczne? Drukują bez taśmy.', 'W ustawieniach na ekranie wybierz druk termiczny.' if e else 'W sterowniku na komputerze wybierz druk termiczny.'),
        READY,
        P('Komunikat dalej wraca?' if e else 'Dioda dalej miga?', f'Czujnik taśmy może być uszkodzony. {KON}'),
    ]
    f[f'{s}-tasma-w-trybie-bez-tasmy'] = [
        (f'Czy twoja Zebra {m} miga na żółto i pokazuje komunikat „Ribbon In”?', f'Czy twoja Zebra {m} miga na żółto i pokazuje komunikat: {{Ribbon In}}?')
        if e else f'Czy w twojej drukarce Zebra {m} świeci żółta dioda, a druga miga?',
        'Taśma barwiąca jest założona, ale drukarka ma ustawiony druk bez taśmy.',
        'Możesz drukować dalej, ale sprawdź, jakie masz etykiety. Szybko zarysuj jedną paznokciem.',
        'Została ciemna kreska? To etykiety termiczne. Taśma jest niepotrzebna.',
        'Otwórz pokrywę i podnieś głowicę. Przetnij taśmę i zsuń obie rolki z trzpieni.',
        ('Opuść dźwignię, aż zablokuje głowicę, i naciśnij PAUSE.', 'Opuść dźwignię, aż zablokuje głowicę, i naciśnij pauzę.'),
        'Nie ma ciemnej kreski? Te etykiety potrzebują taśmy. Zostaw ją i zmień ustawienie.',
        f'{MENU} Znajdź rodzaj druku i wybierz druk z taśmą.' if e else 'Otwórz na komputerze ustawienia sterownika i wybierz druk termotransferowy, czyli z taśmą.',
        READY,
        P('Komunikat zostaje?' if e else 'Żółta dioda dalej miga?', f'Czujnik taśmy może być uszkodzony. {KON}'),
    ]
    f[f'{s}-otwarta-glowica'] = [
        (f'Czy twoja Zebra {m} pokazuje komunikat „Head Open”, chociaż głowica jest zamknięta?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Head Open}}, chociaż głowica jest zamknięta?')
        if e else f'Czy twoja Zebra {m} świeci naraz na czerwono i na żółto?',
        'To znaczy: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.' if e else ('Czerwony STATUS i żółta PAUSE znaczą: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.', 'Czerwony status i żółta pauza znaczą: głowica jest otwarta. Dopóki nie zamknie się do końca, drukarka stoi.'),
        'Otwórz pokrywę i obróć dźwignię do góry. Uważaj, głowica może być gorąca.',
        'Sprawdź, czy nic pod nią nie leży. Wyjmij pogięte etykiety i wygładź taśmę.',
        'Teraz obróć dźwignię w dół, do samego końca. Ma zablokować głowicę.',
        ('Komunikat zniknął? Naciśnij PAUSE i drukuj dalej.', 'Komunikat zniknął? Naciśnij pauzę i drukuj dalej.') if e else ('STATUS jest zielony? Naciśnij PAUSE i drukuj dalej.', 'Status jest zielony? Naciśnij pauzę i drukuj dalej.'),
        'Komunikat nie znika? Drukarka dalej nie widzi, że głowica jest zamknięta.' if e else 'Masz drukarkę z gilotyną? Te same diody świecą też, gdy zatnie się ostrze.',
        f'Nie działa czujnik zamknięcia głowicy. To naprawa w serwisie. {KON}' if e else f'Dalej nic? Nie działa czujnik zamknięcia głowicy. To naprawa w serwisie. {KON}',
    ]
    f[f'{s}-przegrzana-glowica'] = [
        f'Czy twoja Zebra {m} stanęła w połowie pracy i świeci na żółto?',
        ('Na ekranie jest komunikat „Print Head Overtemp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę.', 'Na ekranie jest komunikat: {Print Head Over Temp}. Głowica jest za gorąca, więc drukarka zrobiła przerwę.')
        if e else ('Żółty STATUS znaczy: głowica jest za gorąca. Drukarka zrobiła przerwę.', 'Żółty status znaczy: głowica jest za gorąca. Drukarka zrobiła przerwę.'),
        'Poczekaj i nie dotykaj głowicy, bo może poparzyć. Gdy ostygnie, drukarka sama ruszy dalej.',
        'Dzieje się to często? Zostaw wolne miejsce z każdej strony i nie podkładaj pod drukarkę nic miękkiego.',
        'W pomieszczeniu może być najwyżej czterdzieści stopni.',
        f'Potem zwolnij druk. {MENU} Zmniejsz prędkość druku.' if e else 'Potem zwolnij druk. W sterowniku na komputerze zmniejsz prędkość.',
        'Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny.',
        ('STATUS znowu jest zielony? Drukuj dalej.', 'Status znowu jest zielony? Drukuj dalej.'),
        P('Głowica jest chłodna, a komunikat wraca?' if e else 'Głowica jest chłodna, a żółta dioda dalej świeci?', f'Nie działa jej czujnik temperatury albo kabel. {KON}'),
    ]
    f[f'{s}-zimna-glowica'] = [
        (f'Czy twoja Zebra {m} miga na żółto i pokazuje komunikat „Head Cold”?', f'Czy twoja Zebra {m} miga na żółto i pokazuje komunikat: {{Head Cold}}?')
        if e else f'Czy w twojej drukarce Zebra {m} dioda STATUS miga na żółto?',
        'Głowica jest za zimna. Najczęściej w pomieszczeniu jest po prostu za chłodno.',
        'Drukuj dalej. Głowica nagrzeje się w trakcie pracy.',
        P('Komunikat zostaje?' if e else 'Dioda dalej miga?', 'Przenieś drukarkę w cieplejsze miejsce. Z taśmą barwiącą potrzebuje co najmniej pięciu stopni.'),
        'Bez taśmy, na etykietach termicznych, wystarczy zero stopni.',
        'Jest ciepło, a komunikat zostaje? Winny bywa kabel głowicy albo jej czujnik temperatury.' if e else 'Jest ciepło, a dioda miga? Może przegrzewać się zasilacz albo płyta główna. Wyłącz drukarkę i daj jej ostygnąć.',
        'Nie dotykaj wtedy głowicy. Mimo tego komunikatu może być bardzo gorąca.' if e else 'Nie dotykaj wtedy głowicy. Ona też może być bardzo gorąca.',
        ('STATUS świeci na zielono i nie miga? Drukuj dalej.', 'Status świeci na zielono i nie miga? Drukuj dalej.'),
        P('Komunikat wraca?' if e else 'Dioda znowu miga?', f'Głowica albo elektronika wymaga naprawy. {KON}'),
    ]
    f[f'{s}-nieoryginalna-glowica'] = [
        (f'Czy twoja Zebra {m} świeci na czerwono i pokazuje komunikat „PH Not Authenticated”?', f'Czy twoja Zebra {m} świeci na czerwono i pokazuje komunikat: {{Print Head Not Authenticated}}?')
        if e else f'Czy w twojej drukarce Zebra {m} świecą naraz trzy czerwone diody?',
        'To znaczy: głowica nie jest oryginalna. Drukarka jej nie przyjmuje i stoi.' if e else ('Świecą STATUS, PAUSE i DATA. To znaczy: głowica nie jest oryginalna i drukarka jej nie przyjmuje.', 'Świecą status, pauza i dane. To znaczy: głowica nie jest oryginalna i drukarka jej nie przyjmuje.'),
        'Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz.',
        P('Komunikat wraca?' if e else 'Diody wracają?', 'Sprawdź, czy ktoś ostatnio wymieniał głowicę. Zamiennik nie zadziała.'),
        'Potrzebna jest oryginalna głowica Zebry.',
        'Są dwie wersje: 203 i 300 dpi. Weź taką samą, jaka była.',
        'Głowica jest oryginalna? Winny bywa też jej kabel: luźny albo uszkodzony.',
        P('Po naprawie', ('na ekranie jest „Printer Ready” i świeci tylko zielony STATUS.', 'na ekranie jest komunikat: {Printer Ready}, i świeci tylko zielony status.') if e else ('świeci tylko zielony STATUS. Drukarka znowu pracuje.', 'świeci tylko zielony status. Drukarka znowu pracuje.')),
        f'Głowicę i kabel wymienisz w serwisie. {KON}',
    ]
    f[f'{s}-nie-rozpoznaje-glowicy'] = [
        (f'Czy w twojej drukarce Zebra {m} STATUS miga na czerwono?', f'Czy w twojej drukarce Zebra {m} dioda STATUS miga na czerwono?'),
        ('Drukarka nie może odczytać, jaką ma głowicę: 203 czy 300 dpi.', 'Drukarka nie może odczytać, jaką ma głowicę: dwieście trzy czy trzysta dpi.'),
        'Bez tego nie wie, ile punktów ma zapalić, więc nie drukuje.',
        'Wyłącz drukarkę, poczekaj pół minuty i włącz ją jeszcze raz.',
        'Dalej miga? Głowicę łączą z drukarką dwa kable: zasilanie i dane. Wystarczy, że jeden jest luźny.',
        'Nie wpinaj ich przy włączonej drukarce. Zwarcie może uszkodzić głowicę.',
        'Ktoś wymieniał głowicę? Musi być oryginalna i w tej samej wersji co poprzednia.',
        ('STATUS świeci na zielono i nie miga? Gotowe.', 'Status świeci na zielono i nie miga? Gotowe.'),
        f'Dalej miga? Uszkodzony może być kabel, głowica albo płyta główna. {KON}',
    ]
    f[f'{s}-blad-gilotyny'] = [
        (f'Czy twoja Zebra {m} z gilotyną stanęła i pokazuje komunikat „Cut Error”?', f'Czy twoja Zebra {m} z gilotyną stanęła i pokazuje komunikat: {{Cut Error}}?')
        if e else f'Czy twoja Zebra {m} z gilotyną stanęła i świeci na czerwono i na żółto?',
        'Ostrze zatrzymało się na drodze etykiet.' if e else 'Ostrze zatrzymało się na drodze etykiet. Te same diody świecą przy otwartej głowicy, więc najpierw ją dociśnij.',
        'Wyłącz drukarkę i wyjmij kabel z gniazdka. Ostrze jest ostre, nie dotykaj go palcami.',
        'Otwórz pokrywę i wyjmij etykiety z gilotyny. Odkręć śrubę i zdejmij osłonę.',
        'Ostrze się schowało? Obróć śrubę silnika, aż będzie widać je całe.',
        'Patyczkiem z alkoholem izopropylowym zetrzyj klej z ostrza i z górnej krawędzi. Poczekaj, aż wyschnie.',
        'Nałóż cienką warstwę oleju silikonowego. Nadmiar zetrzyj, żeby nie trafił na głowicę ani na wałek.',
        'Załóż osłonę, dokręć śrubę, podłącz kabel i włącz drukarkę. Ostrze samo wróci na miejsce.',
        P(READY, 'Czyść gilotynę co dwie, trzy rolki etykiet.'),
        f'Błąd wraca? Gilotyna wymaga naprawy. {KON}',
    ]
    # ---- B. uruchamianie ----
    f[f'{s}-nie-wlacza-sie'] = [
        f'Czy twoja Zebra {m} nie włącza się, a ekran jest pusty?' if e else f'Czy twoja Zebra {m} nie włącza się i nie świeci żadna dioda?',
        'Zacznij od prądu. Z tyłu drukarki jest przełącznik. Kreska znaczy: włączona. Kółko znaczy: wyłączona.',
        'Wyłącz drukarkę i wyjmij kabel z obu stron. Potem wciśnij go do końca: najpierw w drukarkę, później w gniazdko.',
        'Sprawdź samo gniazdko. Podłącz do niego coś, co na pewno działa, na przykład lampkę.',
        'Masz listwę albo przedłużacz? Omiń je i podłącz drukarkę prosto do ściany. Spróbuj też innego kabla.',
        'Włącz drukarkę. Zapalają się diody, a po chwili ekran? Gotowe.' if e else ('Włącz drukarkę. Diody świecą na żółto, a po dwóch sekundach zostaje zielony STATUS? Gotowe.', 'Włącz drukarkę. Diody świecą na żółto, a po dwóch sekundach zostaje zielony status? Gotowe.'),
        'Dalej nic? Mógł zepsuć się zasilacz albo płyta główna.',
        f'Nie otwieraj elektroniki, bo w środku jest wysokie napięcie. {KON}',
    ]
    f[f'{s}-staje-przy-starcie'] = [
        f'Czy twoja Zebra {m} zatrzymuje się przy starcie i na ekranie zostaje logo Zebry?' if e else f'Czy twoja Zebra {m} zatrzymuje się przy starcie, a diody świecą i nie gasną?',
        P('Winne bywa stare oprogramowanie drukarki:', WERSJA),
        'Wyłącz drukarkę, poczekaj chwilę i włącz ją jeszcze raz.',
        ('Ruszyła? Nie czekaj, aż stanie znowu. Wgraj nowsze oprogramowanie: 72.19.6 albo późniejsze.', 'Ruszyła? Nie czekaj, aż stanie znowu. Wgraj nowsze oprogramowanie: siedemdziesiąt dwa, dziewiętnaście, sześć, albo późniejsze.'),
        'Nie rusza wcale? Jest tryb ratunkowy. Podłącz drukarkę do komputera kablem USB i wyłącz ją.',
        ('Przytrzymaj dwa przyciski pod ekranem i włącz drukarkę. Trzymaj, aż pojawi się „Download New Firmware”.', 'Przytrzymaj dwa przyciski pod ekranem i włącz drukarkę. Trzymaj, aż pojawi się komunikat: {Download New Firmware}.')
        if e else ('Przytrzymaj wszystkie trzy przyciski i włącz drukarkę. Trzymaj, aż STATUS zacznie migać.', 'Przytrzymaj wszystkie trzy przyciski i włącz drukarkę. Trzymaj, aż pierwsza dioda zacznie migać.'),
        ('Teraz wyślij nowe oprogramowanie. Służy do tego program ZDownloader. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Teraz wyślij nowe oprogramowanie. Program do tego znajdziesz na naszej stronie, w zakładce Sterowniki.'),
        'Nie wyłączaj drukarki, dopóki nie skończy.',
        'Drukarka startuje do końca? Gotowe.',
        f'Dalej staje? Uszkodzona może być płyta główna. {KON}',
    ]
    # ---- C. jakość wydruku ----
    f[f'{s}-blady-wydruk'] = [
        f'Czy twoja Zebra {m} drukuje blado, a kody ledwo widać?',
        'Zacznij od głowicy. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety.',
        'Dotknij metalowej ramy. Potem patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca.',
        'Wyczyść też wałek, obracając go ręką. Poczekaj, aż alkohol odparuje.',
        P('Dalej blado?', f'{MENU} Podnieś zaczernienie o kilka kroków.' if e else 'Podnieś zaczernienie o kilka kroków. Zmienisz je w sterowniku na komputerze.', 'Skala jest od zera do trzydziestu.'),
        'Zwolnij też druk. Im wolniej, tym głowica lepiej grzeje.',
        'Sprawdź taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii.',
        'Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny.',
        f'Dalej blado? Głowica może być zużyta. {KON}',
    ]
    f[f'{s}-blado-z-jednej-strony'] = [
        f'Czy twoja Zebra {m} drukuje blado z jednej strony etykiety?',
        'To znak, że głowica dociska nierówno. Z jednej strony mocniej, z drugiej słabiej.',
        'Otwórz pokrywę. Docisk ustawiasz dwoma pokrętłami, w skali od jednego do czterech. Wewnętrzne jest przy ściance, zewnętrzne przy dźwigni.',
        'Wydrukuj kilka etykiet i zobacz, z której strony jest jaśniej.',
        'Blado po lewej? Przekręć wewnętrzne pokrętło o jedną pozycję wyżej.',
        'Blado po prawej? O jedną pozycję wyżej przekręć zewnętrzne.',
        'Nie dokręcaj na zapas. Za mocny docisk szybciej zużywa głowicę.',
        'Druk jest równy od brzegu do brzegu? Gotowe.',
        f'Dalej blado? Wyczyść głowicę i wałek. Jeśli to nie pomoże, zgłoś drukarkę na serwis-zebry.pl. Link masz w opisie.',
    ]
    f[f'{s}-biale-linie'] = [
        f'Czy twoja Zebra {m} zostawia na etykietach białe linie?',
        'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
        'Czasem jest tylko brudny. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety.',
        'Dotknij metalowej ramy drukarki. Ładunek z rąk może uszkodzić głowicę.',
        'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek, od końca do końca.',
        'Wyczyść też wałek i obracaj go ręką. Poczekaj, aż alkohol odparuje.',
        ('Teraz test. Wyłącz drukarkę, przytrzymaj PAUSE i włącz ją. Wydrukuje piętnaście etykiet.', 'Teraz test. Wyłącz drukarkę, przytrzymaj pauzę i włącz ją. Wydrukuje piętnaście etykiet.'),
        'Linia zniknęła? Gotowe. Czyść głowicę przy każdej nowej rolce taśmy.',
        f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
    ]
    f[f'{s}-marszczenie-tasmy'] = [
        f'Czy taśma barwiąca w twojej drukarce Zebra {m} marszczy się, a na etykietach widać ukośne kreski?',
        'Najpierw załóż ją od nowa. Otwórz pokrywę i podnieś głowicę. Uważaj, może być gorąca.',
        'Rolkę i pustą gilzę wsuń na trzpienie do samej ścianki. Taśma ma być szersza niż etykiety.',
        'Przeciągnij taśmę pod głowicą i nawiń ją na pustą gilzę. Zrób kilka obrotów, aż będzie gładka i napięta.',
        'Wyciągnij końcówki obu trzpieni, aż klikną. Wtedy taśma jest napięta normalnie. Obie mają stać tak samo.',
        'Wyrównaj też docisk głowicy dwoma pokrętłami. Ustaw najmniejszy, przy którym druk jest wyraźny.',
        P('Potem zmniejsz zaczernienie', 'w ustawieniach na ekranie.' if e else 'w sterowniku na komputerze.', 'Za gorąca głowica też marszczy taśmę.'),
        'Taśma jest gładka, a etykieta czysta? Gotowe.',
        f'Dalej się marszczy? Głowica albo wałek mogą być źle zamontowane. {KON}',
    ]
    f[f'{s}-zrywa-tasme'] = [
        f'Czy w twojej drukarce Zebra {m} ciągle zrywa się taśma barwiąca?',
        'Najczęściej przepala ją głowica. Zaczernienie jest za wysokie.',
        'Otwórz pokrywę, podnieś głowicę i wyjmij zerwaną taśmę. Uważaj, głowica może być gorąca.',
        'Na głowicy zostają resztki taśmy. Przetrzyj ją patyczkiem z alkoholem izopropylowym i poczekaj, aż wyschnie.',
        'Załóż taśmę od nowa. Przeciągnij ją pod głowicą, nawiń na gilzę i zrób kilka obrotów.',
        P(f'{MENU} Zmniejsz zaczernienie o kilka kroków.' if e else 'Teraz w sterowniku na komputerze zmniejsz zaczernienie o kilka kroków.', 'Ustaw najniższe, przy którym druk jest wyraźny.'),
        'Dalej się zrywa? Sprawdź, po której stronie taśmy jest farba. Ma być na zewnątrz rolki.',
        'Przyklej do rolki róg etykiety i oderwij go. Została na nim farba? Taśma jest dobra.',
        'Taśma przechodzi cała, a druk jest czysty? Gotowe.',
        f'Dalej się zrywa? Głowica może być uszkodzona. {KON}',
    ]
    f[f'{s}-kody-sie-nie-skanuja'] = [
        f'Czy skaner nie czyta kodów z twojej drukarki Zebra {m}?',
        'Obejrzyj etykietę z bliska. Kreski są grube, a litery zalane? Druk jest za ciemny.',
        'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
        ('Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj FEED i włącz.', 'Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj przycisk wysuwu i włącz.'),
        'Wydrukuje serię etykiet, od jasnych do ciemnych. Zeskanuj je i wybierz najlepszą.',
        P('Na etykiecie jest poprawka, na przykład plus dwa.', 'O tyle zmień zaczernienie w ustawieniach na ekranie.' if e else 'O tyle zmień zaczernienie w sterowniku na komputerze.'),
        'Zostaw też puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
        'Skaner czyta kod? Gotowe.',
        f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
    ]
    f[f'{s}-wydruk-sie-rozmazuje'] = [
        f'Czy wydruk z twojej drukarki Zebra {m} rozmazuje się i zostawia czarne smugi?',
        'Przesuń mocno palcem po wydruku. Druk schodzi? Taśma barwiąca nie pasuje do etykiet.',
        'Taśma woskowa trzyma się papieru. Do folii potrzebna jest żywiczna.',
        'Smugi są nawet w pustych miejscach? Wyczyść głowicę. Otwórz pokrywę, podnieś głowicę i wyjmij taśmę oraz etykiety.',
        'Patyczkiem z alkoholem izopropylowym przetrzyj brązowy pasek i wałek. Poczekaj, aż wyschną.',
        'Smugi są tylko na początku nowej rolki taśmy? Poluzuj ją. Wciśnij końcówki obu trzpieni, aż klikną.',
        P('Zwolnij też druk i zmniejsz zaczernienie.', 'Zmienisz to w ustawieniach na ekranie.' if e else 'Zmienisz to w sterowniku na komputerze.'),
        'Druk jest czysty i nie schodzi pod palcem? Gotowe.',
        f'Smugi zostają? Głowica albo wałek mogą być zużyte. {KON}',
    ]
    # ---- D. etykiety ----
    f[f'{s}-drukuje-co-druga-etykiete'] = [
        f'Czy twoja Zebra {m} pomija co drugą etykietę albo drukuje na przerwie?',
        'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
        P(KAL, 'Zaczyna się kalibracja.'),
        'Otwórz głowicę i odklej kilka etykiet. W czujniku ma leżeć sam podkład, a taśma obok.',
        ('Zamknij głowicę i naciśnij PAUSE. Drukarka mierzy przerwę.', 'Zamknij głowicę i naciśnij pauzę. Drukarka mierzy przerwę.'),
        ('Potem wsuń etykietę i taśmę z powrotem, zamknij głowicę i znowu naciśnij PAUSE.', 'Potem wsuń etykietę i taśmę z powrotem, zamknij głowicę i znowu naciśnij pauzę.'),
        P('Sprawdź też rodzaj etykiet', 'w ustawieniach na ekranie.' if e else 'w sterowniku na komputerze.', 'Mają być etykiety z przerwami, a nie ciągłe.'),
        'Wydruk dalej się przesuwa? Wyczyść wałek, bo brudny się ślizga.',
        'Każda etykieta trafia w swoje miejsce? Gotowe.',
        f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
    ]
    f[f'{s}-etykiety-uciekaja-na-bok'] = [
        f'Czy etykiety w twojej drukarce Zebra {m} uciekają na bok?',
        'Najpierw rolka. Dosuń ją do ścianki, a prowadnicę rolki przysuń tak, żeby tylko jej dotykała.',
        'To samo zrób z prowadnicą przy głowicy. Ma dotykać krawędzi etykiet, ale ich nie ściskać.',
        'Dalej uciekają? Wyrównaj docisk głowicy dwoma pokrętłami.',
        'Etykiety jadą w lewo? Zwiększ docisk na zewnętrznym pokrętle o jedną pozycję.',
        'Jadą w prawo? Zwiększ docisk na wewnętrznym, tym przy ściance.',
        'Druk jest już mocny? Zamiast zwiększać, zmniejsz docisk po drugiej stronie.',
        'Etykiety idą prosto? Gotowe.',
        f'Nic nie pomaga? Głowica albo wałek mogą być krzywo zamontowane. {KON}',
    ]
    f[f'{s}-puste-etykiety'] = [
        f'Czy twoja Zebra {m} wysuwa etykiety, ale wszystkie są puste?',
        ('Zrób test bez komputera. Wyłącz drukarkę, przytrzymaj CANCEL i włącz ją. Puść, kiedy zgaśnie pierwsza dioda.', 'Zrób test bez komputera. Wyłącz drukarkę, przytrzymaj przycisk anulowania i włącz ją. Puść, kiedy zgaśnie pierwsza dioda.'),
        'Wyszła etykieta pełna tekstu? Drukarka jest sprawna. Szukaj błędu w sterowniku albo w projekcie etykiety.',
        'Test też jest pusty? Sprawdź, czy etykiety potrzebują taśmy barwiącej. Szybko zarysuj jedną paznokciem.',
        'Została ciemna kreska? To etykieta termiczna, drukuje bez taśmy.',
        'Nie ma kreski? Załóż taśmę. Farba ma być na zewnątrz rolki i dotykać etykiety.',
        'Przeciągnij ją pod głowicą, nawiń na gilzę i opuść dźwignię, aż zablokuje głowicę.',
        'Tekst jest na etykiecie? Gotowe.',
        f'Dalej pusto? Głowica albo jej kabel mogą być uszkodzone. {KON}',
    ]
    f[f'{s}-pauza'] = [
        (f'Czy twoja Zebra {m} nie drukuje, a dioda PAUSE świeci na żółto?', f'Czy twoja Zebra {m} nie drukuje, a dioda pauzy świeci na żółto?'),
        'Drukarka jest zatrzymana. Wydruki czekają w środku, ale nic nie wychodzi.',
        ('Naciśnij PAUSE. Dioda gaśnie i drukarka rusza dalej.', 'Naciśnij przycisk pauzy. Dioda gaśnie i drukarka rusza dalej.'),
        'Pauza włącza się też sama: po otwarciu głowicy, po kalibracji i po teście wydruku.',
        'Dioda nie gaśnie? Otwórz pokrywę i dociśnij dźwignię głowicy do samego końca.',
        ('Nie chcesz starych wydruków? W czasie pauzy przytrzymaj CANCEL przez dwie sekundy. Skasujesz wszystkie.', 'Nie chcesz starych wydruków? W czasie pauzy przytrzymaj przycisk anulowania przez dwie sekundy. Skasujesz wszystkie.'),
        ('Teraz naciśnij PAUSE, a potem FEED. Powinna wyjść jedna pusta etykieta.', 'Teraz naciśnij pauzę, a potem przycisk wysuwu. Powinna wyjść jedna pusta etykieta.'),
        READY,
        f'Pauza włącza się bez powodu? Panel albo elektronika mogą być uszkodzone. {KON}',
    ]
    f[f'{s}-nieudana-kalibracja'] = [
        f'Czy twoja Zebra {m} po kalibracji dalej gubi etykiety i świeci na czerwono?',
        'Kalibracja uczy drukarkę, gdzie kończy się etykieta. Czujnik musi widzieć i podkład, i etykietę.',
        'Najpierw wyczyść czujniki. Otwórz pokrywę, podnieś głowicę i wydmuchaj kurz sprężonym powietrzem.',
        'Etykiety mają leżeć w szczelinie czujnika, przy samej ściance. Dosuń do nich prowadnicę.',
        'Przerwa między etykietami musi mieć od dwóch do czterech milimetrów.',
        P('Sprawdź też rodzaj etykiet', 'w ustawieniach na ekranie.' if e else 'w sterowniku na komputerze.', 'Ma być taki jak na rolce: z przerwami, z czarnym znakiem albo ciągłe.'),
        P('Teraz zacznij od nowa.', KAL),
        ('Wsuń w czujnik sam podkład, wyjmij taśmę, zamknij głowicę i naciśnij PAUSE.', 'Wsuń w czujnik sam podkład, wyjmij taśmę, zamknij głowicę i naciśnij pauzę.'),
        ('Potem wsuń etykietę, załóż taśmę, zamknij głowicę i znowu naciśnij PAUSE.', 'Potem wsuń etykietę, załóż taśmę, zamknij głowicę i znowu naciśnij pauzę.'),
        ('Naciśnij FEED. Wychodzi dokładnie jedna etykieta? Gotowe.', 'Naciśnij przycisk wysuwu. Wychodzi dokładnie jedna etykieta? Gotowe.'),
        f'Dalej się nie udaje? Czujnik może być uszkodzony. {KON}',
    ]
    f[f'{s}-nie-odkleja-etykiet'] = [
        f'Czy twoja Zebra {m} nie odkleja etykiet od podkładu?',
        'W trybie odklejania podkład zawija się do tyłu, a etykieta wychodzi sama. Wystarczy trochę kleju, żeby to stanęło.',
        OTW,
        'Naciśnij w dół dźwignię odklejania. Otworzy się klapka z wałkiem.',
        'Wyjmij podkład i wyczyść wałek patyczkiem z alkoholem izopropylowym. Obracaj go ręką.',
        'Zetrzyj klej z listwy. Rób to lekko, bo mocny nacisk ją wygnie.',
        'Odklej etykiety z pół metra podkładu i przełóż go za klapką. Zamknij ją dźwignią, tylko prawą ręką.',
        P('Sprawdź jeszcze tryb druku', 'w ustawieniach na ekranie.' if e else 'w sterowniku na komputerze.', 'Ma być odklejanie.'),
        'Etykieta sama się odkleja? Gotowe.',
        f'Dalej nic? Moduł odklejania albo jego czujnik wymaga naprawy. {KON}',
    ]
    f[f'{s}-odrywa-w-zlym-miejscu'] = [
        f'Czy w twojej drukarce Zebra {m} etykiety odrywają się w złym miejscu?',
        'Po wydruku przerwa między etykietami ma stanąć dokładnie na listwie.',
        P('Listwy nie przesuwasz. Zmieniasz miejsce, w którym zatrzymuje się etykieta.', f'{MENU} Znajdź pozycję odrywania.' if e else 'W sterowniku na komputerze znajdź pozycję odrywania.'),
        'Większa liczba wysuwa etykietę dalej. Mniejsza cofa ją do środka.',
        'Zmieniaj po trochu i po każdej zmianie wydrukuj etykietę.',
        P('Za każdym razem staje gdzie indziej? Skalibruj drukarkę.', KAL),
        'Wyczyść też wałek, bo brudny się ślizga. Klej z listwy zetrzyj patyczkiem z alkoholem.',
        'Etykieta odrywa się równo na przerwie? Gotowe.',
        f'Dalej nie trafia? Wałek albo czujnik może być zużyty. {KON}',
    ]
    # ---- E. łączność ----
    f[f'{s}-komputer-nie-widzi-drukarki'] = [
        f'Czy komputer nie widzi twojej drukarki Zebra {m}, podłączonej kablem USB?',
        P('Najpierw sprawdź samą drukarkę.', RAPORT, 'Wyszła etykieta z ustawieniami? Drukarka jest sprawna.'),
        'Wciśnij kabel USB z obu stron. Podłącz go prosto do komputera, bez rozgałęziacza.',
        'Dalej nic? Brakuje sterownika. Wyłącz drukarkę i odłącz kabel.',
        ('Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Zainstaluj na komputerze program Zebry. Znajdziesz go na naszej stronie, w zakładce Sterowniki.'),
        'Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście.',
        'Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB.',
        ('Wydrukuj etykietę testową. DATA miga na zielono? Dane dochodzą do drukarki.', 'Wydrukuj etykietę testową. Miga trzecia dioda? Dane dochodzą do drukarki.'),
        'Etykieta wyszła? Gotowe.',
        f'Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. {KON}',
    ]
    f[f'{s}-brak-sieci'] = [
        f'Czy twojej drukarki Zebra {m} nie widać w sieci?',
        ('Spójrz na ostatnią diodę, NETWORK. Nie świeci? Drukarka nie czuje kabla.', 'Spójrz na ostatnią diodę, to dioda sieci. Nie świeci? Drukarka nie czuje kabla.'),
        'Wciśnij kabel z obu stron: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla i innego portu.',
        ('NETWORK świeci na czerwono? Kabel jest, ale sieć nie odpowiada.', 'Dioda sieci świeci na czerwono? Kabel jest, ale sieć nie odpowiada.'),
        'Sprawdź adres. Ekran pokazuje go na zmianę z numerem oprogramowania.' if e else P('Sprawdź adres.', RAPORT, 'Zobaczysz go na drugiej etykiecie.'),
        'Same zera? Drukarka nie dostała adresu. Wejdź w menu sieci, wybierz adres stały i wpisz go.' if e else ('Same zera? Zresetuj sieć. Wyłącz drukarkę, przytrzymaj CANCEL i PAUSE i włącz ją.', 'Same zera? Zresetuj sieć. Wyłącz drukarkę, przytrzymaj przyciski anulowania i pauzy i włącz ją.'),
        'Adres, maskę i bramę poda ci administrator sieci. Na koniec wybierz reset sieci, bez niego nic się nie zmieni.' if e else 'Potrzebujesz stałego adresu? Ustawisz go programem Zebry, przez kabel USB. Dane poda ci administrator sieci.',
        ('NETWORK świeci na zielono albo na żółto i jest adres? Gotowe.', 'Dioda sieci świeci na zielono albo na żółto i jest adres? Gotowe.'),
        f'Dalej nic? Karta sieciowa może być uszkodzona. {KON}',
    ]
    f[f'{s}-wifi'] = [
        f'Czy twoja Zebra {m} nie łączy się z Wi-Fi?',
        ('Popatrz na ostatnią diodę, NETWORK. Pokazuje, na którym etapie drukarka utknęła.', 'Popatrz na ostatnią diodę, to dioda sieci. Pokazuje, na którym etapie drukarka utknęła.'),
        ('Miga na czerwono? Szuka sieci. Nazwa sieci (ESSID) musi się zgadzać co do litery.', 'Miga na czerwono? Szuka sieci. Nazwa sieci musi się zgadzać co do litery.'),
        'Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń.',
        'Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera i dokręć antenę.',
        ('Sieć i hasło ustawisz z komputera, programem Zebra Setup Utilities. Podłącz na ten czas kabel USB.', 'Sieć i hasło ustawisz z komputera, programem Zebry. Podłącz na ten czas kabel USB.'),
        'Po każdej zmianie zrób reset sieci. Bez tego drukarka pamięta stare dane.',
        'Dioda świeci na zielono i już nie miga? Gotowe.',
        f'Świeci na czerwono bez przerwy? Karta Wi-Fi może być uszkodzona. {KON}',
    ]
    f[f'{s}-miga-data'] = [
        (f'Czy w twojej drukarce Zebra {m} miga dioda DATA, a nic się nie drukuje?', f'Czy w twojej drukarce Zebra {m} miga trzecia dioda, a nic się nie drukuje?'),
        'Miga dioda danych. Komputer coś wysyła, ale drukarka tego nie rozumie.',
        f'Sprawdź sterownik. Ma być do modelu {m}, w wersji ZPL.',
        'Zamiast etykiety wychodzą rzędy liter i cyfr? To tryb testowy. Wyłącz drukarkę i włącz ją jeszcze raz.',
        ('Ten tryb włącza się, gdy przytrzymasz razem PAUSE i FEED.', 'Ten tryb włącza się, gdy przytrzymasz razem przyciski pauzy i wysuwu.'),
        ('Dalej nic? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj FEED i PAUSE i włącz ją. Puść, kiedy zgaśnie pierwsza dioda.', 'Dalej nic? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski wysuwu i pauzy i włącz ją. Puść, kiedy zgaśnie pierwsza dioda.'),
        P('To kasuje twoje ustawienia, więc skalibruj etykiety od nowa.', KAL),
        'Wyślij etykietę jeszcze raz. Wyszła? Gotowe.',
        f'Dalej tylko miga? Błąd jest w projekcie etykiety albo w elektronice drukarki. {KON}',
    ]
    # ---- F. ustawienia ----
    f[f'{s}-nie-zapisuje-ustawien'] = [
        f'Czy twoja Zebra {m} gubi ustawienia po wyłączeniu?',
        P('Najpierw zobacz, co drukarka ma teraz w pamięci.', RAPORT),
        'Wyjdzie etykieta z ustawieniami. Porównaj ją ze swoimi.',
        'Ustawienia zmienia też program w komputerze. Każdy wydruk może nadpisać zaczernienie i prędkość.',
        ('Zmień je więc w sterowniku i w projekcie etykiety. Zmiany na ekranie zapisują się same.' if e else 'Zmień je więc w sterowniku i w projekcie etykiety, a nie tylko w drukarce.'),
        P('Znikają dalej? Sprawdź na tej samej etykiecie numer oprogramowania. Ustawienia gubi', WERSJA),
        ('Wgraj nowsze oprogramowanie. Służy do tego program ZDownloader. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Wgraj nowsze oprogramowanie. Program do tego znajdziesz na naszej stronie, w zakładce Sterowniki.'),
        'Wyłącz drukarkę i włącz ją. Ustawienia zostały? Gotowe.',
        f'Znikają dalej? Uszkodzona może być płyta główna. {KON}',
    ]
    if not e:
        return f
    # ---- tylko ZT230 ----
    f[f'{s}-czujnik-temperatury-glowicy'] = [
        (f'Czy twoja Zebra {m} świeci na żółto i pokazuje komunikat „Thermistor”?', f'Czy twoja Zebra {m} świeci na żółto i pokazuje komunikat: {{Thermistor}}?'),
        ('Drukarka nie zna temperatury głowicy. Dlatego na zmianę pokazuje też komunikat „Head Cold”.', 'Drukarka nie zna temperatury głowicy. Dlatego na zmianę pokazuje też komunikat: {Head Cold}.'),
        'Nie dotykaj głowicy. Ekran mówi, że jest zimna, a ona może parzyć.',
        'Wyłącz drukarkę i daj jej ostygnąć. Potem włącz ją jeszcze raz.',
        'Komunikat wraca? Winny bywa kabel, który łączy głowicę z drukarką: luźny albo uszkodzony.',
        'Mógł też zepsuć się czujnik temperatury. Jest częścią głowicy, więc wymienia się ją całą.',
        'Potrzebna jest oryginalna głowica Zebry w tej samej wersji: 203 albo 300 dpi.',
        ('Po naprawie na ekranie jest „Printer Ready” i świeci tylko zielony STATUS.', 'Po naprawie na ekranie jest komunikat: {Printer Ready}, i świeci tylko zielony status.'),
        f'Kabel i głowicę wymienisz w serwisie. {KON}',
    ]
    f[f'{s}-brak-pamieci'] = [
        (f'Czy twoja Zebra {m} pokazuje komunikat „Out Of Memory”?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Out Of Memory}}?'),
        'Drukarce zabrakło pamięci. Drugi wiersz mówi, czego nie zapisała: grafiki, formatu albo obrazu etykiety.',
        'Sprawdź szerokość druku. Fabrycznie obejmuje całą głowicę i zajmuje pamięć na próżno.',
        f'{MENU} Znajdź szerokość druku.',
        ('Podaje się ją w punktach. W wersji 203 dpi osiem punktów to jeden milimetr. Etykieta szeroka na 5 centymetrów to 400 punktów.', 'Podaje się ją w punktach. W wersji dwieście trzy dpi osiem punktów to jeden milimetr. Etykieta szeroka na pięć centymetrów to czterysta punktów.'),
        'Odchudź też projekt etykiety: mniej dużych grafik i czcionek.',
        'Sprawdź, czy program nie zapisuje danych w pamięci, której drukarka nie ma.',
        'Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe.',
        f'Komunikat wraca? {KON}',
    ]
    f[f'{s}-blad-zasilania'] = [
        (f'Czy twoja Zebra {m} pokazuje komunikat „Error Condition Power Supply”?', f'Czy twoja Zebra {m} pokazuje komunikat: {{Error Condition Power Supply}}?'),
        'To znaczy: błąd zasilania. Zasilacz jest w środku drukarki i daje prąd wszystkim jej częściom.',
        'Wyłącz drukarkę i wyjmij kabel z gniazdka. Poczekaj pięć sekund i podłącz go z powrotem.',
        'Błąd wraca? Podłącz drukarkę do innego gniazdka, prosto do ściany, bez listwy i przedłużacza.',
        'Potem spróbuj innego kabla zasilającego.',
        'Drukarka jest gorąca? Zostaw wolne miejsce z każdej strony i nic pod nią nie podkładaj.',
        ('Pomaga też nowsze oprogramowanie. Wgrasz je programem ZDownloader. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Pomaga też nowsze oprogramowanie. Program do wgrywania znajdziesz na naszej stronie, w zakładce Sterowniki.'),
        READY,
        f'Błąd zostaje? Zasilacz trzeba wymienić. Nie otwieraj go, bo w środku jest wysokie napięcie. {KON}',
    ]
    f[f'{s}-obcy-jezyk'] = [
        f'Czy ekran twojej drukarki Zebra {m} jest w języku, którego nie rozumiesz?',
        'Ktoś zmienił język w menu albo zrobił to program z komputera.',
        'Naciśnij lewy przycisk pod ekranem. Otworzy się menu z ikonami.',
        ('Strzałkami przejdź na ikonę języka i naciśnij OK.', 'Strzałkami przejdź na ikonę języka i naciśnij okej.'),
        'Strzałkami w górę i w dół przewijaj języki. Każdy jest zapisany po swojemu, więc łatwo znajdziesz ten, który znasz.',
        'Polskiego nie ma na liście. Najwygodniejszy będzie angielski.',
        'Drukarka zapisze wybór od razu. Lewym przyciskiem wrócisz na ekran główny.',
        READY,
        ('Język zmienia się po każdym wydruku? Usuń z projektu etykiety komendę ^KL.', 'Język zmienia się po każdym wydruku? Usuń z projektu etykiety komendę zmiany języka.'),
        f'Ekran nie reaguje na przyciski? {KON}',
    ]
    f[f'{s}-brakuje-znakow'] = [
        f'Czy na ekranie twojej drukarki Zebra {m} brakuje liter albo ich fragmentów?',
        'Najpierw sprawdź kontrast. Naciśnij lewy przycisk pod ekranem i wejdź w narzędzia.',
        'Znajdź kontrast ekranu. Zmieniasz go strzałkami, w skali od trzech do piętnastu.',
        'Litery dalej są niepełne? Wyłącz drukarkę. Poczekaj pół minuty i włącz ją jeszcze raz.',
        'Na czas naprawy możesz drukować dalej. To, co ważne, pokażą ci diody.',
        ('Zielony STATUS: drukarka gotowa. Żółta PAUSE: pauza. Czerwony STATUS: błąd.', 'Zielony status: drukarka gotowa. Żółta pauza: druk zatrzymany. Czerwony status: błąd.'),
        'Wszystkie litery są całe? Gotowe.',
        f'Brakuje ich zawsze w tym samym miejscu? Uszkodzony jest wyświetlacz i trzeba go wymienić. {KON}',
    ]
    return f


def zd62x(m: str) -> dict[str, list]:
    """Seria ZD620d, ZD620t, ZD621d i ZD621t (Jakub, 25.12.2026: „Akceptuje i zaplanuj generowanie na 23:00”; 106 filmów).

    Fakty: „ZD620 and ZD420 User Guide” i „ZD421/ZD621 User Guide” (docs.zebra.com): Resolving Alerts and Errors, Status – Printhead Operation,
    Battery Indicators and Controls, Using the Label Dispenser Option, Set Password, Screen Calibration, Print Quality Report (FEED Self Test).
    ZD620 pokazujemy z kolorowym wyświetlaczem i klawiszami, ZD621 z ekranem dotykowym (oba są opcją), więc lektor mówi też, co pokazują diody.
    Diody to same symbole: pierwsza stan, druga pauza, trzecia dane, czwarta etykiety i taśma, piąta sieć.
    W każdym temacie wszystkie wersje mają tyle samo scen: jedna choreografia i jedno wspólne nagranie.
    """
    s = m.lower()
    t = m.endswith('t')
    n = m.startswith('ZD621')  # ekran dotykowy

    def P(*cz):  # sklejenie kawałków; kawałek = tekst albo (na ekranie, czytane)
        x = [(c, c) if isinstance(c, str) else c for c in cz if c]
        a, b = ' '.join(c[0] for c in x), ' '.join(c[1] for c in x)
        return a if a == b else (a, b)

    def czy(kolor, napis, reszta=''):  # pierwsze zdanie: kolor i komunikat z ekranu
        return (f'Czy twoja Zebra {m} {kolor} i pokazuje komunikat „{napis}”{reszta}?', f'Czy twoja Zebra {m} {kolor} i pokazuje komunikat: {{{napis.replace("Printhead", "Print Head")}}}{reszta}?')

    KAL = 'Przytrzymaj przyciski pauzy i anulowania przez dwie sekundy.'
    RAPORT = 'Przytrzymaj przyciski wysuwu i anulowania przez dwie sekundy.'
    WYL = 'Przytrzymaj przycisk zasilania przez pięć sekund.'
    OTW = 'Pociągnij żółte zatrzaski i otwórz pokrywę.'
    SIERPIEN = ('Nie możesz zmienić ustawień? Drukarki kupione po 1 sierpnia 2025 roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło.', 'Nie możesz zmienić ustawień? Drukarki kupione po pierwszym sierpnia dwa tysiące dwudziestego piątego roku mają część opcji sieciowych wyłączoną. Najpierw ustaw hasło.')
    HEAD = 'Head' if n else 'Printhead'

    f: dict[str, list] = {}
    # ---- A. drukarka zgłasza błąd ----
    f[f'{s}-otwarta-glowica'] = [
        czy('świeci na czerwono', 'Head Open', ', chociaż pokrywa jest zamknięta'),
        'To znaczy: głowica jest otwarta. Siedzi w pokrywie, więc drukarka stoi, dopóki pokrywa się nie domknie.',
        'Nie masz ekranu? Wtedy pierwsza dioda świeci na czerwono, a druga na żółto.',
        'Połóż dłonie na przednich rogach pokrywy i naciśnij oba naraz. Mają kliknąć dwa zatrzaski.',
        f'Nie klika? {OTW} Uważaj, głowica może być gorąca.',
        ('Sprawdź rolkę. Może mieć najwyżej 12,7 centymetra średnicy. Większa nie zmieści się pod pokrywą.', 'Sprawdź rolkę. Może mieć najwyżej dwanaście i siedem dziesiątych centymetra średnicy. Większa nie zmieści się pod pokrywą.'),
        'Zobacz też, czy taśma barwiąca i pusta gilza siedzą do końca na swoich miejscach.' if t else 'Zobacz też, czy rolka siedzi między uchwytami, a etykiety leżą płasko.',
        'Zamknij pokrywę i jeszcze raz dociśnij oba rogi. Komunikat zniknął? Drukuj dalej.',
        f'Komunikat zostaje? Zatrzask albo czujnik pokrywy może być uszkodzony. {KON}',
    ]
    f[f'{s}-brak-etykiet'] = [
        czy('świeci na czerwono', 'Media Out', ', chociaż etykiety są w środku'),
        'To znaczy: brak etykiet. Nie masz ekranu? Wtedy na czerwono świecą dwie diody, pierwsza i czwarta.',
        f'Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. {OTW}',
        'Czy na podkładzie nie brakuje etykiety? Jeśli tak, przeciągnij go dalej, aż następna przykryje wałek.',
        'Teraz czujnik. To mały żółty suwak pod etykietami. Przy etykietach z przerwami ma stać na środku.',
        'Etykiety mają czarny znacznik albo wycięcie? Ustaw czujnik dokładnie pod nim.',
        'W czujniku zbiera się kurz. Przetrzyj go suchym patyczkiem. Potem dosuń prowadnice do rolki i zamknij pokrywę.',
        f'Drukarka musi zmierzyć etykiety. {KAL}',
        'Komunikat zniknął i świeci zielona dioda? Drukuj dalej.',
        f'Komunikat wraca? Czujnik może być uszkodzony. {KON}',
    ]
    f[f'{s}-przegrzana-glowica'] = [
        f'Czy twoja Zebra {m} stanęła w połowie pracy i świeci na żółto?',
        (f'Na ekranie jest komunikat „{HEAD} Over Temp”. Głowica jest za gorąca, więc drukarka zrobiła przerwę.', f'Na ekranie jest komunikat: {{{"Head" if n else "Print Head"} Over Temp}}. Głowica jest za gorąca, więc drukarka zrobiła przerwę.'),
        'Nic nie wyłączaj. Gdy głowica ostygnie, drukarka sama ruszy dalej.',
        'Nie dotykaj teraz głowicy, bo może poparzyć.',
        'Dzieje się to często? Podziel duże zadania na mniejsze.',
        'Odsuń drukarkę od słońca. W pomieszczeniu może być najwyżej czterdzieści stopni.',
        'Nie podkładaj pod nią nic miękkiego. Powietrze musi przechodzić pod spodem.',
        'W sterowniku zmniejsz też zaczernienie i prędkość druku.',
        'Pierwsza dioda znowu jest zielona? Drukuj dalej.',
        f'Głowica jest chłodna, a komunikat wraca? To już awaria. {KON}',
    ]
    f[f'{s}-zimna-glowica'] = [
        czy('miga na żółto', f'{HEAD} Under Temp'),
        'Głowica jest za zimna. Drukarka potrzebuje co najmniej pięciu stopni.',
        'Nie masz ekranu? Wtedy miga tylko pierwsza dioda.',
        f'Wyłącz drukarkę. {WYL}',
        'Przenieś ją w cieplejsze miejsce i zostaw, niech ogrzeje się sama.',
        'Nie używaj suszarki ani grzejnika. Przy nagłym ogrzaniu w środku skrapla się woda.',
        'Dopiero ciepłą drukarkę włącz krótkim naciśnięciem. Świeci na zielono? Drukuj dalej.',
        'Jest ciepło, a komunikat wraca? Winny bywa czujnik temperatury w głowicy.' if n else ('Jest ciepło, a na ekranie widzisz komunikat „Thermistor”? To czujnik temperatury w głowicy.', 'Jest ciepło, a na ekranie widzisz komunikat: {Thermistor}? To czujnik temperatury w głowicy.'),
        f'Tego nie naprawisz sam. Głowicę trzeba wymienić. {KON}',
    ]
    f[f'{s}-awaria-glowicy'] = [
        f'Czy w twojej drukarce Zebra {m} dwie diody migają naraz na czerwono?',
        'Miga pierwsza i druga. To znaczy: drukarka sama wyłączyła głowicę.' if n else ('Na ekranie jest komunikat „Printhead Shutdown”. To znaczy: drukarka sama wyłączyła głowicę.', 'Na ekranie jest komunikat: {Print Head Shutdown}. To znaczy: drukarka sama wyłączyła głowicę.'),
        'Głowica jest mocno przegrzana albo zepsuło się jej zasilanie. Nie dotykaj jej, bo może poparzyć.',
        f'{WYL} Poczekaj, aż wszystko zgaśnie.',
        'Daj drukarce kilka minut, żeby ostygła.',
        'Teraz włącz ją krótkim naciśnięciem.',
        'Pierwsza dioda świeci na zielono? Wydrukuj jedną etykietę na próbę.',
        'Duże zadania dziel na mniejsze i nie stawiaj drukarki w słońcu.',
        f'Te same diody wracają? Głowicy nie naprawisz sam. {KON}',
    ]
    f[f'{s}-nie-rozpoznaje-glowicy'] = [
        f'Czy twoja Zebra {m} po wymianie głowicy świeci na czerwono i nie drukuje?',
        'Policz diody. Świecą trzy czerwone? Głowica nie jest oryginalna i drukarka jej nie przyjmuje.',
        ('Miga tylko pierwsza? Drukarka nie może odczytać, jaką ma głowicę: 203 czy 300 dpi.', 'Miga tylko pierwsza? Drukarka nie może odczytać, jaką ma głowicę: dwieście trzy czy trzysta dpi.'),
        f'{WYL} Potem wyjmij kabel zasilania i otwórz pokrywę.',
        'Głowicę łączą z drukarką dwie wtyczki. Każda ma być wciśnięta prosto i do samego końca.',
        'Nie wpinaj ich przy włączonej drukarce. Zwarcie może uszkodzić głowicę.',
        'Dociśnij prawą stronę głowicy, aż złapie ją zatrzask. Ma lekko się uginać i nie wypadać.',
        ('Nowa głowica musi mieć tyle samo dpi co stara. Podpowie ci wałek: czarny to 203, a szary to 300.', 'Nowa głowica musi mieć tyle samo dpi co stara. Podpowie ci wałek: czarny to dwieście trzy, a szary to trzysta.'),
        'Zamknij pokrywę, podłącz kabel i włącz drukarkę. Świeci na zielono? Gotowe.',
        f'Dalej czerwono? Uszkodzona może być głowica, jej kabel albo płyta główna. {KON}',
    ]
    f[f'{s}-blad-obcinaka'] = [
        czy('z obcinakiem świeci na czerwono', 'Cutter Error' if n else 'Cut Error'),
        'Nóż stanął w połowie drogi. Zatrzymała go etykieta, klej albo coś obcego.',
        'Nie masz ekranu? Wtedy na czerwono świeci tylko pierwsza dioda.',
        f'{WYL} Poczekaj, aż drukarka całkiem się wyłączy.',
        'Włącz ją krótkim naciśnięciem. Nóż sprawdzi, czy droga jest wolna.',
        'Nie wkładaj do szczeliny palców, patyczka ani śrubokręta. Alkoholu też nie, bo zniszczy powłokę noża.',
        'Pierwsza dioda świeci na zielono? Wydrukuj i utnij jedną etykietę na próbę.',
        'Nóż ma ciąć w przerwie między etykietami. Gdy tnie przez etykietę, zbiera się na nim klej.',
        'Każdy odcinek ma mieć co najmniej dwa i pół centymetra.',
        f'Błąd wraca? W środku nie ma części, które wymienisz sam. {KON}',
    ]
    f[f'{s}-brak-pamieci'] = [
        czy('świeci na żółto', 'Out Of Memory'),
        'Drukarce zabrakło pamięci. Drugi wiersz mówi, czego nie zapisała, na przykład grafiki albo czcionki.',
        'Nie masz ekranu? Wtedy pierwsza dioda świeci na żółto, a trzecia miga.',
        'Sprawdź w sterowniku szerokość etykiety. Ma być taka jak na rolce. Większa zajmuje pamięć na próżno.',
        'Odchudź projekt etykiety: mniejsze logo, mniej zdjęć i czcionek.',
        'Usuń z drukarki stare grafiki, czcionki i wzory etykiet, których już nie używasz.',
        'Wyłącz drukarkę i włącz ją jeszcze raz. To opróżnia jej pamięć roboczą.',
        'Wyślij etykietę jeszcze raz. Komunikat zniknął? Gotowe.',
        f'Komunikat wraca nawet przy prostej etykiecie? Uszkodzona może być płyta główna. {KON}',
    ]
    # ---- B. drukarka stoi ----
    f[f'{s}-pauza'] = [
        f'Czy twoja Zebra {m} nie drukuje, a druga dioda świeci na żółto?',
        'Drukarka jest zatrzymana. Wydruki czekają w środku, ale nic nie wychodzi.',
        'Naciśnij przycisk pauzy. Dioda gaśnie i drukarka rusza dalej.',
        'Obok świeci też czerwona? Wtedy otwarta jest pokrywa. Dociśnij oba przednie rogi, aż klikną zatrzaski.',
        'Nie chcesz starych wydruków? W czasie pauzy przytrzymaj przycisk anulowania przez dwie sekundy. Skasujesz wszystkie.',
        'Krótkie naciśnięcie kasuje tylko następny wydruk.',
        'Teraz naciśnij pauzę, a potem przycisk wysuwu. Powinna wyjść jedna pusta etykieta.',
        'Świeci sama zielona dioda? Drukuj dalej.',
        f'Pauza włącza się bez powodu? Panel albo elektronika mogą być uszkodzone. {KON}',
    ]
    f[f'{s}-nie-wlacza-sie'] = [
        f'Czy twoja Zebra {m} nie włącza się i nie świeci żadna dioda?',
        'Zacznij od zasilacza. Ma dwa kable: jeden idzie do gniazdka, drugi do drukarki. Wciśnij oba do końca.',
        'Na zasilaczu świeci zielona dioda? Prąd do niego dochodzi.',
        'Nie świeci? Omiń listwę i przedłużacz. Podłącz zasilacz prosto do ściany, najlepiej do innego gniazdka.',
        'Użyj zasilacza, który był z drukarką. Inny może być za słaby.',
        'Teraz naciśnij przycisk zasilania i trzymaj, aż zaświecą się diody.',
        'Masz podstawę z akumulatorem? Podłącz do niej zasilacz. Na pustym akumulatorze drukarka nie ruszy.',
        'Pierwsza dioda świeci na zielono? Gotowe.',
        f'Dalej nic? Uszkodzony może być zasilacz albo płyta główna. Nie otwieraj ich sam. {KON}',
    ]
    f[f'{s}-zawieszona'] = [
        f'Czy twoja Zebra {m} zawiesza się przy starcie, a wszystkie diody świecą i nie gasną?',
        f'To błąd w pamięci drukarki. {WYL}',
        'Nie gaśnie? Wyjmij kabel zasilania, poczekaj pół minuty i podłącz go z powrotem.',
        'Włącz drukarkę krótkim naciśnięciem. Po chwili ma świecić tylko pierwsza dioda, na zielono.',
        'Zawiesza się znowu? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski pauzy i wysuwu i włącz ją.',
        'Trzymaj, aż zostanie tylko pierwsza dioda.',
        f'To kasuje twoje ustawienia, więc skalibruj etykiety od nowa. {KAL}',
        'Nie pomogło? Wgraj oprogramowanie drukarki jeszcze raz. Program do tego znajdziesz na naszej stronie, w zakładce Sterowniki.',
        'Drukarka startuje i drukuje? Gotowe.',
        f'Dalej się zawiesza? Uszkodzona może być płyta główna. {KON}',
    ]
    f[f'{s}-akumulator-nie-laduje'] = [
        f'Czy akumulator w twojej drukarce Zebra {m} świeci na czerwono i nie ładuje się?',
        'Naciśnij przycisk na akumulatorze. Diody migną trzy razy, a potem pokażą, ile zostało prądu.',
        'Górna dioda pokazuje stan akumulatora. Żółta znaczy: ładuje się. Zielona: jest naładowany.',
        'Podłącz zasilacz do gniazda w akumulatorze. Ładowanie od zera trwa około dwóch godzin.',
        'Ładowanie rusza dopiero poniżej dziewięćdziesięciu procent i zatrzymuje się, gdy drukarka drukuje. Tak ma być.',
        'Miga na czerwono? Akumulator jest za gorący albo za zimny. Zostaw go w pokojowej temperaturze i sprawdź później.',
        'Świeci na czerwono bez przerwy? W środku jest błąd. Wyjmij akumulator, włóż go z powrotem i naładuj.',
        'Górna dioda jest zielona? Gotowe.',
        f'Dalej czerwona? Akumulator jest zużyty albo uszkodzony i trzeba go wymienić. {KON}',
    ]
    # ---- C. jakość wydruku ----
    f[f'{s}-blady-wydruk'] = [
        f'Czy twoja Zebra {m} drukuje blado, a kody ledwo widać?',
        'Zacznij od głowicy. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca.',
        'Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Potem odczekaj minutę.',
        'Czyść głowicę co pięć rolek etykiet.',
        'Dalej blado? W sterowniku podnieś zaczernienie o kilka kroków i zmniejsz prędkość druku.',
        'Sprawdź też taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii.' if t else 'Sprawdź też etykiety. Załóż nową rolkę i porównaj wydruk.',
        'Obejrzyj zasilacz. Ma być ten, który był z drukarką. Inny może być za słaby.',
        'Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny.',
        f'Dalej blado? Głowica może być zużyta. {KON}',
    ]
    f[f'{s}-biale-linie'] = [
        f'Czy twoja Zebra {m} zostawia na etykietach białe linie?',
        'Głowica drukuje rzędem setek małych punktów. Biała linia to punkt, który nie grzeje.',
        'Czasem jest tylko brudny. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca.',
        'Patyczkiem z alkoholem przetrzyj głowicę od środka na zewnątrz.',
        'Wyczyść też wałek. Obracaj go i zbieraj klej.',
        'Obejrzyj taśmę barwiącą. Pomarszczona też zostawia białe miejsca.' if t else 'Odczekaj minutę, aż alkohol wyschnie.',
        'Zamknij pokrywę i zrób test. Wyłącz drukarkę, przytrzymaj przycisk wysuwu i włącz ją.',
        'Linia zniknęła? Gotowe. Czyść głowicę co pięć rolek etykiet.',
        f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
    ]
    f[f'{s}-kody-sie-nie-skanuja'] = [
        f'Czy skaner nie czyta kodów z twojej drukarki Zebra {m}?',
        'Obejrzyj etykietę z bliska. Kreski są grube i zlane? Druk jest za ciemny.',
        'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
        'Najlepsze ustawienie pokaże ci sama drukarka. Wyłącz ją, przytrzymaj przycisk wysuwu i włącz.',
        'Wydrukuje serię etykiet, od jasnych do ciemnych. Zeskanuj je i wybierz najlepszą.',
        'Na etykiecie jest poprawka, na przykład plus dwa. O tyle zmień zaczernienie w sterowniku.',
        'Wyczyść też głowicę patyczkiem z alkoholem, od środka na zewnątrz.',
        'Zostaw puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
        'Skaner czyta kod? Gotowe.',
        f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
    ]
    f[f'{s}-puste-etykiety'] = [
        f'Czy twoja Zebra {m} wysuwa etykiety, ale są całkiem puste?',
        'Zacznij od taśmy barwiącej. To z niej farba przechodzi na etykietę.',
        'Otwórz pokrywę. Taśma się skończyła? Nowa rolka idzie na dół, a pusta gilza na górę.',
        'Taśma jest, a druku nie ma? Może leżeć odwrotnie. Farba ma dotykać etykiety, a nie głowicy.',
        'Zrób test. Połóż taśmę na kartce i zarysuj ją paznokciem. Ślad zostawia strona z farbą.',
        'Sprawdź sterownik w komputerze. Z taśmą barwiącą druk ma być termotransferowy.',
        'Masz etykiety termiczne? Wyjmij taśmę i wybierz druk termiczny.',
        f'Zamknij pokrywę i wydrukuj test. {RAPORT}',
        'Na etykiecie są napisy? Gotowe.',
        f'Test też jest pusty? Nie działa głowica albo elektronika. {KON}',
    ] if t else [
        f'Czy twoja Zebra {m} wysuwa etykiety, ale są całkiem puste?',
        'Ta drukarka nie używa farby. Grzeje etykietę, a ona sama ciemnieje. Potrzebuje etykiet termicznych.',
        'Zrób test. Szybko i mocno zarysuj etykietę paznokciem.',
        'Jest czarny ślad? Etykieta jest dobra. Nie ma śladu? Załóż etykiety termiczne.',
        'Ślad jest, a wydruk pusty? Rolka może leżeć odwrotnie. Otwórz pokrywę.',
        'Strona do druku ma być na górze, od strony głowicy. Obróć rolkę i załóż ją od nowa.',
        'Przetrzyj głowicę patyczkiem z alkoholem, od środka na zewnątrz. Odczekaj minutę.',
        f'Zamknij pokrywę i wydrukuj test. {RAPORT}',
        'Na etykiecie są napisy? Gotowe.',
        f'Test też jest pusty? Nie działa głowica albo elektronika. {KON}',
    ]
    f[f'{s}-przesuniety-wydruk'] = [
        f'Czy w twojej drukarce Zebra {m} wydruk przesuwa się i wchodzi na następną etykietę?',
        'Winna jest zwykle jedna z trzech rzeczy: rolka, czujnik albo wałek.',
        'Otwórz pokrywę i dosuń prowadnice do rolki, ale jej nie ściskaj.',
        'Ustaw czujnik. Przy przerwach między etykietami na środku, przy czarnym znaczniku dokładnie pod nim.',
        'Wyczyść wałek patyczkiem z alkoholem. Brudny się ślizga, a wydruk jest ściśnięty.',
        f'Zamknij pokrywę i skalibruj drukarkę. {KAL}',
        'Sprawdź też rozmiar etykiety w sterowniku. Ma być taki jak na rolce.',
        'Wydruk trafia w etykietę? Gotowe.',
        f'Dalej się przesuwa? Wałek może być zużyty. {KON}',
    ]
    f[f'{s}-co-druga-etykieta'] = [
        f'Czy twoja Zebra {m} pomija co drugą etykietę?',
        'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
        'Otwórz pokrywę i znajdź czujnik, mały żółty suwak. Przy etykietach z przerwami ma stać na środku.',
        'Zamknij pokrywę, aż klikną oba zatrzaski.',
        KAL,
        'Drukarka wysuwa kilka etykiet i mierzy przerwy między nimi.',
        'Sprawdź sterownik. Mają być ustawione etykiety z przerwami, a nie ciągłe.',
        'Wysokość etykiety też ma być taka jak na rolce.',
        'Każda etykieta jest zadrukowana? Gotowe.',
        f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
    ]
    f[f'{s}-nie-odkleja-etykiet'] = [
        f'Czy twoja Zebra {m} nie odkleja etykiet od podkładu?',
        'Potrzebny jest do tego odklejak, moduł z przodu drukarki. Podkład zawija się w dół, a etykieta wychodzi sama.',
        'Sprawdź sterownik. Sposób odbioru etykiet ma być ustawiony na odklejanie.',
        'Naciskaj przycisk wysuwu, aż wyjdzie dziesięć centymetrów etykiet.',
        'Unieś je do góry i pociągnij do siebie złoty zatrzask. Drzwiczki się otworzą.',
        'Włóż podkład między drzwiczki a drukarkę, napnij go i zamknij drzwiczki.',
        'Raz naciśnij przycisk wysuwu. Etykieta sama odkleja się od podkładu? Gotowe.',
        'Dalej nic? Otwórz drzwiczki i patyczkiem z alkoholem wyczyść krawędź, wałek i okienko czujnika.',
        'Zabieraj każdą etykietę od razu. Inaczej skleją się i zablokują odklejak.',
        f'Dalej nie odkleja? Moduł albo jego czujnik wymaga naprawy. {KON}',
    ]
    # ---- D. łączność ----
    f[f'{s}-komputer-nie-widzi-drukarki'] = [
        f'Czy komputer nie widzi twojej drukarki Zebra {m}, podłączonej kablem USB?',
        'Zacznij od kabla. Wciśnij go do końca z obu stron: w drukarkę i w komputer.',
        'Omiń rozgałęziacz i spróbuj innego kabla. Najlepiej krótkiego, do dwóch metrów.',
        'Dalej nic? Winny bywa sterownik. Ważna jest kolejność: najpierw sterownik, potem drukarka.',
        'Wyłącz drukarkę i odłącz kabel USB.',
        ('Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Zainstaluj na komputerze program Zebry. Znajdziesz go na naszej stronie, w zakładce Sterowniki.'),
        'Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście.',
        'Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB.',
        'Wydrukuj etykietę testową. Miga trzecia dioda? Dane dochodzą do drukarki.',
        'Etykieta wyszła? Gotowe.',
        f'Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. {KON}',
    ]
    f[f'{s}-nic-nie-drukuje'] = [
        f'Czy wysyłasz etykietę do drukarki Zebra {m}, a nic się nie drukuje?',
        f'Najpierw sprawdź samą drukarkę. {RAPORT} Wyszła etykieta z ustawieniami? Drukarka jest sprawna.',
        'Teraz wyślij etykietę z komputera i popatrz na trzecią diodę. Nie miga wcale? Dane nie docierają.',
        'Sprawdź kabel. W sterowniku wybierz port, do którego podłączona jest drukarka.',
        'Miga na zielono, a nic nie wychodzi? Drukarka dostaje dane, ale ich nie rozumie.',
        ('Sprawdź sterownik. Ma być do twojego modelu, w wersji ZPL.', 'Sprawdź sterownik. Ma być do twojego modelu, w wersji ZPL.'),
        'Dioda świeci na zielono i nie miga? Wydruk urwał się w połowie. Wyłącz drukarkę, włącz ją i wyślij etykietę jeszcze raz.',
        'Etykieta wyszła? Gotowe.',
        f'Dalej nic? Uszkodzone może być gniazdo albo elektronika. {KON}',
    ]
    f[f'{s}-brak-sieci'] = [
        f'Czy twojej drukarki Zebra {m} nie widać w sieci?',
        'Spójrz na ostatnią, piątą diodę. Nie świeci? Drukarka nie czuje kabla.',
        'Wciśnij kabel z obu stron, aż kliknie: w gniazdo z tyłu drukarki i w router. Spróbuj też innego kabla.',
        'Świeci na czerwono? Kabel jest, ale sieć nie odpowiada. Spróbuj innego gniazda w routerze.',
        'Świeci na zielono albo na żółto? Kabel działa.',
        f'Teraz adres. {RAPORT} Znajdziesz go na drugiej etykiecie.',
        ('Same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP.', 'Są same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP.'),
        SIERPIEN if n else 'Adres zmienia się po wyłączeniu? Ustaw stały. Adres, maskę i bramę poda ci administrator sieci.',
        'Adres jest? Dodaj pod nim drukarkę w komputerze. Gotowe.',
        f'Sieć dalej nie działa? Karta sieciowa może być uszkodzona. {KON}',
    ]
    f[f'{s}-wifi'] = [
        f'Czy twoja Zebra {m} nie łączy się z Wi-Fi?',
        'Popatrz na ostatnią, piątą diodę. Pokazuje, na którym etapie drukarka utknęła.',
        'Nie świeci wcale? Twoja drukarka może nie mieć Wi-Fi. To opcja, nie ma jej każda sztuka.',
        'Miga na czerwono? Szuka sieci. Nazwa sieci musi się zgadzać co do litery.',
        'Miga na żółto? Znalazła sieć, ale nie może się zalogować. Sprawdź hasło i rodzaj zabezpieczeń.',
        'Miga na zielono? Jest połączona, ale sygnał jest słaby. Przysuń ją bliżej routera.',
        ('Sieć i hasło ustawisz z komputera, programem Zebra Setup Utilities. Podłącz na ten czas kabel USB.', 'Sieć i hasło ustawisz z komputera, programem Zebry. Podłącz na ten czas kabel USB.'),
        SIERPIEN if n else 'Po każdej zmianie zrób reset sieci. Bez tego drukarka pamięta stare dane.',
        'Dioda świeci na zielono i już nie miga? Gotowe.',
        f'Świeci na czerwono bez przerwy? Karta Wi-Fi może być uszkodzona. {KON}',
    ]
    f[f'{s}-nie-zapisuje-ustawien'] = [
        f'Czy twoja Zebra {m} gubi ustawienia po wyłączeniu?',
        f'Najpierw zobacz, co drukarka ma w pamięci. {RAPORT}',
        'Wyjdzie etykieta z ustawieniami. Wyłącz drukarkę, włącz ją i wydrukuj drugą. Porównaj obie.',
        ('Różnią się? Program zmienił ustawienia, ale ich nie zapisał. Na końcu musi wysłać polecenie zapisu: ^JUS.', 'Różnią się? Program zmienił ustawienia, ale ich nie zapisał. Na końcu musi wysłać polecenie zapisu.'),
        'Są takie same, a wydruk jest inny? To sterownik nadpisuje zaczernienie i prędkość. Zmień je właśnie tam.',
        'Znikają dalej? Przywróć ustawienia fabryczne. Wyłącz drukarkę, przytrzymaj przyciski pauzy i wysuwu i włącz ją.',
        'Możesz też wgrać oprogramowanie drukarki jeszcze raz. Program znajdziesz na naszej stronie, w zakładce Sterowniki.',
        'Ustaw wszystko od nowa, wyłącz drukarkę i włącz ją. Ustawienia zostały? Gotowe.',
        f'Znikają dalej? Uszkodzona może być płyta główna. {KON}',
    ]
    # ---- E. tylko z taśmą barwiącą ----
    if t:
        f[f'{s}-brak-tasmy'] = [
            czy('świeci na czerwono', 'Ribbon Out'),
            'To znaczy: skończyła się taśma barwiąca. Nie masz ekranu? Wtedy pierwsza dioda świeci na czerwono, a czwarta miga.',
            f'Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. {OTW}',
            'Koniec taśmy jest srebrny. Po nim drukarka poznaje, że trzeba założyć nową.',
            'Zdejmij pełną rolkę z góry. Na jej miejsce przełóż pustą gilzę z dołu.',
            'Nową taśmę załóż na dół. Najpierw prawa strona, potem lewa, aż wycięcia wskoczą na miejsce.',
            'Przeprowadź taśmę przed głowicą i przyklej ją do górnej gilzy. Obróć pokrętło do tyłu, aż będzie napięta.',
            'Zamknij pokrywę i raz naciśnij przycisk wysuwu. Drukarka dokończy wydruk.',
            'Masz etykiety termiczne? Drukują bez taśmy. Wyjmij ją i ustaw w sterowniku druk termiczny.',
            f'Taśma jest nowa, a komunikat wraca? Czujnik taśmy może być uszkodzony. {KON}',
        ]
        f[f'{s}-marszczenie-tasmy'] = [
            f'Czy taśma barwiąca w twojej drukarce Zebra {m} marszczy się, a na etykietach widać ukośne kreski?',
            'W zmarszczce farba nie dotyka etykiety. Zostaje po niej jasny ślad.',
            'Otwórz pokrywę i obróć górne pokrętło do tyłu, aż taśma będzie gładka i napięta.',
            'Dalej się marszczy? Wyjmij taśmę i obejrzyj wycięcia w gilzach. Wytarte ślizgają się na trzpieniu.',
            'Pusta gilza na górze musi mieć taką samą średnicę w środku jak gilza nowej taśmy.',
            'Taśma ma być szersza niż etykiety. Załóż ją prosto: prawa strona, potem lewa.',
            'Zamknij pokrywę i przytrzymaj przycisk wysuwu. Po dwudziestu centymetrach taśma się wyprostuje.',
            'Kreski zniknęły? Gotowe.',
            f'Dalej się marszczy? Głowica może dociskać nierówno. {KON}',
        ]
        f[f'{s}-wydruk-sie-rozmazuje'] = [
            f'Czy wydruk z twojej drukarki Zebra {m} rozmazuje się i zostawia czarne smugi?',
            'Przesuń mocno palcem po wydruku. Druk schodzi? Taśma barwiąca nie pasuje do etykiet.',
            'Taśma woskowa trzyma się papieru. Do folii potrzebna jest żywiczna.',
            'Taśmy żywiczne drukują wolniej. Ustaw w sterowniku najwyżej dziesięć centymetrów na sekundę.',
            'Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny.',
            'Smugi są nawet w pustych miejscach? Wyczyść głowicę. Otwórz pokrywę, ale uważaj, może być gorąca.',
            'Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Wyczyść też wałek i odczekaj minutę.',
            'Druk jest czysty i nie schodzi pod palcem? Gotowe.',
            f'Smugi zostają? Głowica albo wałek mogą być zużyte. {KON}',
        ]
    # ---- F. tylko ZD621 ----
    if n:
        f[f'{s}-ekran-nie-reaguje'] = [
            f'Czy ekran dotykowy w twojej drukarce Zebra {m} nie reaguje na palec?',
            'Przetrzyj go miękką, suchą ściereczką. Brud i wilgoć przeszkadzają.',
            f'Potem wyłącz drukarkę. {WYL}',
            'Włącz ją krótkim naciśnięciem i sprawdź ekran jeszcze raz.',
            'Reaguje, ale obok palca? Trzeba go skalibrować.',
            'Wejdź w menu, potem w ustawienia systemu i wybierz kalibrację ekranu.',
            'Pojawią się krzyżyki. Dotknij każdego dokładnie w środku.',
            'Ekran reaguje tam, gdzie dotykasz? Gotowe.',
            'Na czas naprawy możesz drukować dalej. Przyciski obok ekranu działają osobno, a stan pokazują diody.',
            f'Ekran dalej nie reaguje? Trzeba go wymienić. {KON}',
        ]
        f[f'{s}-haslo-panelu'] = [
            f'Czy twoja Zebra {m} pyta na ekranie o hasło, którego nie znasz?',
            'Hasło chroni ustawienia w menu. Drukować możesz bez niego.',
            ('Ważna jest data zakupu. Drukarka kupiona przed 1 sierpnia 2025 roku? Wpisz hasło fabryczne: 1234.', 'Ważna jest data zakupu. Drukarka kupiona przed pierwszym sierpnia dwa tysiące dwudziestego piątego roku? Wpisz hasło fabryczne: jeden, dwa, trzy, cztery.'),
            'Jest nowsza? Hasła fabrycznego nie ma. Ustawia się je przy pierwszym uruchomieniu.',
            'Zapytaj osobę, która konfigurowała drukarkę. Hasło to cztery cyfry.',
            'Nowe ustawisz w menu: system, ustawienia, a potem hasło.',
            'Jest też drugie hasło, do trybu chronionego. Blokuje ustawienia sieci i nie zmienisz ich z ekranu.',
            'Zapisz oba hasła w bezpiecznym miejscu.',
            'Drukarka przyjęła hasło? Gotowe.',
            f'Nikt nie zna hasła? {KON}',
        ]
    return f


def gk4(m: str) -> dict[str, list]:
    """Seria GK420d, GK420t, GC420d i GC420t (zlecenie Jakuba, 26.12.2026).

    Fakty z instrukcji Zebry: GK420d User Guide (P1129574-01EN), GK420t User Guide (P1131978-01EN), GC420t User Guide (P1052686-001),
    GC420d Benutzerhandbuch (P1052685-031): Status Light Descriptions, Feed Button Modes, Print Quality Problems, Loading Roll Media,
    Loading Transfer Ribbon, Label Dispenser Option, Cleaning, Ethernet Status/Activity Indicators.
    Jedna dioda i jeden przycisk (FEED = przycisk wysuwu), bez ekranu; przełącznik zasilania z tyłu (góra włącza, dół wyłącza).
    Nie ma stałego czerwonego światła. Czujniki etykiet są zamocowane na stałe (nie ma suwaka). Żółty = bursztynowy z instrukcji.
    Przytrzymanie przycisku wysuwu uruchamia tryby (1–7 serii mignięć), więc przy taśmie i odklejaku mówimy „naciśnij”, nie „przytrzymaj”.
    W każdym temacie wszystkie wersje mają tyle samo scen: jedna choreografia i jedno wspólne nagranie. Różnice wersji:
    „d” drukuje bez taśmy barwiącej, „t” ma taśmę; GC420 ma pokrętło prowadnic, GC420t także blokadę podpierającą pokrywę;
    gniazdo sieciowe (opcja) tylko w GK420.
    Taśma: GK420t podaje z dołu i nawija na górze; GC420t odwrotnie – nowa rolka na górnym trzpieniu (głębiej w klapie),
    gilza odbiorcza na dolnym, z przodu (instrukcja GC420t, rysunki na str. 17, 28 i 29 pliku PDF).
    """
    s = m.lower()
    t = m.endswith('t')
    gc = m.startswith('GC')
    OTW = 'Pociągnij do siebie oba zatrzaski i otwórz pokrywę.'
    WYL = 'Wyłącz drukarkę przełącznikiem z tyłu'
    KAL = 'Przytrzymaj przycisk wysuwu. Dioda mignie raz, a potem dwa razy. Wtedy puść.'
    TEST = 'Przytrzymaj przycisk wysuwu i puść po pierwszym mignięciu.'
    # GC420t: otwartą pokrywę podpiera blokada, trzeba ją nacisnąć przed zamknięciem (instrukcja: „press the kick-stand cover lock to release”)
    ZAM = 'Naciśnij blokadę, która podpiera pokrywę, i opuść pokrywę' if gc and t else 'Zamknij pokrywę'

    f: dict[str, list] = {}
    # ---- A. dioda zgłasza błąd ----
    f[f'{s}-brak-etykiet'] = [
        f'Czy twoja Zebra {m} miga na czerwono, chociaż etykiety są w środku?',
        'Drukarka ich nie widzi. Winny bywa podkład albo czujnik.',
        f'Nie wyłączaj drukarki, bo stracisz zaczęty wydruk. {OTW}',
        'Czy na podkładzie nie brakuje etykiety? Jeśli tak, przeciągnij go dalej, aż następna przykryje wałek.',
        'Teraz czujniki. Są zamocowane na stałe i nie trzeba ich ustawiać. Przetrzyj je tylko suchym patyczkiem.',
        'Wsuń etykiety pod obie prowadnice. Potem dosuń prowadnice pokrętłem, żeby tylko dotykały etykiet.' if gc else 'Wsuń etykiety pod obie prowadnice. Mają leżeć płasko i wystawać z przodu drukarki.',
        f'{ZAM}. Dociśnij ją, aż kliknie, i raz naciśnij przycisk wysuwu.',
        f'Dalej miga? Drukarka musi zmierzyć etykiety. {KAL}',
        'Dioda świeci na zielono? Możesz drukować.',
        f'Dalej miga na czerwono? Czujnik może być uszkodzony. {KON}',
    ]
    f[f'{s}-otwarta-glowica'] = [
        f'Czy twoja Zebra {m} miga na czerwono, chociaż pokrywa jest zamknięta?',
        'Głowica siedzi w pokrywie. Dopóki pokrywa się nie domknie, drukarka nie ruszy.',
        'Połóż dłonie na pokrywie po obu stronach i naciśnij. Mają kliknąć dwa zatrzaski.',
        f'Nie klika? {OTW} Uważaj, głowica może być gorąca.',
        ('Sprawdź rolkę. Może mieć najwyżej 12,7 centymetra średnicy. Większa nie zmieści się pod pokrywą.', 'Sprawdź rolkę. Może mieć najwyżej dwanaście i siedem dziesiątych centymetra średnicy. Większa nie zmieści się pod pokrywą.'),
        'Zobacz też, czy taśma barwiąca i pusta gilza siedzą do końca na swoich miejscach.' if t else 'Zobacz też, czy rolka siedzi między uchwytami, a etykiety leżą płasko.',
        f'{ZAM}. Jeszcze raz dociśnij ją z obu stron.',
        'Naciśnij raz przycisk wysuwu. Dioda świeci na zielono? Możesz drukować.',
        f'Dalej miga na czerwono? Zatrzask albo czujnik pokrywy może być uszkodzony. {KON}',
    ]
    f[f'{s}-przegrzana-glowica'] = [
        f'Czy twoja Zebra {m} stanęła w połowie pracy i miga na żółto?',
        'Głowica jest za gorąca. Drukarka zrobiła przerwę, żeby ostygła.',
        'Nic nie wyłączaj. Gdy głowica ostygnie, drukarka sama ruszy dalej.',
        'Nie dotykaj teraz głowicy, bo może poparzyć.',
        'Dzieje się to często? Podziel duże zadania na mniejsze.',
        'Odsuń drukarkę od słońca. W pomieszczeniu może być najwyżej czterdzieści stopni.',
        'W sterowniku zmniejsz też zaczernienie i prędkość druku.',
        'Dioda świeci na zielono? Drukuj dalej.',
        f'Głowica jest chłodna, a dioda dalej miga na żółto? To już awaria. {KON}',
    ]
    f[f'{s}-swieci-na-zolto'] = [
        f'Czy twoja Zebra {m} świeci na żółto i nie drukuje?',
        'Zaraz po włączeniu żółte światło jest normalne. Przez około dziesięć sekund drukarka sprawdza samą siebie.',
        'Potem dioda ma się zmienić na zieloną. Została żółta? Drukarka znalazła błąd.',
        'Powodem bywa błąd pamięci albo za gorąca głowica.',
        f'{WYL} i włącz ją jeszcze raz. Potem ponów wydruk.',
        'Dalej świeci na żółto? Wyłącz ją na co najmniej pięć minut, żeby głowica ostygła.',
        'Nie dotykaj w tym czasie głowicy, bo może poparzyć.',
        'Włącz drukarkę. Dioda świeci na zielono? Drukuj dalej.',
        f'Dioda zostaje żółta? Drukarka wymaga naprawy. {KON}',
    ]
    f[f'{s}-awaria-glowicy'] = [
        f'Czy dioda w twojej drukarce Zebra {m} miga dwa razy na czerwono i raz na zielono?',
        'To poważny błąd. Zepsuła się głowica albo silnik, który przesuwa etykiety.',
        'Drukarka sama już nie ruszy. Wyłącz ją przełącznikiem z tyłu.',
        'Wyjmij kabel zasilania i daj jej kilka minut, żeby ostygła.',
        'Otwórz pokrywę, ale nie dotykaj głowicy. Zobacz, czy etykiety nie owinęły się wokół wałka.',
        'Zamknij pokrywę, podłącz kabel i włącz drukarkę.',
        'Dioda świeci na zielono? Wydrukuj jedną etykietę na próbę.',
        'Duże zadania dziel na mniejsze i nie stawiaj drukarki w słońcu.',
        f'Te same błyski wracają? Tego nie naprawisz sam. {KON}',
    ]
    f[f'{s}-pamiec-flash'] = [
        f'Czy dioda w twojej drukarce Zebra {m} miga na przemian na zielono i na czerwono?',
        'W pamięci drukarki brakuje oprogramowania. Bez niego nie wydrukuje ani jednej etykiety.',
        'Jest jeden wyjątek. Tak samo miga drukarka, która czeka na nowe oprogramowanie.',
        'Ten tryb łatwo włączyć przypadkiem. Wystarczy trzymać przycisk wysuwu przy włączaniu.',
        f'{WYL}. Sprawdź, czy nic nie naciska przycisku.',
        'Włącz ją i nie dotykaj przycisku. Dioda ma zaświecić na żółto, a po chwili na zielono.',
        'Świeci na zielono? Wydrukuj etykietę na próbę.',
        'Wgrywasz nowe oprogramowanie? Nie wyłączaj drukarki, dopóki nie skończy.',
        f'Dalej miga na zielono i czerwono? Pamięć trzeba zaprogramować w serwisie. {KON}',
    ]
    f[f'{s}-porzadkuje-pamiec'] = [
        f'Czy dioda w twojej drukarce Zebra {m} miga po kolei na czerwono, żółto i zielono?',
        'Nie wyłączaj jej. To nie awaria. Drukarka porządkuje swoją pamięć.',
        'Wyłączenie w tym momencie może ją uszkodzić.',
        'Poczekaj, aż skończy. Nie naciskaj przycisku i nie odłączaj zasilacza.',
        'Dzieje się tak po przywróceniu ustawień fabrycznych i wtedy, gdy pamięć tego wymaga.',
        'Dioda świeci na zielono? Drukuj dalej.',
        'Zdarza się to często? Winny bywa projekt etykiety, który ciągle zapisuje i kasuje dane w drukarce.',
        'Zapisz logo i czcionki w drukarce raz, zamiast wysyłać je z każdą etykietą.',
        f'Dioda nie przestaje tak migać? Drukarka wymaga naprawy. {KON}',
    ]
    f[f'{s}-pauza'] = [
        f'Czy twoja Zebra {m} nie drukuje, a dioda miga na zielono po dwa razy?',
        'Drukarka jest zatrzymana. Wydruki czekają w środku, ale nic nie wychodzi.',
        'Naciśnij raz przycisk wysuwu. Drukarka rusza dalej.',
        'Dioda miga na zielono, ale równo? To nie pauza. Drukarka odbiera dane, więc poczekaj.',
        'Skąd bierze się pauza? Włącza ją polecenie z programu albo błąd drukarki.',
        'Drukarka staje po każdym wydruku? Sprawdź w programie, czy pauza nie jest ustawiona na stałe.',
        'Nie chcesz starych wydruków? Usuń je z kolejki w komputerze. Potem wyłącz drukarkę i włącz ją.',
        'Dioda świeci na zielono bez przerwy? Drukuj dalej.',
        f'Pauza wraca bez powodu? Przycisk albo elektronika mogą być uszkodzone. {KON}',
    ]
    # ---- B. drukarka stoi ----
    f[f'{s}-nie-wlacza-sie'] = [
        f'Czy twoja Zebra {m} nie włącza się, a dioda nie świeci?',
        'Przełącznik jest z tyłu drukarki. Naciśnij jego górną część.',
        'Nic? Sprawdź zasilacz. Ma dwa kable: jeden idzie do gniazdka, drugi do drukarki. Wciśnij oba do końca.',
        'Na zasilaczu świeci dioda? Prąd do niego dochodzi.',
        'Nie świeci? Omiń listwę i przedłużacz. Podłącz zasilacz prosto do ściany.',
        'Odłącz zasilacz od gniazdka na trzydzieści sekund i podłącz go jeszcze raz.',
        'Użyj zasilacza, który był z drukarką. Inny może być za słaby.',
        'Dioda świeci najpierw na żółto, a po chwili na zielono? Gotowe.',
        f'Dalej nic? Uszkodzony może być zasilacz albo płyta główna. Nie otwieraj ich sam. {KON}',
    ]
    f[f'{s}-nie-pobiera-etykiet'] = [
        f'Czy twoja Zebra {m} nie wysuwa etykiet, chociaż słychać silnik?',
        'Etykiety przesuwa gumowy wałek. Gdy jest brudny albo wytarty, ślizga się.',
        f'{WYL}, otwórz pokrywę i wyjmij etykiety. Uważaj, głowica może być gorąca.',
        'Po obu stronach wałka są zaczepy. Odegnij je na zewnątrz, obróć do góry i wyjmij wałek.',
        'Patyczkiem z alkoholem przetrzyj cały wałek, od środka na zewnątrz.',
        'Włóż wałek z powrotem, kołem zębatym w lewo. Obróć zaczepy, aż klikną.',
        'Odczekaj minutę, aż alkohol wyschnie. Potem włóż etykiety i zamknij pokrywę.',
        'Włącz drukarkę i raz naciśnij przycisk wysuwu. Wyszła jedna etykieta? Gotowe.',
        f'Dalej nie wysuwa? Wałek może być zużyty albo zepsuł się silnik. {KON}',
    ]
    f[f'{s}-nie-odkleja-etykiet'] = [
        f'Czy twoja Zebra {m} nie odkleja etykiet od podkładu?',
        'Potrzebny jest do tego odklejak, moduł z przodu drukarki. To opcja, nie ma jej każda sztuka.',
        'Sprawdź sterownik. Sposób odbioru etykiet ma być ustawiony na odklejanie.',
        'Naciskaj przycisk wysuwu, aż wyjdzie dziesięć centymetrów etykiet. Zdejmij je z podkładu.',
        'Unieś pusty podkład do góry i otwórz drzwiczki odklejaka.',
        'Włóż podkład między drzwiczki a drukarkę i zamknij drzwiczki.',
        'Raz naciśnij przycisk wysuwu. Etykieta sama odkleja się od podkładu? Gotowe.',
        'Dalej nic? Patyczkiem z alkoholem wyczyść krawędź odklejaka. Czujnik przetrzyj suchym.',
        'Zabieraj każdą etykietę od razu. Drukarka czeka na to i dopiero wtedy drukuje następną.',
        f'Dalej nie odkleja? Moduł albo jego czujnik wymaga naprawy. {KON}',
    ]
    # ---- C. jakość wydruku ----
    f[f'{s}-blady-wydruk'] = [
        f'Czy twoja Zebra {m} drukuje blado, a kody ledwo widać?',
        'Zacznij od głowicy. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca.',
        'Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Potem odczekaj minutę.',
        'Czyść głowicę po każdej rolce etykiet.',
        'Dalej blado? W sterowniku podnieś zaczernienie o kilka kroków i zmniejsz prędkość druku.',
        'Sprawdź też taśmę barwiącą. Musi pasować do etykiet. Inna farba trzyma się papieru, a inna folii.' if t else 'Sprawdź też etykiety. Załóż nową rolkę i porównaj wydruk.',
        'Obejrzyj zasilacz. Ma być ten, który był z drukarką. Inny może być za słaby.',
        'Kreski są czarne i równe? Gotowe. Zostaw najniższe zaczernienie, przy którym druk jest wyraźny.',
        f'Dalej blado? Głowica może być zużyta. {KON}',
    ]
    f[f'{s}-biale-linie'] = [
        f'Czy twoja Zebra {m} zostawia na etykietach białe linie?',
        'Głowica drukuje rzędem ponad ośmiuset małych punktów. Biała linia to punkt, który nie grzeje.',
        'Czasem jest tylko brudny. Otwórz pokrywę, ale uważaj, bo głowica może być gorąca.',
        'Patyczkiem z alkoholem przetrzyj głowicę od środka na zewnątrz.',
        'Wyczyść też wałek. Obracaj go i zbieraj klej.',
        'Obejrzyj taśmę barwiącą. Pomarszczona też zostawia białe miejsca.' if t else 'Odczekaj minutę, aż alkohol wyschnie.',
        f'Zamknij pokrywę i wydrukuj test. {TEST}',
        'Linia zniknęła? Gotowe. Czyść głowicę po każdej rolce etykiet.',
        f'Linia jest zawsze w tym samym miejscu? Ten punkt jest spalony i trzeba wymienić głowicę. {KON}',
    ]
    f[f'{s}-puste-etykiety'] = [
        f'Czy twoja Zebra {m} wysuwa etykiety, ale są całkiem puste?',
        'Zacznij od taśmy barwiącej. To z niej farba przechodzi na etykietę.',
        f'Otwórz pokrywę. Taśma się skończyła? Nowa rolka idzie na {"górę, a pusta gilza na dół" if gc else "dół, a pusta gilza na górę"}.',
        'Taśma jest, a druku nie ma? Może leżeć odwrotnie. Farba ma dotykać etykiety, a nie głowicy.',
        'Zrób test. Połóż taśmę na kartce i zarysuj ją paznokciem. Ślad zostawia strona z farbą.',
        'Sprawdź sterownik w komputerze. Z taśmą barwiącą druk ma być termotransferowy.',
        'Masz etykiety termiczne? Wyjmij taśmę i wybierz druk termiczny.',
        f'Zamknij pokrywę i wydrukuj test. {TEST}',
        'Na etykiecie są napisy? Gotowe.',
        f'Test też jest pusty? Nie działa głowica albo elektronika. {KON}',
    ] if t else [
        f'Czy twoja Zebra {m} wysuwa etykiety, ale są całkiem puste?',
        'Ta drukarka nie używa farby. Grzeje etykietę, a ona sama ciemnieje. Potrzebuje etykiet termicznych.',
        'Zrób test. Szybko i mocno zarysuj etykietę paznokciem.',
        'Jest czarny ślad? Etykieta jest dobra. Nie ma śladu? Załóż etykiety termiczne.',
        'Ślad jest, a wydruk pusty? Rolka może leżeć odwrotnie. Otwórz pokrywę.',
        'Strona do druku ma być na górze, od strony głowicy. Obróć rolkę i załóż ją od nowa.',
        'Przetrzyj głowicę patyczkiem z alkoholem, od środka na zewnątrz. Odczekaj minutę.',
        f'Zamknij pokrywę i wydrukuj test. {TEST}',
        'Na etykiecie są napisy? Gotowe.',
        f'Test też jest pusty? Nie działa głowica albo elektronika. {KON}',
    ]
    f[f'{s}-przesuniety-wydruk'] = [
        f'Czy w twojej drukarce Zebra {m} wydruk przesuwa się i wchodzi na następną etykietę?',
        'Winna jest zwykle jedna z trzech rzeczy: rolka, kalibracja albo wałek.',
        'Otwórz pokrywę. Etykiety mają leżeć pod obiema prowadnicami. Ustaw je pokrętłem, żeby tylko dotykały etykiet.' if gc else 'Otwórz pokrywę. Etykiety mają leżeć pod obiema prowadnicami i wychodzić prosto z przodu drukarki.',
        'Czujniki są zamocowane na stałe. Zetrzyj z nich tylko kurz suchym patyczkiem.',
        'Wyczyść wałek patyczkiem z alkoholem. Brudny się ślizga, a wydruk jest ściśnięty.',
        f'Zamknij pokrywę i skalibruj drukarkę. {KAL}',
        'Sprawdź też rozmiar etykiety w sterowniku. Ma być taki jak na rolce.',
        'Wydruk trafia w etykietę? Gotowe.',
        f'Dalej się przesuwa? Wałek może być zużyty. {KON}',
    ]
    f[f'{s}-co-druga-etykieta'] = [
        f'Czy twoja Zebra {m} pomija co drugą etykietę?',
        'Drukarka nie wie, gdzie kończy się etykieta. Trzeba jej to pokazać.',
        'Otwórz pokrywę. Etykiety mają leżeć płasko, pod obiema prowadnicami.',
        f'Zamknij pokrywę. {KAL}',
        'Drukarka wysuwa od jednej do czterech etykiet i mierzy przerwy między nimi.',
        'Nie trzymaj dłużej. Po serii czterech mignięć wracają ustawienia fabryczne.',
        'Etykiety mają nadruk? Wtedy potrzebna jest dokładniejsza kalibracja. Puść przycisk po serii siedmiu mignięć.',
        'Sprawdź też wysokość etykiety w sterowniku. Ma być taka jak na rolce.',
        'Każda etykieta jest zadrukowana? Gotowe.',
        f'Dalej pomija? Czujnik może być uszkodzony. {KON}',
    ]
    f[f'{s}-kody-sie-nie-skanuja'] = [
        f'Czy skaner nie czyta kodów z twojej drukarki Zebra {m}?',
        'Obejrzyj etykietę z bliska. Kreski są grube i zlane? Druk jest za ciemny.',
        'Kreski są poszarpane i mają dziury? Druk jest za jasny.',
        'Przytrzymaj przycisk wysuwu. Dioda mignie raz, potem dwa razy, trzy i tak dalej. Puść po sześciu.',
        'Drukarka drukuje paski, od jasnych do ciemnych. Gdy są czyste i wyraźne, naciśnij przycisk.',
        'Sterownik w komputerze ma własne zaczernienie i to ono wygrywa. Zmień je także tam.',
        'Wyczyść też głowicę patyczkiem z alkoholem, od środka na zewnątrz.',
        'Zostaw puste miejsce wokół kodu: ponad trzy milimetry z każdej strony.',
        'Skaner czyta kod? Gotowe.',
        f'Kod dalej się nie skanuje? Głowica może być zużyta. {KON}',
    ]
    # ---- D. łączność ----
    f[f'{s}-nie-widzi-usb'] = [
        f'Czy komputer nie widzi twojej drukarki Zebra {m}, podłączonej kablem USB?',
        'Zacznij od kabla. Wciśnij go do końca z obu stron: w drukarkę i w komputer.',
        'Omiń rozgałęziacz i spróbuj innego kabla. Najlepiej krótkiego, do dwóch metrów.',
        'Dalej nic? Winny bywa sterownik. Ważna jest kolejność: najpierw sterownik, potem drukarka.',
        'Wyłącz drukarkę i odłącz kabel USB.',
        ('Zainstaluj na komputerze program Zebra Setup Utilities. Znajdziesz go na naszej stronie, w zakładce Sterowniki.', 'Zainstaluj na komputerze program Zebry. Znajdziesz go na naszej stronie, w zakładce Sterowniki.'),
        'Teraz podłącz kabel i włącz drukarkę. Powinna sama pojawić się na liście.',
        'Nie ma jej? Kliknij instalację nowej drukarki. Wybierz swój model i port USB.',
        'Wydrukuj etykietę testową. Dioda miga na zielono? Dane dochodzą do drukarki.',
        'Etykieta wyszła? Gotowe.',
        f'Komputer dalej jej nie widzi? Uszkodzone może być gniazdo w drukarce. {KON}',
    ]
    f[f'{s}-nic-nie-drukuje'] = [
        f'Czy twoja Zebra {m} świeci na zielono, a wysłane etykiety się nie drukują?',
        f'Najpierw sprawdź samą drukarkę. {TEST} Wyszła etykieta z ustawieniami? Drukarka jest sprawna.',
        'Teraz wyślij etykietę z komputera i popatrz na diodę. Nie miga wcale? Dane nie docierają.',
        'Sprawdź kabel. W sterowniku wybierz port, do którego podłączona jest drukarka.',
        'Miga na zielono, a nic nie wychodzi? Drukarka dostaje dane, ale ich nie rozumie.',
        'Sprawdź sterownik. Ma być do twojego modelu, w wersji ZPL albo EPL.',
        'Masz odklejak? Drukarka może czekać, aż zabierzesz etykietę. Zdejmij ją z podkładu.',
        'Etykieta wyszła? Gotowe.',
        f'Dalej nic? Uszkodzone może być gniazdo albo elektronika. {KON}',
    ]
    f[f'{s}-drukuje-znaki'] = [
        f'Czy twoja Zebra {m} zamiast etykiet drukuje rzędy przypadkowych liter i cyfr?',
        'To może być tryb diagnostyczny. Drukarka wypisuje w nim dane, które dostaje, zamiast drukować etykiety.',
        'Ten tryb łatwo włączyć przypadkiem. Wystarczy trzymać przycisk wysuwu przy włączaniu.',
        f'{WYL} i odczekaj pół minuty. Włącz ją i nie dotykaj przycisku.',
        'Wyślij etykietę jeszcze raz. Wygląda dobrze? Gotowe.',
        'Dalej są same znaki? Sterownik wysyła polecenia, których drukarka nie rozumie.',
        'W komputerze wybierz sterownik Zebry do swojego modelu. Sterownik innej drukarki się nie nadaje.',
        'Nie pomogło? Usuń drukarkę z komputera i zainstaluj ją od nowa, programem z naszej strony.',
        'Etykieta wygląda tak jak na ekranie komputera? Gotowe.',
        f'Dalej drukuje znaki? Uszkodzony może być kabel albo elektronika. {KON}',
    ]
    if not gc:
        f[f'{s}-brak-sieci'] = [
            f'Czy twojej drukarki Zebra {m} nie widać w sieci?',
            'Gniazdo sieciowe to opcja, nie ma go każda sztuka. Masz je z tyłu? Spójrz na dwie małe diody przy nim.',
            'Nie świecą? Drukarka nie czuje kabla. Wciśnij go z obu stron, aż kliknie.',
            'Spróbuj też innego kabla i innego gniazda w routerze.',
            'Zielona albo żółta dioda świeci? Kabel działa.',
            f'Teraz adres. {TEST} Wyjdzie etykieta z adresem drukarki.',
            ('Same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP.', 'Są same zera? Drukarka nie dostała adresu. W programie Zebry ustaw DHCP.'),
            'Adres zmienia się po wyłączeniu? Ustaw stały. Adres, maskę i bramę poda ci administrator sieci.',
            'Adres jest? Dodaj pod nim drukarkę w komputerze. Gotowe.',
            f'Sieć dalej nie działa? Karta sieciowa może być uszkodzona. {KON}',
        ]
    # ---- E. tylko z taśmą barwiącą ----
    if t:
        f[f'{s}-brak-tasmy'] = [
            f'Czy w twojej drukarce Zebra {m} skończyła się taśma barwiąca, a dioda miga na czerwono?',
            'Koniec taśmy jest srebrny. Drukarka go widzi i zatrzymuje druk.',
            f'Nie wyłączaj jej, bo stracisz zaczęty wydruk. {OTW}',
            'Zdejmij pełną rolkę z dołu. Na jej miejsce przełóż pustą gilzę z góry.' if gc else 'Zdejmij pełną rolkę z góry. Na jej miejsce przełóż pustą gilzę z dołu.',
            f'Nową taśmę załóż na {"górę" if gc else "dół"}. Najpierw prawa strona, potem lewa, aż wycięcia wskoczą na miejsce.',
            'Przeprowadź taśmę pod głowicą i przyklej ją do dolnej gilzy.' if gc else 'Przeprowadź taśmę przed głowicą i przyklej ją do górnej gilzy.',
            'Obróć pokrętło po lewej stronie do tyłu, aż taśma będzie napięta.',
            f'{ZAM}. Raz naciśnij przycisk wysuwu. Drukarka dokończy wydruk.',
            'Drukujesz na etykietach termicznych? Wyjmij taśmę i ustaw w sterowniku druk termiczny.',
            f'Taśma jest nowa, a dioda dalej miga? Czujnik może być uszkodzony. {KON}',
        ]
        f[f'{s}-marszczenie-tasmy'] = [
            f'Czy taśma barwiąca w twojej drukarce Zebra {m} marszczy się, a na etykietach widać ukośne kreski?',
            'W zmarszczce farba nie dotyka etykiety. Zostaje po niej jasny ślad.',
            'Otwórz pokrywę i obróć pokrętło po lewej stronie do tyłu, aż taśma będzie gładka i napięta.',
            'Dalej się marszczy? Wyjmij taśmę i obejrzyj wycięcia w gilzach. Wytarte ślizgają się na trzpieniu.',
            'Gilza ma mieć wycięcia z obu stron. Starsze, wycięte tylko z jednej, są za duże i blokują nawijanie.',
            'Taśma ma być szersza niż etykiety. Załóż ją prosto: prawa strona, potem lewa.',
            'Zamknij pokrywę i kilka razy naciśnij przycisk wysuwu. Po dziesięciu centymetrach taśma się wyprostuje.',
            'Kreski zniknęły? Gotowe.',
            f'Dalej się marszczy? Głowica może dociskać nierówno. {KON}',
        ]
        f[f'{s}-rozmazuje-sie'] = [
            f'Czy wydruk z twojej drukarki Zebra {m} rozmazuje się i zostawia czarne smugi?',
            'Przesuń mocno palcem po wydruku. Druk schodzi? Taśma barwiąca nie pasuje do etykiet.',
            'Taśma woskowa trzyma się papieru. Do folii potrzebna jest żywiczna.',
            'Na taśmie żywicznej drukuje się wolniej. Zmniejsz w sterowniku prędkość druku.',
            'Zmniejsz też zaczernienie. Ustaw najniższe, przy którym druk jest wyraźny.',
            'Smugi są nawet w pustych miejscach? Wyczyść głowicę. Otwórz pokrywę, ale uważaj, może być gorąca.',
            'Patyczkiem z alkoholem przetrzyj ją od środka na zewnątrz. Wyczyść też wałek i odczekaj minutę.',
            'Druk jest czysty i nie schodzi pod palcem? Gotowe.',
            f'Smugi zostają? Głowica albo wałek mogą być zużyte. {KON}',
        ]
    return f


for _m in ('GK420d', 'GK420t', 'GC420d', 'GC420t'):
    FILMY.update(gk4(_m))
for _m in ('ZD620d', 'ZD620t', 'ZD621d', 'ZD621t'):
    FILMY.update(zd62x(_m))
for _m in ('ZT220', 'ZT230'):
    FILMY.update(zt2x0(_m))
for _m in ('ZD220d', 'ZD220t', 'ZD230d', 'ZD230t'):
    FILMY.update(zd2x0(_m))
FILMY.update(zt6x0('ZT610'))
FILMY.update(zt6x0('ZT620'))
FILMY.update(zt510())
FILMY.update(zt4x1('ZT421'))
FILMY.update({k: v for k, v in zt4x1('ZT411').items() if k != 'zt411-media-out'})  # Media Out ZT411 jest już gotowy


def teksty(slug: str) -> list[tuple[str, str]]:
    return [(s, s) if isinstance(s, str) else s for s in FILMY[slug]]


def mowa(tl, m: str, slowa: dict) -> str:
    """Tekst dla ElevenLabs: {nazwa} zostaje po angielsku, reszta z polską wymową ze słownika."""
    m = m.replace('„', '').replace('”', '')
    # ZD220d i ZD220t to różne drukarki: końcówka czytana jako osobna litera. Zapis łączny („trzydzieścide”) brzmiał jak „ED” (Jakub 22.12, KONTEKST.md)
    def nazwa(x):
        po = ',' if x[3] in (',', ' ', '') else ''
        return f"ZD {LICZBA[x[1]]} „{'de' if x[2] == 'd' else 'te'}”{po}" + (' ' if x[3] == ' ' else '')
    LICZBA = {'220': 'dwieście dwadzieścia', '230': 'dwieście trzydzieści', '620': 'sześćset dwadzieścia', '621': 'sześćset dwadzieścia jeden'}
    m = re.sub(r'ZD(2[23]0|62[01])([dt])\b(,| |)', nazwa, m)
    # GK420d, GK420t, GC420d, GC420t: litery po polsku („gie ka”, „gie ce”), końcówka też jako osobna litera
    m = re.sub(r'G([KC])420([dt])\b(,| |)', lambda x: f"gie {'ka' if x[1] == 'K' else 'ce'} czterysta dwadzieścia „{'de' if x[2] == 'd' else 'te'}”{',' if x[3] in (',', ' ', '') else ''}" + (' ' if x[3] == ' ' else ''), m)
    m = m.replace('”,?', '”?')  # nazwa na końcu pytania bez przecinka
    return ''.join(x[1:-1] if x.startswith('{') else tl.wymowa(x, slowa) for x in re.split(r'(\{[^}]+\})', m))


def lektor(slug: str) -> str:
    spec = importlib.util.spec_from_file_location('tl', WIDEO / 'scripts/tekst-lektora.py')
    tl = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(tl)
    slowa = json.loads((YT / 'wymowa.json').read_text())['slowa']
    t = ' [long pause] '.join(mowa(tl, m, slowa) for _, m in teksty(slug))
    return re.sub(r'(^|[.?!] |\] )([a-ząćęłńóśźż])', lambda m: m[1] + m[2].upper(), t)


def main() -> None:
    a = sys.argv[1:]
    if a and a[0] == '--lektor':
        print(lektor(a[1]))
        return
    for slug in a or FILMY:
        kat = YT / slug
        plik = kat / 'sceny.json'
        kat.mkdir(exist_ok=True)
        if plik.exists() and 'koniec' in json.loads(plik.read_text()):
            print('pomijam (ma już czasy):', slug)
            continue
        plik.write_text(json.dumps({'sceny': [{'tekst': t} for t, _ in teksty(slug)]}, ensure_ascii=False, indent=2) + '\n')
    for s in FILMY:
        t = ' '.join(t for t, _ in teksty(s))
        print(f'{s:36} {len(FILMY[s]):2} scen {len(t.split()):4} słów {len(t):5} znaków')


if __name__ == '__main__':
    main()
