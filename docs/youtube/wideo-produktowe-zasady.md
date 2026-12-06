# Wideo produktowe urządzeń Zebra: zasady z artykułu o filmach Apple

**Źródło:** artykuł Leo (@leomeethewoo, studio IntentlyBiz, robi filmy produktowe dla firm fintech) „How Apple turned their product videos into a world cult (you can too)”, X, 4.12.2026: https://x.com/leomeethewoo/status/2128915227790176319.
Przeczytany 6.12.2026 na prośbę Jakuba („Potrzebne mi to będzie do wideo produktowego urządzeń Zebra”). Filmów osadzonych w artykule nie oglądałem, więc notatka opiera się tylko na tekście.

## Co mówi artykuł (streszczenie)

Artykuł opiera się na trzech zasadach z notatki Mike'a Markkuli, pierwszego inwestora Apple (1977): empatia, skupienie i wrażenie („impute”).

1. **Empatia.** Film jest dla jednej, nazwanej grupy ludzi. Widz najpierw widzi siebie i swój problem, a produkt dopiero potem.
   - Przykład: film Apple o ochronie dzieci. Pierwsze pół minuty mówi tylko o rodzicach i ich obawie, a produkt pojawia się na końcu, więc funkcje wyglądają jak odpowiedzi.
   - Przed filmem odpowiedz na trzy pytania: dla kogo dokładnie jest film, czego ta osoba się boi i jak produkt rozwiązuje ten problem. Styl dopasuj do tej osoby.
2. **Skupienie.** Mniej znaczy więcej i każdy element musi mieć cel.
   - Najważniejszy obiekt zawsze stoi na środku kadru.
   - Tło, czcionki i grafiki są spójne.
   - Każda animacja pokazuje prawdziwą funkcję.
   - Apple poprawia film, usuwając elementy, a nie dodając.
3. **Wrażenie.** Ludzie oceniają produkt po tym, jak go pokazano. Widz czuje włożony wysiłek i rzemiosło, i to one nadają filmowi wartość.
   - Przykład 1: logo Apple Music sfilmowane w kamerze, z olejem mineralnym poruszanym dźwiękiem.
   - Przykład 2: reklama Maca mini z plasteliny, bez CGI.
   - Autor wprost pisze, że filmu produktowego nie da się zrobić na skróty.
4. **Metoda autora.**
   - *Pomysł:*
     - opisz profil klienta (wartości, problemy);
     - przejrzyj filmy i styl konkurencji;
     - zrób moodboard i znajdź w nim wspólny wzorzec;
     - sprawdź, czy wzorzec pasuje do wartości klienta. Jeśli nie, szukaj dalej, także w innych branżach.
   - *Dopasowanie:*
     - zapisz, co odróżnia markę od konkurencji;
     - przerób wzorzec pod markę;
     - ustal stały zestaw reguł dla wszystkich filmów, np. jedna czcionka, dwa kolory, obiekt na środku, każda animacja pokazuje prawdziwą funkcję.
   - *Efekt:* widz poznaje markę, zanim zobaczy logo. Przykład z artykułu to filmy Fomo robione według jednego zestawu reguł.

## Jak to przełożyć na filmy produktowe Zebra (propozycja do decyzji Jakuba)

**Jeden film to jedna grupa odbiorców:**
- drukarki biurkowe ZD421 i ZD621: sklep internetowy i magazyn wysyłkowy (etykiety kurierskie), apteka, laboratorium;
- terminale TC22 i TC201: magazynier, kurier, sprzedawca na sali sklepu;
- skanery DS2208 i DS3608: kasa, produkcja.

**Film zaczyna się od widza, a nie od urządzenia.** Pierwsze zdanie lektora zaczyna się od „Czy”, jak w całej serii.
1. Pytanie o sytuację widza: „Czy w szczycie sezonu drukujesz kilkaset etykiet kurierskich dziennie?”
2. Obawa: drukarka staje, a paczki nie wyjeżdżają.
3. Urządzenie jako odpowiedź, np. w ZD421 głowicę wymienisz bez narzędzi.
4. Na końcu nasza przewaga: autoryzowany serwis, oryginalne części i sklep serwis-zebry.pl. Bez słów „darmowy”, „bezpłatny”, „za darmo” i „gratis”.

**Skupienie:**
- jedno urządzenie na środku kadru i jedna funkcja na scenę;
- każda animacja pokazuje prawdziwą funkcję, sprawdzoną w dokumentach Zebry (otwarcie pokrywy, wymiana głowicy, skan z odległości, upadek z wysokości podanej przez producenta), bez ozdobników;
- pełne parametry (dpi, szybkość, łączność) idą do opisu i na kartę produktu, a nie do filmu.

**Rzemiosło:**
- uwaga Jakuba do reklamy TC201 („tło i poświata wyglądają slopowo”, `docs/youtube/tc201-reklama/`) to dokładnie ta zasada: generyczne efekty psują odbiór;
- najlepiej prawdziwe zdjęcia i nagrania urządzenia (zbliżenia przycisków, głowicy, wydruku) i dopracowany dźwięk (kliknięcie pokrywy, wysuw etykiety).

**Zestaw reguł serii produktowej** (ustalić z Jakubem przed pierwszym filmem i stosować w każdym następnym):
- czcionka i dwa kolory strony serwis-zebry.pl;
- jedno tło;
- ten sam ruch kamery i te same przejścia;
- ta sama plansza końcowa;
- ten sam lektor (ElevenLabs Piotr, eleven_v4).

Moodboard: filmy produktowe Zebry i konkurencji (Honeywell, Datalogic), żeby znaleźć wzorzec i zarazem się wyróżnić.

## Reguły zastosowane w pierwszym filmie (TC22, 6.12.2026, do akceptacji Jakuba)

Jakub wybrał „minimalizm w kodzie” i jedną grupę odbiorców na film (TC22: magazyn / e-commerce). Film: `docs/youtube/tc22-produkt/`, kompozycja `TC22-Produkt`.

- **Tło:** jedno, płaskie `#0C0D0F`, bez gradientów, poświat i świata 3D.
- **Kolory:** biały `#F5F5F7`, szary `#8D9199` i jeden akcent: żółty jak przyciski skanowania TC22 (`#F2B231`). W filmach innych urządzeń akcentem może być ich charakterystyczny kolor.
- **Font:** Inter (`tc22-produkt/fonty/`, Google Fonts).
- **Kadr:** urządzenie na środku albo od dołu kadru (okno skanera u góry), tekst z boku; jedna funkcja na scenę.
- **Zdjęcia:** prawdziwe zdjęcia producenta z `public/sklep_photo/`, wycięte z białego tła (rembg `birefnet-general` + dekontaminacja krawędzi). Punkty na zdjęciu (okno skanera, przyciski, ekran, bateria) mierzone w pikselach, żeby animacja trafiała w prawdziwe miejsce.
- **Początek:** 10 s problemu widza bez urządzenia, pierwsze zdanie lektora z „Czy”.
- **Koniec:** lewa połowa pusta na elementy końcowe YouTube, po prawej urządzenie, serwis-zebry.pl, „Autoryzowany serwis Zebra”, logo TAKMA i Zebra, „Link masz w opisie ↓”.
- **Dźwięk:** lektor eleven_v4 1,25× z przerwami 0,8 s (więcej miejsca na animacje niż w poradnikach), podkład ElevenLabs Music v2.5 z cichym wejściem, efekty tylko przy prawdziwych zdarzeniach (piknięcie skanu, upadek, kliknięcie baterii).
- **Synchronizacja:** animacje wchodzą przy słowach lektora: `wideo/scripts/slowa-sceny.py` przelicza transkrypcję Scribe na czas filmu (`slowa.json`).
