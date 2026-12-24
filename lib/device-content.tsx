import type { ReactNode } from 'react'
import Link from 'next/link'
import type { BlogPost } from './blog'
import type { TrescZestawu } from '@/components/shop/BanerZestawuStartowego'

/**
 * Treść kart urządzeń — wszystko, co na karcie jest PISANE per model:
 * opis, dobór wersji, FAQ, specyfikacja, zdjęcie główne, rekomendowany PN.
 *
 * Struktura i wymagania: `.claude/skills/karta-produktu/SKILL.md`.
 * W skrócie: opis w rejestrze formalnym (3 akapity: pozycjonowanie → parametry
 * jako korzyści → integracja), fakty z repo takma własnymi słowami, zero
 * sztywnych cen, FAQ z frazami pytającymi i linkami do istniejących wpisów.
 */

export interface PozycjaWersji {
  termin: string
  opis: string
}

export interface TrescKarty {
  /** Wersja, którą kupuje większość — kotwica cenowa i plakietka w tabeli */
  rekomendowanyPn: string
  /** Render urządzenia na sztywno — og:image, schema, primaryImageOfPage */
  zdjecieGlowne: string
  /**
   * Blok „W skrócie" — 5–6 twardych faktów o modelu, każdy zdaniem, które
   * broni się bez kontekstu strony. Modele językowe cytują całe, samodzielne
   * fragmenty, a nie prozę rozbitą na przypisy: pytany o ZD421t asystent ma
   * mieć gotową odpowiedź w jednym miejscu, z liczbami i nazwą modelu.
   * Fakty nie powtarzają zdań z `opis` — to skrót, nie streszczenie.
   */
  wSkrocie: string[]
  /**
   * Kiedy dane techniczne były ostatnio sprawdzone u producenta (ISO).
   * Widoczna data i `dateModified` w schemacie to dla modeli sygnał, że karta
   * jest aktualna — przy sprzęcie, którego parametry sklepy przepisują od
   * siebie z błędami, to jeden z niewielu sposobów odróżnienia źródła.
   */
  zweryfikowano: string
  /**
   * Poradniki serwisowe z bloga — SLUGI wpisów, nie gotowe linki: tytuł,
   * zajawkę, okładkę i czas czytania bierzemy z `lib/blog`, więc kafelek na
   * karcie zawsze pokazuje to samo co blog i nie rozjedzie się po redakcji
   * wpisu. Trzy na model: dedykowana diagnostyka serii, jeśli ją mamy, plus
   * dwa problemy, z którymi klienci dzwonią najczęściej.
   */
  poradniki: string[]
  /** Akapity „Opisu produktu" */
  opis: ReactNode[]
  /** Osie wyboru w sekcji „Którą wersję wybrać" — zależą od modelu:
   *  ZD421 różnicuje rozdzielczość i łączność, ZD220d tylko wyposażenie.
   *  Każda oś to osobna karta; jedna oś zajmuje pełną szerokość. */
  osie: { tytul: string; pozycje: PozycjaWersji[] }[]
  faqNaglowek: string
  faq: { q: string; a: string; href: string; link: string }[]
  spec: [string, string][]
  /**
   * Filmy instruktażowe z kanału YouTube w sekcji „Wideoporadniki" karty, nad sekcją z kafelkami
   * poradników (components/blog/WideoWpisu.tsx, każdy ze schematem VideoObject). Jeden film zajmuje
   * całą szerokość, kilka to małe kafelki (cztery w rzędzie, `krotko` jako tytuł); kolejność = kolejność na karcie. Tylko na kartach
   * modeli wymienionych w tytule filmu, nie na kartach materiałów. Kadr w public/wideo/, czas w ISO 8601,
   * `dodano` = publikacja na YouTube.
   */
  filmy?: NonNullable<BlogPost['video']>[]
  /**
   * Baner zestawu startowego pod tabelą wersji — tylko modele, które Zebra sprzedaje też
   * w zestawie z taśmą, kartami i programem (QuikCard: ZC100, ZC300). Zawartość pudełka
   * wyłącznie według Zebry; ceny i różnicę wobec samej drukarki baner liczy na żywo.
   */
  zestawStartowy?: TrescZestawu
}

/** „Tryb chroniony (Protected Mode) i EU RED w drukarkach Zebra: hasło i konfiguracja" (7.10.2026). Dotyczy drukarek
 *  wprowadzonych na rynek w EMEA od 1.08.2025 (lista modeli Zebry: zebra.com/asr), więc film stoi na kartach wszystkich tych modeli */
const FILM_TRYB_CHRONIONY: NonNullable<BlogPost['video']> = {
  youtubeId: 'j23hH5QW_c8',
  tytul: 'Tryb chroniony (Protected Mode) i EU RED w drukarkach Zebra: hasło i konfiguracja',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: których drukarek dotyczą zabezpieczenia EU RED, co jest fabrycznie wyłączone, hasło trybu chronionego, aplikacja Zebra Nucleus Connector i kreator zabezpieczeń krok po kroku, pamięć USB i telefon.',
  kadr: '/wideo/tryb-chroniony-eu-red-zebra.jpg',
  czas: 'PT6M25S',
  dodano: '2026-10-07T14:00:47+02:00',
  podpis: 'Film: tryb chroniony (Protected Mode) i EU RED w drukarkach Zebra (6:25).',
  krotko: 'Tryb chroniony',
}

/** „Zakładanie taśmy (kalki) w drukarce Zebra ZD421t" (v4, 7.10.2026). Zakładanie rolki jest w ZD421t i ZD621t takie samo,
 *  więc film stoi na obu kartach; końcówka z panelem (SUPPLIES, FEED, FEED + CANCEL) dotyczy ZD421t (decyzja usera 7.10) */
const FILM_TASMA_ZD421_ZD621: NonNullable<BlogPost['video']> = {
  youtubeId: 'NK0PaDKg4lg',
  tytul: 'Zakładanie taśmy (kalki) w drukarce Zebra ZD421t',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: koniec taśmy i zdjęcie zużytej rolki, dobór taśmy, gilza odbiorcza i rolka podająca, przyklejenie i nawinięcie taśmy, taśma 300 m z adapterami. Na końcu FEED, tryb druku termotransferowego i raport konfiguracji.',
  kadr: '/wideo/zakladanie-tasmy-zebra-zd421t-v4.jpg',
  czas: 'PT5M18S',
  dodano: '2026-10-07T11:47:45+02:00',
  podpis: 'Film: zakładanie taśmy (kalki) w drukarce Zebra ZD421t (5:18).',
  krotko: 'Zakładanie taśmy',
}

/** „Wymiana taśmy (kalki) w Zebra ZD220t i ZD230t" — procedura jest w obu modelach taka sama */
const FILM_TASMA_ZD220_ZD230: NonNullable<BlogPost['video']> = {
  youtubeId: 'Sm-XEp75oIw',
  tytul: 'Wymiana taśmy (kalki) w Zebra ZD220t i ZD230t krok po kroku',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: czerwona dioda i srebrny pasek na końcu taśmy, zdjęcie zużytej rolki, pusta gilza na górne trzpienie, nowa rolka, początek taśmy przed głowicą i nawinięcie. Do tego FEED, raport konfiguracji oraz taśmy 300 m z adapterami w ZD230t.',
  kadr: '/wideo/wymiana-tasmy-zebra-zd220t.jpg',
  czas: 'PT3M2S',
  dodano: '2026-09-27T18:03:15+02:00',
  podpis: 'Film: wymiana taśmy termotransferowej w Zebra ZD220t i ZD230t krok po kroku (3:02).',
  krotko: 'Wymiana taśmy',
}

/** „Pierwsze uruchomienie drukarki Zebra ZD220t i ZD230t" — procedura jest w obu modelach taka sama (ZD230t ma w pudełku także gilzę 300 m i adaptery) */
const FILM_URUCHOMIENIE_ZD220T_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: 'ELjvw30iWeM',
  tytul: 'Pierwsze uruchomienie drukarki Zebra ZD220t i ZD230t krok po kroku',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: zawartość pudełka, sterownik, zasilanie i kabel USB, zakładanie etykiet i taśmy termotransferowej, włączenie, tryb pauzy, kalibracja pod etykiety i raport konfiguracji z trybem THERMAL-TRANS.',
  kadr: '/wideo/pierwsze-uruchomienie-zebra-zd220t.jpg',
  czas: 'PT5M10S',
  dodano: '2026-09-28T09:59:37+02:00',
  podpis: 'Film: pierwsze uruchomienie drukarki Zebra ZD220t i ZD230t krok po kroku (5:10).',
  krotko: 'Pierwsze uruchomienie',
}

/** „Jak skalibrować drukarkę Zebra ZD220t i ZD230t pod swoje etykiety" — procedura jest w obu modelach taka sama */
const FILM_KALIBRACJA_ZD220T_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: 'L1ACoQzrGcM',
  tytul: 'Jak skalibrować drukarkę Zebra ZD220t i ZD230t pod swoje etykiety',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: kiedy kalibracja pomaga, co mierzy drukarka, taśma termotransferowa przed kalibracją, ustawienie ruchomego czujnika, kalibracja przyciskiem FEED do dwóch mignięć diody, sprawdzenie wyniku i kiedy kalibrację powtórzyć.',
  kadr: '/wideo/kalibracja-zebra-zd220t.jpg',
  czas: 'PT2M26S',
  dodano: '2026-09-28T10:20:47+02:00',
  podpis: 'Film: kalibracja drukarki Zebra ZD220t i ZD230t pod etykiety (2:26).',
  krotko: 'Kalibracja pod etykiety',
}

/** „Jak zmienić tryb druku w drukarce Zebra ZD220t i ZD230t" — sterownik i Zebra Setup Utilities są w obu modelach te same */
const FILM_TRYB_DRUKU_ZD220T_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: 'oU0h6IgePYE',
  tytul: 'Jak zmienić tryb druku w drukarce Zebra ZD220t i ZD230t: sterownik i Zebra Setup Utilities',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: termotransfer z taśmą i druk termiczny bezpośredni bez taśmy, test paznokciem, zmiana trybu w sterowniku ZDesigner (Printing mode) i w Zebra Setup Utilities (Print Mode), sprawdzenie PRINT METHOD na raporcie konfiguracji i kalibracja.',
  kadr: '/wideo/tryb-druku-zebra-zd220t.jpg',
  czas: 'PT2M43S',
  dodano: '2026-09-28T13:12:35+02:00',
  podpis: 'Film: zmiana trybu druku w drukarce Zebra ZD220t i ZD230t (2:43).',
  krotko: 'Zmiana trybu druku',
}

/** „Jak korzystać z obcinaka w drukarce Zebra ZD230t" — obcinak (gilotyna) to opcja fabryczna tylko ZD230t; ZD220t go nie ma */
const FILM_OBCINAK_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: 'gcjmI65mknk',
  tytul: 'Jak korzystać z obcinaka w drukarce Zebra ZD230t',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: co tnie obcinak, zakładanie etykiet przez szczelinę obcinaka i taśmy termotransferowej, kalibracja, tryb pracy z obcinakiem w sterowniku, cięcie bez drukowania komendą C i zasady bezpiecznej pracy z ostrzem.',
  kadr: '/wideo/obcinak-zebra-zd230t.jpg',
  czas: 'PT3M8S',
  dodano: '2026-09-29T06:40:24+02:00',
  podpis: 'Film: obcinak w drukarce Zebra ZD230t krok po kroku (3:08).',
  krotko: 'Praca z obcinakiem',
}

/** „Pierwsze uruchomienie drukarki Zebra ZD220d i ZD230d" — procedura jest w obu modelach taka sama */
const FILM_URUCHOMIENIE_ZD220D_ZD230D: NonNullable<BlogPost['video']> = {
  youtubeId: 'xdlRa8iAnfQ',
  tytul: 'Pierwsze uruchomienie drukarki Zebra ZD220d i ZD230d krok po kroku',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: zawartość pudełka, sterownik, zasilanie i kabel USB, zakładanie etykiet, włączenie, tryb pauzy, kalibracja pod etykiety i raport konfiguracji.',
  kadr: '/wideo/pierwsze-uruchomienie-zebra-zd220d.jpg',
  czas: 'PT3M13S',
  dodano: '2026-09-28T11:21:08+02:00',
  podpis: 'Film: pierwsze uruchomienie drukarki Zebra ZD220d i ZD230d krok po kroku (3:13).',
  krotko: 'Pierwsze uruchomienie',
}

/** „Jak skalibrować drukarkę Zebra ZD220d i ZD230d pod swoje etykiety" — procedura jest w obu modelach taka sama */
const FILM_KALIBRACJA_ZD220D_ZD230D: NonNullable<BlogPost['video']> = {
  youtubeId: 'dtO2m7LP11Y',
  tytul: 'Jak skalibrować drukarkę Zebra ZD220d i ZD230d pod swoje etykiety',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: kiedy kalibracja pomaga, co mierzy drukarka, ustawienie ruchomego czujnika, kalibracja przyciskiem FEED do dwóch mignięć diody, sprawdzenie wyniku i kiedy kalibrację powtórzyć.',
  kadr: '/wideo/kalibracja-zebra-zd220d.jpg',
  czas: 'PT2M13S',
  dodano: '2026-09-28T06:35:16+02:00',
  podpis: 'Film: kalibracja drukarki Zebra ZD220d i ZD230d pod etykiety (2:13).',
  krotko: 'Kalibracja pod etykiety',
}

/** „Jak korzystać z obcinaka w drukarce Zebra ZD230d" — obcinak (gilotyna) to opcja fabryczna tylko ZD230d; ZD220d go nie ma */
const FILM_OBCINAK_ZD230D: NonNullable<BlogPost['video']> = {
  youtubeId: 'tdRmdYcLuJ4',
  tytul: 'Jak korzystać z obcinaka w drukarce Zebra ZD230d',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: co tnie obcinak, zakładanie etykiet przez szczelinę obcinaka, kalibracja, tryb pracy z obcinakiem w sterowniku, cięcie bez drukowania i zasady bezpiecznej pracy z ostrzem.',
  kadr: '/wideo/obcinak-zebra-zd230d.jpg',
  czas: 'PT2M41S',
  dodano: '2026-09-28T09:32:04+02:00',
  podpis: 'Film: obcinak w drukarce Zebra ZD230d krok po kroku (2:41).',
  krotko: 'Praca z obcinakiem',
}

/** „Czyszczenie drukarki Zebra ZD220d i ZD230d: głowica, wałek i czujniki" — procedura jest w obu modelach taka sama */
const FILM_CZYSZCZENIE_ZD220D_ZD230D: NonNullable<BlogPost['video']> = {
  youtubeId: 'XLqfM-dAP4o',
  tytul: 'Czyszczenie drukarki Zebra ZD220d i ZD230d: głowica, wałek i czujniki',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: przybory, czujniki sprężonym powietrzem, wnętrze drukarki, wyjmowanie i czyszczenie wałka, odklejak, obcinak, obudowa oraz głowica pisakiem czyszczącym.',
  kadr: '/wideo/czyszczenie-zebra-zd220d.jpg',
  czas: 'PT4M51S',
  dodano: '2026-09-28T06:42:12+02:00',
  podpis: 'Film: czyszczenie drukarki Zebra ZD220d i ZD230d krok po kroku (4:51).',
  krotko: 'Czyszczenie drukarki',
}

/** „Czyszczenie drukarki Zebra ZD220t i ZD230t" — obcinak czyści się tylko w ZD230t, ZD220t go nie ma */
const FILM_CZYSZCZENIE_ZD220T_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: '2VfncppErL8',
  tytul: 'Czyszczenie drukarki Zebra ZD220t i ZD230t: głowica, wałek i czujniki',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: przybory, czujniki sprężonym powietrzem, wnętrze drukarki, wyjmowanie i czyszczenie wałka, odklejak, obcinak w ZD230t, obudowa oraz głowica pisakiem czyszczącym po zdjęciu taśmy.',
  kadr: '/wideo/czyszczenie-zebra-zd220t.jpg',
  czas: 'PT5M39S',
  dodano: '2026-09-29T06:28:19+02:00',
  podpis: 'Film: czyszczenie drukarki Zebra ZD220t i ZD230t krok po kroku (5:39).',
  krotko: 'Czyszczenie drukarki',
}

/** „Jak korzystać z odklejaka w drukarce Zebra ZD220t i ZD230t" — odklejak jest opcją fabryczną obu modeli */
const FILM_ODKLEJAK_ZD220T_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: 'jgjQNMyaZXc',
  tytul: 'Jak korzystać z odklejaka w drukarce Zebra ZD220t i ZD230t',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: jak działa odklejak, zakładanie etykiet i taśmy, kalibracja, przełożenie podkładu przez drzwiczki odklejaka, tryb Peel-Off w sterowniku i Zebra Setup Utilities oraz czyszczenie listwy, rolki i czujnika pobrania etykiety.',
  kadr: '/wideo/odklejak-zebra-zd220t.jpg',
  czas: 'PT3M48S',
  dodano: '2026-09-29T09:21:32+02:00',
  podpis: 'Film: odklejak w drukarce Zebra ZD220t i ZD230t krok po kroku (3:48).',
  krotko: 'Praca z odklejakiem',
}

/** „Budowa drukarki Zebra ZD220t i ZD230t" — ta sama obudowa; Ethernet albo Wi-Fi i obcinak tylko w ZD230t */
const FILM_BUDOWA_ZD220T_ZD230T: NonNullable<BlogPost['video']> = {
  youtubeId: 'zGZbkyPhuhQ',
  tytul: 'Budowa drukarki Zebra ZD220t i ZD230t: przyciski, złącza i wnętrze',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: panel sterowania (zasilanie, dioda stanu, FEED), złącza z tyłu (USB w obu modelach, Ethernet albo Wi-Fi i Bluetooth tylko w ZD230t), wnętrze z rolką, taśmą i czujnikami, głowica drukująca oraz odklejak i obcinak (obcinak tylko w ZD230t).',
  kadr: '/wideo/budowa-zebra-zd220t.jpg',
  czas: 'PT4M35S',
  dodano: '2026-09-29T13:31:32+02:00',
  podpis: 'Film: budowa drukarki Zebra ZD220t i ZD230t (4:35).',
  krotko: 'Budowa drukarki',
}

/** „Jak korzystać z odklejaka w drukarce Zebra ZD220d i ZD230d" — odklejak jest opcją fabryczną obu modeli */
const FILM_ODKLEJAK_ZD220D_ZD230D: NonNullable<BlogPost['video']> = {
  youtubeId: 'DN8bXpS9x-g',
  tytul: 'Jak korzystać z odklejaka w drukarce Zebra ZD220d i ZD230d',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: jak działa odklejak, zakładanie etykiet, kalibracja, przełożenie podkładu przez drzwiczki odklejaka, tryb Peel-Off w sterowniku, w Zebra Setup Utilities i komendą ZPL oraz czyszczenie odklejaka.',
  kadr: '/wideo/odklejak-zebra-zd220d.jpg',
  czas: 'PT4M19S',
  dodano: '2026-09-29T12:56:34+02:00',
  podpis: 'Film: odklejak w drukarce Zebra ZD220d i ZD230d krok po kroku (4:19).',
  krotko: 'Praca z odklejakiem',
}

/** „Jak wymienić etykiety w drukarce Zebra ZD220d i ZD230d" — koniec etykiet, nowa rolka, inny materiał i kalibracja */
const FILM_ETYKIETY_ZD220D_ZD230D: NonNullable<BlogPost['video']> = {
  youtubeId: '0eWE-MpNMCY',
  tytul: 'Jak wymienić etykiety w drukarce Zebra ZD220d i ZD230d',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: czerwona dioda przy końcu etykiet, wymiana rolki na taką samą bez kalibracji, przejście na materiał ciągły albo etykiety z czarnym znacznikiem, ustawienie czujnika i kalibracja pod nowe etykiety.',
  kadr: '/wideo/wymiana-etykiet-zebra-zd220d.jpg',
  czas: 'PT4M31S',
  dodano: '2026-09-29T12:58:37+02:00',
  podpis: 'Film: wymiana etykiet w drukarce Zebra ZD220d i ZD230d (4:31).',
  krotko: 'Wymiana etykiet',
}

/** „Jak wymienić etykiety w drukarce Zebra ZD411d i ZD611d" — nagranie ZD411d; w ZD611d procedura jest taka sama */
const FILM_ETYKIETY_ZD411D_ZD611D: NonNullable<BlogPost['video']> = {
  youtubeId: '9rzpSqfPfIk',
  tytul: 'Jak wymienić etykiety w drukarce Zebra ZD411d i ZD611d',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: czerwone diody STATUS i SUPPLIES przy końcu etykiet, założenie nowej rolki pod prowadnice, ustawienie ruchomego czujnika dla etykiet z przerwami i z czarnym znacznikiem oraz wybór między FEED a kalibracją SmartCal (PAUSE + CANCEL przez 2 sekundy).',
  kadr: '/wideo/wymiana-etykiet-zebra-zd411d.jpg',
  czas: 'PT3M13S',
  dodano: '2026-09-29T21:55:06+02:00',
  podpis: 'Film: wymiana etykiet w drukarce Zebra ZD411d i ZD611d (3:13).',
  krotko: 'Wymiana etykiet',
}

/** „Ręczna kalibracja drukarki Zebra ZD411 i ZD611…" — nagranie ZD411d; instrukcja podaje tę samą procedurę dla wersji d i t */
const FILM_KALIBRACJA_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: 'PqqyaVzDLF4',
  tytul: 'Ręczna kalibracja drukarki Zebra ZD411 i ZD611, gdy SmartCal nie wykrywa etykiet',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: kiedy zamiast kalibracji SmartCal (PAUSE + CANCEL przez 2 sekundy) wybrać ręczną, jak wejść w tryb zaawansowany przyciskiem PAUSE, ustawić czujnik i odcinek 80 mm samego podkładu, a potem zmierzyć podkład i etykiety.',
  kadr: '/wideo/kalibracja-zebra-zd411.jpg',
  czas: 'PT3M50S',
  dodano: '2026-09-29T22:42:41+02:00',
  podpis: 'Film: ręczna kalibracja drukarki Zebra ZD411 i ZD611 (3:50).',
  krotko: 'Ręczna kalibracja',
}

/** „Jak ustawić szerokość druku w drukarce Zebra ZD411 i ZD611" — instrukcja podaje tę samą procedurę dla wersji d i t */
const FILM_SZEROKOSC_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: 'ejWwfGa-9NE',
  tytul: 'Jak ustawić szerokość druku w drukarce Zebra ZD411 i ZD611',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: szerokość druku ustawiana przyciskami, nie szerzej niż etykieta (najwięcej 56 mm). Tryb zaawansowany po przytrzymaniu PAUSE przez 2 sekundy, regulacja szerokości po jednym naciśnięciu FEED, coraz szersze ramki testowe i zapis przyciskiem FEED.',
  kadr: '/wideo/szerokosc-druku-zebra-zd411.jpg',
  czas: 'PT2M30S',
  dodano: '2026-09-30T06:29:17+02:00',
  podpis: 'Film: szerokość druku w drukarce Zebra ZD411 i ZD611 (2:30).',
  krotko: 'Szerokość druku',
}

/** „Jak zamontować odklejak w drukarce Zebra ZD411 i ZD611 (Label Dispenser)" — instrukcja podaje ten sam montaż dla wersji d i t */
const FILM_ODKLEJAK_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: 'JJO6-mV23ds',
  tytul: 'Jak zamontować odklejak w drukarce Zebra ZD411 i ZD611 (Label Dispenser)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: zdjęcie listwy do odrywania (dwie śruby, klucz Torx T10), montaż modułu odklejaka, aktualizacja oprogramowania drukarki, podkład przeprowadzony przez drzwiczki odklejaka i tryb Peel-Off w sterowniku.',
  kadr: '/wideo/odklejak-zebra-zd411.jpg',
  czas: 'PT4M5S',
  dodano: '2026-09-30T06:30:44+02:00',
  podpis: 'Film: montaż odklejaka w drukarce Zebra ZD411 i ZD611 (4:05).',
  krotko: 'Montaż odklejaka',
}

/** „Jak ustawić zaczernienie druku w drukarce Zebra ZD411 i ZD611" — instrukcja podaje tę samą procedurę dla wersji d i t */
const FILM_ZACZERNIENIE_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: 'pq6QNk4glBk',
  tytul: 'Jak ustawić zaczernienie druku w drukarce Zebra ZD411 i ZD611',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: zaczernienie druku ustawiane przyciskami. Tryb zaawansowany po przytrzymaniu PAUSE przez 2 sekundy, regulacja zaczernienia po dwóch naciśnięciach FEED, wzory testowe z kolejnymi poziomami i zapis przyciskiem FEED. Objawy za niskiego i za wysokiego zaczernienia oraz ustawienie w Zebra Setup Utilities.',
  kadr: '/wideo/zaczernienie-druku-zebra-zd411.jpg',
  czas: 'PT3M21S',
  dodano: '2026-09-30T09:14:16+02:00',
  podpis: 'Film: zaczernienie druku w drukarce Zebra ZD411 i ZD611 (3:21).',
  krotko: 'Zaczernienie druku',
}

/** „Jak wymienić wałek dociskowy w drukarce Zebra ZD411 i ZD611 (Platen Roller)" — instrukcja podaje tę samą procedurę dla wersji d i t */
const FILM_WALEK_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: 'x4J-v5PEcow',
  tytul: 'Jak wymienić wałek dociskowy w drukarce Zebra ZD411 i ZD611 (Platen Roller)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: wymiana wałka dociskowego bez narzędzi. Zatrzaski łożysk po obu stronach, przełożenie zębatki i łożysk na nowy wałek, założenie wałka zębatką w lewo i minuta przerwy przed zamknięciem pokrywy. Czyszczenie wałka alkoholem izopropylowym o czystości co najmniej 99,7%.',
  kadr: '/wideo/wymiana-walka-zebra-zd411.jpg',
  czas: 'PT3M25S',
  dodano: '2026-09-30T16:23:53+02:00',
  podpis: 'Film: wymiana wałka dociskowego w drukarce Zebra ZD411 i ZD611 (3:25).',
  krotko: 'Wymiana wałka',
}

/** „Jak zamontować adaptery do rolek w drukarce Zebra ZD421 i ZD621 (Media Roll Adapter)" — instrukcja podaje ten sam montaż dla wersji d i t */
const FILM_ADAPTERY_ZD421_ZD621: NonNullable<BlogPost['video']> = {
  youtubeId: 'RHGKzlEjXbU',
  tytul: 'Jak zamontować adaptery do rolek w drukarce Zebra ZD421 i ZD621 (Media Roll Adapter)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: adaptery do rolek z gilzą 38,1, 50,8 i 76,2 mm (w zestawie trzy pary). Śruby Torx w uchwytach rolki, adapter gładką stroną do środka drukarki, dokręcanie tylko do zniknięcia szczeliny, a po zmianie rodzaju etykiet kalibracja SmartCal.',
  kadr: '/wideo/adaptery-rolek-zebra-zd421.jpg',
  czas: 'PT3M13S',
  dodano: '2026-09-30T16:25:03+02:00',
  podpis: 'Film: montaż adapterów do rolek w drukarce Zebra ZD421 i ZD621 (3:13).',
  krotko: 'Adaptery do rolek',
}

/** „Jak zamontować obcinak w drukarce Zebra ZD411 i ZD611 (Media Cutter)" — instrukcja podaje ten sam montaż dla wersji d i t */
const FILM_OBCINAK_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: '6GaZUlUscek',
  tytul: 'Jak zamontować obcinak w drukarce Zebra ZD411 i ZD611 (Media Cutter)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: zdjęcie listwy do odrywania (dwie śruby, klucz Torx T10), montaż obcinaka, etykiety przez szczelinę obcinaka i tryb cięcia w sterowniku albo komendą ZPL ^MMC. Czego obcinakiem nie ciąć, jak czyścić szczelinę i co zrobić przy błędzie cięcia.',
  kadr: '/wideo/obcinak-zebra-zd411.jpg',
  czas: 'PT4M23S',
  dodano: '2026-10-02T08:48:58+02:00',
  podpis: 'Film: montaż obcinaka w drukarce Zebra ZD411 i ZD611 (4:23).',
  krotko: 'Montaż obcinaka',
}

/** „Zebra Print Touch w drukarce ZD411…" — znacznik NFC pod przyciskiem zasilania w ZD411d i ZD411t; w ZD611 z wyświetlaczem jest w innym miejscu, więc film tylko dla ZD411 */
const FILM_PRINT_TOUCH_ZD411: NonNullable<BlogPost['video']> = {
  youtubeId: 'QR425RYvqFY',
  tytul: 'Zebra Print Touch w drukarce ZD411: jak połączyć telefon przez NFC',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: znacznik NFC Print Touch pod przyciskiem zasilania, przygotowanie telefonu, przyłożenie go do znacznika i dane, które telefon odczyta (strona pomocy Zebry, adresy MAC, numer katalogowy i seryjny). Parowanie przez Bluetooth, uruchomienie aplikacji i wydruk etykiety z telefonu.',
  kadr: '/wideo/print-touch-zebra-zd411.jpg',
  czas: 'PT1M54S',
  dodano: '2026-10-02T08:00:41+02:00',
  podpis: 'Film: Zebra Print Touch (NFC) w drukarce Zebra ZD411 (1:54).',
  krotko: 'Print Touch (NFC)',
}

/** „Jak zamontować port szeregowy RS-232 w drukarce Zebra ZD411 i ZD611 (moduł Serial)" — instrukcja podaje ten sam montaż dla wersji d i t */
const FILM_RS232_ZD411_ZD611: NonNullable<BlogPost['video']> = {
  youtubeId: 'nAVvr1W81pQ',
  tytul: 'Jak zamontować port szeregowy RS-232 w drukarce Zebra ZD411 i ZD611 (moduł Serial)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: montaż modułu RS-232 (DB-9) bez narzędzi w gnieździe z tyłu drukarki, zworka AUTO, aktualizacja oprogramowania po montażu, kabel null-modem i ustawienia portu (fabrycznie 9600, 8, N, 1, XON/XOFF, zmiana komendą ZPL ^SC). Co sprawdzić, gdy drukarka nie odbiera danych, i jak wyjąć moduł.',
  kadr: '/wideo/port-rs232-zebra-zd411.jpg',
  czas: 'PT5M17S',
  dodano: '2026-10-02T16:16:57+02:00',
  podpis: 'Film: montaż portu szeregowego RS-232 w drukarce Zebra ZD411 i ZD611 (5:17).',
  krotko: 'Port RS-232',
}

/** „Jak wymienić głowicę drukującą w drukarce Zebra ZD411d i ZD611d (Printhead)" — tylko wersja d; w ZD411t głowica wymienia się inaczej (karetka taśmy) */
const FILM_GLOWICA_ZD411D_ZD611D: NonNullable<BlogPost['video']> = {
  youtubeId: 'E5laLKlpROY',
  tytul: 'Jak wymienić głowicę drukującą w drukarce Zebra ZD411d i ZD611d (Printhead)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: wymiana głowicy bez narzędzi w wersji do druku termicznego. Zatrzask głowicy, dwa złącza i przewód uziemienia, założenie nowej głowicy na drut sprężyny, czyszczenie pisakiem i raport konfiguracji (FEED + CANCEL przez 2 sekundy) jako wydruk próbny.',
  kadr: '/wideo/wymiana-glowicy-zebra-zd411d.jpg',
  czas: 'PT3M56S',
  dodano: '2026-10-02T08:37:17+02:00',
  podpis: 'Film: wymiana głowicy drukującej w drukarce Zebra ZD411d i ZD611d (3:56).',
  krotko: 'Wymiana głowicy',
}

/** „Czyszczenie drukarki Zebra ZD411d i ZD611d: głowica, wałek i czujniki" — wersja d; w ZD411t przed czyszczeniem głowicy wyjmuje się taśmę */
const FILM_CZYSZCZENIE_ZD411D_ZD611D: NonNullable<BlogPost['video']> = {
  youtubeId: 'RJi0zyewBGw',
  tytul: 'Czyszczenie drukarki Zebra ZD411d i ZD611d: głowica, wałek i czujniki',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: przybory (nowy pisak, alkohol izopropylowy co najmniej 99,7%, sprężone powietrze w puszce), czyszczenie ścieżki etykiet, obcinaka i odklejaka, głowicy pisakiem po każdych 5 rolkach, wałka dociskowego i czujników oraz minuta przerwy przed zamknięciem pokrywy.',
  kadr: '/wideo/czyszczenie-zebra-zd411d.jpg',
  czas: 'PT6M19S',
  dodano: '2026-10-02T16:18:33+02:00',
  podpis: 'Film: czyszczenie drukarki Zebra ZD411d i ZD611d (6:19).',
  krotko: 'Czyszczenie drukarki',
}

/** „Jak wymienić taśmę (kalkę) w drukarce Zebra ZD411t i ZD611t" — taśmy 74 m; instrukcja podaje tę samą procedurę dla obu modeli */
const FILM_TASMA_ZD411T_ZD611T: NonNullable<BlogPost['video']> = {
  youtubeId: 'zERiwpSgS0A',
  tytul: 'Jak wymienić taśmę (kalkę) w drukarce Zebra ZD411t i ZD611t',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: koniec taśmy (STATUS na czerwono, SUPPLIES miga), taśmy 74 m na gilzie 12,7 mm, pusta gilza na górne trzpienie i nowa rolka na dolne, przyklejenie i nawinięcie taśmy, FEED, tryb druku termotransferowego i kalibracja SmartCal przy nowym rodzaju etykiet.',
  kadr: '/wideo/wymiana-tasmy-zebra-zd411t.jpg',
  czas: 'PT3M57S',
  dodano: '2026-10-02T08:33:01+02:00',
  podpis: 'Film: wymiana taśmy (kalki) w drukarce Zebra ZD411t i ZD611t (3:57).',
  krotko: 'Wymiana taśmy',
}

/** „Jak zamontować i ładować akumulator w drukarce Zebra ZD421 i ZD621 (Battery Option)" — instrukcja podaje ten sam montaż dla wersji d i t */
const FILM_AKUMULATOR_ZD421_ZD621: NonNullable<BlogPost['video']> = {
  youtubeId: 'D3ReRThe_Uk',
  tytul: 'Jak zamontować i ładować akumulator w drukarce Zebra ZD421 i ZD621 (Battery Option)',
  opis: 'Poradnik serwis-zebry.pl z polskim lektorem: montaż podstawy z akumulatorem (klucz Torx T10, trzy śruby w wersji d, cztery w wersji t), wsunięcie akumulatora i pierwsze ładowanie (około 2 godzin), znaczenie błyskawicy i kresek poziomu naładowania, praca na akumulatorze i jako zasilacz awaryjny, wyjmowanie i wyłączenie przed przechowywaniem.',
  kadr: '/wideo/akumulator-zebra-zd421.jpg',
  czas: 'PT4M54S',
  dodano: '2026-10-02T16:21:24+02:00',
  podpis: 'Film: montaż i ładowanie akumulatora w drukarce Zebra ZD421 i ZD621 (4:54).',
  krotko: 'Akumulator',
}

export const TRESC_KART: Record<string, TrescKarty> = {
  'zebra-zd421t': {
    filmy: [FILM_TASMA_ZD421_ZD621, FILM_ADAPTERY_ZD421_ZD621, FILM_AKUMULATOR_ZD421_ZD621, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD4A042-30EM00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd421t_1.webp',
    wSkrocie: [
      'Zebra ZD421t to biurkowa drukarka etykiet, która drukuje termotransferowo — z taśmy barwiącej — a w razie potrzeby także termicznie, bez taśmy.',
      'Drukuje w rozdzielczości 203 lub 300 dpi z prędkością do 152 mm/s, przy szerokości druku 104 mm, czyli pełnym formacie etykiety kurierskiej 100 × 150 mm.',
      'Przyjmuje taśmy o nawoju 300 m — cztery razy dłuższe niż 74-metrowe rolki serii ZD220, więc przy dużych nakładach materiał wymienia się rzadziej.',
      'Łączność dokłada się modułem bez narzędzi: Ethernet, RS-232 albo Wi-Fi z Bluetoothem, bez wymiany drukarki na nową.',
      'Jest następczynią GK420t i przyjmuje jej szablony etykiet, bo obsługuje języki ZPL II oraz EPL 2.',
      'Nadruk z taśmy nie blaknie i jest odporny na ścieranie, dlatego nadaje się do etykiet produktowych i oznaczeń wieloletnich.',
    ],
    zweryfikowano: '2026-08-26',
    opis: [
      <>
        Zebra ZD421t to biurkowa drukarka termotransferowa przeznaczona do codziennego druku
        etykiet w handlu, logistyce i lekkiej produkcji — na stanowiskach pakowania,
        w magazynach i punktach obsługi. Nadruk nanoszony z taśmy barwiącej jest odporny na
        ścieranie i wilgoć, dzięki czemu urządzenie sprawdza się przy oznaczeniach
        produktowych, magazynowych i technicznych, które muszą pozostać czytelne przez cały
        okres użytkowania.
      </>,
      <>
        Drukarka pracuje w rozdzielczości 203 lub 300 dpi z prędkością odpowiednio do
        152 mm/s i 102 mm/s,
        a szerokość druku 104 mm obejmuje pełny format etykiety kurierskiej 100 × 150 mm.
        Obsługa taśm o nawoju do 300 m ogranicza częstotliwość wymiany materiałów przy druku
        seryjnym, a wymiana mediów odbywa się bez użycia narzędzi. Drukarkę można
        skonfigurować tak, by po zamknięciu pokrywy sama kalibrowała etykiety — wdrożenie
        nowego operatora ogranicza się wtedy do minimum.
      </>,
      <>
        W standardzie dostępne są złącza USB i USB Host oraz Bluetooth Low Energy; łączność
        sieciową — Ethernet, Wi-Fi lub port szeregowy RS-232 — dodaje się modułem montowanym
        przez użytkownika, bez wymiany urządzenia przy zmianie infrastruktury. Obsługa
        języków ZPL II i EPL zapewnia zgodność z istniejącymi systemami magazynowymi oraz
        szablonami etykiet przygotowanymi dla starszych drukarek Zebry, w tym serii GK420,
        której ZD421 jest bezpośrednim następcą.
      </>,
    ],
    osie: [
      {
        tytul: 'Rozdzielczość',
        pozycje: [
          {
            termin: '203 dpi',
            opis: 'etykiety wysyłkowe, magazynowe i kody kreskowe w typowym rozmiarze',
          },
          {
            termin: '300 dpi',
            opis: 'drobny druk, małe kody i kody QR na kilkunastu milimetrach; wydruk wolniejszy — do 102 mm/s',
          },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'USB', opis: 'jedna drukarka przy jednym komputerze' },
          { termin: 'Ethernet', opis: 'gdy ma z niej korzystać kilka osób w sieci' },
          { termin: 'Wi-Fi', opis: 'gdy nie ma jak doprowadzić kabla' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD421t',
    faq: [
      {
        q: 'Jakie sterowniki są potrzebne do drukarki Zebra ZD421t?',
        a: 'Wystarczy sterownik Zebra Designer Driver dla Windows — obsługuje ZD421t po USB i po sieci. W Windows 11 instalacja bywa blokowana przez podpis cyfrowy i trzeba ją przeprowadzić w określonej kolejności.',
        href: '/blog/sterowniki-zebra-windows-11-instalacja-problemy',
        link: 'Instalacja sterowników w Windows 11 krok po kroku',
      },
      {
        q: 'Jak skalibrować drukarkę Zebra ZD421t?',
        a: 'Szybką kalibrację SmartCal uruchamia się przytrzymaniem przycisków PAUSE i CANCEL przez dwie sekundy, a pełną kalibrację ręczną — kombinacją PAUSE + FEED + CANCEL; obie można też wykonać z poziomu Zebra Setup Utilities. Drukarka przepuszcza wtedy kilka etykiet i zapamiętuje ich długość oraz położenie przerwy.',
        href: '/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku',
        link: 'Kalibracja drukarki Zebra — poradnik krok po kroku',
      },
      {
        q: 'Co oznaczają migające diody na ZD421t?',
        a: 'Kolor i rytm migania wskazują konkretną przyczynę: brak nośnika, otwartą głowicę, koniec taśmy albo błąd druku. Ten sam schemat obowiązuje w całej serii ZD420 i ZD421.',
        href: '/blog/kody-bledow-zebra-zd420-zd421-diody-led',
        link: 'Kody błędów ZD420 i ZD421 — co oznaczają diody',
      },
      {
        q: 'Czym ZD421t różni się od ZD421d?',
        a: 'ZD421t drukuje termotransferowo, czyli z taśmą barwiącą, i nadruk jest trwały. ZD421d drukuje termicznie, bez taśmy — taniej w eksploatacji, ale wydruk z czasem blaknie. Jeśli etykieta ma przetrwać miesiące, wybierz wersję „t".',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Porównanie ZD220, ZD421 i ZT411',
      },
      {
        q: 'W czym projektować etykiety na ZD421t?',
        a: 'Najprościej w bezpłatnym Zebra Designer 3 — pozwala rozstawić tekst, kody kreskowe i grafiki, a potem zapisać wzór i drukować go seryjnie z pliku albo z bazy.',
        href: '/blog/zebra-designer-3-poradnik-projektowanie-etykiet',
        link: 'Zebra Designer 3 — poradnik projektowania etykiet',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD421t'],
      ['Technologia druku', 'Termotransferowa, z taśmą'],
      ['Rozdzielczość', '203 lub 300 DPI, zależnie od wersji'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 152 mm/s (203 dpi), do 102 mm/s (300 dpi)'],
      ['Szerokość etykiet', '25,4–112 mm'],
      ['Wymiary (S×G×W)', '206 × 280 × 179 mm'],
      ['Łączność', 'USB, USB Host, opcjonalnie Ethernet, Bluetooth i Wi-Fi'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },

  'zebra-zd421d': {
    filmy: [FILM_ADAPTERY_ZD421_ZD621, FILM_AKUMULATOR_ZD421_ZD621, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd420-zd421-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD4A042-D0EM00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd421d_1.webp',
    wSkrocie: [
      'Zebra ZD421d drukuje bezpośrednio na etykietach termoczułych i nie wymaga taśmy barwiącej.',
      'W wersji 203 dpi osiąga do 152 mm/s, a w 300 dpi do 102 mm/s. Szerokość druku 104 mm mieści pełną etykietę kurierską 100 × 150 mm.',
      'Moduł łączności można wymienić bez narzędzi. Ethernet lub Wi-Fi da się więc dołożyć później, bez kupowania nowej drukarki.',
      'ZD421d zastąpiła model GK420d. Obsługuje ZPL II i EPL 2, dlatego przygotowane dla niego szablony nadal działają.',
      'Nadruk termiczny z czasem blaknie. Do etykiet, które mają pozostać czytelne przez lata, przeznaczona jest termotransferowa Zebra ZD421t.',
    ],
    zweryfikowano: '2026-08-26',
    opis: [
      <>
        Zebra ZD421d jest biurkową drukarką termiczną. Nie używa taśmy barwiącej, więc do
        pracy wystarczy rolka etykiet termoczułych. Drukuje etykiety wysyłkowe, cenowe i
        magazynowe, które nie muszą zachować czytelności przez wiele lat. To model do sklepu
        internetowego, magazynu lub punktu nadań, a zarazem bezpośredni następca drukarek
        GK420d i ZD420d.
      </>,
      <>
        Do wyboru jest rozdzielczość 203 lub 300 dpi. Pierwsza wersja drukuje z prędkością
        do 152 mm/s, druga do 102 mm/s. Szerokość druku 104 mm obejmuje pełny format
        etykiety kurierskiej 100 × 150 mm, dlatego wydruki InPost, DPD i Allegro nie
        wymagają pomniejszania. ZD421d przyjmuje materiały o szerokości od 15 do 108 mm na
        rolkach o średnicy do 127 mm. Wymienia się je bez narzędzi, a po zamknięciu pokrywy
        drukarka może automatycznie przeprowadzić kalibrację. Nadruk termiczny z czasem
        blaknie. Jeśli etykieta ma pozostać czytelna przez lata, lepszym wyborem będzie{' '}
        <Link href="/sklep/drukarki-etykiet/zebra-zd421t" className="font-medium text-gray-900 underline">
          Zebra ZD421t
        </Link>
        .
      </>,
      <>
        W wyposażeniu standardowym są USB, USB Host i Bluetooth Low Energy. Ethernet,
        RS-232 lub Wi-Fi z Bluetoothem dodaje się za pomocą modułu wsuwanego w gniazdo z
        tyłu obudowy. Można go później wymienić bez kupowania innej drukarki. ZD421d
        obsługuje języki ZPL II i EPL 2, dlatego współpracuje z systemami magazynowymi oraz
        szablonami przygotowanymi dla starszych drukarek Zebry. Przejście z GK420d nie
        wymaga zmian w oprogramowaniu. Obcinacz i odklejak również można zamontować na
        miejscu, bez wysyłania urządzenia do serwisu.
      </>,
    ],
    osie: [
      {
        tytul: 'Rozdzielczość',
        pozycje: [
          {
            termin: '203 dpi',
            opis: 'etykiety wysyłkowe, cenowe i kody kreskowe w typowym rozmiarze',
          },
          {
            termin: '300 dpi',
            opis: 'drobny druk, małe kody i kody QR na kilkunastu milimetrach; wydruk wolniejszy — do 102 mm/s',
          },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'USB', opis: 'jedna drukarka przy jednym komputerze' },
          { termin: 'Ethernet', opis: 'gdy ma z niej korzystać kilka osób w sieci' },
          { termin: 'Wi-Fi', opis: 'gdy nie ma jak doprowadzić kabla' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD421d',
    faq: [
      {
        q: 'Czy Zebra ZD421d drukuje etykiety kurierskie InPost, DPD i Allegro?',
        a: 'Tak — szerokość druku 104 mm obejmuje pełny format etykiety kurierskiej 100 × 150 mm, więc etykiety z Allegro, InPost czy DPD drukują się w skali 1:1, bez pomniejszania. Wystarczy poprawnie ustawić rozmiar nośnika w sterowniku.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Czy ZD421d wymaga taśmy barwiącej?',
        a: 'Nie. ZD421d drukuje termicznie bezpośrednio na etykietach termoczułych — jedynym materiałem eksploatacyjnym są etykiety. To obniża koszty i upraszcza obsługę, ale nadruk z czasem blaknie, więc do oznaczeń wieloletnich lepszy jest termotransferowy ZD421t.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Porównanie ZD220, ZD421 i ZT411',
      },
      {
        q: 'Jakie sterowniki są potrzebne do drukarki Zebra ZD421d?',
        a: 'Wystarczy sterownik Zebra Designer Driver dla Windows — obsługuje ZD421d po USB i po sieci. W Windows 11 instalacja bywa blokowana przez podpis cyfrowy i trzeba ją przeprowadzić w określonej kolejności.',
        href: '/blog/sterowniki-zebra-windows-11-instalacja-problemy',
        link: 'Instalacja sterowników w Windows 11 krok po kroku',
      },
      {
        q: 'Jak skalibrować drukarkę Zebra ZD421d?',
        a: 'Szybką kalibrację SmartCal uruchamia się przytrzymaniem przycisków PAUSE i CANCEL przez dwie sekundy, a pełną kalibrację ręczną — kombinacją PAUSE + FEED + CANCEL; obie można też wykonać z poziomu Zebra Setup Utilities. Drukarka przepuszcza wtedy kilka etykiet i zapamiętuje ich długość oraz położenie przerwy.',
        href: '/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku',
        link: 'Kalibracja drukarki Zebra — poradnik krok po kroku',
      },
      {
        q: 'Co oznaczają migające diody na ZD421d?',
        a: 'Kolor i rytm migania wskazują konkretną przyczynę: brak nośnika, otwartą głowicę albo błąd druku. Ten sam schemat obowiązuje w całej serii ZD420 i ZD421.',
        href: '/blog/kody-bledow-zebra-zd420-zd421-diody-led',
        link: 'Kody błędów ZD420 i ZD421 — co oznaczają diody',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD421d'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 lub 300 DPI, zależnie od wersji'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 152 mm/s (203 dpi), do 102 mm/s (300 dpi)'],
      ['Szerokość etykiet', '15–108 mm'],
      ['Wymiary (D×S×W)', '220,8 × 177,5 × 150,7 mm'],
      ['Łączność', 'USB, USB Host, Bluetooth LE, opcjonalnie Ethernet, RS-232 i Wi-Fi'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },

  'zebra-zd220d': {
    filmy: [FILM_URUCHOMIENIE_ZD220D_ZD230D, FILM_ETYKIETY_ZD220D_ZD230D, FILM_KALIBRACJA_ZD220D_ZD230D, FILM_CZYSZCZENIE_ZD220D_ZD230D, FILM_ODKLEJAK_ZD220D_ZD230D, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd220-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD22042-D0EG00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd220d_1.webp',
    wSkrocie: [
      'Zebra ZD220d to najtańsza drukarka etykiet w ofercie Zebry. Drukuje termicznie bez taśmy, w rozdzielczości 203 dpi, z prędkością do 102 mm/s.',
      'Szerokość druku 104 mm wystarcza na pełną etykietę kurierską 100 × 150 mm. Drukarka obsługuje materiały o szerokości od 25,4 do 112 mm.',
      'Łączy się wyłącznie przez USB. Nie ma miejsca na moduł sieciowy, dlatego po zakupie nie można dołożyć Ethernetu ani Wi-Fi.',
      'Waży 1,1 kg i mierzy 220 × 176 × 151 mm, dzięki czemu mieści się na niewielkim stanowisku pakowania.',
      'Jest przeznaczona do kilkuset etykiet dziennie. Przy większych nakładach lepszym wyborem będzie ZD230d albo ZD421d.',
    ],
    zweryfikowano: '2026-08-27',
    opis: [
      <>
        Zebra ZD220d to najprostsza i najtańsza czterocalowa drukarka etykiet w ofercie
        Zebry. Drukuje wyłącznie termicznie, bez taśmy barwiącej. Jest przeznaczona do
        sklepów internetowych, punktów nadań, niewielkich magazynów i handlu detalicznego,
        gdzie potrzebny jest prosty sposób na drukowanie etykiet wysyłkowych, kurierskich
        lub cenowych. Jedynym materiałem eksploatacyjnym pozostaje rolka etykiet
        termicznych.
      </>,
      <>
        Drukarka pracuje w rozdzielczości 203 dpi z prędkością do 102 mm/s. Szerokość
        druku 104 mm mieści pełny format etykiety kurierskiej 100 × 150 mm, więc nadania
        InPost, DPD czy Allegro drukują się w skali 1:1. Obsługuje materiały o szerokości
        od 25,4 do 112 mm oraz rolki o średnicy do 127 mm. Dzięki konstrukcji OpenACCESS
        wystarczy podnieść pokrywę i włożyć rolkę, bez użycia narzędzi ani dodatkowych
        prowadnic.
        Języki ZPL II i EPL 2 zapewniają zgodność z szablonami przygotowanymi dla starszych
        drukarek Zebry, w tym GC420d i GK420d. Wersja z odklejakiem automatycznie oddziela
        etykietę od podłoża, co ułatwia ręczne naklejanie podczas pakowania.
      </>,
      <>
        Przed zakupem warto uwzględnić ograniczenia tego modelu. ZD220d łączy się wyłącznie
        przez USB i nie ma gniazda na moduł sieciowy, dlatego Ethernetu ani Wi-Fi nie da
        się dołożyć później. Drukarka pracuje przy jednym komputerze. Nie obsługuje też
        druku termotransferowego, a nadruk termiczny z czasem blaknie pod wpływem światła
        i ciepła. Jeżeli urządzenie ma być współdzielone w sieci, drukować szybciej albo
        tworzyć wieloletnie oznaczenia sprzętu i produktów, lepszym wyborem będzie{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421d"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421d
        </Link>{' '}
        z modułami łączności albo termotransferowa ZD421t.
      </>,
    ],
    osie: [
      {
        tytul: 'Wyposażenie',
        pozycje: [
          {
            termin: 'Bez odklejaka',
            opis: 'etykiety wychodzą na podłożu w całości',
          },
          {
            termin: 'Z odklejakiem',
            opis: 'drukarka sama oddziela etykietę od podłoża; wygodne przy ręcznym naklejaniu na paczki',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD220d',
    faq: [
      {
        q: 'Czy Zebra ZD220d wydrukuje etykiety kurierskie InPost, DPD i Allegro?',
        a: 'Tak — szerokość druku 104 mm obejmuje pełny format etykiety kurierskiej 100 × 150 mm, więc nadania drukują się w skali 1:1, bez pomniejszania. Wystarczy poprawnie ustawić rozmiar nośnika w sterowniku.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Czym ZD220d różni się od ZD421d?',
        a: 'ZD220d ma wyłącznie USB i nie przyjmuje modułów sieciowych, drukuje do 102 mm/s i ma mniej pamięci. ZD421d osiąga 152 mm/s, pozwala dołożyć Ethernet, Wi-Fi lub RS-232 i przyjmuje więcej opcji montowanych na miejscu. ZD220d wybiera się do jednego stanowiska i niedużych nakładów, ZD421d — gdy drukarka ma pracować w sieci.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Porównanie ZD220, ZD421 i ZT411',
      },
      {
        q: 'Czy ZD220d wymaga taśmy barwiącej?',
        a: 'Nie. ZD220d drukuje termicznie bezpośrednio na etykietach termoczułych — kupuje się wyłącznie etykiety. Nadruk termiczny z czasem blaknie, więc do oznaczeń wieloletnich potrzebna jest drukarka termotransferowa.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Kiedy wybrać druk termotransferowy',
      },
      {
        q: 'Jak skalibrować drukarkę Zebra ZD220d?',
        a: 'ZD220d ma jeden przycisk FEED, więc kalibrację uruchamia się inaczej niż w serii ZD421: przy włączonej drukarce, gdy dioda STATUS świeci na zielono, przytrzymaj FEED i puść go, gdy dioda mignie dwa razy. Drukarka przepuści kilka etykiet i zapamięta ich długość oraz położenie przerwy. Nie trzymaj przycisku do trzech mignięć, bo to przywraca ustawienia fabryczne.',
        href: '/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku',
        link: 'Kalibracja drukarki Zebra — poradnik krok po kroku',
      },
      {
        q: 'Co oznacza kolor diody STATUS na ZD220d?',
        a: 'ZD220d sygnalizuje stan jedną trójkolorową diodą: zielone światło ciągłe to gotowość, czerwone najczęściej brak nośnika lub otwarta pokrywa, a bursztynowe — trwającą procedurę, na przykład kalibrację.',
        href: '/blog/diody-drukarki-zebra-wzory-migania-wszystkie-serie',
        link: 'Diody drukarek Zebra — wzory migania wszystkich serii',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD220d'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 102 mm/s'],
      ['Szerokość etykiet', '25,4–112 mm'],
      ['Wymiary (D×S×W)', '220 × 176 × 151 mm'],
      ['Waga', '1,1 kg'],
      ['Łączność', 'USB 2.0 — bez opcji rozbudowy o sieć'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },

  'zebra-zd220t': {
    filmy: [FILM_BUDOWA_ZD220T_ZD230T, FILM_URUCHOMIENIE_ZD220T_ZD230T, FILM_KALIBRACJA_ZD220T_ZD230T, FILM_TRYB_DRUKU_ZD220T_ZD230T, FILM_TASMA_ZD220_ZD230, FILM_CZYSZCZENIE_ZD220T_ZD230T, FILM_ODKLEJAK_ZD220T_ZD230T, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd220-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD22042-T0EG00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd220t_1.webp',
    wSkrocie: [
      'Zebra ZD220t to najtańsza drukarka termotransferowa w ofercie Zebry. Drukuje z taśmy barwiącej, ale może też pracować termicznie bez taśmy.',
      'Pracuje w rozdzielczości 203 dpi z prędkością do 102 mm/s. Szerokość druku wynosi 104 mm.',
      'Obsługuje wyłącznie taśmy o długości do 74 m na wałku pół cala i szerokości od 33,8 do 109,2 mm. Przy druku seryjnym trzeba je często wymieniać.',
      'Łączy się wyłącznie przez USB. Konstrukcja nie pozwala dołożyć modułu z Ethernetem ani Wi-Fi.',
      'Nadruk z taśmy jest odporny na ścieranie i wilgoć, dlatego nadaje się do etykiet produktowych oraz oznaczeń wieloletnich.',
    ],
    zweryfikowano: '2026-08-27',
    opis: [
      <>
        Zebra ZD220t to najtańsza drukarka termotransferowa w ofercie producenta. Korzysta
        z taśmy barwiącej, dzięki czemu nadruk jest odporny na ścieranie i wilgoć oraz
        nie blaknie z upływem czasu. Jest przeznaczona do oznaczeń, które muszą pozostać
        czytelne dłużej niż kilka tygodni: etykiet produktowych i magazynowych, oznaczeń
        środków trwałych czy opisów opakowań zbiorczych. Może również drukować termicznie
        bezpośrednio, dlatego obsłuży także etykiety wysyłkowe bez użycia taśmy.
      </>,
      <>
        Drukarka pracuje w rozdzielczości 203 dpi z prędkością do 102 mm/s. Szerokość
        druku 104 mm mieści pełny format etykiety kurierskiej 100 × 150 mm. Obsługuje
        materiały o szerokości od 25,4 do 112 mm oraz rolki o średnicy do 127 mm. Dzięki
        konstrukcji OpenACCESS przy wymianie materiału wystarczy podnieść pokrywę i włożyć
        rolkę. Języki ZPL II i EPL 2 zapewniają zgodność z szablonami przygotowanymi dla
        starszych drukarek Zebry. Wersja z odklejakiem automatycznie oddziela etykietę
        od podłoża, co ułatwia ręczne naklejanie podczas pakowania.
      </>,
      <>
        Przed zakupem warto uwzględnić ograniczenia tego modelu. ZD220t przyjmuje taśmy
        o długości do 74 m na wałku pół cala, dlatego przy druku seryjnym materiał trzeba
        wymieniać znacznie częściej niż w drukarkach obsługujących taśmy 300-metrowe.
        Urządzenie łączy się wyłącznie przez USB i nie ma gniazda na moduł sieciowy, więc
        Ethernetu ani Wi-Fi nie da się dołożyć później. Jeżeli drukarka ma pracować w
        sieci, drukować szybciej albo obsługiwać większe nakłady bez ciągłej wymiany
        taśmy, lepszym wyborem będzie{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421t"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421t
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Bez odklejaka', opis: 'etykiety wychodzą na podłożu w całości' },
          {
            termin: 'Z odklejakiem',
            opis: 'drukarka sama oddziela etykietę od podłoża; wygodne przy ręcznym naklejaniu na paczki',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD220t',
    faq: [
      {
        q: 'Czym ZD220t różni się od ZD220d?',
        a: 'ZD220t drukuje z taśmy barwiącej, więc nadruk jest trwały i odporny na ścieranie; obsługuje przy tym również druk termiczny bez taśmy. ZD220d drukuje wyłącznie termicznie — taniej w eksploatacji, ale wydruk z czasem blaknie. Do etykiet produktowych i oznaczeń wieloletnich wybiera się wersję „t", do wysyłkowych wystarczy „d".',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Porównanie ZD220, ZD421 i ZT411',
      },
      {
        q: 'Jakie taśmy pasują do drukarki Zebra ZD220t?',
        a: 'ZD220t przyjmuje taśmy na wałku pół cala o długości do 74 m i szerokości 33,8–109,2 mm — woskowe, woskowo-żywiczne i żywiczne. Taśma powinna być co najmniej tak szeroka jak etykieta, inaczej krawędzie nadruku będą niedodrukowane, a głowica pracuje wtedy bezpośrednio na etykiecie i szybciej się zużywa.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Kiedy wybrać druk termotransferowy',
      },
      {
        q: 'Czy ZD220t wydrukuje etykiety kurierskie InPost, DPD i Allegro?',
        a: 'Tak — szerokość druku 104 mm obejmuje pełny format etykiety kurierskiej 100 × 150 mm, więc nadania drukują się w skali 1:1. Do etykiet kurierskich zwykle nie zakłada się taśmy: ZD220t drukuje wtedy termicznie na etykietach termoczułych.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Jak skalibrować drukarkę Zebra ZD220t?',
        a: 'ZD220t ma jeden przycisk FEED, więc kalibrację uruchamia się inaczej niż w serii ZD421: przy włączonej drukarce, gdy dioda STATUS świeci na zielono, przytrzymaj FEED i puść go, gdy dioda mignie dwa razy. Drukarka przepuści kilka etykiet i zapamięta ich długość oraz położenie przerwy. Nie trzymaj przycisku do trzech mignięć, bo to przywraca ustawienia fabryczne.',
        href: '/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku',
        link: 'Kalibracja drukarki Zebra — poradnik krok po kroku',
      },
      {
        q: 'Co oznacza kolor diody STATUS na ZD220t?',
        a: 'ZD220t sygnalizuje stan jedną trójkolorową diodą: zielone światło ciągłe to gotowość, czerwone najczęściej brak nośnika, koniec taśmy albo otwartą pokrywę, a bursztynowe — trwającą procedurę, na przykład kalibrację.',
        href: '/blog/diody-drukarki-zebra-wzory-migania-wszystkie-serie',
        link: 'Diody drukarek Zebra — wzory migania wszystkich serii',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD220t'],
      ['Technologia druku', 'Termotransferowa i termiczna bezpośrednia'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 102 mm/s'],
      ['Szerokość etykiet', '25,4–112 mm'],
      ['Taśma', 'do 74 m, szerokość 33,8–109,2 mm, wałek 0,5 cala'],
      ['Wymiary (D×S×W)', '267 × 197 × 191 mm'],
      ['Waga', '1,7 kg'],
      ['Łączność', 'USB 2.0 — bez opcji rozbudowy o sieć'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },

  'zebra-zd230d': {
    filmy: [FILM_URUCHOMIENIE_ZD220D_ZD230D, FILM_ETYKIETY_ZD220D_ZD230D, FILM_KALIBRACJA_ZD220D_ZD230D, FILM_CZYSZCZENIE_ZD220D_ZD230D, FILM_ODKLEJAK_ZD220D_ZD230D, FILM_OBCINAK_ZD230D, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd220-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD23042-D0EG00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd230d_1.webp',
    wSkrocie: [
      'Zebra ZD230d drukuje bezpośrednio na etykietach termoczułych, więc nie potrzebuje taśmy barwiącej. Ma rozdzielczość 203 dpi i osiąga do 152 mm/s.',
      'Jest o połowę szybsza od ZD220d. Można ją też zamówić z Ethernetem albo Wi-Fi, podczas gdy ZD220d ma tylko USB.',
      'Drukuje na szerokość 104 mm. Przyjmuje etykiety o szerokości od 25,4 do 112 mm i długości do 991 mm oraz rolki o średnicy do 127 mm.',
      'Odklejak, gilotyna i biała obudowa to opcje fabryczne. Wersję trzeba wybrać przy zamówieniu, ponieważ później nie da się jej zmienić.',
      'Nadruk termiczny z czasem blaknie. Jeśli etykiety mają pozostać czytelne przez lata, lepszym wyborem będzie termotransferowa Zebra ZD230t.',
    ],
    zweryfikowano: '2026-08-28',
    opis: [
      <>
        Zebra ZD230d jest biurkową drukarką termiczną. Nie używa taśmy barwiącej — do druku
        wystarczą etykiety termoczułe. Od ZD220d różni ją przede wszystkim większa prędkość
        i możliwość pracy w sieci. Najczęściej służy do drukowania etykiet kurierskich lub
        cenowych w sklepie internetowym albo punkcie nadań.
      </>,
      <>
        Drukuje w rozdzielczości 203 dpi z prędkością do 152 mm/s. Etykieta kurierska
        100 × 150 mm mieści się w całości na głowicy o szerokości 104 mm i wychodzi w
        niecałą sekundę. ZD230d przyjmuje etykiety od 25,4 do 112 mm szerokości na rolkach
        o średnicy do 127 mm. Aby wymienić rolkę, wystarczy podnieść pokrywę i włożyć nową;
        nie trzeba niczego regulować. Drukarka obsługuje ZPL II i EPL 2, dlatego istniejące
        szablony z modeli ZD220d, GK420d lub GC420d działają bez zmian w oprogramowaniu.
      </>,
      <>
        Wyposażenie trzeba ustalić przed zakupem, ponieważ odklejak i gilotynę montuje
        fabryka. Odklejak sam oddziela etykietę od podłoża, co ułatwia naklejanie jej na
        paczkę. Gilotyna odcina gotowy wydruk i przydaje się przy przywieszkach oraz
        etykietach o zmiennej długości. Do wyboru jest czarna lub biała obudowa. Tak samo
        wygląda kwestia łączności: USB, Ethernet albo Wi-Fi wybiera się raz, bez możliwości
        późniejszego dołożenia modułu. Jeśli sposób podłączenia może się zmienić lub będzie
        potrzebna rozdzielczość 300 dpi, lepszym wyborem jest{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421d"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421d
        </Link>
        , która ma wymienne moduły łączności.
      </>,
    ],
    osie: [
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'USB', opis: 'jedna drukarka przy jednym komputerze' },
          { termin: 'Ethernet', opis: 'gdy ma z niej korzystać kilka osób w sieci' },
          { termin: 'Wi-Fi', opis: 'z Bluetoothem, gdy nie ma jak doprowadzić kabla' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na podłożu w całości' },
          {
            termin: 'Odklejak',
            opis: 'drukarka sama oddziela etykietę od podłoża — szybsze naklejanie na paczki',
          },
          {
            termin: 'Gilotyna',
            opis: 'odcina wydruk; do przywieszek, biletów i etykiet o zmiennej długości',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD230d',
    faq: [
      {
        q: 'Czym ZD230d różni się od ZD220d?',
        a: 'ZD230d drukuje do 152 mm/s zamiast 102 mm/s, czyli o połowę szybciej, i można ją zamówić z Ethernetem albo Wi-Fi — ZD220d ma wyłącznie USB. Dochodzi też fabryczna opcja gilotyny, której w ZD220d nie ma (odklejak można zamówić w obu modelach). Reszta parametrów, w tym rozdzielczość 203 dpi i szerokość druku 104 mm, jest taka sama.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Porównanie biurkowych drukarek Zebra',
      },
      {
        q: 'Czy Zebra ZD230d wydrukuje etykiety kurierskie InPost, DPD i Allegro?',
        a: 'Tak — szerokość druku 104 mm obejmuje pełny format etykiety kurierskiej 100 × 150 mm, więc nadania drukują się w skali 1:1. Przy prędkości 152 mm/s pojedyncza etykieta wychodzi w niespełna sekundę.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Czym ZD230d różni się od ZD421d?',
        a: 'Obie drukują termicznie z tą samą prędkością 152 mm/s. ZD421d pozwala jednak dołożyć moduł łączności po zakupie, ma więcej pamięci i występuje także w rozdzielczości 300 dpi. W ZD230d łączność wybiera się raz, przy zamówieniu. ZD230d jest tańsza i wystarcza, gdy potrzeby nie będą się zmieniać.',
        href: '/sklep/drukarki-etykiet/zebra-zd421d',
        link: 'Zobacz Zebra ZD421d',
      },
      {
        q: 'Jak skalibrować drukarkę Zebra ZD230d?',
        a: 'ZD230d ma jeden przycisk FEED, więc kalibrację uruchamia się inaczej niż w serii ZD421: przy włączonej drukarce, gdy dioda STATUS świeci na zielono, przytrzymaj FEED i puść go, gdy dioda mignie dwa razy. Drukarka przepuści kilka etykiet i zapamięta ich długość oraz położenie przerwy. Nie trzymaj przycisku do trzech mignięć, bo to przywraca ustawienia fabryczne.',
        href: '/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku',
        link: 'Kalibracja drukarki Zebra — poradnik krok po kroku',
      },
      {
        q: 'Czy ZD230d wymaga taśmy barwiącej?',
        a: 'Nie. ZD230d drukuje termicznie bezpośrednio na etykietach termoczułych — kupuje się wyłącznie etykiety. Nadruk termiczny z czasem blaknie, więc do oznaczeń wieloletnich potrzebna jest drukarka termotransferowa.',
        href: '/sklep/drukarki-etykiet/zebra-zd220t',
        link: 'Zobacz termotransferową Zebra ZD220t',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD230d'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 152 mm/s'],
      ['Szerokość etykiet', '25,4–112 mm'],
      ['Maksymalna długość etykiety', '991 mm'],
      ['Maksymalna średnica rolki', '127 mm'],
      ['Łączność', 'USB; opcjonalnie Ethernet albo Bluetooth z Wi-Fi'],
      ['Opcje fabryczne', 'Odklejak, gilotyna, obudowa biała'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zd230t': {
    filmy: [FILM_BUDOWA_ZD220T_ZD230T, FILM_URUCHOMIENIE_ZD220T_ZD230T, FILM_KALIBRACJA_ZD220T_ZD230T, FILM_TRYB_DRUKU_ZD220T_ZD230T, FILM_TASMA_ZD220_ZD230, FILM_CZYSZCZENIE_ZD220T_ZD230T, FILM_ODKLEJAK_ZD220T_ZD230T, FILM_OBCINAK_ZD230T, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd220-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD23042-30EC00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd230t_1.webp',
    wSkrocie: [
      'Zebra ZD230t może drukować termotransferowo z taśmą barwiącą lub bezpośrednio na etykietach termoczułych.',
      'Ma rozdzielczość 203 dpi, osiąga do 152 mm/s i drukuje na szerokość do 104 mm.',
      'Obsługuje taśmy o szerokości od 33,8 do 109,2 mm: 300-metrowe na wałku calowym oraz 74-metrowe na wałku pół cala.',
      'Taśma 300 m wystarcza na około 2000 etykiet o długości 150 mm. Wymienia się ją cztery razy rzadziej niż rolkę 74-metrową używaną w serii ZD220.',
      'Wersję z Ethernetem lub Wi-Fi oraz odklejak, gilotynę i kolor obudowy wybiera się przy zamówieniu. Później nie da się ich zmienić.',
    ],
    zweryfikowano: '2026-08-30',
    opis: [
      <>
        Zebra ZD230t obsługuje dwa rodzaje druku. W trybie termotransferowym wosk lub żywica
        z taśmy barwiącej są przenoszone na etykietę. Taki nadruk nie blaknie ani nie ściera
        się z upływem miesięcy, dlatego nadaje się na etykiety produktowe i magazynowe,
        opisy opakowań zbiorczych oraz oznaczenia środków trwałych i regałów. Po wyjęciu
        taśmy drukarka może pracować bezpośrednio na etykietach termoczułych, na przykład
        przy drukowaniu etykiet kurierskich.
      </>,
      <>
        ZD230t drukuje w rozdzielczości 203 dpi z prędkością do 152 mm/s. Głowica o
        szerokości 104 mm obejmuje pełny format etykiety kurierskiej 100 × 150 mm. Drukarka
        przyjmuje materiały o szerokości od 25,4 do 112 mm oraz rolki o średnicy do 127 mm.
        W porównaniu z tańszą{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd220t"
          className="font-medium text-gray-900 underline"
        >
          Zebrą ZD220t
        </Link>{' '}
        główną różnicą jest długość taśmy. ZD230t przyjmuje rolki 300-metrowe na wałku
        calowym, a także krótsze, 74-metrowe na wałku pół cala. Dłuższą taśmę wymienia się
        około czterech razy rzadziej, co ogranicza przerwy przy większych nakładach.
      </>,
      <>
        Podstawowa wersja łączy się przez USB. Ethernet albo Wi-Fi z Bluetoothem trzeba
        wybrać przy zamówieniu, ponieważ później nie można dołożyć modułu łączności. To samo
        dotyczy wyposażenia. Fabryka może zamontować odklejak, który oddziela etykietę od
        podłoża, lub gilotynę do przywieszek i etykiet o zmiennej długości. Obudowa jest
        dostępna w kolorze czarnym albo białym. ZD230t obsługuje języki ZPL II i EPL 2, więc
        szablony przygotowane dla modeli ZD220t, GK420t i GC420t działają bez zmian w
        systemie. Jeśli potrzebna jest rozdzielczość 300 dpi lub możliwość rozbudowy
        łączności po zakupie, lepszym wyborem będzie{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421t"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421t
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'USB', opis: 'jedna drukarka przy jednym komputerze' },
          { termin: 'Ethernet', opis: 'gdy ma z niej korzystać kilka osób w sieci' },
          { termin: 'Wi-Fi', opis: 'z Bluetoothem, gdy nie ma jak doprowadzić kabla' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na podłożu w całości' },
          {
            termin: 'Odklejak',
            opis: 'drukarka sama oddziela etykietę od podłoża — szybsze naklejanie na paczki',
          },
          {
            termin: 'Gilotyna',
            opis: 'odcina wydruk; do przywieszek, biletów i etykiet o zmiennej długości',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD230t',
    faq: [
      {
        q: 'Czym ZD230t różni się od ZD220t?',
        a: 'ZD230t drukuje do 152 mm/s zamiast 102 mm/s i przyjmuje taśmy 300-metrowe, podczas gdy ZD220t obsługuje wyłącznie 74-metrowe. Dochodzą fabryczne wersje z Ethernetem i Wi-Fi oraz opcja gilotyny — ZD220t ma tylko USB (odklejak można zamówić w obu modelach). Rozdzielczość 203 dpi i szerokość druku 104 mm są w obu modelach takie same.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Porównanie biurkowych drukarek Zebra',
      },
      {
        q: 'Jakie taśmy pasują do drukarki Zebra ZD230t?',
        a: 'ZD230t przyjmuje taśmy 300-metrowe na wałku calowym oraz 74-metrowe na wałku pół cala, o szerokości 33,8–109,2 mm — woskowe, woskowo-żywiczne i żywiczne. Taśma musi być co najmniej tak szeroka jak etykieta: gdy jest węższa, krawędzie nadruku wychodzą niedodrukowane, a głowica pracuje wtedy wprost na etykiecie i zużywa się szybciej.',
        href: '/blog/wymiana-glowicy-drukarki-zebra-kiedy-konieczna-ile-kosztuje',
        link: 'Wymiana głowicy — kiedy jest konieczna i ile kosztuje',
      },
      {
        q: 'Ile etykiet wystarczy z jednej taśmy 300 m?',
        a: 'Taśma zużywa się w tym samym tempie co etykiety, więc 300 m wystarcza na około dwa tysiące etykiet o długości 150 mm albo cztery tysiące etykiet 75-milimetrowych. Rolka 74-metrowa daje przy tych samych rozmiarach odpowiednio około 490 i 980 sztuk.',
        href: '/blog/zebra-zd220-vs-zd421-vs-zt411-porownanie',
        link: 'Kiedy wybrać druk termotransferowy',
      },
      {
        q: 'Czym ZD230t różni się od ZD230d?',
        a: 'To ta sama konstrukcja w dwóch technologiach druku. ZD230t drukuje z taśmy barwiącej i daje nadruk odporny na ścieranie oraz światło; ZD230d drukuje wyłącznie termicznie na etykietach termoczułych — taniej w eksploatacji, ale wydruk z czasem blaknie. Do oznaczeń wieloletnich wybiera się wersję „t", do etykiet wysyłkowych wystarcza „d".',
        href: '/sklep/drukarki-etykiet/zebra-zd230d',
        link: 'Zobacz termiczną Zebra ZD230d',
      },
      {
        q: 'Jak skalibrować drukarkę Zebra ZD230t?',
        a: 'ZD230t ma jeden przycisk FEED, więc kalibrację uruchamia się inaczej niż w serii ZD421: przy włączonej drukarce, gdy dioda STATUS świeci na zielono, przytrzymaj FEED i puść go, gdy dioda mignie dwa razy. Drukarka przepuści kilka etykiet i zapamięta ich długość oraz położenie przerwy. Nie trzymaj przycisku do trzech mignięć, bo to przywraca ustawienia fabryczne.',
        href: '/blog/kalibracja-drukarki-zebra-poradnik-krok-po-kroku',
        link: 'Kalibracja drukarki Zebra — poradnik krok po kroku',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD230t'],
      ['Technologia druku', 'Termotransferowa i termiczna bezpośrednia'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 152 mm/s'],
      ['Szerokość etykiet', '25,4–112 mm'],
      ['Maksymalna długość etykiety', '991 mm'],
      ['Maksymalna średnica rolki', '127 mm'],
      ['Taśma', '300 m na wałku calowym lub 74 m na wałku 0,5 cala, szerokość 33,8–109,2 mm'],
      ['Pamięć', '128 MB Flash, 128 MB SDRAM'],
      ['Wymiary (D×S×W)', '267 × 197 × 191 mm'],
      ['Łączność', 'USB; opcjonalnie Ethernet albo Bluetooth z Wi-Fi'],
      ['Opcje fabryczne', 'Odklejak, gilotyna, obudowa biała'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zd621d': {
    filmy: [FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd620-zd621-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD6A042-D0EF00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd621d_2.webp',
    wSkrocie: [
      'Zebra ZD621d to najszybsza biurkowa drukarka etykiet Zebry — drukuje termicznie, bez taśmy, z prędkością do 203 mm/s.',
      'Występuje w rozdzielczości 203 dpi (do 203 mm/s) oraz 300 dpi (do 152 mm/s), przy szerokości druku 104 mm.',
      'Ethernet 10/100, RS-232, USB i USB Host ma w standardzie; Wi-Fi 6 z Bluetooth 5.3 montuje się fabrycznie albo po zakupie.',
      'Gilotynę i odklejak można dołożyć również po zakupie — w seriach ZD220 i ZD230 wyposażenie wybiera się raz, przy zamówieniu.',
      'Ma 512 MB pamięci Flash, zegar czasu rzeczywistego do druku daty bez udziału komputera i opcjonalny kolorowy ekran dotykowy 4,3 cala.',
    ],
    zweryfikowano: '2026-08-30',
    opis: [
      <>
        Zebra ZD621d to najwyższy model biurkowej serii ZD w wersji termicznej bezpośredniej —
        drukuje bez taśmy barwiącej, za to szybciej i z lepszym wyposażeniem niż pozostałe
        drukarki tej klasy. Bierze się ją tam, gdzie etykiety wychodzą całą zmianę i gdzie
        z jednego urządzenia korzysta kilka stanowisk: przy pakowaniu w sklepie internetowym,
        w punkcie nadań, w aptece i w magazynie na przyjęciu towaru. Jest następczynią GK420d
        oraz ZD620 i zachowuje z nimi zgodność na poziomie języka etykiet.
      </>,
      <>
        W rozdzielczości 203 dpi drukarka osiąga 203 mm/s, czyli o jedną trzecią więcej niż
        ZD421d; wersja 300 dpi pracuje do 152 mm/s i jest wyborem do drobnego tekstu oraz
        małych kodów. Szerokość druku 104 mm obejmuje pełny format etykiety kurierskiej
        100 × 150 mm, a obsługiwane nośniki mają od 15 do 108 mm szerokości przy rolkach do
        127 mm średnicy. Pamięć 512 MB Flash i 256 MB SDRAM mieści rozbudowane szablony
        z grafiką, a zegar czasu rzeczywistego pozwala drukować datę i godzinę bez pytania
        komputera — przydaje się na etykietach z terminem przydatności.
      </>,
      <>
        Ethernet, RS-232 i USB są tu w standardzie, więc drukarka wchodzi do sieci firmowej
        bez dokupywania modułu; Wi-Fi 6 z Bluetoothem można zamówić fabrycznie albo
        doinstalować później. Tak samo działają gilotyna i odklejak — montuje się je również
        po zakupie, czego nie da się zrobić w{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd230d"
          className="font-medium text-gray-900 underline"
        >
          Zebrze ZD230d
        </Link>
        , gdzie wyposażenie wybiera się raz, przy zamówieniu. Wersje z kolorowym ekranem
        dotykowym 4,3 cala pokazują stan urządzenia i prowadzą przez konfigurację bez
        podłączania komputera. Obsługa ZPL II i EPL 2 zachowuje zgodność z szablonami
        przygotowanymi dla starszych drukarek Zebry. Jeżeli tempo i sieć nie są konieczne,
        taniej wypada{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421d"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421d
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Rozdzielczość',
        pozycje: [
          { termin: '203 dpi', opis: 'kody kreskowe i typowe etykiety, druk do 203 mm/s' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody QR, druk do 152 mm/s' },
        ],
      },
      {
        tytul: 'Panel',
        pozycje: [
          { termin: 'Diody', opis: 'stan drukarki sygnalizują kontrolki i trzy przyciski' },
          {
            termin: 'Ekran dotykowy',
            opis: 'kolorowy wyświetlacz 4,3 cala — stan i konfiguracja bez komputera',
          },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'Ethernet', opis: 'sieć przewodowa, RS-232 i USB w każdej wersji' },
          { termin: 'Wi-Fi', opis: 'z Bluetoothem, gdy nie ma jak doprowadzić kabla' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD621d',
    faq: [
      {
        q: 'Czym ZD621d różni się od ZD421d?',
        a: 'ZD621d drukuje do 203 mm/s zamiast 152 mm/s, ma Ethernet i RS-232 w standardzie zamiast modułu do dokupienia, cztery razy więcej pamięci Flash (512 MB), zegar czasu rzeczywistego oraz opcjonalny kolorowy ekran dotykowy. ZD421d jest tańsza i wystarcza przy kilkuset etykietach dziennie z jednego stanowiska.',
        href: '/sklep/drukarki-etykiet/zebra-zd421d',
        link: 'Zobacz Zebra ZD421d',
      },
      {
        q: 'Czy ZD621d wymaga taśmy barwiącej?',
        a: 'Nie. ZD621d drukuje termicznie bezpośrednio na etykietach termoczułych, więc kupuje się wyłącznie etykiety. Nadruk termiczny blaknie z czasem pod wpływem światła i ciepła, dlatego do oznaczeń wieloletnich potrzebna jest drukarka termotransferowa z taśmą.',
        href: '/sklep/drukarki-etykiet/zebra-zd230t',
        link: 'Zobacz termotransferową Zebra ZD230t',
      },
      {
        q: 'Czy gilotynę albo odklejak można dołożyć po zakupie?',
        a: 'Tak — w ZD621 obie przystawki są instalowane serwisowo także po zakupie, więc decyzja nie musi zapaść przy zamówieniu. To różnica wobec serii ZD220 i ZD230, gdzie wyposażenie montuje się fabrycznie i późniejsza zmiana oznacza wymianę drukarki.',
        href: '/kontakt',
        link: 'Napisz do serwisu po wycenę montażu',
      },
      {
        q: 'Co daje kolorowy ekran dotykowy w ZD621d?',
        a: 'Wyświetlacz 4,3 cala pokazuje stan urządzenia — brak etykiet, otwartą pokrywę, zacięcie — z drugiego końca pomieszczenia, zamiast kodować go migotaniem diod. Przez ekran ustawia się też sieć i kalibrację bez podłączania komputera, co skraca uruchomienie drukarki na nowym stanowisku.',
        href: '/blog/diody-drukarki-zebra-wzory-migania-wszystkie-serie',
        link: 'Diody drukarek Zebra — wzory migania wszystkich serii',
      },
      {
        q: 'Jak podłączyć ZD621d do sieci firmowej?',
        a: 'Każda wersja ma gniazdo Ethernet 10/100 — po podłączeniu kabla drukarka pobiera adres z DHCP i jest widoczna dla stacji roboczych. Wersje radiowe łączą się z Wi-Fi, a konfigurację ułatwia aplikacja Zebra Printer Setup łącząca się z drukarką przez Bluetooth Low Energy.',
        href: '/sterowniki',
        link: 'Sterowniki i narzędzia Zebry',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD621d'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 lub 300 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 203 mm/s (203 dpi), do 152 mm/s (300 dpi)'],
      ['Szerokość etykiet', '15–108 mm'],
      ['Maksymalna długość etykiety', '991 mm'],
      ['Maksymalna średnica rolki', '127 mm'],
      ['Pamięć', '512 MB Flash, 256 MB SDRAM'],
      ['Wyświetlacz', 'diody albo kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'USB, USB Host, Ethernet 10/100, RS-232; opcjonalnie Wi-Fi 6 z Bluetooth 5.3'],
      ['Wyposażenie dodatkowe', 'Odklejak i gilotyna — montowane także po zakupie'],
      ['Wymiary (D×S×W)', '220 × 177 × 151 mm'],
      ['Waga', '1,6 kg'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zd621t': {
    filmy: [FILM_TASMA_ZD421_ZD621, FILM_TRYB_CHRONIONY],
    poradniki: [
      'serwis-drukarki-zebra-zd620-zd621-diagnostyka-naprawa',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD6A042-30EF00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd621t_2.webp',
    wSkrocie: [
      'Zebra ZD621t to najszybsza biurkowa drukarka termotransferowa Zebry — drukuje z taśmy barwiącej z prędkością do 203 mm/s, a w razie potrzeby także termicznie, bez taśmy.',
      'Występuje w rozdzielczości 203 dpi (do 203 mm/s) oraz 300 dpi (do 152 mm/s), przy szerokości druku 104 mm.',
      'Przyjmuje taśmy 300-metrowe na wałku calowym i 74-metrowe na wałku pół cala, o szerokości 33,8–109,2 mm.',
      'Obsługuje nośniki do 118 mm szerokości — najszersze w całej biurkowej serii ZD.',
      'Ethernet 10/100, RS-232, USB i USB Host ma w standardzie; Wi-Fi 6 z Bluetooth 5.3 montuje się fabrycznie albo po zakupie.',
      'Gilotynę i odklejak można dołożyć również po zakupie, a wersje z kolorowym ekranem dotykowym 4,3 cala pokazują stan drukarki bez podłączania komputera.',
    ],
    zweryfikowano: '2026-08-30',
    opis: [
      <>
        Zebra ZD621t to najwyższy model biurkowej serii ZD w wersji termotransferowej —
        drukuje z taśmy barwiącej, więc nadruk jest odporny na ścieranie, wilgoć i światło,
        a przy tym radzi sobie z tempem, którego pozostałe drukarki tej klasy nie osiągają.
        Trafia tam, gdzie trwałe oznaczenia powstają seriami przez całą zmianę: na produkcji,
        w magazynach wysokiego składowania, w laboratoriach i przy znakowaniu środków
        trwałych. Urządzenie drukuje również termicznie bezpośrednio, bez taśmy, więc obsłuży
        także etykiety wysyłkowe.
      </>,
      <>
        W rozdzielczości 203 dpi drukarka osiąga 203 mm/s, czyli o jedną trzecią więcej niż{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421t"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421t
        </Link>
        ; wersja 300 dpi pracuje do 152 mm/s i służy do drobnego tekstu oraz małych kodów.
        Szerokość druku wynosi 104 mm, a obsługiwane nośniki sięgają 118 mm szerokości —
        najwięcej w całej biurkowej serii ZD, co pozwala drukować na etykietach z szerszym
        marginesem podłoża. Taśmy mieszczą się w dwóch nawojach: 300 m na wałku calowym
        i 74 m na wałku pół cala; przy proporcji jeden do czterech rolka 300-metrowa
        wystarcza na cztery pełne rolki etykiet, więc przestoje na wymianę materiału są
        rzadsze.
      </>,
      <>
        Ethernet, RS-232, USB i USB Host są w standardzie, więc drukarka wchodzi do sieci bez
        dokupywania modułu; Wi-Fi 6 z Bluetoothem zamawia się fabrycznie albo dokłada
        później. Gilotynę i odklejak również montuje się po zakupie — w tańszych seriach
        wyposażenie wybiera się raz, przy zamówieniu. Pamięć 512 MB Flash z 256 MB SDRAM
        mieści rozbudowane szablony z grafiką, a zegar czasu rzeczywistego pozwala drukować
        datę bez pytania komputera. Obsługa ZPL II i EPL 2 zachowuje zgodność z szablonami
        przygotowanymi dla GK420t i ZD620. Gdy nadruk nie musi być trwały, taniej wypada
        wersja termiczna{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd621d"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD621d
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Rozdzielczość',
        pozycje: [
          { termin: '203 dpi', opis: 'kody kreskowe i typowe etykiety, druk do 203 mm/s' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody QR, druk do 152 mm/s' },
        ],
      },
      {
        tytul: 'Panel',
        pozycje: [
          { termin: 'Diody', opis: 'stan drukarki sygnalizują kontrolki i trzy przyciski' },
          {
            termin: 'Ekran dotykowy',
            opis: 'kolorowy wyświetlacz 4,3 cala — stan i konfiguracja bez komputera',
          },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'Ethernet', opis: 'sieć przewodowa, RS-232 i USB w każdej wersji' },
          { termin: 'Wi-Fi', opis: 'z Bluetoothem, gdy nie ma jak doprowadzić kabla' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD621t',
    faq: [
      {
        q: 'Czym ZD621t różni się od ZD421t?',
        a: 'ZD621t drukuje do 203 mm/s zamiast 152 mm/s, ma Ethernet i RS-232 w standardzie zamiast modułu do dokupienia, cztery razy więcej pamięci Flash, zegar czasu rzeczywistego i opcjonalny ekran dotykowy. Przyjmuje też nośniki do 118 mm zamiast 112 mm. ZD421t jest tańsza i wystarcza, gdy etykiety drukuje jedno stanowisko.',
        href: '/sklep/drukarki-etykiet/zebra-zd421t',
        link: 'Zobacz Zebra ZD421t',
      },
      {
        q: 'Jakie taśmy pasują do drukarki Zebra ZD621t?',
        a: 'ZD621t przyjmuje taśmy 300-metrowe na wałku calowym oraz 74-metrowe na wałku pół cala, o szerokości 33,8–109,2 mm — woskowe, woskowo-żywiczne i żywiczne. Taśma musi być co najmniej tak szeroka jak etykieta: gdy jest węższa, krawędzie nadruku wychodzą niedodrukowane, a głowica pracuje wprost na etykiecie i zużywa się szybciej.',
        href: '/blog/wymiana-glowicy-drukarki-zebra-kiedy-konieczna-ile-kosztuje',
        link: 'Wymiana głowicy — kiedy jest konieczna i ile kosztuje',
      },
      {
        q: 'Czym ZD621t różni się od ZD621d?',
        a: 'To ta sama konstrukcja w dwóch technologiach druku. ZD621t drukuje z taśmy barwiącej i daje nadruk odporny na ścieranie oraz światło; ZD621d drukuje wyłącznie termicznie na etykietach termoczułych — taniej w eksploatacji, ale wydruk z czasem blaknie. Wersja termotransferowa jest też większa: 267 × 202 × 192 mm wobec 220 × 177 × 151 mm.',
        href: '/sklep/drukarki-etykiet/zebra-zd621d',
        link: 'Zobacz termiczną Zebra ZD621d',
      },
      {
        q: 'Jak szerokie etykiety wydrukuje ZD621t?',
        a: 'Drukarka przyjmuje nośniki o szerokości do 118 mm, ale szerokość samego druku wynosi 104 mm — pozostałe milimetry to margines podłoża. Do etykiety kurierskiej 100 × 150 mm zapas jest więc wystarczający, a etykiety szersze niż 104 mm zostaną zadrukowane tylko na tej szerokości.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Czy gilotynę albo odklejak można dołożyć po zakupie?',
        a: 'Tak — w serii ZD621 obie przystawki montuje się serwisowo także po zakupie, więc decyzja nie musi zapaść przy zamówieniu. W seriach ZD220 i ZD230 wyposażenie instaluje fabryka i późniejsza zmiana oznacza wymianę drukarki.',
        href: '/kontakt',
        link: 'Napisz do serwisu po wycenę montażu',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD621t'],
      ['Technologia druku', 'Termotransferowa i termiczna bezpośrednia'],
      ['Rozdzielczość', '203 lub 300 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 203 mm/s (203 dpi), do 152 mm/s (300 dpi)'],
      ['Szerokość etykiet', '15–118 mm'],
      ['Maksymalna długość etykiety', '991 mm'],
      ['Maksymalna średnica rolki', '127 mm'],
      ['Taśma', '300 m na wałku calowym lub 74 m na wałku 0,5 cala, szerokość 33,8–109,2 mm'],
      ['Pamięć', '512 MB Flash, 256 MB SDRAM'],
      ['Wyświetlacz', 'diody albo kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'USB, USB Host, Ethernet 10/100, RS-232; opcjonalnie Wi-Fi 6 z Bluetooth 5.3'],
      ['Wyposażenie dodatkowe', 'Odklejak i gilotyna — montowane także po zakupie'],
      ['Wymiary (D×S×W)', '267 × 202 × 192 mm'],
      ['Waga', '2,5 kg'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zd411d': {
    filmy: [FILM_ETYKIETY_ZD411D_ZD611D, FILM_KALIBRACJA_ZD411_ZD611, FILM_SZEROKOSC_ZD411_ZD611, FILM_ZACZERNIENIE_ZD411_ZD611, FILM_ODKLEJAK_ZD411_ZD611, FILM_WALEK_ZD411_ZD611, FILM_GLOWICA_ZD411D_ZD611D, FILM_CZYSZCZENIE_ZD411D_ZD611D, FILM_OBCINAK_ZD411_ZD611, FILM_PRINT_TOUCH_ZD411, FILM_RS232_ZD411_ZD611, FILM_TRYB_CHRONIONY],
    poradniki: [
      'najczestsze-awarie-drukarek-zebra-top10',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD4A022-D0EM00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd411d_1.webp',
    wSkrocie: [
      'Zebra ZD411d to dwucalowa biurkowa drukarka etykiet — drukuje termicznie, bez taśmy barwiącej, na nośnikach o szerokości od 6,4 do 60 mm.',
      'Szerokość druku wynosi 56 mm przy 203 dpi i 54 mm przy 300 dpi, więc etykieta kurierska 100 × 150 mm się na niej nie zmieści.',
      'W rozdzielczości 203 dpi drukuje do 152 mm/s, w 300 dpi do 102 mm/s.',
      'W standardzie ma USB, USB Host i Bluetooth Low Energy; Ethernet, RS-232 oraz Wi-Fi 6 z Bluetoothem dokłada się modułem także po zakupie.',
      'Ma 512 MB pamięci Flash, 256 MB SDRAM i zegar czasu rzeczywistego, który drukuje datę bez udziału komputera.',
      'Sprawdza się tam, gdzie etykieta jest mała: przy oznaczeniach kabli, próbek laboratoryjnych, etykietach aptecznych i jubilerskich.',
    ],
    zweryfikowano: '2026-08-31',
    opis: [
      <>
        Zebra ZD411d to jedyna dwucalowa drukarka w biurkowej serii ZD — drukuje termicznie
        bezpośrednio, bez taśmy barwiącej, na wąskich nośnikach o szerokości od 6,4 do 60 mm.
        Bierze się ją tam, gdzie etykieta jest drobna, a miejsca na stanowisku niewiele:
        do oznaczeń kabli i podzespołów, etykiet aptecznych i laboratoryjnych, metek
        jubilerskich oraz opisów próbek. Przy szerokości 115 mm i wadze jednego kilograma
        mieści się na blacie tam, gdzie czterocalowa drukarka już nie wchodzi.
      </>,
      <>
        Kluczowa jest tu szerokość druku: 56 mm w wersji 203 dpi i 54 mm w wersji 300 dpi.
        To rozstrzyga o zastosowaniu — etykiety kurierskiej 100 × 150 mm ta drukarka nie
        wydrukuje i do nadań przesyłek trzeba wziąć model czterocalowy, na przykład{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421d"
          className="font-medium text-gray-900 underline"
        >
          Zebrę ZD421d
        </Link>
        . Prędkość sięga 152 mm/s przy 203 dpi i 102 mm/s przy 300 dpi; wyższa rozdzielczość
        ma sens przy kodach 2D na kilkunastu milimetrach i przy drobnym tekście, którego na
        małej etykiecie zwykle jest sporo.
      </>,
      <>
        W standardzie urządzenie komunikuje się przez USB, USB Host i Bluetooth Low Energy,
        a Ethernet, port szeregowy RS-232 albo Wi-Fi 6 z Bluetoothem dokłada się modułem —
        również po zakupie, bez wymiany drukarki. Pamięć 512 MB Flash z 256 MB SDRAM mieści
        rozbudowane szablony, a zegar czasu rzeczywistego pozwala drukować datę i godzinę
        bez pytania komputera, co ma znaczenie przy oznaczeniach próbek i terminach
        ważności. Obsługa ZPL II i EPL 2 zachowuje zgodność z szablonami przygotowanymi dla
        starszych drukarek Zebry, w tym dwucalowych GC420 i GX420.
      </>,
    ],
    osie: [
      {
        tytul: 'Rozdzielczość',
        pozycje: [
          { termin: '203 dpi', opis: 'kody kreskowe i typowy tekst, druk 56 mm, do 152 mm/s' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody 2D, druk 54 mm, do 102 mm/s' },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'USB', opis: 'jedna drukarka przy jednym komputerze' },
          { termin: 'Ethernet', opis: 'gdy ma z niej korzystać kilka osób w sieci' },
          { termin: 'Wi-Fi', opis: 'z Bluetoothem, gdy nie ma jak doprowadzić kabla' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD411d',
    faq: [
      {
        q: 'Czy ZD411d wydrukuje etykietę kurierską 100 × 150 mm?',
        a: 'Nie. ZD411d jest drukarką dwucalową — szerokość druku to 56 mm przy 203 dpi, a etykieta kurierska ma 100 mm szerokości. Do nadań przesyłek potrzebny jest model czterocalowy, na przykład ZD421d albo ZD230d.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Czym ZD411d różni się od ZD421d?',
        a: 'Różnicą jest szerokość: ZD411d drukuje pas 56 mm i przyjmuje nośniki do 60 mm, a ZD421d drukuje 104 mm na nośnikach do 108 mm. Elektronika, prędkość 152 mm/s przy 203 dpi i wymienne moduły łączności są w obu takie same. ZD411d wybiera się do małych etykiet i ciasnych stanowisk.',
        href: '/sklep/drukarki-etykiet/zebra-zd421d',
        link: 'Zobacz Zebra ZD421d',
      },
      {
        q: 'Jakie etykiety pasują do drukarki Zebra ZD411d?',
        a: 'Nośniki o szerokości od 6,4 do 60 mm i długości od 6,4 do 991 mm, w rolkach o średnicy zewnętrznej do 127 mm, na wałku 12,7 lub 25,4 mm. Etykiety muszą być termoczułe, bo drukarka pracuje bez taśmy barwiącej.',
        href: '/sklep/drukarki-etykiet/biurkowe',
        link: 'Zobacz pozostałe drukarki biurkowe',
      },
      {
        q: 'Czy Ethernet można dołożyć do ZD411d po zakupie?',
        a: 'Tak. Ethernet 10/100, RS-232 oraz Wi-Fi 6 z Bluetoothem są modułami montowanymi w gnieździe drukarki, więc przejście z USB na sieć nie wymaga kupowania nowego urządzenia. Moduł wymienia się bez narzędzi.',
        href: '/kontakt',
        link: 'Zapytaj serwis o właściwy moduł',
      },
      {
        q: 'Czy ZD411d wymaga taśmy barwiącej?',
        a: 'Nie. ZD411d drukuje termicznie bezpośrednio na etykietach termoczułych, więc kupuje się wyłącznie etykiety. Nadruk termiczny blaknie z czasem pod wpływem światła i ciepła — do oznaczeń, które mają przetrwać lata, potrzebna jest drukarka termotransferowa.',
        href: '/sklep/drukarki-etykiet/zebra-zd230t',
        link: 'Zobacz termotransferową Zebra ZD230t',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD411d'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 lub 300 DPI'],
      ['Szerokość druku', '56 mm (203 dpi), 54 mm (300 dpi)'],
      ['Prędkość druku', 'do 152 mm/s (203 dpi), do 102 mm/s (300 dpi)'],
      ['Szerokość etykiet', '6,4–60 mm'],
      ['Maksymalna długość etykiety', '991 mm'],
      ['Maksymalna średnica rolki', '127 mm'],
      ['Pamięć', '512 MB Flash, 256 MB SDRAM'],
      ['Łączność', 'USB, USB Host, Bluetooth LE; moduły Ethernet, RS-232, Wi-Fi 6 z Bluetooth 5.3'],
      ['Wymiary (D×S×W)', '220 × 115 × 151 mm'],
      ['Waga', '1,0 kg'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zd411t': {
    filmy: [FILM_KALIBRACJA_ZD411_ZD611, FILM_SZEROKOSC_ZD411_ZD611, FILM_ZACZERNIENIE_ZD411_ZD611, FILM_ODKLEJAK_ZD411_ZD611, FILM_WALEK_ZD411_ZD611, FILM_TASMA_ZD411T_ZD611T, FILM_OBCINAK_ZD411_ZD611, FILM_PRINT_TOUCH_ZD411, FILM_RS232_ZD411_ZD611, FILM_TRYB_CHRONIONY],
    poradniki: [
      'najczestsze-awarie-drukarek-zebra-top10',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
      'jak-wyczyscic-glowice-drukarki-zebra',
    ],
    rekomendowanyPn: 'ZD4A022-T0EM00EZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zd411t_1.webp',
    wSkrocie: [
      'Zebra ZD411t to dwucalowa biurkowa drukarka etykiet drukująca termotransferowo — z taśmy barwiącej — a w razie potrzeby także termicznie, bez taśmy.',
      'Szerokość druku wynosi 56 mm przy 203 dpi i 54 mm przy 300 dpi, przy nośnikach o szerokości od 6,4 do 60 mm.',
      'Przyjmuje wyłącznie taśmy 74-metrowe na wałku pół cala, o szerokości 33–58 mm — wąskie rolki pod wąskie etykiety.',
      'W rozdzielczości 203 dpi drukuje do 152 mm/s, w 300 dpi do 102 mm/s.',
      'W standardzie ma USB, USB Host i Bluetooth Low Energy; Ethernet, RS-232 oraz Wi-Fi 6 z Bluetoothem dokłada się modułem także po zakupie.',
      'Nadruk z taśmy nie ściera się ani nie blaknie, dlatego model trafia na oznaczenia kabli, próbek laboratoryjnych i metki jubilerskie, które mają przetrwać lata.',
    ],
    zweryfikowano: '2026-08-31',
    opis: [
      <>
        Zebra ZD411t to dwucalowa drukarka etykiet w wersji termotransferowej — nanosi nadruk
        z taśmy barwiącej, więc oznaczenie jest odporne na ścieranie, wilgoć i światło.
        Sprawdza się tam, gdzie etykieta jest mała, a musi przetrwać lata: przy znakowaniu
        kabli i podzespołów, próbek laboratoryjnych, narzędzi, metek jubilerskich i opisów
        środków trwałych. Urządzenie drukuje również termicznie bezpośrednio, bez taśmy,
        więc jednym sprzętem obsłużysz też etykiety tymczasowe.
      </>,
      <>
        Szerokość druku wynosi 56 mm przy 203 dpi i 54 mm przy 300 dpi, a nośniki mieszczą
        się w zakresie od 6,4 do 60 mm — etykiety kurierskiej 100 × 150 mm ta drukarka nie
        wydrukuje i do nadań przesyłek służy model czterocalowy, na przykład{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd421t"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD421t
        </Link>
        . Prędkość sięga 152 mm/s przy 203 dpi i 102 mm/s przy 300 dpi. Taśmy są tu wyłącznie
        74-metrowe, na wałku pół cala, o szerokości 33–58 mm; przy proporcji jeden do jednego
        taśma kończy się razem z rolką etykiet, więc oba materiały wymienia się jednocześnie.
      </>,
      <>
        W standardzie urządzenie komunikuje się przez USB, USB Host i Bluetooth Low Energy,
        a Ethernet, RS-232 albo Wi-Fi 6 z Bluetoothem dokłada się modułem — również po
        zakupie, bez wymiany drukarki. Pamięć 512 MB Flash z 256 MB SDRAM mieści rozbudowane
        szablony, a zegar czasu rzeczywistego drukuje datę bez pytania komputera, co ma
        znaczenie przy oznaczeniach próbek i terminach ważności. Obsługa ZPL II i EPL 2
        zachowuje zgodność z szablonami dwucalowych GC420 i GX420. Jeżeli nadruk nie musi
        być trwały, taniej w eksploatacji wypada wersja termiczna{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zd411d"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZD411d
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Rozdzielczość',
        pozycje: [
          { termin: '203 dpi', opis: 'kody kreskowe i typowy tekst, druk 56 mm, do 152 mm/s' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody 2D, druk 54 mm, do 102 mm/s' },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'USB', opis: 'jedna drukarka przy jednym komputerze' },
          { termin: 'Ethernet', opis: 'gdy ma z niej korzystać kilka osób w sieci' },
          { termin: 'Wi-Fi', opis: 'z Bluetoothem, gdy nie ma jak doprowadzić kabla' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZD411t',
    faq: [
      {
        q: 'Czym ZD411t różni się od ZD411d?',
        a: 'To ta sama dwucalowa konstrukcja w dwóch technologiach druku. ZD411t drukuje z taśmy barwiącej i daje nadruk odporny na ścieranie oraz światło; ZD411d drukuje wyłącznie termicznie — taniej w eksploatacji, ale wydruk z czasem blaknie. Wersja z taśmą jest też większa i cięższa: 243 × 139 × 169 mm i 1,6 kg wobec 220 × 115 × 151 mm i 1,0 kg.',
        href: '/sklep/drukarki-etykiet/zebra-zd411d',
        link: 'Zobacz termiczną Zebra ZD411d',
      },
      {
        q: 'Jakie taśmy pasują do drukarki Zebra ZD411t?',
        a: 'Wyłącznie taśmy 74-metrowe na wałku pół cala, o szerokości 33–58 mm — woskowe, woskowo-żywiczne i żywiczne. Dłuższe rolki 300-metrowe, znane z ZD421t, nie mieszczą się w tej obudowie. Taśma musi być co najmniej tak szeroka jak etykieta: gdy jest węższa, krawędzie nadruku wychodzą niedodrukowane, a głowica pracuje wprost na etykiecie i zużywa się szybciej.',
        href: '/blog/wymiana-glowicy-drukarki-zebra-kiedy-konieczna-ile-kosztuje',
        link: 'Wymiana głowicy — kiedy jest konieczna i ile kosztuje',
      },
      {
        q: 'Czy ZD411t wydrukuje etykietę kurierską 100 × 150 mm?',
        a: 'Nie. To drukarka dwucalowa — szerokość druku wynosi 56 mm przy 203 dpi, a etykieta kurierska ma 100 mm szerokości. Do nadań przesyłek potrzebny jest model czterocalowy, na przykład ZD421t albo ZD230t.',
        href: '/blog/drukowanie-etykiet-kurierskich-allegro-inpost-dpd-zebra',
        link: 'Jak drukować etykiety kurierskie na Zebrze — poradnik',
      },
      {
        q: 'Ile etykiet wystarczy z jednej taśmy w ZD411t?',
        a: 'Taśma zużywa się w tym samym tempie co etykiety, więc 74 m wystarcza na około 1480 etykiet o długości 50 mm albo 2960 etykiet 25-milimetrowych — a przy takich rozmiarach zwykle pracuje drukarka dwucalowa. Rolkę taśmy i rolkę etykiet wymienia się w praktyce razem.',
        href: '/sklep/drukarki-etykiet/biurkowe',
        link: 'Porównaj biurkowe drukarki Zebra',
      },
      {
        q: 'Czy Ethernet można dołożyć do ZD411t po zakupie?',
        a: 'Tak. Ethernet 10/100, RS-232 oraz Wi-Fi 6 z Bluetoothem są modułami montowanymi w gnieździe drukarki, więc przejście z USB na sieć nie wymaga kupowania nowego urządzenia. Moduł wymienia się bez narzędzi.',
        href: '/kontakt',
        link: 'Zapytaj serwis o właściwy moduł',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZD411t'],
      ['Technologia druku', 'Termotransferowa i termiczna bezpośrednia'],
      ['Rozdzielczość', '203 lub 300 DPI'],
      ['Szerokość druku', '56 mm (203 dpi), 54 mm (300 dpi)'],
      ['Prędkość druku', 'do 152 mm/s (203 dpi), do 102 mm/s (300 dpi)'],
      ['Szerokość etykiet', '6,4–60 mm'],
      ['Maksymalna długość etykiety', '991 mm'],
      ['Maksymalna średnica rolki', '127 mm'],
      ['Taśma', '74 m na wałku 0,5 cala, szerokość 33–58 mm'],
      ['Pamięć', '512 MB Flash, 256 MB SDRAM'],
      ['Łączność', 'USB, USB Host, Bluetooth LE; moduły Ethernet, RS-232, Wi-Fi 6 z Bluetooth 5.3'],
      ['Wymiary (D×S×W)', '243 × 139 × 169 mm'],
      ['Waga', '1,6 kg'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq610-plus': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ61-AUXAE14-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq610plus_3.webp',
    wSkrocie: [
      'Zebra ZQ610 Plus to najmniejsza drukarka mobilna z serii ZQ600 Plus — drukuje etykiety o szerokości do 48 mm i waży 600 gramów z baterią.',
      'Drukuje ciepłem na papierze termoczułym, bez tuszu i taśmy, w standardowej jakości 203 dpi, z szybkością do 115 mm na sekundę.',
      'Przyjmuje rolki o szerokości od 25,4 do 55,4 mm — to metki, oznaczenia regałów i pokwitowania, a nie etykiety kurierskie.',
      'Bateria 3250 mAh wystarcza na jedną zmianę; do dłuższej pracy producent przewiduje ogniwo o większej pojemności.',
      'Obudowa jest odporna na kurz i bryzgi wody (klasa IP54) i pracuje od −20 do 50°C, więc znosi chłodnię i pracę na dworze.',
      'Rozumie języki CPCL, ZPL i EPL, czyli te, w których systemy magazynowe zapisują etykiety — wchodzi w miejsce starszej Zebry bez przerabiania wzorów.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
    ],
    opis: [
      <>
        Zebra ZQ610 Plus to najmniejsza drukarka w serii ZQ600 Plus — noszona przy pasku,
        drukuje tam, gdzie stoi pracownik, zamiast zmuszać go do chodzenia do biurka.
        Trafia do kompletowania zamówień, inwentaryzacji, obsługi zwrotów w sklepie
        i do serwisantów w terenie: wszędzie tam, gdzie etykieta albo pokwitowanie ma
        powstać na miejscu. Przy 600 gramach i wysokości 72 mm nie przeszkadza w ruchu
        przez całą zmianę.
      </>,
      <>
        Obraz powstaje z ciepła głowicy na papierze termoczułym, więc nie kupuje się do
        niej tuszu ani taśmy. Drukuje etykiety o szerokości do 48 mm na rolkach od 25,4 do
        55,4 mm — tyle, ile trzeba na metkę, oznaczenie regału i pokwitowanie. Etykieta
        kurierska ma 100 mm szerokości, więc do nadawania przesyłek potrzebna jest{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq630-plus"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZQ630 Plus
        </Link>
        .
      </>,
      <>
        Sposób łączenia wybiera się przy zamówieniu: samo połączenie Bluetooth z telefonem
        albo terminalem, sieć Wi-Fi 5 albo nowsze Wi-Fi 6 do hal, w których naraz pracuje
        wiele urządzeń. Kolorowy ekran pokazuje stan drukarki i pozwala zmienić ustawienia
        bez komputera. Obudowa znosi kurz, bryzgi wody i temperatury od −20 do 50°C.
        Drukarka rozumie języki CPCL, ZPL i EPL — te same, w których wzory etykiet zapisują
        starsze Zebry, więc nie trzeba ich przygotowywać od nowa.
      </>,
    ],
    osie: [
      {
        tytul: 'Sposób łączenia',
        pozycje: [
          { termin: 'Bluetooth', opis: 'z telefonem albo terminalem; dodatkowo gniazdo RS-232 do starszych systemów' },
          { termin: 'Wi-Fi 5', opis: 'sieć bezprzewodowa spotykana najczęściej — druk wprost z systemu' },
          { termin: 'Wi-Fi 6', opis: 'nowsza sieć, lepsza tam, gdzie w hali pracuje wiele urządzeń naraz' },
        ],
      },
      {
        tytul: 'Rodzaj etykiet',
        pozycje: [
          { termin: 'Z podkładem', opis: 'zwykłe etykiety naklejone na papierowej wstędze' },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć, a na rolce mieści się ich więcej',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ610 Plus',
    faq: [
      {
        q: 'Czy ZQ610 Plus wydrukuje etykietę kurierską?',
        a: 'Nie. Drukuje etykiety o szerokości do 48 mm, a etykieta kurierska ma 100 mm. ZQ610 Plus nadaje się do metek, oznaczeń regałów i pokwitowań. Do nadawania przesyłek w terenie służy ZQ630 Plus, która drukuje 104 mm.',
        href: '/sklep/drukarki-etykiet/zebra-zq630-plus',
        link: 'Zobacz Zebra ZQ630 Plus',
      },
      {
        q: 'Na jak długo starcza bateria w ZQ610 Plus?',
        a: 'Standardowa bateria ma 3250 mAh i przy zwykłym druku wystarcza na całą zmianę. Do pracy na dwie zmiany producent przewiduje ogniwo o większej pojemności. Z warsztatu: to właśnie bateria zużywa się w drukarkach mobilnych najszybciej — zapasową warto kupić razem z drukarką, a nie dopiero wtedy, gdy pierwsza odmówi w środku sezonu.',
        href: '/sklep/akumulatory/drukarki-mobilne',
        link: 'Baterie do drukarek mobilnych',
      },
      {
        q: 'Czym ZQ610 Plus różni się od ZQ620 Plus?',
        a: 'Tylko szerokością wydruku i wagą. ZQ610 Plus drukuje 48 mm na rolkach do 55,4 mm i waży 600 gramów; ZQ620 Plus drukuje 72 mm na rolkach do 79,4 mm i waży 730 gramów. Jakość druku, szybkość, bateria i sposoby łączenia są w obu takie same.',
        href: '/sklep/drukarki-etykiet/zebra-zq620-plus',
        link: 'Zobacz Zebra ZQ620 Plus',
      },
      {
        q: 'Czy ZQ610 Plus wytrzyma pracę w chłodni?',
        a: 'Tak. Pracuje od −20 do 50°C, a obudowa jest odporna na kurz i bryzgi wody. Jedna zasada: po wyjęciu drukarki z zimna trzeba odczekać, aż dojdzie do temperatury pomieszczenia, i dopiero wtedy podłączyć ładowarkę — inaczej na częściach skrapla się woda.',
        href: '/blog/drukarka-zebra-nie-drukuje-zimno-head-cold',
        link: 'Druk na mrozie — co robić',
      },
      {
        q: 'Jakie etykiety pasują do ZQ610 Plus?',
        a: 'Termoczułe etykiety i papier do paragonów o szerokości od 25,4 do 55,4 mm. Wersja przystosowana do etykiet bez podkładu przyjmuje także je. Taśmy barwiącej nie trzeba kupować — obraz powstaje z ciepła głowicy.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ610 Plus'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '48 mm'],
      ['Prędkość druku', 'do 115 mm/s'],
      ['Szerokość nośnika', '25,4–55,4 mm'],
      ['Pamięć', '512 MB Flash, 256 MB RAM'],
      ['Akumulator', '3250 mAh, 7,4 V; opcjonalnie powiększony'],
      ['Łączność', 'Bluetooth i RS-232; opcjonalnie Wi-Fi 5 lub Wi-Fi 6'],
      ['Wyświetlacz', 'Kolorowy, z klawiaturą nawigacyjną'],
      ['Odporność', 'IP54, praca od −20 do 50°C'],
      ['Wymiary (W×S×G)', '72,4 × 91,4 × 170,9 mm'],
      ['Waga z akumulatorem', '0,6 kg'],
      ['Języki', 'CPCL, ZPL, EPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq620-plus': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ62-AUXAE14-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq620plus_1.webp',
    wSkrocie: [
      'Zebra ZQ620 Plus to średni model serii ZQ600 Plus — drukuje etykiety o szerokości do 72 mm i waży 730 gramów z baterią.',
      'Drukuje ciepłem na papierze termoczułym, bez tuszu i taśmy, w standardowej jakości 203 dpi, z szybkością do 115 mm na sekundę.',
      'Przyjmuje rolki o szerokości od 25,4 do 79,4 mm, a pojedynczy wydruk może mieć nawet 813 mm długości.',
      'Bateria 3250 mAh wystarcza na jedną zmianę; do dłuższej pracy producent przewiduje ogniwo o większej pojemności.',
      'Obudowa jest odporna na kurz i bryzgi wody (klasa IP54) i pracuje od −20 do 50°C.',
      'To najczęściej wybierana wielkość w serii: mieści etykiety magazynowe i paragony, a nadal nosi się przy pasku.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
    ],
    opis: [
      <>
        Zebra ZQ620 Plus to środkowy rozmiar serii ZQ600 Plus i najczęstszy wybór wtedy,
        gdy najmniejszy model jest już za wąski, a największy za ciężki do noszenia przez
        osiem godzin. Pracuje przy kompletowaniu zamówień, przy przyjęciu towaru,
        w obsłudze zwrotów i przy wydawaniu pokwitowań w terenie. Z baterią waży
        730 gramów i mieści się w futerale przy pasku.
      </>,
      <>
        Obraz powstaje z ciepła głowicy na papierze termoczułym, więc nie kupuje się do
        niej tuszu ani taśmy. Drukuje etykiety o szerokości do 72 mm na rolkach od 25,4 do
        79,4 mm, a pojedynczy wydruk może mieć do 813 mm długości — tyle wystarczy na
        etykiety magazynowe, oznaczenia palet i paragony. Etykieta kurierska ma 100 mm
        szerokości, więc do nadawania przesyłek potrzebna jest szersza{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq630-plus"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZQ630 Plus
        </Link>
        .
      </>,
      <>
        Sposób łączenia wybiera się przy zamówieniu: samo połączenie Bluetooth z telefonem
        albo terminalem, sieć Wi-Fi 5 albo nowsze Wi-Fi 6. Kolorowy ekran z klawiszami
        pozwala sprawdzić stan i zmienić ustawienia bez komputera. Obudowa znosi kurz,
        bryzgi wody i temperatury od −20 do 50°C, a pamięć mieści rozbudowane wzory
        etykiet z grafiką. Drukarka rozumie języki CPCL, ZPL i EPL, czyli te same, w których
        wzory zapisują starsze Zebry — także wycofana już seria QLn.
      </>,
    ],
    osie: [
      {
        tytul: 'Sposób łączenia',
        pozycje: [
          { termin: 'Bluetooth', opis: 'z telefonem albo terminalem; dodatkowo gniazdo RS-232 do starszych systemów' },
          { termin: 'Wi-Fi 5', opis: 'sieć bezprzewodowa spotykana najczęściej — druk wprost z systemu' },
          { termin: 'Wi-Fi 6', opis: 'nowsza sieć, lepsza tam, gdzie w hali pracuje wiele urządzeń naraz' },
        ],
      },
      {
        tytul: 'Rodzaj etykiet',
        pozycje: [
          { termin: 'Z podkładem', opis: 'zwykłe etykiety naklejone na papierowej wstędze' },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć, a na rolce mieści się ich więcej',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ620 Plus',
    faq: [
      {
        q: 'Czym ZQ620 Plus różni się od ZQ610 Plus i ZQ630 Plus?',
        a: 'Wyłącznie szerokością wydruku i wagą. ZQ610 Plus drukuje 48 mm i waży 600 gramów, ZQ620 Plus 72 mm przy 730 gramach, ZQ630 Plus 104 mm przy 1,11 kg. Jakość druku, szybkość i sposoby łączenia są w całej serii takie same; największy model ma dodatkowo dwa razy mocniejszą baterię.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Czy ZQ620 Plus wydrukuje etykietę kurierską 100 × 150 mm?',
        a: 'Nie. Drukuje etykiety o szerokości do 72 mm, więc etykieta kurierska się nie zmieści. Nadaje się do etykiet magazynowych, oznaczeń palet, metek i paragonów. Do nadawania przesyłek służy ZQ630 Plus albo lżejsza ZQ521.',
        href: '/sklep/drukarki-etykiet/zebra-zq630-plus',
        link: 'Zobacz Zebra ZQ630 Plus',
      },
      {
        q: 'Na jak długo starcza bateria w ZQ620 Plus?',
        a: 'Bateria 3250 mAh przy zwykłym druku wystarcza na całą zmianę. Do pracy na dwie zmiany producent przewiduje ogniwo o większej pojemności. Z warsztatu: bateria zużywa się tu najszybciej ze wszystkich części i po dwóch–trzech latach codziennej pracy zwykle wymaga wymiany.',
        href: '/blog/problemy-bateria-drukarka-zebra-mobilna',
        link: 'Problemy z baterią w drukarce mobilnej',
      },
      {
        q: 'Czy ZQ620 Plus wytrzyma pracę w chłodni?',
        a: 'Tak. Pracuje od −20 do 50°C, a obudowa jest odporna na kurz i bryzgi wody. Po wyjęciu z zimna trzeba odczekać, aż drukarka dojdzie do temperatury pomieszczenia, i dopiero wtedy ją ładować — inaczej na częściach skrapla się woda.',
        href: '/blog/drukarka-zebra-nie-drukuje-zimno-head-cold',
        link: 'Druk na mrozie — co robić',
      },
      {
        q: 'Jakie etykiety pasują do ZQ620 Plus?',
        a: 'Termoczułe etykiety i papier do paragonów o szerokości od 25,4 do 79,4 mm, w rolce o średnicy do 66,8 mm nawiniętej na tulejkę 19 mm. Wersja przystosowana do etykiet bez podkładu przyjmuje także je. Taśmy barwiącej nie trzeba kupować.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ620 Plus'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '72 mm'],
      ['Prędkość druku', 'do 115 mm/s'],
      ['Szerokość nośnika', '25,4–79,4 mm'],
      ['Długość etykiety', '12,7–813 mm'],
      ['Pamięć', '512 MB Flash, 256 MB RAM'],
      ['Akumulator', '3250 mAh, 7,4 V; opcjonalnie powiększony'],
      ['Łączność', 'Bluetooth i RS-232; opcjonalnie Wi-Fi 5 lub Wi-Fi 6'],
      ['Wyświetlacz', 'Kolorowy, z klawiaturą nawigacyjną'],
      ['Odporność', 'IP54, praca od −20 do 50°C'],
      ['Wymiary (W×S×G)', '76,9 × 117,9 × 173,7 mm'],
      ['Waga z akumulatorem', '0,73 kg'],
      ['Języki', 'CPCL, ZPL, EPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq630-plus': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ63-AUXAE14-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq630plus_2.webp',
    wSkrocie: [
      'Zebra ZQ630 Plus to największy model serii ZQ600 Plus — drukuje etykiety o szerokości do 104 mm, czyli mieści pełną etykietę kurierską 100 × 150 mm.',
      'Waży 1,11 kg z baterią, więc nosi się ją raczej w futerale na ramię albo w uchwycie na wózku niż przy pasku.',
      'Drukuje ciepłem na papierze termoczułym, w standardowej jakości 203 dpi, z szybkością do 115 mm na sekundę.',
      'Bateria 6600 mAh ma dwa razy większą pojemność niż w mniejszych modelach serii i starcza na dwie zmiany.',
      'Przyjmuje rolki o szerokości od 50,8 do 111 mm; wersja na etykiety bez podkładu do 109 mm.',
      'Obudowa jest odporna na kurz i bryzgi wody (klasa IP54) i pracuje od −20 do 50°C.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
    ],
    opis: [
      <>
        Zebra ZQ630 Plus to jedyna drukarka w serii ZQ600 Plus, która wydrukuje pełną
        etykietę kurierską bezpośrednio w aucie albo na rampie. Kupują ją firmy nadające
        przesyłki poza magazynem: kurierzy, dostawcy do sklepów i magazyny, w których
        etykieta powstaje przy palecie, a nie przy biurku. Za tę szerokość płaci się wagą —
        1,11 kg to sprzęt raczej na pasek naramienny niż na biodro.
      </>,
      <>
        Obraz powstaje z ciepła głowicy na papierze termoczułym, bez tuszu i taśmy.
        Drukarka drukuje etykiety o szerokości do 104 mm na rolkach od 50,8 do 111 mm, w jakości
        203 dpi i z szybkością do 115 mm na sekundę. Jeśli te same etykiety mają powstawać
        przy stanowisku, taniej i szybciej zrobi to{' '}
        <Link
          href="/sklep/drukarki-etykiet/biurkowe"
          className="font-medium text-gray-900 underline"
        >
          drukarka biurkowa
        </Link>
        ; drukarka mobilna ma sens tam, gdzie do stanowiska trzeba by chodzić.
      </>,
      <>
        Bateria 6600 mAh to dwa razy więcej niż w mniejszych modelach serii — starcza na
        dwie zmiany i nie wymaga wymiany w połowie dnia. Sposób łączenia wybiera się przy
        zamówieniu: sam Bluetooth, sieć Wi-Fi 5 albo nowsze Wi-Fi 6. Kolorowy ekran
        pokazuje stan drukarki, a obudowa znosi kurz, bryzgi wody i temperatury od −20 do
        50°C. Drukarka rozumie języki CPCL, ZPL i EPL, więc wchodzi w miejsce starszej
        Zebry bez przygotowywania wzorów etykiet od nowa.
      </>,
    ],
    osie: [
      {
        tytul: 'Sposób łączenia',
        pozycje: [
          { termin: 'Bluetooth', opis: 'z telefonem albo terminalem; dodatkowo gniazdo RS-232 do starszych systemów' },
          { termin: 'Wi-Fi 5', opis: 'sieć bezprzewodowa spotykana najczęściej — druk wprost z systemu' },
          { termin: 'Wi-Fi 6', opis: 'nowsza sieć, lepsza tam, gdzie w hali pracuje wiele urządzeń naraz' },
        ],
      },
      {
        tytul: 'Rodzaj etykiet',
        pozycje: [
          { termin: 'Z podkładem', opis: 'zwykłe etykiety naklejone na papierowej wstędze' },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć, a na rolce mieści się ich więcej',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ630 Plus',
    faq: [
      {
        q: 'Czy ZQ630 Plus wydrukuje etykietę kurierską 100 × 150 mm?',
        a: 'Tak. Drukuje etykiety o szerokości do 104 mm i przyjmuje rolki do 111 mm, więc etykieta wychodzi w całości, bez zmniejszania i obcinania. W całym sklepie potrafią to jeszcze tylko ZQ521 — o 320 gramów lżejsza, ale z mniejszą baterią.',
        href: '/sklep/drukarki-etykiet/zebra-zq521',
        link: 'Zobacz Zebra ZQ521',
      },
      {
        q: 'Ile waży ZQ630 Plus i czy da się ją nosić cały dzień?',
        a: '1,11 kg z baterią. Przez całą zmianę nosi się ją na pasku naramiennym albo trzyma w uchwycie na wózku; przy biodrze bywa uciążliwa. Jeśli drukarka ma wisieć przy pasku przez osiem godzin, lżejszym rozwiązaniem o tej samej szerokości wydruku jest ZQ521 (790 gramów).',
        href: '/sklep/drukarki-etykiet/zebra-zq521',
        link: 'Zobacz Zebra ZQ521',
      },
      {
        q: 'Na jak długo starcza bateria w ZQ630 Plus?',
        a: 'Bateria 6600 mAh to dwa razy więcej niż w ZQ610 Plus i ZQ620 Plus — przy zwykłym druku starcza na dwie zmiany. Z warsztatu: bateria zużywa się w drukarkach mobilnych najszybciej i po dwóch–trzech latach codziennej pracy zwykle wymaga wymiany, więc zapasową warto policzyć razem z drukarką.',
        href: '/blog/problemy-bateria-drukarka-zebra-mobilna',
        link: 'Problemy z baterią w drukarce mobilnej',
      },
      {
        q: 'Jakie etykiety pasują do ZQ630 Plus?',
        a: 'Termoczułe etykiety i papier do paragonów o szerokości od 50,8 do 111 mm, w rolce o średnicy do 66,8 mm nawiniętej na tulejkę 19 mm. Wersja na etykiety bez podkładu przyjmuje materiał do 109 mm. Taśmy barwiącej nie trzeba kupować.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Czy ZQ630 Plus wytrzyma pracę na mrozie?',
        a: 'Tak, pracuje od −20 do 50°C i znosi kurz oraz bryzgi wody. Po wjeździe z mrozu do ciepłego magazynu trzeba dać drukarce dojść do temperatury otoczenia przed ładowaniem — inaczej na częściach skrapla się woda, a wydruk blednie.',
        href: '/blog/drukarka-zebra-nie-drukuje-zimno-head-cold',
        link: 'Druk na mrozie — co robić',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ630 Plus'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 115 mm/s'],
      ['Szerokość nośnika', '50,8–111 mm; linerless 50,8–109 mm'],
      ['Długość etykiety', '12,7–813 mm'],
      ['Pamięć', '512 MB Flash, 256 MB RAM'],
      ['Akumulator', '6600 mAh, 7,4 V'],
      ['Łączność', 'Bluetooth i RS-232; opcjonalnie Wi-Fi 5 lub Wi-Fi 6'],
      ['Wyświetlacz', 'Kolorowy, z klawiaturą nawigacyjną'],
      ['Odporność', 'IP54, praca od −20 do 50°C'],
      ['Wymiary (W×S×G)', '82,5 × 165,1 × 186,7 mm'],
      ['Waga z akumulatorem', '1,11 kg'],
      ['Języki', 'CPCL, ZPL, EPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq511': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ51-BUW000E-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq511_1.webp',
    wSkrocie: [
      'Zebra ZQ511 to wzmocniona drukarka mobilna: drukuje etykiety o szerokości do 72 mm i waży 630 gramów z baterią.',
      'Drukuje ciepłem na papierze termoczułym, w standardowej jakości 203 dpi, z szybkością do 127 mm na sekundę — najszybciej w całej klasie.',
      'Przechodzi wojskowe testy wytrzymałości: upadek z 2 metrów na beton i 1300 obrotowych upadków z metra.',
      'Jest odporna na kurz i bryzgi wody; twarda osłona podnosi ochronę do poziomu strugi wody i upadku z 3 metrów.',
      'Przyjmuje rolki o szerokości od 35 do 80 mm, o średnicy do 51 mm, nawinięte na tulejkę 19 mm — etykiety kurierskiej nie wydrukuje.',
      'Najtańsza wersja ZQ51-BUE001E-00 jest sprzedawana bez baterii — do pracy trzeba dokupić ogniwo albo wybrać wersję z baterią w zestawie.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
    ],
    opis: [
      <>
        Zebra ZQ511 to drukarka na pracę w terenie, a nie w magazynie z równą podłogą.
        Przechodzi wojskowe testy wytrzymałości — upadek z 2 metrów na beton i 1300
        obrotowych upadków z metra — i to odróżnia ją od zwykłej drukarki noszonej przy
        pasku. Kupują ją kurierzy, serwisanci i firmy obsługujące rozładunek: wszędzie
        tam, gdzie sprzęt spada z burty auta, a nie z blatu.
      </>,
      <>
        Drukuje etykiety o szerokości do 72 mm na rolkach od 35 do 80 mm, w jakości 203 dpi
        i z szybkością do 127 mm na sekundę — o kilkanaście procent szybciej niż seria
        ZQ600 Plus, przy niższej wadze: 630 gramów wobec 730 gramów{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq620-plus"
          className="font-medium text-gray-900 underline"
        >
          ZQ620 Plus
        </Link>{' '}
        o tej samej szerokości wydruku. Ceną za lekkość jest rolka: mieści się taka
        o średnicy do 51 mm, czyli krótsza niż w drukarce biurkowej.
      </>,
      <>
        Do wyboru są dwa sposoby łączenia: sam Bluetooth do pracy z jednym telefonem albo
        terminalem, albo sieć bezprzewodowa działająca równocześnie z Bluetoothem —
        drukarka trzyma wtedy połączenie z terminalem i z firmową siecią naraz. Wersje
        przystosowane do etykiet bez podkładu mają miękki wałek, który się nie klei.
        Ważna uwaga przy zamawianiu: część numerów katalogowych jest fabrycznie bez
        baterii, bo firmy z flotą tej serii mają już własne ogniwa i ładowarki. Drukarka
        rozumie języki CPCL, ZPL i ZBI, więc wchodzi w miejsce starszej ZQ510 bez
        przygotowywania wzorów etykiet od nowa.
      </>,
    ],
    osie: [
      {
        tytul: 'Sposób łączenia',
        pozycje: [
          { termin: 'Bluetooth', opis: 'z jednym telefonem albo terminalem w zasięgu kilku metrów' },
          {
            termin: 'Wi-Fi 5',
            opis: 'sieć bezprzewodowa i Bluetooth naraz — druk wprost z firmowego systemu',
          },
        ],
      },
      {
        tytul: 'Rodzaj etykiet',
        pozycje: [
          { termin: 'Z podkładem', opis: 'zwykłe etykiety naklejone na papierowej wstędze' },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć w aucie',
          },
        ],
      },
      {
        tytul: 'Bateria',
        pozycje: [
          { termin: 'W zestawie', opis: 'drukarka gotowa do pracy zaraz po rozpakowaniu' },
          {
            termin: 'Bez akumulatora',
            opis: 'sam korpus — dla firm, które mają już baterie i ładowarki z tej serii',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ511',
    faq: [
      {
        q: 'Czy ZQ511 wydrukuje etykietę kurierską 100 × 150 mm?',
        a: 'Nie. Drukuje etykiety o szerokości do 72 mm i przyjmuje rolki do 80 mm, a etykieta kurierska ma 100 mm szerokości. Do nadawania przesyłek w terenie służy ZQ521, która drukuje 104 mm. ZQ511 nadaje się do etykiet magazynowych, metek, oznaczeń i pokwitowań.',
        href: '/sklep/drukarki-etykiet/zebra-zq521',
        link: 'Zobacz Zebra ZQ521',
      },
      {
        q: 'Czym ZQ511 różni się od ZQ620 Plus?',
        a: 'Wytrzymałością i wagą. Oba modele drukują etykiety o szerokości do 72 mm w tej samej jakości, ale ZQ511 przechodzi wojskowe testy wytrzymałości, znosi upadek z 2 metrów na beton, drukuje szybciej i waży 630 gramów. ZQ620 Plus jest o 100 gramów cięższa i wolniejsza, za to mieści większą rolkę.',
        href: '/sklep/drukarki-etykiet/zebra-zq620-plus',
        link: 'Zobacz Zebra ZQ620 Plus',
      },
      {
        q: 'Dlaczego niektóre wersje ZQ511 są tańsze?',
        a: 'Bo są sprzedawane bez baterii. Numery kończące się na 001E to sam korpus, przewidziany dla firm, które mają już ogniwa i ładowarki z poprzednich drukarek tej serii. Przy pierwszym zakupie trzeba wybrać wersję z baterią albo dokupić ogniwo osobno — bez niego drukarka nie zadziała.',
        href: '/sklep/akumulatory/drukarki-mobilne',
        link: 'Baterie do drukarek mobilnych',
      },
      {
        q: 'Jakie rolki pasują do ZQ511?',
        a: 'Termoczułe etykiety i papier do paragonów o szerokości od 35 do 80 mm, w rolce o średnicy do 51 mm, nawiniętej na tulejkę 19 mm. Rolka z drukarki biurkowej, nawinięta na tulejkę 40 mm, do komory nie wejdzie. Taśmy barwiącej nie trzeba kupować.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Czy ZQ511 wytrzyma mróz i deszcz?',
        a: 'Pracuje od −20 do 55°C i jest odporna na kurz oraz bryzgi wody. Wbudowany tryb pracy w niskich temperaturach zwalnia druk na mrozie, żeby wydruk nie blakł. Twarda osłona podnosi ochronę do poziomu strugi wody i upadku z 3 metrów.',
        href: '/blog/drukarka-zebra-nie-drukuje-zimno-head-cold',
        link: 'Druk na mrozie — co robić',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ511'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '72 mm'],
      ['Prędkość druku', 'do 127 mm/s'],
      ['Szerokość nośnika', '35–80 mm'],
      ['Maks. średnica rolki', '51 mm'],
      ['Gilza', '19 mm; opcjonalnie 12,5 mm'],
      ['Pamięć', '512 MB Flash, 256 MB RAM'],
      ['Akumulator', 'PowerPrecision+ 3250 mAh, 7,4 V; opcjonalnie 6500 mAh'],
      ['Łączność', 'Bluetooth 4.1 EDR + LE albo 802.11ac z Bluetooth 5.2; USB OTG, NFC'],
      ['Odporność', 'IP54, MIL-STD 810G, upadki z 2 m na beton'],
      ['Temperatura pracy', 'od −20 do 55°C'],
      ['Wymiary (D×S×W)', '150 × 120 × 62 mm'],
      ['Waga z akumulatorem', '0,63 kg'],
      ['Języki', 'CPCL, ZPL, ZBI 2.x, XML'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq521': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ52-BUE000E-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq521_1.webp',
    wSkrocie: [
      'Zebra ZQ521 to wzmocniona drukarka mobilna, która drukuje etykiety o szerokości do 104 mm — mieści pełną etykietę kurierską 100 × 150 mm.',
      'Waży 790 gramów z baterią, czyli o 320 gramów mniej niż ZQ630 Plus drukująca tej samej szerokości.',
      'Drukuje ciepłem na papierze termoczułym, w standardowej jakości 203 dpi, z szybkością do 127 mm na sekundę.',
      'Przechodzi wojskowe testy wytrzymałości: upadek z 2 metrów na beton i 1300 obrotowych upadków z metra.',
      'Przyjmuje rolki o szerokości od 50,8 do 113 mm, o średnicy do 57 mm — to około stu etykiet kurierskich na jednej rolce.',
      'Jest odporna na kurz i bryzgi wody; twarda osłona podnosi ochronę do poziomu strugi wody i upadku z 3 metrów.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
    ],
    opis: [
      <>
        Zebra ZQ521 to jedna z dwóch drukarek w naszej ofercie, które wydrukują pełną
        etykietę kurierską bezpośrednio w aucie albo na rampie. Przechodzi wojskowe testy
        wytrzymałości — upadek z 2 metrów na beton i 1300 obrotowych upadków z metra —
        czyli parametry pisane pod pracę w dostawie, gdzie drukarka obija się o burtę,
        klamkę i asfalt, zamiast stać na blacie.
      </>,
      <>
        Drukuje etykiety o szerokości do 104 mm na rolkach od 50,8 do 113 mm, w jakości 203 dpi
        i z szybkością do 127 mm na sekundę. Najważniejsza liczba to jednak waga:
        790 gramów wobec 1,11 kg{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq630-plus"
          className="font-medium text-gray-900 underline"
        >
          ZQ630 Plus
        </Link>{' '}
        drukującej tej samej szerokości. Przy pracy na ramieniu przez całą zmianę te
        320 gramów rozstrzyga wybór; ZQ630 Plus odzyskuje przewagę tam, gdzie liczy się
        dłuższa praca na jednym ładowaniu i większa rolka.
      </>,
      <>
        Do wyboru są dwa sposoby łączenia: sam Bluetooth albo sieć bezprzewodowa działająca
        równocześnie z Bluetoothem — drukarka trzyma wtedy połączenie z terminalem kuriera
        i z firmową siecią naraz. Wersje przystosowane do etykiet bez podkładu pozwalają
        zmieścić na rolce kilkadziesiąt sztuk więcej i nie zostawiają w aucie odpadu po
        każdej etykiecie. Drukarka rozumie języki CPCL, ZPL i ZBI, więc wchodzi w miejsce
        starszej ZQ520 bez zmian w oprogramowaniu.
      </>,
    ],
    osie: [
      {
        tytul: 'Sposób łączenia',
        pozycje: [
          { termin: 'Bluetooth', opis: 'z jednym telefonem albo terminalem w zasięgu kilku metrów' },
          {
            termin: 'Wi-Fi 5',
            opis: 'sieć bezprzewodowa i Bluetooth naraz — druk wprost z firmowego systemu',
          },
        ],
      },
      {
        tytul: 'Rodzaj etykiet',
        pozycje: [
          { termin: 'Z podkładem', opis: 'zwykłe etykiety naklejone na papierowej wstędze' },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć w aucie',
          },
        ],
      },
      {
        tytul: 'Bateria',
        pozycje: [
          { termin: 'W zestawie', opis: 'drukarka gotowa do pracy zaraz po rozpakowaniu' },
          {
            termin: 'Bez akumulatora',
            opis: 'sam korpus — dla firm, które mają już baterie i ładowarki z tej serii',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ521',
    faq: [
      {
        q: 'Czy ZQ521 wydrukuje etykietę kurierską 100 × 150 mm?',
        a: 'Tak. Drukuje etykiety o szerokości do 104 mm i przyjmuje rolki od 50,8 do 113 mm, więc etykieta wychodzi w całości, bez zmniejszania i obcinania. To jedna z dwóch drukarek mobilnych w naszej ofercie, które to potrafią — druga to ZQ630 Plus.',
        href: '/sklep/drukarki-etykiet/zebra-zq630-plus',
        link: 'Zobacz Zebra ZQ630 Plus',
      },
      {
        q: 'Czym ZQ521 różni się od ZQ630 Plus?',
        a: 'Wagą i baterią. Oba modele drukują etykiety o szerokości do 104 mm w tej samej jakości, ale ZQ521 waży 790 gramów, drukuje szybciej i przechodzi wojskowe testy wytrzymałości. ZQ630 Plus waży 1,11 kg, za to ma baterię 6600 mAh zamiast 3250 mAh — starcza na dwie zmiany zamiast jednej.',
        href: '/sklep/drukarki-etykiet/zebra-zq630-plus',
        link: 'Zobacz Zebra ZQ630 Plus',
      },
      {
        q: 'Ile etykiet kurierskich zmieści się na jednej rolce?',
        a: 'Komora przyjmuje rolkę o średnicy do 57 mm na tulejce 19 mm, co przy etykiecie 100 × 150 mm daje około stu sztuk. Kurier obsługujący więcej przesyłek na trasie powinien mieć zapasową rolkę albo wybrać wersję na etykiety bez podkładu, w której na tej samej średnicy mieści się ich więcej.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Dlaczego niektóre wersje ZQ521 są tańsze?',
        a: 'Bo są sprzedawane bez baterii. Numer ZQ52-BUE001E-00 to sam korpus, przewidziany dla firm, które mają już ogniwa i ładowarki z poprzednich drukarek tej serii. Przy pierwszym zakupie trzeba wybrać wersję z baterią albo dokupić ogniwo osobno.',
        href: '/sklep/akumulatory/drukarki-mobilne',
        link: 'Baterie do drukarek mobilnych',
      },
      {
        q: 'Czy ZQ521 nadaje się do pracy w aucie zimą?',
        a: 'Tak. Pracuje od −20 do 55°C, jest odporna na kurz i bryzgi wody, a wbudowany tryb pracy w niskich temperaturach zwalnia druk na mrozie, żeby wydruk nie blakł. Po wjeździe z mrozu do ciepłego magazynu trzeba dać jej dojść do temperatury otoczenia przed ładowaniem — inaczej na częściach skrapla się woda.',
        href: '/blog/drukarka-zebra-nie-drukuje-zimno-head-cold',
        link: 'Druk na mrozie — co robić',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ521'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 127 mm/s'],
      ['Szerokość nośnika', '50,8–113 mm'],
      ['Maks. średnica rolki', '57 mm'],
      ['Gilza', '19 mm; opcjonalnie 12,5 mm'],
      ['Pamięć', '512 MB Flash, 256 MB RAM'],
      ['Akumulator', 'PowerPrecision+ 3250 mAh, 7,4 V; opcjonalnie 6500 mAh'],
      ['Łączność', 'Bluetooth 4.1 EDR + LE albo 802.11ac z Bluetooth 5.2; USB OTG, NFC'],
      ['Odporność', 'IP54, MIL-STD 810G, upadki z 2 m na beton'],
      ['Temperatura pracy', 'od −20 do 55°C'],
      ['Wymiary (D×S×W)', '158 × 155 × 67 mm'],
      ['Waga z akumulatorem', '0,79 kg'],
      ['Języki', 'CPCL, ZPL, ZBI 2.x, XML'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq310-plus': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ31-A0E04TE-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq310plus_1.webp',
    wSkrocie: [
      'Zebra ZQ310 Plus to najlżejsza drukarka mobilna w ofercie producenta — waży 370 gramów z baterią i drukuje etykiety o szerokości do 48 mm.',
      'Drukuje ciepłem na papierze termoczułym, w standardowej jakości 203 dpi, z szybkością do 101,6 mm na sekundę.',
      'Powstała do paragonów: podstawowa wersja odmierza wydruk po czarnym znaczniku, a etykiety samoprzylepne drukuje dopiero wersja z czujnikiem odstępu.',
      'Jest odporna na kurz i bryzgi wody, znosi upadek z 1,5 metra i pracuje od −15 do 50°C.',
      'Przyjmuje rolki o szerokości 58 mm (albo 50,8 mm z przekładkami), o średnicy do 40 mm — czyli mniejsze niż drukarki z wyższych serii.',
      'Łączy się przez Bluetooth i ładuje przewodem USB-C; sieci bezprzewodowej ten model nie obsługuje.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
    ],
    opis: [
      <>
        Zebra ZQ310 Plus to najtańsze i najlżejsze wejście w druk mobilny u tego
        producenta. Waży 370 gramów, mieści się w dłoni i zwykle trafia do handlu: paragon
        przy stoisku, pokwitowanie u klienta, wydruk przy rozwożeniu towaru. Wybiera się
        ją tam, gdzie liczy się cena urządzenia i to, żeby nie ciążyło przy pasku przez
        osiem godzin.
      </>,
      <>
        Drukuje etykiety o szerokości do 48 mm na rolkach o szerokości 58 mm, z szybkością do
        101,6 mm na sekundę; etykiety bez podkładu wychodzą wolniej. Podstawowa wersja
        odmierza wydruk po czarnym znaczniku nadrukowanym na rolce i jest przewidziana do
        paragonów — do etykiet samoprzylepnych potrzebna jest wersja z czujnikiem odstępu
        między etykietami. Rolka mieści się do 40 mm średnicy, więc papier wymienia się
        częściej niż w większych drukarkach mobilnych.
      </>,
      <>
        Drukarka łączy się przez Bluetooth i ładuje przewodem USB-C, tym samym co telefon.
        Sieci bezprzewodowej w tym modelu nie ma — jeśli wydruki mają iść wprost
        z firmowego systemu przez sieć, właściwym wyborem jest{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq320-plus"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZQ320 Plus
        </Link>
        . Obudowa znosi kurz, bryzgi wody, upadek z 1,5 metra i temperatury od −15 do
        50°C, a stan pokazują kontrolki, nie ekran. Drukarka rozumie języki CPCL i ZPL,
        więc przyjmie wzory etykiet przygotowane dla drukarek biurkowych.
      </>,
    ],
    osie: [
      {
        tytul: 'Rodzaj wydruków',
        pozycje: [
          {
            termin: 'Paragony',
            opis: 'odmierza wydruk po czarnym znaczniku — rolka ciągła i paragony',
          },
          {
            termin: 'Etykiety i paragony',
            opis: 'dodatkowy czujnik odstępu, więc drukuje też etykiety samoprzylepne',
          },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, nie zostaje śmieć',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ310 Plus',
    faq: [
      {
        q: 'Czy ZQ310 Plus wydrukuje etykiety samoprzylepne?',
        a: 'Tylko wersja z czujnikiem odstępu, czyli numer ZQ31-A0E03RE-00. Podstawowa wersja ZQ31-A0E04TE-00 odmierza wydruk po czarnym znaczniku i jest przewidziana do paragonów — na etykietach z odstępami gubi miejsce cięcia. To najczęstsza pomyłka przy zamawianiu tego modelu.',
        href: '/blog/falszywy-blad-media-out-drukarka-zebra-mobilna',
        link: 'Błąd „brak nośnika" mimo założonej rolki',
      },
      {
        q: 'Czy ZQ310 Plus ma Wi-Fi?',
        a: 'Nie. Łączy się wyłącznie przez Bluetooth i przewód USB-C. Sieć bezprzewodowa jest dopiero w ZQ320 Plus, w wersjach z literą W w numerze katalogowym. Do pracy z jednym telefonem albo terminalem Bluetooth wystarcza; do druku z firmowego systemu przez sieć — nie.',
        href: '/sklep/drukarki-etykiet/zebra-zq320-plus',
        link: 'Zobacz Zebra ZQ320 Plus',
      },
      {
        q: 'Jakie rolki pasują do ZQ310 Plus?',
        a: 'Termoczułe rolki o szerokości 58 mm (albo 50,8 mm po założeniu przekładek), o średnicy do 40 mm, nawinięte na tulejkę od 15,9 do 22,2 mm. To mniejsza rolka niż w drukarkach z serii ZQ500 i ZQ600 Plus, więc papier wymienia się częściej. Taśmy barwiącej nie trzeba kupować.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Czym ZQ310 Plus różni się od ZQ610 Plus?',
        a: 'Ceną, wagą i przeznaczeniem. Oba drukują etykiety o szerokości do 48 mm, ale ZQ310 Plus waży 370 gramów i jest drukarką do paragonów z samym Bluetoothem, a ZQ610 Plus waży 600 gramów, ma mocniejszą baterię, ekran i wersje z siecią bezprzewodową. ZQ310 Plus to wybór do handlu, ZQ610 Plus do magazynu.',
        href: '/sklep/drukarki-etykiet/zebra-zq610-plus',
        link: 'Zobacz Zebra ZQ610 Plus',
      },
      {
        q: 'Na jak długo starcza bateria w ZQ310 Plus?',
        a: 'Bateria 2280 mAh przy druku paragonów wystarcza na zmianę. Ładowanie idzie przewodem USB-C, więc w aucie wystarczy zwykła ładowarka od telefonu. Z warsztatu: bateria zużywa się tu najszybciej ze wszystkich części, a zapasową warto kupić razem z drukarką.',
        href: '/blog/problemy-bateria-drukarka-zebra-mobilna',
        link: 'Problemy z baterią w drukarce mobilnej',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ310 Plus'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '48 mm'],
      ['Prędkość druku', 'do 101,6 mm/s; linerless 50,8 mm/s'],
      ['Szerokość nośnika', '58 mm; 50,8 mm z przekładkami'],
      ['Maks. średnica rolki', '40 mm'],
      ['Gilza', '15,9–22,2 mm'],
      ['Pamięć', '256 MB Flash, 128 MB RAM'],
      ['Akumulator', 'PowerPrecision+ 2280 mAh, 7,2 V'],
      ['Łączność', 'Bluetooth i USB-C; NFC do parowania'],
      ['Panel', 'Diody sygnalizacyjne'],
      ['Odporność', 'IP54, upadki z 1,5 m, 500 upadków obrotowych z 1 m'],
      ['Temperatura pracy', 'od −15 do 50°C'],
      ['Wymiary (D×S×W)', '130 × 93,5 × 49,5 mm'],
      ['Waga z akumulatorem', '0,37 kg'],
      ['Języki', 'CPCL, ZPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq320-plus': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZQ32-A0E04TE-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq320plus_1.webp',
    wSkrocie: [
      'Zebra ZQ320 Plus drukuje etykiety o szerokości do 72 mm, ważąc 430 gramów z baterią — to najlżejsza drukarka mobilna Zebry z siecią bezprzewodową.',
      'Drukuje ciepłem na papierze termoczułym, w standardowej jakości 203 dpi, z szybkością do 101,6 mm na sekundę.',
      'Wersje z literą W w numerze katalogowym łączą się z siecią bezprzewodową i Bluetoothem naraz; wersje z literą E mają sam Bluetooth.',
      'Jest odporna na kurz i bryzgi wody, znosi upadek z 1,5 metra i pracuje od −15 do 50°C.',
      'Przyjmuje rolki o szerokości 80 mm (albo 76,2 mm z przekładkami), o średnicy do 40 mm — czyli mniejsze niż drukarki z wyższych serii.',
      'Podstawowa wersja odmierza wydruk po czarnym znaczniku i drukuje paragony; etykiety samoprzylepne wymagają wersji z czujnikiem odstępu.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
    ],
    opis: [
      <>
        Zebra ZQ320 Plus to szersza siostra ZQ310 Plus w tej samej lekkiej obudowie. Przy
        430 gramach drukuje etykiety o szerokości do 72 mm — tyle, co ZQ620 Plus ważąca
        730 gramów. Trafia do dostaw, serwisu w terenie i handlu obwoźnego: wszędzie tam,
        gdzie potrzebny jest szerszy paragon albo etykieta, a drukarka wisi na pasku przez
        całą zmianę.
      </>,
      <>
        Drukuje z szybkością do 101,6 mm na sekundę, a etykiety bez podkładu nieco wolniej.
        Rolka może mieć 80 mm szerokości, ale tylko 40 mm średnicy — i to jest najsłabszy
        punkt tej serii: papier kończy się szybciej i przy większej liczbie wydruków
        wymienia się go częściej niż w{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq620-plus"
          className="font-medium text-gray-900 underline"
        >
          ZQ620 Plus
        </Link>
        , która mieści rolkę o średnicy do 66,8 mm.
      </>,
      <>
        Wersje z literą W w numerze katalogowym łączą się z siecią bezprzewodową
        i Bluetoothem równocześnie, wersje z literą E mają sam Bluetooth. To najlżejsza
        drukarka mobilna Zebry, którą da się wpiąć do firmowej sieci. Obudowa znosi kurz,
        bryzgi wody, upadek z 1,5 metra i temperatury od −15 do 50°C, ładowanie idzie
        przewodem USB-C, a stan pokazują kontrolki, nie ekran. Drukarka rozumie języki
        CPCL i ZPL, więc przyjmie wzory etykiet przygotowane dla drukarek biurkowych.
      </>,
    ],
    osie: [
      {
        tytul: 'Sposób łączenia',
        pozycje: [
          { termin: 'Bluetooth', opis: 'z jednym telefonem albo terminalem w zasięgu kilku metrów' },
          {
            termin: 'Wi-Fi 5',
            opis: 'sieć bezprzewodowa i Bluetooth naraz — druk wprost z firmowego systemu',
          },
        ],
      },
      {
        tytul: 'Rodzaj wydruków',
        pozycje: [
          {
            termin: 'Paragony',
            opis: 'odmierza wydruk po czarnym znaczniku — rolka ciągła i paragony',
          },
          {
            termin: 'Etykiety i paragony',
            opis: 'dodatkowy czujnik odstępu, więc drukuje też etykiety samoprzylepne',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ320 Plus',
    faq: [
      {
        q: 'Czy ZQ320 Plus wydrukuje etykiety samoprzylepne?',
        a: 'Tylko wersja z czujnikiem odstępu, czyli numer ZQ32-A0W03RE-00. Wersje z oznaczeniem 04TE odmierzają wydruk po czarnym znaczniku i są przewidziane do paragonów — na etykietach z odstępami gubią miejsce cięcia. Przy zamawianiu to najważniejsza rzecz do sprawdzenia.',
        href: '/blog/falszywy-blad-media-out-drukarka-zebra-mobilna',
        link: 'Błąd „brak nośnika" mimo założonej rolki',
      },
      {
        q: 'Czym ZQ320 Plus różni się od ZQ620 Plus?',
        a: 'Wagą i wielkością rolki. Oba modele drukują etykiety o szerokości do 72 mm w tej samej jakości, ale ZQ320 Plus waży 430 gramów wobec 730 gramów ZQ620 Plus. W drugą stronę: ZQ620 Plus mieści rolkę o średnicy 66,8 mm zamiast 40 mm, ma mocniejszą baterię, ekran i wersje z nowszą siecią Wi-Fi 6.',
        href: '/sklep/drukarki-etykiet/zebra-zq620-plus',
        link: 'Zobacz Zebra ZQ620 Plus',
      },
      {
        q: 'Czy ZQ320 Plus wydrukuje etykietę kurierską?',
        a: 'Nie. Drukuje etykiety o szerokości do 72 mm, a etykieta kurierska ma 100 mm. Do nadawania przesyłek w terenie służą ZQ521 i ZQ630 Plus. ZQ320 Plus drukuje paragony, pokwitowania dostawy, raporty serwisowe i etykiety magazynowe.',
        href: '/sklep/drukarki-etykiet/zebra-zq521',
        link: 'Zobacz Zebra ZQ521',
      },
      {
        q: 'Na jak długo starcza bateria w ZQ320 Plus?',
        a: 'Bateria 2280 mAh przy druku paragonów wystarcza na zmianę. Wersje z siecią bezprzewodową zużywają prąd szybciej niż te z samym Bluetoothem. Ładowanie idzie przewodem USB-C, więc w aucie wystarczy zwykła ładowarka, bez osobnej stacji.',
        href: '/blog/problemy-bateria-drukarka-zebra-mobilna',
        link: 'Problemy z baterią w drukarce mobilnej',
      },
      {
        q: 'Jakie rolki pasują do ZQ320 Plus?',
        a: 'Termoczułe rolki o szerokości 80 mm (albo 76,2 mm po założeniu przekładek), o średnicy do 40 mm, nawinięte na tulejkę od 15,9 do 22,2 mm. Wersja podstawowa wymaga rolki ciągłej albo materiału z czarnym znacznikiem. Taśmy barwiącej nie trzeba kupować.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ320 Plus'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '72 mm'],
      ['Prędkość druku', 'do 101,6 mm/s; linerless 76,2 mm/s'],
      ['Szerokość nośnika', '80 mm; 76,2 mm z przekładkami'],
      ['Maks. średnica rolki', '40 mm'],
      ['Gilza', '15,9–22,2 mm'],
      ['Pamięć', '256 MB Flash, 128 MB RAM'],
      ['Akumulator', 'PowerPrecision+ 2280 mAh, 7,2 V'],
      ['Łączność', 'Bluetooth i USB-C; opcjonalnie 802.11ac z Bluetooth 5.2, NFC'],
      ['Panel', 'Diody sygnalizacyjne'],
      ['Odporność', 'IP54, upadki z 1,5 m, 500 upadków obrotowych z 1 m'],
      ['Temperatura pracy', 'od −15 do 50°C'],
      ['Wymiary (D×S×W)', '130 × 117,7 × 49,5 mm'],
      ['Waga z akumulatorem', '0,43 kg'],
      ['Języki', 'CPCL, ZPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zq210': {
    rekomendowanyPn: 'ZQ21-A0E01KE-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq210_1.webp',
    wSkrocie: [
      'Zebra ZQ210 to najmniejsza drukarka mobilna Zebry — waży 265 gramów z baterią i mieści się w dłoni.',
      'Drukuje ciepłem na papierze termoczułym wydruk o szerokości 48 mm, w standardowej jakości 203 dpi, z szybkością do 60 mm na sekundę.',
      'Przyjmuje rolki o szerokości 58 mm, a po założeniu przekładek także 50,8, 40 i 30 mm; rolka może mieć do 40 mm średnicy.',
      'Nie rozumie języka ZPL, w którym wzory etykiet zapisują drukarki biurkowe i przemysłowe — zna tylko CPCL i ESC/POS.',
      'Bateria 1500 mAh starcza na co najmniej 500 wydruków po 216 mm, a drukarka ładuje się przewodem USB-C.',
      'Chroni przed kurzem i kroplami padającymi z góry; do pracy w deszczu producent przewiduje futerał.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
    ],
    opis: [
      <>
        Zebra ZQ210 to najmniejsza drukarka mobilna, jaką Zebra ma w ofercie: 265 gramów
        i obudowa mieszcząca się w dłoni. Powstała do paragonów, pokwitowań i metek
        w handlu, gastronomii oraz na imprezach plenerowych — tam, gdzie drukarka wisi na
        pasku obok telefonu i ma po prostu wydrukować dowód transakcji. Ładuje się
        przewodem USB-C, więc obok kasy nie stoi kolejna stacja ładująca.
      </>,
      <>
        Najważniejsze ograniczenie nie dotyczy wymiarów, tylko języka. Program wysyła do
        drukarki gotowy wzór etykiety zapisany w języku sterującym; ZQ210 rozumie CPCL
        i ESC/POS, ale nie ZPL — a w ZPL zapisane są wzory z{' '}
        <Link
          href="/sklep/drukarki-etykiet/biurkowe"
          className="font-medium text-gray-900 underline"
        >
          drukarek biurkowych serii ZD
        </Link>{' '}
        i z drukarek przemysłowych. Jeśli firmowy system wysyła ZPL, ta drukarka go nie
        wydrukuje; wtedy właściwym wyborem jest ZQ310 Plus albo model z serii ZQ600 Plus.
      </>,
      <>
        Drukarka rozpoznaje odstęp między etykietami, czarny znacznik i koniec papieru,
        więc obsłuży zarówno rolkę ciągłą, jak i etykiety. Wersja przystosowana do etykiet
        bez podkładu odrywa gotową etykietę bez zostawiania śmiecia. Mały ekran pokazuje
        stan połączenia, materiału i przyciemnienia druku. Obudowa chroni przed kurzem
        i kroplami padającymi z góry — to najsłabsza ochrona w całej rodzinie, przewidziana
        do pracy pod dachem; na zewnątrz producent przewiduje futerał.
      </>,
    ],
    osie: [
      {
        tytul: 'Rodzaj etykiet',
        pozycje: [
          {
            termin: 'Z podkładem',
            opis: 'paragony i zwykłe etykiety naklejone na papierowej wstędze',
          },
          {
            termin: 'Linerless',
            opis: 'etykiety bez podkładu — odrywa się gotową, przy kasie nie zostaje śmieć',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ210',
    faq: [
      {
        q: 'Czy ZQ210 wydrukuje etykiety z mojego systemu?',
        a: 'Tylko wtedy, gdy system wysyła wydruk w języku CPCL albo ESC/POS. Wzory zapisane w ZPL — czyli wszystko, co działa na drukarkach biurkowych ZD i przemysłowych ZT — trzeba by przygotować od nowa. Jeśli system wysyła ZPL, właściwym wyborem jest ZQ310 Plus albo model z serii ZQ600 Plus.',
        href: '/sklep/drukarki-etykiet/zebra-zq310-plus',
        link: 'Zobacz Zebra ZQ310 Plus',
      },
      {
        q: 'Jakie rolki pasują do ZQ210?',
        a: 'Termoczułe rolki o szerokości 58 mm, a po założeniu przekładek także 50,8, 40 i 30 mm. Średnica rolki do 40 mm, tulejka 12,7 mm. To najmniejsza rolka w całej rodzinie, więc papier wymienia się częściej niż w większych drukarkach mobilnych. Taśmy barwiącej nie trzeba kupować.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Czy ZQ210 wytrzyma pracę na zewnątrz?',
        a: 'Warunkowo. Chroni przed kurzem i kroplami padającymi z góry, ale nie przed deszczem ani zalaniem; futerał podnosi ochronę do poziomu bryzgów wody. Pracuje od −10 do 50°C. Do stałej pracy w terenie właściwsza jest seria ZQ500, która przechodzi wojskowe testy wytrzymałości.',
        href: '/sklep/drukarki-etykiet/zebra-zq511',
        link: 'Zobacz Zebra ZQ511',
      },
      {
        q: 'Na ile wydruków starcza bateria w ZQ210?',
        a: 'Producent podaje co najmniej 500 wydruków o długości 216 mm na jednym ładowaniu. Bateria ma 1500 mAh i ładuje się przewodem USB-C, więc wystarczy ta sama ładowarka co do telefonu.',
        href: '/blog/problemy-bateria-drukarka-zebra-mobilna',
        link: 'Problemy z baterią w drukarce mobilnej',
      },
      {
        q: 'Czym ZQ210 różni się od ZQ310 Plus?',
        a: 'Wagą, językiem i szybkością. ZQ210 waży 265 gramów i drukuje do 60 mm na sekundę, tylko w CPCL i ESC/POS. ZQ310 Plus waży 370 gramów, drukuje do 101,6 mm na sekundę, rozumie także ZPL, ma większą pamięć i lepszą ochronę obudowy. ZQ210 to wybór do kasy i paragonów, ZQ310 Plus do pracy z firmowym systemem.',
        href: '/sklep/drukarki-etykiet/zebra-zq310-plus',
        link: 'Zobacz Zebra ZQ310 Plus',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ210'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '48 mm'],
      ['Prędkość druku', 'do 60 mm/s; linerless 50 mm/s'],
      ['Szerokość nośnika', '58 mm; 50,8, 40 i 30 mm z przekładkami'],
      ['Maks. średnica rolki', '40 mm'],
      ['Gilza', '12,7 mm'],
      ['Pamięć', '16 MB Flash, 16 MB SDRAM'],
      ['Akumulator', '1500 mAh, 7,4 V; ładowanie przez USB-C'],
      ['Łączność', 'Bluetooth 2.1 EDR i 4.1 LE, USB-C, NFC; certyfikat MFi'],
      ['Panel', 'Wyświetlacz OLED i trzy przyciski'],
      ['Odporność', 'IP43; IP54 z futerałem'],
      ['Temperatura pracy', 'od −10 do 50°C'],
      ['Wymiary (D×S×W)', '118 × 85,5 × 44,5 mm'],
      ['Waga z akumulatorem', '0,265 kg'],
      ['Języki', 'CPCL i ESC/POS — bez ZPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '12 miesięcy'],
    ],
  },
  'zebra-zq220-plus': {
    rekomendowanyPn: 'ZQ22-B16B1KE-00',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zq220plus_1.webp',
    wSkrocie: [
      'Zebra ZQ220 Plus to najtańsza drukarka mobilna, która drukuje etykiety o szerokości do 72 mm — waży 390 gramów z baterią.',
      'Drukuje ciepłem na papierze termoczułym, w standardowej jakości 203 dpi, z szybkością do 50 mm na sekundę, czyli wolniej niż pozostałe modele w ofercie.',
      'Przyjmuje rolki o szerokości 80 mm, a po założeniu przekładek także 76,2, 58 i 50,8 mm; rolka może mieć do 50 mm średnicy.',
      'Nie rozumie języka ZPL, w którym wzory etykiet zapisują drukarki biurkowe i przemysłowe — zna tylko CPCL i ESC/POS.',
      'Jest odporna na kurz i bryzgi wody bez żadnego futerału i znosi upadek z 1,5 metra na beton.',
      'Bateria 2500 mAh ładuje się w niecałe cztery godziny przewodem USB-C; sieci bezprzewodowej ten model nie obsługuje.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-mobilnej-zebra-zq610-zq620-zq630',
      'problemy-bateria-drukarka-zebra-mobilna',
      'falszywy-blad-media-out-drukarka-zebra-mobilna',
      'biale-linie-etykiety-drukarka-mobilna-zebra',
      'drukarka-zebra-nie-drukuje-zimno-head-cold',
      'drukarka-zebra-wifi-rozlacza-sie-offline',
    ],
    opis: [
      <>
        Zebra ZQ220 Plus to najtańsze wejście w druk paragonów o szerokości 72 mm. Przy
        390 gramach drukuje tyle samo, co dwukrotnie droższe modele, tylko wolniej i bez
        sieci bezprzewodowej. Kupuje się ją do paragonów i pokwitowań w dostawie,
        w handlu obwoźnym i przy stoisku — tam, gdzie liczy się koszt urządzenia, a nie
        liczba wydruków na godzinę.
      </>,
      <>
        Rolka może mieć 80 mm szerokości, a przekładki zwężają ją do 76,2, 58 albo
        50,8 mm, więc jedna drukarka obsłuży kilka formatów paragonu. Rolka mieści się do
        50 mm średnicy. Obudowa jest odporna na kurz i bryzgi wody bez dokupowania
        futerału i znosi upadek z 1,5 metra na beton — jak na tę półkę cenową to więcej,
        niż daje konkurencja.
      </>,
      <>
        Ograniczeń są dwa i oba trzeba znać przed zakupem. Pierwsze to język: drukarka
        rozumie CPCL i ESC/POS, ale nie ZPL, więc wzory etykiet z drukarek biurkowych
        i przemysłowych na niej nie zadziałają. Drugie to łączność: jest tylko Bluetooth
        i przewód USB-C, czyli drukarka pracuje z telefonem albo terminalem, a nie
        z firmową siecią. Wersję o tej samej szerokości wydruku, ale z siecią
        bezprzewodową i obsługą ZPL, ma{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zq320-plus"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZQ320 Plus
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Wersja',
        pozycje: [
          {
            termin: 'ZQ22-B16B1KE-00',
            opis: 'jedyna wersja w dystrybucji: Bluetooth, mały ekran, rolka do 80 mm szerokości',
          },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZQ220 Plus',
    faq: [
      {
        q: 'Czy ZQ220 Plus wydrukuje etykiety z mojego systemu?',
        a: 'Tylko wtedy, gdy system wysyła wydruk w języku CPCL albo ESC/POS. Wzory zapisane w ZPL, czyli w standardzie drukarek ZD i ZT, wymagają przygotowania od nowa. Modelem o tej samej szerokości wydruku, który rozumie ZPL, jest ZQ320 Plus albo ZQ620 Plus.',
        href: '/sklep/drukarki-etykiet/zebra-zq320-plus',
        link: 'Zobacz Zebra ZQ320 Plus',
      },
      {
        q: 'Czy ZQ220 Plus ma Wi-Fi?',
        a: 'Nie. Łączy się przez Bluetooth i przewód USB-C. Do druku z telefonu albo terminala to wystarcza, do druku z firmowego systemu przez sieć — nie. Sieć bezprzewodową ma ZQ320 Plus w wersjach z literą W w numerze katalogowym.',
        href: '/sklep/drukarki-etykiet/zebra-zq320-plus',
        link: 'Zobacz Zebra ZQ320 Plus',
      },
      {
        q: 'Jakie rolki pasują do ZQ220 Plus?',
        a: 'Termoczułe rolki o szerokości 80 mm, a po założeniu przekładek także 76,2, 58 i 50,8 mm. Średnica rolki do 50 mm, tulejka 12,7 mm. Drukarka obsłuży rolkę ciągłą, materiał z czarnym znacznikiem i etykiety z odstępami. Etykiet bez podkładu ten model nie drukuje.',
        href: '/sklep/drukarki-etykiet/mobilne',
        link: 'Porównaj mobilne drukarki Zebra',
      },
      {
        q: 'Czym ZQ220 Plus różni się od ZQ320 Plus?',
        a: 'Szybkością, łącznością i pamięcią. ZQ220 Plus drukuje do 50 mm na sekundę i ma sam Bluetooth. ZQ320 Plus drukuje dwa razy szybciej, rozumie ZPL, ma większą pamięć i wersje z siecią bezprzewodową. Oba mają tę samą szerokość wydruku i tę samą odporność; ZQ220 Plus jest wyraźnie tańsza i o 40 gramów lżejsza.',
        href: '/sklep/drukarki-etykiet/zebra-zq320-plus',
        link: 'Zobacz Zebra ZQ320 Plus',
      },
      {
        q: 'Ile trwa ładowanie baterii w ZQ220 Plus?',
        a: 'Poniżej czterech godzin w temperaturze pokojowej; bateria ma 2500 mAh. Ładowanie idzie przewodem USB-C, więc w aucie wystarczy zwykła ładowarka. Producent podaje co najmniej 500 wydruków o długości 216 mm na jednym ładowaniu.',
        href: '/blog/problemy-bateria-drukarka-zebra-mobilna',
        link: 'Problemy z baterią w drukarce mobilnej',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZQ220 Plus'],
      ['Technologia druku', 'Termiczna bezpośrednia — bez taśmy'],
      ['Rozdzielczość', '203 DPI'],
      ['Szerokość druku', '72 mm'],
      ['Prędkość druku', 'do 50 mm/s'],
      ['Szerokość nośnika', '80 mm; 76,2, 58 i 50,8 mm z przekładkami'],
      ['Maks. średnica rolki', '50 mm'],
      ['Gilza', '12,7 mm'],
      ['Pamięć', '16 MB Flash, 8 MB SDRAM'],
      ['Akumulator', '2500 mAh, 7,4 V; ładowanie poniżej 4 h przez USB-C'],
      ['Łączność', 'Bluetooth 5.0 z Low Energy, USB-C, NFC'],
      ['Panel', 'Wyświetlacz OLED i trzy przyciski'],
      ['Odporność', 'IP54 bez futerału, upadki z 1,5 m na beton'],
      ['Temperatura pracy', 'od −5 do 50°C'],
      ['Wymiary (D×S×W)', '129,8 × 114,4 × 58,9 mm'],
      ['Waga z akumulatorem', '0,39 kg'],
      ['Języki', 'CPCL i podzbiór ESC/POS — bez ZPL'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '12 miesięcy'],
    ],
  },
  'zebra-zt111': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT11142-T0E000FZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt111_1.webp',
    wSkrocie: [
      'Zebra ZT111 to podstawowa drukarka półprzemysłowa. Ma metalową ramę i mechanizm bliższy konstrukcjom przemysłowym niż biurkowym.',
      'Drukuje na szerokość do 104 mm. W wersji 203 dpi osiąga prędkość do 254 mm/s, a w dokładniejszej 300 dpi — do 152 mm/s.',
      'Obsługuje rolki etykiet o średnicy do 203 mm, kilkukrotnie większe niż w drukarkach biurkowych. Dzięki temu materiał wymienia się rzadziej.',
      'Wersja termotransferowa mieści taśmę barwiącą o nawoju 450 metrów, czyli wielokrotnie dłuższą niż taśmy używane w drukarkach biurkowych.',
      'Nie ma wyświetlacza. Do obsługi służą trzy przyciski i kontrolki stanu, a ustawienia zmienia się z komputera lub przez przeglądarkę.',
      'Standardowo ma USB, Ethernet, RS-232 oraz Bluetooth do konfiguracji z telefonu. Producent nie oferuje modelu ZT111 z Wi-Fi.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-zebra-zt111-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'zebra-wymaga-hasla-dyrektywa-red-konfiguracja',
    ],
    opis: [
      <>
        Zebra ZT111 to podstawowy model półprzemysłowy dla firm, którym drukarka
        biurkowa już nie wystarcza. Metalowa rama i mechanizm oparty na konstrukcji
        przemysłowej są przygotowane na kilka tysięcy etykiet dziennie. W naszym
        serwisie widzimy, że przy takim obciążeniu drukarki biurkowe wymagają wymiany
        głowicy wyraźnie wcześniej, niż przewiduje producent.
      </>,
      <>
        Drukuje na szerokość do 104 mm i obsługuje etykiety od 19,4 do 114 mm. Wersja
        203 dpi osiąga prędkość do 254 mm na sekundę i wystarcza do etykiet wysyłkowych
        oraz magazynowych. Dokładniejsza wersja 300 dpi drukuje do 152 mm na sekundę
        i lepiej radzi sobie z drobnym tekstem oraz małymi kodami. Największą różnicę
        względem{' '}
        <Link
          href="/sklep/drukarki-etykiet/biurkowe"
          className="font-medium text-gray-900 underline"
        >
          drukarek biurkowych
        </Link>{' '}
        widać jednak w pojemności materiału. Rolka o średnicy do 203 mm i taśma o
        nawoju 450 metrów ograniczają liczbę przerw potrzebnych na ich wymianę.
      </>,
      <>
        ZT111 nie ma wyświetlacza. Do obsługi służą trzy przyciski i kontrolki stanu,
        a konfigurację przeprowadza się z komputera lub przez przeglądarkę. Standardowo
        dostępne są USB, Ethernet, RS-232 oraz Bluetooth do konfiguracji z telefonu.
        Producent nie oferuje wersji z Wi-Fi. Jeśli potrzebne jest połączenie
        bezprzewodowe, odpowiednim wyborem będzie{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt231"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZT231
        </Link>
        . ZT111 obsługuje języki ZPL i EPL używane przez starsze drukarki Zebry, dlatego
        może je zastąpić bez przygotowywania szablonów od nowa.
      </>,
    ],
    osie: [
      {
        tytul: 'Rodzaj druku',
        pozycje: [
          {
            termin: 'Termiczny',
            opis: 'obraz powstaje z ciepła głowicy, bez taśmy; wydruk stopniowo blaknie, najszybciej w słońcu i cieple',
          },
          {
            termin: 'Termotransferowy',
            opis: 'obraz przenosi taśma barwiąca; wydruk pozostaje czytelny latami, ale taśma to dodatkowy koszt',
          },
        ],
      },
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety wysyłkowe, magazynowe i typowe kody kreskowe' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe, kosztem prędkości druku' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT111',
    faq: [
      {
        q: 'Kiedy ZT111 jest lepsza od drukarki biurkowej?',
        a: 'Gdy dzienny wolumen przekracza około dwóch tysięcy etykiet albo gdy częste wymiany materiału zaczynają ograniczać pracę stanowiska. ZT111 mieści rolkę o średnicy do 203 mm i taśmę o nawoju 450 metrów, czyli kilkukrotnie więcej niż drukarka biurkowa. Metalowa rama i mechanizm oparty na konstrukcji przemysłowej są przewidziane na obciążenie, przy którym drukarka biurkowa zużywa głowicę przedwcześnie.',
        href: '/sklep/drukarki-etykiet/biurkowe',
        link: 'Zobacz drukarki biurkowe',
      },
      {
        q: 'Czym ZT111 różni się od ZT231?',
        a: 'Wyposażeniem, nie mechanizmem druku. ZT111 ma trzy przyciski i kontrolki stanu, obudowę z tworzywa na metalowej ramie oraz wyłącznie wersje podstawowe. ZT231 ma kolorowy wyświetlacz dotykowy, obudowę w całości metalową, wyższą prędkość druku i dostępne wersje z odklejakiem, gilotyną oraz siecią bezprzewodową. Szerokość wydruku i pojemność materiału są w obu modelach identyczne.',
        href: '/sklep/drukarki-etykiet/zebra-zt231',
        link: 'Zobacz Zebra ZT231',
      },
      {
        q: 'Termiczna czy termotransferowa?',
        a: 'Wersja termiczna drukuje ciepłem głowicy, bez taśmy — koszt wydruku jest niższy, ale obraz stopniowo blaknie: po kilku miesiącach, a w słońcu i cieple znacznie szybciej. Wersja termotransferowa przenosi obraz z taśmy barwiącej i pozostaje czytelna latami. Do etykiet wysyłkowych wystarcza wersja termiczna; do oznaczeń majątku, magazynu i produkcji stosuje się termotransferową.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
      {
        q: '203 czy 300 dpi?',
        a: 'Rozdzielczość 203 dpi wystarcza do etykiet wysyłkowych, magazynowych i typowych kodów kreskowych, a przy tym pozwala drukować szybciej. Rozdzielczość 300 dpi stosuje się do drobnego tekstu, małych kodów dwuwymiarowych i etykiet o dużym zagęszczeniu treści. Rozdzielczości nie można zmienić po zakupie — to inny model głowicy.',
        href: '/sklep/drukarki-etykiet/polprzemyslowe',
        link: 'Porównaj drukarki półprzemysłowe',
      },
      {
        q: 'Czy ZT111 ma Wi-Fi?',
        a: 'Nie. Standardowe złącza to USB, Ethernet i RS-232, uzupełnione o Bluetooth służący do konfiguracji z telefonu; wersji z siecią bezprzewodową producent dla tego modelu nie oferuje. Do pracy bezprzewodowej przeznaczona jest ZT231 w wersji z Wi-Fi.',
        href: '/sklep/drukarki-etykiet/zebra-zt231',
        link: 'Zobacz Zebra ZT231',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT111'],
      ['Klasa', 'Półprzemysłowa'],
      ['Technologia druku', 'Termiczna albo termotransferowa'],
      ['Rozdzielczość', '203 albo 300 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 254 mm/s (203 dpi); do 152 mm/s (300 dpi)'],
      ['Szerokość etykiet', '19,4–114 mm'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm; 152 mm na gilzie 25 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 51–110 mm, gilza 25,4 mm'],
      ['Pamięć', '256 MB Flash, 256 MB SDRAM'],
      ['Panel', 'Trzy przyciski i kontrolki'],
      ['Łączność', 'USB, USB Host, Ethernet, RS-232, Bluetooth LE'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Wymiary (D×S×W)', '432 × 241 × 279 mm'],
      ['Waga', '7,7 kg'],
      ['Języki', 'ZPL, ZPL II, EPL (wersje 203 dpi)'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zt231': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT23142-T0E000FZ',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt231_1.webp',
    wSkrocie: [
      'Zebra ZT231 to półprzemysłowa drukarka do etykiet z metalową obudową i kolorowym ekranem dotykowym 4,3 cala.',
      'Drukuje na szerokość do 104 mm. W wersji 203 dpi osiąga prędkość do 305 mm/s, a w dokładniejszej 300 dpi — do 203 mm/s.',
      'Obsługuje rolki etykiet o średnicy do 203 mm oraz taśmy barwiące o nawoju 450 metrów. To kilkukrotnie więcej materiału niż mieści drukarka biurkowa.',
      'Przy zamówieniu można wybrać odklejak, odklejak z nawijakiem podkładu lub gilotynę. Moduły montuje producent, dlatego nie można ich dołożyć po zakupie.',
      'Standardowo ma USB, Ethernet i RS-232. Wersje oznaczone literą C w numerze katalogowym są dodatkowo wyposażone w kartę sieci bezprzewodowej.',
      'Drukarka waży 9,1 kg. Przy druku z taśmą pracuje w temperaturze od 5 do 40°C, a przy druku termicznym — od 0°C.',
    ],
    zweryfikowano: '2026-08-31',
    poradniki: [
      'serwis-drukarki-zebra-zt231-zt231r-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'zebra-wymaga-hasla-dyrektywa-red-konfiguracja',
    ],
    opis: [
      <>
        Zebra ZT231 to półprzemysłowa drukarka z metalową ramą i obudową oraz mechanizmem
        opartym na konstrukcji przemysłowej. Mimo to mieści się na typowym stanowisku
        pakowania. Jest przeznaczona dla firm drukujących kilka tysięcy etykiet dziennie,
        dla których model biurkowy staje się ograniczeniem i zużywa się szybciej, niż
        zakładano przy zakupie.
      </>,
      <>
        Drukuje na szerokość do 104 mm i obsługuje etykiety od 19,4 do 114 mm. Wersja
        203 dpi osiąga prędkość do 305 mm na sekundę, a dokładniejsza 300 dpi — do
        203 mm na sekundę. Rolka może mieć do 203 mm średnicy, a taśma barwiąca —
        450 metrów nawoju. Przy dwóch tysiącach etykiet dziennie taki zapas pozwala
        wymieniać materiał raz w tygodniu zamiast robić to kilka razy dziennie, jak
        w drukarce biurkowej.
      </>,
      <>
        Kolorowy ekran dotykowy pokazuje stan urządzenia po polsku i pozwala zmieniać
        ustawienia bez komputera. To jedna z najważniejszych różnic w porównaniu z tańszą{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt111"
          className="font-medium text-gray-900 underline"
        >
          Zebrą ZT111
        </Link>
        , która ma wyłącznie przyciski. Sposób wydawania etykiet trzeba wybrać przy
        zamówieniu. Odklejak oddziela etykietę od podkładu, wersja z nawijakiem zwija
        zużyty podkład na szpulę, a gilotyna odcina wydruk. Wszystkie trzy moduły montuje
        producent i nie można ich dołożyć później. Drukarka obsługuje języki ZPL i EPL,
        dlatego przyjmuje wzory etykiet przygotowane dla starszych urządzeń Zebry.
      </>,
    ],
    osie: [
      {
        tytul: 'Rodzaj druku',
        pozycje: [
          {
            termin: 'Termiczny',
            opis: 'obraz powstaje z ciepła głowicy, bez taśmy; wydruk stopniowo blaknie, najszybciej w słońcu i cieple',
          },
          {
            termin: 'Termotransferowy',
            opis: 'obraz przenosi taśma barwiąca; wydruk pozostaje czytelny latami, ale taśma to dodatkowy koszt',
          },
        ],
      },
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety wysyłkowe, magazynowe i typowe kody kreskowe' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe, kosztem prędkości druku' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na wstędze i są odrywane ręcznie' },
          { termin: 'Odklejak', opis: 'oddziela etykietę od podkładu, co przyspiesza naklejanie' },
          {
            termin: 'Odklejak z nawijakiem',
            opis: 'dodatkowo zwija zużyty podkład na szpulę, eliminując odpad przy stanowisku',
          },
          { termin: 'Gilotyna', opis: 'odcina wydruk; stosowana do przywieszek i wydruków o zmiennej długości' },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'Ethernet', opis: 'złącze sieciowe, USB i RS-232 — wyposażenie standardowe' },
          { termin: 'Wi-Fi', opis: 'dodatkowa karta sieci bezprzewodowej, montowana przez producenta' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT231',
    faq: [
      {
        q: 'Kiedy ZT231 jest lepsza od drukarki biurkowej?',
        a: 'Gdy dzienny wolumen przekracza około dwóch tysięcy etykiet albo gdy częste wymiany materiału ograniczają pracę stanowiska. ZT231 mieści rolkę o średnicy do 203 mm i taśmę o nawoju 450 metrów, ma metalową obudowę i mechanizm oparty na konstrukcji przemysłowej. Z obserwacji naszego serwisu wynika, że przeciążone drukarki biurkowe są najczęstszą przyczyną przedwczesnej wymiany głowicy.',
        href: '/sklep/drukarki-etykiet/biurkowe',
        link: 'Zobacz drukarki biurkowe',
      },
      {
        q: 'Czym ZT231 różni się od ZT111?',
        a: 'Wyświetlaczem, obudową i zakresem wyposażenia. ZT231 ma kolorowy wyświetlacz dotykowy, obudowę w całości metalową, wyższą prędkość druku oraz wersje z odklejakiem, nawijakiem podkładu, gilotyną i siecią bezprzewodową. ZT111 ma trzy przyciski, obudowę z tworzywa na metalowej ramie i wyłącznie wersje podstawowe. Szerokość wydruku i pojemność materiału są identyczne.',
        href: '/sklep/drukarki-etykiet/zebra-zt111',
        link: 'Zobacz Zebra ZT111',
      },
      {
        q: 'Czy odklejak albo gilotynę można dołożyć później?',
        a: 'Nie. Odklejak, wersję z nawijakiem podkładu i gilotynę montuje producent, więc wybiera się je przy zamówieniu. Zmiana po zakupie oznacza wymianę całego urządzenia, a nie dokupienie modułu — dlatego przed złożeniem zamówienia trzeba rozstrzygnąć, czy etykiety mają wychodzić na wstędze, oddzielone od podkładu, czy odcięte.',
        href: '/sklep/drukarki-etykiet/polprzemyslowe',
        link: 'Porównaj drukarki półprzemysłowe',
      },
      {
        q: 'Termiczna czy termotransferowa?',
        a: 'Wersja termiczna drukuje ciepłem głowicy, bez taśmy — koszt wydruku jest niższy, ale obraz stopniowo blaknie: po kilku miesiącach, a w słońcu i cieple znacznie szybciej. Wersja termotransferowa przenosi obraz z taśmy barwiącej i pozostaje czytelna latami. Do etykiet wysyłkowych wystarcza wersja termiczna; do oznaczeń majątku, magazynu i produkcji stosuje się termotransferową.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
      {
        q: 'Jakie etykiety i taśmy pasują do ZT231?',
        a: 'Etykiety o szerokości od 19,4 do 114 mm, w rolce o średnicy do 203 mm nawiniętej na tulejkę 76 mm albo do 152 mm na tulejce 25 mm. Taśma barwiąca ma 450 metrów nawoju, szerokość od 51 do 110 mm i tulejkę 25,4 mm. Taśma musi być szersza od etykiety — w przeciwnym razie brzegi pozostają niezadrukowane, a głowica pracuje bez ochrony i szybciej się zużywa.',
        href: '/sklep/drukarki-etykiet/polprzemyslowe',
        link: 'Porównaj drukarki półprzemysłowe',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT231'],
      ['Klasa', 'Półprzemysłowa'],
      ['Technologia druku', 'Termiczna albo termotransferowa'],
      ['Rozdzielczość', '203 albo 300 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 305 mm/s (203 dpi); do 203 mm/s (300 dpi)'],
      ['Szerokość etykiet', '19,4–114 mm'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm; 152 mm na gilzie 25 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 51–110 mm, gilza 25,4 mm'],
      ['Pamięć', '256 MB Flash, 256 MB SDRAM'],
      ['Panel', 'Kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'USB, USB Host, Ethernet, RS-232, Bluetooth LE; opcjonalnie Wi-Fi'],
      ['Wyposażenie', 'Standard, odklejak, odklejak z nawijakiem albo gilotyna'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Wymiary (D×S×W)', '432 × 241 × 279 mm'],
      ['Waga', '9,1 kg; 10,9 kg z nawijakiem podkładu'],
      ['Języki', 'ZPL, ZPL II, EPL (wersje 203 dpi)'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },

  'zebra-zt411': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT41142-T0E0000Z',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt411_1.webp',
    wSkrocie: [
      'Zebra ZT411 to najmocniejsza drukarka klasy półprzemysłowej: metalowa rama, składana metalowa pokrywa komory materiałów i kolorowy ekran dotykowy 4,3 cala.',
      'Drukuje etykiety o szerokości do 104 mm z szybkością do 356 mm na sekundę — o jedną szóstą szybciej niż ZT231 i ponad dwukrotnie szybciej niż drukarka biurkowa.',
      'Jako jedyna w tej klasie występuje w rozdzielczości 600 dpi, obok standardowych 203 i 300 dpi; wersji 600 dpi nie łączy się z modułem RFID do powierzchni metalowych.',
      'Mieści rolkę etykiet o średnicy do 203 mm i taśmę barwiącą o nawoju 450 metrów, a materiał ładuje się z boku, bez wyjmowania drukarki ze stanowiska.',
      'Moduł RFID UHF i zestaw aplikatora montuje się u użytkownika, więc drukarkę można rozbudować po zakupie — inaczej niż odklejak, nawijak i gilotynę, które wybiera się przy zamówieniu.',
      'Waży 16,33 kg, a w wersji z nawijakiem pełnej rolki 22,09 kg, i pracuje w temperaturze od 5 do 40°C przy druku z taśmą, od 0°C przy termicznym.',
    ],
    zweryfikowano: '2026-09-01',
    poradniki: [
      'serwis-drukarki-zebra-zt411-zt421-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
    ],
    opis: [
      <>
        Zebra ZT411 to najmocniejsza drukarka klasy półprzemysłowej. Ma tę samą szerokość wydruku
        104 mm i tę samą rolkę do 203 mm co ZT231, ale cięższą, w całości metalową
        konstrukcję i mechanizm przewidziany na pracę wielozmianową. To urządzenie dla
        zakładów, w których druk etykiet trwa cały dzień, a przestój linii kosztuje
        więcej niż sama drukarka.
      </>,
      <>
        Drukuje z szybkością do 356 mm na sekundę i jako jedyna w tej klasie występuje
        w rozdzielczości 600 dpi — obok standardowych 203 i 300 dpi. Sześćset dpi
        stosuje się tam, gdzie na małej etykiecie trzeba zmieścić drobny tekst,
        miniaturowy kod dwuwymiarowy albo oznaczenie zgodne z wymaganiami branży
        farmaceutycznej czy elektronicznej. Rolka o średnicy do 203 mm i taśma
        o nawoju 450 metrów oznaczają rzadkie przerwy na wymianę materiału, a boczny
        załadunek pozwala uzupełnić etykiety bez wyciągania drukarki ze stanowiska.
      </>,
      <>
        Odklejak, nawijak i gilotynę montuje producent, więc wybiera się je przy
        zamówieniu. Rozbudowa jest natomiast możliwa tam, gdzie w{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt231"
          className="font-medium text-gray-900 underline"
        >
          Zebrze ZT231
        </Link>{' '}
        jej nie ma: moduł RFID UHF, kartę sieci bezprzewodowej i zestaw aplikatora do
        systemów automatycznego etykietowania instaluje się u użytkownika. Dwa wolne
        gniazda komunikacyjne przyjmują Wi-Fi, drugi Ethernet albo interfejs równoległy.
        Jeśli etykiety mają być szersze niż 114 mm, właściwym urządzeniem jest{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt421"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZT421 o szerokości wydruku 168 mm
        </Link>
        .
      </>,
    ],
    osie: [
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety wysyłkowe, magazynowe i typowe kody kreskowe, najwyższa prędkość' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe, kosztem prędkości druku' },
          {
            termin: '600 dpi',
            opis: 'oznaczenia miniaturowe i etykiety o dużym zagęszczeniu treści; wyłącznie w ZT411',
          },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na wstędze i są odrywane ręcznie' },
          { termin: 'Odklejak', opis: 'oddziela etykietę od podkładu, co przyspiesza naklejanie' },
          {
            termin: 'Nawijak podkładu',
            opis: 'odklejak, który zwija zużyty podkład na szpulę i usuwa odpad ze stanowiska',
          },
          {
            termin: 'Nawijak etykiet',
            opis: 'odklejak, który nawija zadrukowane etykiety z powrotem na rolkę — do aplikatorów i druku na zapas',
          },
          { termin: 'Gilotyna', opis: 'odcina wydruk; stosowana do przywieszek i wydruków o zmiennej długości' },
        ],
      },
      {
        tytul: 'Rozbudowa po zakupie',
        pozycje: [
          { termin: 'RFID UHF', opis: 'moduł kodujący znaczniki, instalowany u użytkownika' },
          { termin: 'Wi-Fi', opis: 'karta sieci bezprzewodowej do jednego z dwóch wolnych gniazd' },
          { termin: 'Aplikator', opis: 'zestaw do systemów automatycznego etykietowania' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT411',
    faq: [
      {
        q: 'Czym ZT411 różni się od ZT231?',
        a: 'Konstrukcją, prędkością i możliwościami rozbudowy. ZT411 drukuje do 356 mm na sekundę wobec 305 mm w ZT231, waży 16,33 kg zamiast 9,1 kg i jako jedyna w tej klasie ma wersję 600 dpi. Przyjmuje też moduł RFID, kartę sieci bezprzewodowej i zestaw aplikatora, które instaluje się już po zakupie. Szerokość wydruku 104 mm, rolka do 203 mm i taśma 450 metrów są w obu modelach takie same, więc przy kilku tysiącach etykiet dziennie ZT231 zwykle wystarcza.',
        href: '/sklep/drukarki-etykiet/zebra-zt231',
        link: 'Zobacz Zebra ZT231',
      },
      {
        q: 'Kiedy wybrać 600 dpi?',
        a: 'Gdy na etykiecie ma się zmieścić drobny tekst albo miniaturowy kod dwuwymiarowy — typowo w farmacji, elektronice i przy oznaczaniu małych elementów. Wyższa rozdzielczość zmniejsza prędkość druku i skraca maksymalną długość etykiety do 991 mm wobec 3988 mm przy 203 dpi. Do etykiet wysyłkowych i magazynowych 600 dpi nie daje nic poza niższą wydajnością.',
        href: '/sklep/drukarki-etykiet/polprzemyslowe',
        link: 'Porównaj drukarki półprzemysłowe',
      },
      {
        q: 'Czy ZT411 obsługuje RFID?',
        a: 'Tak, i jest to rozbudowa możliwa po zakupie — moduł RFID UHF instaluje się u użytkownika, bez odsyłania drukarki do producenta. Obsługuje znaczniki zgodne z UHF EPC generacji 2 wersji 2.1, ISO/IEC 18000-63 oraz RAIN. Dostępny jest też osobny zestaw do znaczników na powierzchniach metalowych, którego nie łączy się z wersją 600 dpi.',
        href: '/blog/serwis-drukarki-zebra-zt411-zt421-diagnostyka-naprawa',
        link: 'Diagnostyka ZT411 i ZT421',
      },
      {
        q: 'Czy odklejak albo gilotynę można dołożyć później?',
        a: 'Nie. Odklejak, obie wersje nawijaka i gilotynę montuje producent, więc wybiera się je przy zamówieniu — zmiana po zakupie oznacza wymianę urządzenia. Po zakupie rozbudowuje się natomiast łączność, RFID i zestaw aplikatora. Warto rozstrzygnąć przed zamówieniem, czy etykiety mają wychodzić na wstędze, oddzielone od podkładu, nawinięte z powrotem na rolkę czy odcięte.',
        href: '/sklep/drukarki-etykiet/polprzemyslowe',
        link: 'Porównaj drukarki półprzemysłowe',
      },
      {
        q: 'Jakie etykiety i taśmy pasują do ZT411?',
        a: 'Etykiety o szerokości od 25,4 do 114 mm przy odrywaniu i gilotynie, a od 25,4 do 108 mm w wersjach z odklejakiem i nawijakiem. Rolka może mieć do 203 mm średnicy na tulejce 76 mm, a grubość materiału mieści się w zakresie od 0,058 do 0,25 mm. Taśma barwiąca ma 450 metrów nawoju, szerokość od 51 do 110 mm i tulejkę 25 mm — i musi być szersza od etykiety, inaczej brzegi pozostają niezadrukowane, a głowica pracuje bez ochrony.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT411'],
      ['Klasa', 'Półprzemysłowa'],
      ['Technologia druku', 'Termotransferowa i termiczna'],
      ['Rozdzielczość', '203, 300 albo 600 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 356 mm/s'],
      ['Maks. długość etykiety', '3988 mm (203 dpi); 1854 mm (300 dpi); 991 mm (600 dpi)'],
      ['Szerokość etykiet', '25,4–114 mm (odrywanie, gilotyna); 25,4–108 mm (odklejak, nawijak)'],
      ['Grubość materiału', '0,058–0,25 mm'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 51–110 mm, gilza 25 mm'],
      ['Pamięć', '512 MB Flash, 256 MB SDRAM'],
      ['Panel', 'Kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'USB, dwa porty USB Host, Ethernet 10/100, RS-232, Bluetooth 4.2'],
      ['Łączność opcjonalna', 'Wi-Fi 802.11ac, drugi Ethernet, interfejs równoległy, interfejs aplikatora'],
      ['Wyposażenie', 'Odrywanie, odklejak, nawijak podkładu, nawijak pełnej rolki albo gilotyna'],
      ['RFID', 'UHF EPC gen. 2 wersja 2.1, ISO/IEC 18000-63, RAIN — montaż u użytkownika'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Wymiary (D×S×W)', '495 × 269 × 324 mm'],
      ['Waga', '16,33 kg; 22,09 kg z nawijakiem pełnej rolki'],
      ['Języki', 'ZPL, ZPL II, EPL (wersje 203 dpi)'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zt421': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT42162-T0E0000Z',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt421_1.webp',
    wSkrocie: [
      'Zebra ZT421 to przemysłowa drukarka do etykiet o szerokości do 168 mm. Jest szerszą wersją ZT411 i następczynią ZT420. Ma metalową ramę, składaną metalową pokrywę oraz kolorowy ekran dotykowy 4,3 cala.',
      'Obsługuje etykiety o szerokości od 51 do 178 mm i drukuje z prędkością do 305 mm/s w rozdzielczości 203 lub 300 dpi. Wersja 600 dpi jest dostępna tylko w ZT411.',
      'Logistyczna etykieta A5 (148 × 210 mm) mieści się na niej w całości. Na drukarce o szerokości wydruku 104 mm taki format trzeba podzielić albo zastąpić mniejszym A6.',
      'Obsługuje rolki etykiet o średnicy do 203 mm na tulejce 76 mm oraz taśmy barwiące o nawoju 450 metrów i szerokości do 174 mm. Materiały ładuje się z boku, więc nie trzeba wysuwać drukarki ze stanowiska.',
      'Gilotynę i nawijak pełnej rolki trzeba wybrać przy zamówieniu, ponieważ montuje je producent. Po zakupie można dołożyć moduł RFID UHF, kartę Wi-Fi, drugi port Ethernet oraz interfejs aplikatora.',
      'Podstawowa wersja waży 18,14 kg, a model z nawijakiem pełnej rolki — 25,08 kg. Drukarka mierzy 495 × 336 × 324 mm i pracuje w temperaturze od 5 do 40°C przy druku z taśmą oraz od 0°C przy druku termicznym.',
    ],
    zweryfikowano: '2026-09-02',
    poradniki: [
      'serwis-drukarki-zebra-zt411-zt421-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
    ],
    opis: [
      <>
        Zebra ZT421 ma ten sam mechanizm i panel co{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt411"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZT411
        </Link>
        , a także obsługuje takie same rolki materiału. Różnica jest w szerokości:
        obudowa jest większa o 67 mm, a głowica drukuje na 168 mm zamiast 104 mm. Ten
        model ma sens, gdy etykieta jest szersza niż 114 mm — na przykład przy etykietach
        paletowych i logistycznych w formacie A5, oznaczeniach opakowań zbiorczych czy
        etykietach regałowych. Przydaje się też wtedy, gdy na jednym wydruku trzeba
        zmieścić kilka kodów kreskowych obok siebie.
      </>,
      <>
        Prędkość dochodzi do 305 mm na sekundę zarówno przy 203, jak i 300 dpi. Pierwsza
        rozdzielczość wystarcza do etykiet wysyłkowych i paletowych, druga lepiej radzi
        sobie z drobnym tekstem oraz małymi kodami dwuwymiarowymi. Przy 203 dpi etykieta
        może mieć do 2591 mm długości, a przy 300 dpi — do 1143 mm, więc drukarka
        obsłuży również długie oznaczenia dźwigarów i profili. Rolka o średnicy do
        203 mm i taśma o nawoju 450 metrów ograniczają przerwy na wymianę materiału.
        Taśma musi być szersza od etykiety, dlatego przy druku na pełną szerokość
        potrzebny jest wariant 174 mm.
      </>,
      <>
        Gilotynę lub nawijak pełnej rolki trzeba wybrać przy zamówieniu, ponieważ montuje
        je producent. Nawijak zbiera zadrukowane etykiety z powrotem na szpulę, co jest
        przydatne przy aplikatorach albo podczas drukowania na zapas. Po zakupie można
        natomiast rozbudować łączność i dodać RFID. Dwa wolne gniazda pozwalają dołożyć
        kartę Wi-Fi, drugi port Ethernet lub interfejs aplikatora, a moduł RFID UHF
        koduje znaczniki również na szerokich etykietach. Jeśli etykiety nie przekraczają
        104 mm, ZT411 będzie tańsza i lżejsza. Oferuje tę samą prędkość i ten sam ekran,
        a dodatkowo jest dostępna w wersji 600 dpi.
      </>,
    ],
    osie: [
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety paletowe, wysyłkowe i magazynowe, typowe kody kreskowe' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe na szerokiej etykiecie' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na wstędze i są odrywane ręcznie' },
          {
            termin: 'Nawijak etykiet',
            opis: 'odklejak z nawijakiem, który zwija zadrukowane etykiety z powrotem na rolkę — do aplikatorów i druku na zapas',
          },
          { termin: 'Gilotyna', opis: 'odcina wydruk; do przywieszek i wydruków o zmiennej długości' },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'Ethernet', opis: 'USB, Ethernet 10/100, RS-232 i Bluetooth w każdej wersji' },
          { termin: 'Wi-Fi', opis: 'wersja z fabryczną kartą sieci bezprzewodowej; kartę można też dołożyć po zakupie' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT421',
    faq: [
      {
        q: 'Czym ZT421 różni się od ZT411?',
        a: 'Szerokością wydruku: 168 mm wobec 104 mm. Mechanizm, ekran dotykowy 4,3 cala, rolka do 203 mm, taśma 450 metrów i możliwości rozbudowy są takie same. ZT421 jest szersza o 67 mm i cięższa o niecałe 2 kg, drukuje do 305 mm na sekundę zamiast 356 i nie ma wersji 600 dpi. Jeśli etykiety mieszczą się w 104 mm, ZT411 jest tańszym wyborem.',
        href: '/sklep/drukarki-etykiet/zebra-zt411',
        link: 'Zobacz Zebra ZT411',
      },
      {
        q: 'Czy ZT421 wydrukuje etykietę logistyczną A5?',
        a: 'Tak, w całości. Format A5 ma 148 mm szerokości, a ZT421 drukuje do 168 mm na etykietach o szerokości do 178 mm. Na drukarce o szerokości wydruku 104 mm etykietę A5 trzeba obrócić i podzielić albo zejść do formatu A6. To najczęstszy powód wyboru ZT421 w centrach dystrybucyjnych, gdzie etykiety paletowe niosą kod SSCC, adres i listę zawartości.',
        href: '/sklep/drukarki-etykiet/przemyslowe',
        link: 'Drukarki przemysłowe',
      },
      {
        q: 'Jakie etykiety i taśmy pasują do ZT421?',
        a: 'Etykiety o szerokości od 51 do 178 mm przy odrywaniu i gilotynie, a od 51 do 171 mm w wersji z nawijakiem. Rolka może mieć do 203 mm średnicy na tulejce 76 mm. Taśma barwiąca ma 450 metrów nawoju, szerokość od 51 do 174 mm i tulejkę 25 mm — musi być szersza od etykiety, inaczej brzegi pozostają niezadrukowane, a głowica pracuje bez ochrony.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
      {
        q: 'Czy ZT421 obsługuje RFID?',
        a: 'Tak. Moduł RFID UHF instaluje się u użytkownika, także po zakupie, i koduje znaczniki zgodne z UHF EPC generacji 2 wersji 2.1, ISO/IEC 18000-63 oraz RAIN. Zebra przewidziała go dla obu szerokości serii ZT400, więc szerokie etykiety paletowe ze znacznikiem RFID drukuje się i koduje w jednym przebiegu.',
        href: '/blog/serwis-drukarki-zebra-zt411-zt421-diagnostyka-naprawa',
        link: 'Diagnostyka ZT411 i ZT421',
      },
      {
        q: 'Czy gilotynę albo nawijak można dołożyć później?',
        a: 'Nie. Gilotynę i nawijak pełnej rolki montuje producent, więc wybiera się je przy zamówieniu — zmiana po zakupie oznacza wymianę urządzenia. Po zakupie rozbudowuje się łączność, RFID i interfejs aplikatora. Przed zamówieniem trzeba rozstrzygnąć, czy etykiety mają wychodzić na wstędze, nawinięte z powrotem na rolkę czy odcięte.',
        href: '/sklep/drukarki-etykiet/przemyslowe',
        link: 'Drukarki przemysłowe',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT421'],
      ['Klasa', 'Przemysłowa'],
      ['Technologia druku', 'Termotransferowa i termiczna'],
      ['Rozdzielczość', '203 albo 300 DPI'],
      ['Szerokość druku', '168 mm'],
      ['Prędkość druku', 'do 305 mm/s'],
      ['Maks. długość etykiety', '2591 mm (203 dpi); 1143 mm (300 dpi)'],
      ['Szerokość etykiet', '51–178 mm (odrywanie, gilotyna); 51–171 mm (nawijak)'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 51–174 mm, gilza 25 mm'],
      ['Pamięć', '512 MB Flash, 256 MB SDRAM'],
      ['Panel', 'Kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'USB 2.0, dwa porty USB Host, Ethernet 10/100, RS-232, Bluetooth 4.1'],
      ['Łączność opcjonalna', 'Wi-Fi 802.11ac albo 802.11ax, drugi Ethernet, interfejs równoległy, interfejs aplikatora'],
      ['Wyposażenie', 'Odrywanie, nawijak pełnej rolki albo gilotyna'],
      ['RFID', 'UHF EPC gen. 2 wersja 2.1, ISO/IEC 18000-63, RAIN — montaż u użytkownika'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Wymiary (D×S×W)', '495 × 336 × 324 mm; 500 × 338 × 425 mm z nawijakiem pełnej rolki'],
      ['Waga', '18,14 kg; 25,08 kg z nawijakiem pełnej rolki'],
      ['Języki', 'ZPL, ZPL II, EPL (wersje 203 dpi)'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zt510': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT51042-T0E0000Z',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt510_1.webp',
    wSkrocie: [
      'Zebra ZT510 to przemysłowa drukarka do etykiet o szerokości do 104 mm. Waży 22,7 kg, ma metalową ramę i obudowę, a przy tym jest przygotowana do pracy ciągłej. To następczyni modelu 105SLPlus.',
      'W wersji 203 dpi drukuje z prędkością do 305 mm/s, a w wersji 300 dpi — do 254 mm/s. Pojedyncza etykieta może mieć do 991 mm długości, a wydruk ciągły — do 3810 mm.',
      'Obsługuje rolki etykiet o średnicy do 203 mm na tulejce 76 mm oraz taśmy barwiące o nawoju 450 metrów i szerokości od 20 do 110 mm. Szerokość etykiet wynosi od 20 do 114 mm.',
      'Nie ma ekranu dotykowego. Do obsługi służy podświetlany wyświetlacz LCD z klawiaturą, a ustawienia można zabezpieczyć hasłem. Standardowo ma Gigabit Ethernet, USB, RS-232, Bluetooth LE oraz znacznik NFC do konfiguracji z telefonu.',
      'Gilotynę albo nawijak wybiera się już przy zamówieniu, ponieważ montuje je producent. Nawijak może zwijać pełną rolkę lub działać jako odklejak z nawijaniem podkładu; nie można go połączyć z gilotyną.',
      'ZT510 nie obsługuje RFID ani interfejsu aplikatora — te opcje są dostępne w ZT411. Ten model ma sens tam, gdzie ważniejsza od dodatków jest wytrzymała mechanika do pracy na trzy zmiany.',
    ],
    zweryfikowano: '2026-09-02',
    poradniki: [
      'serwis-drukarki-zebra-zt510-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
    ],
    opis: [
      <>
        Zebra ZT510 to model pośredni między półprzemysłową{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt411"
          className="font-medium text-gray-900 underline"
        >
          Zebrą ZT411
        </Link>{' '}
        a serią ZT600. Oferuje tę samą szerokość druku — 104 mm — i obsługuje rolki do
        203 mm, ale waży 22,7 kg i jest zbudowana z myślą o nieprzerwanej pracy przez
        całą dobę. Sprawdzi się na linii produkcyjnej, w sortowni czy magazynie, gdzie
        drukarka pracuje na trzy zmiany i jest narażona na kurz. To bezpośrednia
        następczyni modelu 105SLPlus: zachowuje jego solidną mechanikę, a jednocześnie
        korzysta z nowszej elektroniki.
      </>,
      <>
        Przy rozdzielczości 203 dpi drukuje z prędkością do 305 mm na sekundę, a przy
        300 dpi — do 254 mm na sekundę. Ma 2 GB pamięci Flash i 512 MB RAM, więc bez
        problemu mieści rozbudowane szablony oraz fonty. Zamiast ekranu dotykowego
        zastosowano podświetlany wyświetlacz LCD, klawiaturę i zabezpieczenie hasłem.
        To celowo prostsze rozwiązanie, które łatwiej obsługiwać w rękawicach i w
        zapylonym otoczeniu.
      </>,
      <>
        Standardowe wyposażenie obejmuje Gigabit Ethernet, USB, RS-232, Bluetooth LE
        oraz znacznik NFC. Po zbliżeniu telefonu aplikacja Zebry może odczytać
        konfigurację drukarki. Do dwóch wolnych gniazd można dołożyć kartę Wi-Fi, port
        równoległy, USB Host albo drugi port Ethernet.
      </>,
      <>
        Sposób wydawania etykiet trzeba wybrać przy zamówieniu. Gilotyna odcina gotowy
        wydruk, natomiast nawijak może zwijać zadrukowane etykiety na tulejkę 76 mm lub
        pracować jako odklejak z nawijaniem podkładu. Gilotyny i nawijaka nie można
        zamontować jednocześnie.
      </>,
      <>
        Jeżeli etykiety mają więcej niż 114 mm szerokości, odpowiednim modelem będzie{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt421"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZT421
        </Link>
        . Z kolei do zastosowań wymagających modułu RFID, ekranu dotykowego lub
        rozdzielczości 600 dpi lepiej wybrać ZT411.
      </>,
    ],
    osie: [
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety wysyłkowe, magazynowe i typowe kody kreskowe; do 305 mm/s' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe; do 254 mm/s' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na wstędze i są odrywane ręcznie' },
          { termin: 'Gilotyna', opis: 'odcina wydruk pojedynczo albo w paskach; do przywieszek i wydruków o zmiennej długości' },
          {
            termin: 'Nawijak',
            opis: 'zwija pełną rolkę zadrukowanych etykiet na tulejkę 76 mm albo pracuje jako odklejak z nawijakiem podkładu',
          },
        ],
      },
      {
        tytul: 'Łączność',
        pozycje: [
          { termin: 'Ethernet', opis: 'Gigabit Ethernet, USB, RS-232 i Bluetooth LE w każdej wersji' },
          { termin: 'Wi-Fi', opis: 'wersja z fabryczną kartą 802.11ac; kartę można też dołożyć po zakupie' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT510',
    faq: [
      {
        q: 'Czym ZT510 różni się od ZT411?',
        a: 'Przeznaczeniem. ZT510 ma cięższą konstrukcję (22,7 kg wobec 16,33 kg), większą pamięć i Gigabit Ethernet, ale prostszy panel — wyświetlacz LCD z klawiaturą zamiast ekranu dotykowego — oraz mniej rozbudowy: bez modułu RFID, interfejsu aplikatora i wersji 600 dpi. Wybiera się ją tam, gdzie druk trwa całą dobę, a drukarka ma pracować bez obsługi. ZT411 pozostaje wyborem, gdy potrzebne są dodatki.',
        href: '/sklep/drukarki-etykiet/zebra-zt411',
        link: 'Zobacz Zebra ZT411',
      },
      {
        q: 'Czy ZT510 ma ekran dotykowy?',
        a: 'Nie. Ma podświetlany wielowierszowy wyświetlacz LCD z klawiaturą i menu, które można zabezpieczyć hasłem. To celowe: taki panel obsługuje się w rękawicach, nie boi się kurzu i nie kusi do zmian ustawień na linii. Konfigurację można też odczytać telefonem przez znacznik NFC albo zdalnie przez wbudowany serwer wydruku z interfejsem WWW i alertami e-mail.',
        href: '/instrukcje/zebra-zt510',
        link: 'Instrukcja ZT510 po polsku',
      },
      {
        q: 'Jakie etykiety i taśmy pasują do ZT510?',
        a: 'Etykiety o szerokości od 20 do 114 mm i grubości od 0,076 do 0,305 mm (z gilotyną do 0,23 mm), w rolce o średnicy do 203 mm na tulejce 76 mm. Taśma barwiąca ma 450 metrów nawoju, szerokość od 20 do 110 mm, tulejkę 25,4 mm i jest nawinięta stroną barwiącą na zewnątrz. Taśma musi być szersza od etykiety, inaczej brzegi pozostają niezadrukowane, a głowica pracuje bez ochrony.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
      {
        q: 'Czy gilotynę i nawijak można mieć razem?',
        a: 'Nie. Gilotyna nie współpracuje z nawijakiem ani odklejakiem — wybiera się jedno. Obie opcje montuje producent, więc decyzja zapada przy zamówieniu, a zmiana po zakupie oznacza wymianę urządzenia. Nawijak jest bardziej uniwersalny: zwija pełną rolkę wydruków na tulejkę 76 mm albo pracuje jako odklejak, nawijając zużyty podkład.',
        href: '/sklep/drukarki-etykiet/przemyslowe',
        link: 'Drukarki przemysłowe',
      },
      {
        q: 'Ile etykiet dziennie wytrzyma ZT510?',
        a: 'Została zbudowana do pracy ciągłej, więc granicą jest raczej materiał niż mechanizm: rolka 203 mm i taśma 450 metrów w proporcji 3:1 wystarczają na kilka godzin druku bez przerwy przy pełnej prędkości. Przy dziennym wolumenie rzędu kilku tysięcy etykiet ZT510 pracuje z dużym zapasem; poniżej tysiąca etykiet dziennie tańszym i lżejszym wyborem jest klasa półprzemysłowa.',
        href: '/sklep/drukarki-etykiet/polprzemyslowe',
        link: 'Drukarki półprzemysłowe',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT510'],
      ['Klasa', 'Przemysłowa'],
      ['Technologia druku', 'Termotransferowa i termiczna'],
      ['Rozdzielczość', '203 albo 300 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 305 mm/s (203 dpi); do 254 mm/s (300 dpi)'],
      ['Maks. długość etykiety', '991 mm; wydruk ciągły 3810 mm (203 dpi), 2540 mm (300 dpi)'],
      ['Szerokość etykiet', '20–114 mm'],
      ['Grubość materiału', '0,076–0,305 mm; z gilotyną do 0,23 mm'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 20–110 mm, gilza 25,4 mm'],
      ['Pamięć', '2 GB Flash, 512 MB SDRAM'],
      ['Panel', 'Podświetlany wielowierszowy LCD z klawiaturą, hasło dostępu'],
      ['Łączność', 'Gigabit Ethernet, USB 2.0, RS-232, Bluetooth LE, znacznik NFC'],
      ['Łączność opcjonalna', 'Wi-Fi 802.11ac z Bluetooth 4.0, port równoległy, USB Host, drugi Ethernet'],
      ['Wyposażenie', 'Odrywanie, gilotyna albo nawijak (pełna rolka lub odklejak z nawijakiem podkładu)'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Zasilanie', '90–265 V, 250 W'],
      ['Wymiary (D×S×W)', '512 × 268 × 396 mm'],
      ['Waga', '22,7 kg'],
      ['Języki', 'ZPL, ZPL II, XML'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zt610': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT61042-T0E0100Z',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt610_1.webp',
    wSkrocie: [
      'Zebra ZT610 to najmocniejsza przemysłowa drukarka do etykiet o szerokości do 104 mm w naszej ofercie. Ma metalową konstrukcję, waży 22,7 kg i jest przygotowana do pracy przez całą dobę. Zastąpiła serię 110Xi4.',
      'W wersji 203 dpi drukuje z prędkością do 356 mm/s, w 300 dpi — do 305 mm/s, a w 600 dpi — do 152 mm/s. Najwyższa rozdzielczość jest przeznaczona do miniaturowych oznaczeń stosowanych w elektronice i farmacji.',
      'Obsługuje rolki etykiet o średnicy do 203 mm na tulejce 76 mm oraz taśmy barwiące o nawoju 450 metrów i szerokości od 20 do 110 mm. Szerokość etykiet wynosi od 20 do 114 mm.',
      'Ma kolorowy ekran dotykowy 4,3 cala, 1 GB pamięci RAM oraz 2 GB Flash. Standardowe wyposażenie obejmuje Gigabit Ethernet, USB, RS-232, Bluetooth 4.1, dwa porty USB Host i znacznik NFC.',
      'Gilotynę albo nawijak trzeba wybrać przy zamówieniu, ponieważ montuje je producent. Nawijak może zwijać pełną rolkę lub pracować jako odklejak z nawijaniem podkładu; nie można go połączyć z gilotyną.',
      'Po zakupie można dołożyć moduł RFID UHF, interfejs aplikatora, kartę Wi-Fi 802.11ax z Bluetooth 5.3, drugi port Ethernet oraz port równoległy.',
    ],
    zweryfikowano: '2026-09-03',
    poradniki: [
      'serwis-drukarki-zebra-zt610-zt620-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
    ],
    opis: [
      <>
        Zebra ZT610 to najmocniejsza drukarka o szerokości wydruku 104 mm w naszej
        ofercie. Pod względem konstrukcji przypomina model{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt510"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZT510
        </Link>
        : również ma metalową obudowę i waży 22,7 kg. Drukuje jednak szybciej, ma kolorowy
        ekran dotykowy zamiast wyświetlacza z klawiaturą i występuje dodatkowo w wersji
        600 dpi. Można ją też rozbudować o moduł RFID, interfejs aplikatora oraz Wi-Fi.
        Jest przeznaczona do linii produkcyjnych i centrów logistycznych, w których
        drukarka pracuje na trzy zmiany, a gotowe etykiety trafiają bezpośrednio do
        aplikatora albo zawierają znacznik RFID.
      </>,
      <>
        Przy 203 dpi osiąga prędkość do 356 mm na sekundę, czyli około jednej szóstej
        więcej niż ZT510. W wersji 300 dpi drukuje do 305 mm na sekundę, a w 600 dpi —
        do 152 mm na sekundę. Najwyższa rozdzielczość pozwala drukować kody dwuwymiarowe
        i tekst na etykietach o szerokości kilku milimetrów, używanych na płytkach
        elektroniki, w laboratoriach i farmacji. Maksymalna długość wydruku ciągłego
        wynosi wtedy 762 mm, podczas gdy przy 203 dpi dochodzi do 3810 mm. Rolka o
        średnicy do 203 mm i taśma o nawoju 450 metrów ograniczają przerwy na wymianę
        materiału. Zapas można sprawdzić przez przezroczyste drzwi, bez otwierania
        drukarki.
      </>,
      <>
        Gilotynę lub nawijak trzeba wybrać przy zamówieniu, ponieważ montuje je
        producent. Nawijak zwija pełną rolkę wydruków na tulejkę 76 mm albo pracuje
        jako odklejak z nawijaniem podkładu. Pozostałe elementy można dołożyć później.
        Moduł RFID UHF koduje znaczniki podczas druku, a interfejs aplikatora przekazuje
        sygnały sterujące do systemu automatycznego etykietowania. Dwa wolne gniazda
        pozwalają zamontować kartę Wi-Fi, drugi port Ethernet lub port równoległy. Jeśli
        etykiety są szersze niż 114 mm, odpowiednim modelem będzie{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt421"
          className="font-medium text-gray-900 underline"
        >
          Zebra ZT421
        </Link>
        . Jeżeli dodatki nie są potrzebne, a liczy się przede wszystkim solidna
        mechanika, wystarczy ZT510.
      </>,
    ],
    osie: [
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety wysyłkowe, magazynowe i typowe kody kreskowe; do 356 mm/s' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe; do 305 mm/s' },
          { termin: '600 dpi', opis: 'oznaczenia miniaturowe elektroniki i farmacji; do 152 mm/s, bez wersji z gilotyną' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na wstędze i są odrywane ręcznie' },
          { termin: 'Gilotyna', opis: 'odcina wydruk pojedynczo albo w paskach; niedostępna w 600 dpi' },
          {
            termin: 'Nawijak',
            opis: 'zwija pełną rolkę zadrukowanych etykiet na tulejkę 76 mm albo pracuje jako odklejak z nawijakiem podkładu',
          },
        ],
      },
      {
        tytul: 'Rozbudowa po zakupie',
        pozycje: [
          { termin: 'RFID UHF', opis: 'moduł kodujący znaczniki EPC gen. 2 wersja 2.1 / ISO 18000-63, instalowany u użytkownika' },
          { termin: 'Aplikator', opis: 'interfejs sygnałów statusu i sterowania dla systemów automatycznego etykietowania' },
          { termin: 'Wi-Fi', opis: 'karta 802.11ax z Bluetooth 5.3 do jednego z dwóch wolnych gniazd; wersja z fabryczną kartą też w ofercie' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT610',
    faq: [
      {
        q: 'Czym ZT610 różni się od ZT510?',
        a: 'Szybkością, panelem i rozbudową. ZT610 drukuje do 356 mm na sekundę wobec 305 w ZT510, ma kolorowy ekran dotykowy zamiast wyświetlacza z klawiaturą, wersję 600 dpi oraz przyjmuje moduł RFID i interfejs aplikatora. Konstrukcja, waga 22,7 kg, szerokość wydruku 104 mm, rolka do 203 mm i taśma 450 metrów są takie same. ZT510 wystarcza, gdy liczy się mechanika bez dodatków.',
        href: '/sklep/drukarki-etykiet/zebra-zt510',
        link: 'Zobacz Zebra ZT510',
      },
      {
        q: 'Kiedy wybrać ZT610 w 600 dpi?',
        a: 'Gdy na etykiecie o kilku milimetrach ma się zmieścić czytelny kod dwuwymiarowy albo tekst — na płytkach elektroniki, w laboratoriach i farmacji. Rozdzielczość 600 dpi zmniejsza prędkość do 152 mm na sekundę i skraca wydruk ciągły do 762 mm. Wersja 600 dpi nie występuje z gilotyną, a najmniejsza etykieta w trybie nawijania ma 3 mm długości.',
        href: '/sklep/drukarki-etykiet/przemyslowe',
        link: 'Drukarki przemysłowe',
      },
      {
        q: 'Czy ZT610 obsługuje RFID?',
        a: 'Tak. Moduł RFID UHF instaluje się u użytkownika, także po zakupie, i koduje znaczniki zgodne z UHF EPC generacji 2 wersji 2.1 oraz ISO/IEC 18000-63 w trakcie druku. To najczęstszy powód wyboru ZT610 zamiast ZT510, która modułu RFID nie przyjmuje.',
        href: '/blog/serwis-drukarki-zebra-zt610-zt620-diagnostyka-naprawa',
        link: 'Diagnostyka ZT610 i ZT620',
      },
      {
        q: 'Jakie etykiety i taśmy pasują do ZT610?',
        a: 'Etykiety o szerokości od 20 do 114 mm i grubości od 0,076 do 0,305 mm, w rolce o średnicy do 203 mm na tulejce 76 mm. Taśma barwiąca ma 450 metrów nawoju, szerokość od 20 do 110 mm i tulejkę 25,4 mm; opcjonalny trzpień przyjmuje też taśmy nawinięte stroną barwiącą do wewnątrz. Taśma musi być szersza od etykiety, inaczej brzegi pozostają niezadrukowane, a głowica pracuje bez ochrony.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
      {
        q: 'Czy gilotynę i nawijak można mieć razem?',
        a: 'Nie. Gilotyna nie współpracuje z nawijakiem ani odklejakiem — wybiera się jedno przy zamówieniu, bo obie opcje montuje producent. Po zakupie rozbudowuje się natomiast RFID, interfejs aplikatora i łączność. Nawijak jest bardziej uniwersalny: zwija pełną rolkę na tulejkę 76 mm albo pracuje jako odklejak z nawijakiem podkładu.',
        href: '/instrukcje/zebra-zt610',
        link: 'Instrukcja ZT610 po polsku',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT610'],
      ['Klasa', 'Przemysłowa'],
      ['Technologia druku', 'Termotransferowa i termiczna'],
      ['Rozdzielczość', '203, 300 albo 600 DPI'],
      ['Szerokość druku', '104 mm'],
      ['Prędkość druku', 'do 356 mm/s (203 dpi); do 305 mm/s (300 dpi); do 152 mm/s (600 dpi)'],
      ['Maks. długość etykiety', '991 mm; wydruk ciągły 3810 mm (203 dpi), 2540 mm (300 dpi), 762 mm (600 dpi)'],
      ['Szerokość etykiet', '20–114 mm'],
      ['Grubość materiału', '0,076–0,305 mm'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 20–110 mm, gilza 25,4 mm'],
      ['Pamięć', '2 GB Flash, 1 GB SDRAM'],
      ['Panel', 'Kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'Gigabit Ethernet, USB 2.0, RS-232, Bluetooth 4.1, dwa porty USB Host, znacznik NFC'],
      ['Łączność opcjonalna', 'Wi-Fi 802.11ax z Bluetooth 5.3, drugi Ethernet, port równoległy, interfejs aplikatora'],
      ['Wyposażenie', 'Odrywanie, gilotyna albo nawijak (pełna rolka lub odklejak z nawijakiem podkładu)'],
      ['RFID', 'UHF EPC gen. 2 wersja 2.1, ISO/IEC 18000-63 — montaż u użytkownika'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Zasilanie', '90–265 V, 250 W'],
      ['Wymiary (D×S×W)', '505 × 262 × 396 mm'],
      ['Waga', '22,7 kg'],
      ['Języki', 'ZPL, ZPL II'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
  'zebra-zt620': {
    filmy: [FILM_TRYB_CHRONIONY],
    rekomendowanyPn: 'ZT62062-T0E0100Z',
    zdjecieGlowne: '/sklep_photo/urzadzenia/zt620_1.webp',
    wSkrocie: [
      'Zebra ZT620 jest przeznaczona do szerokich etykiet: drukuje na 168 mm, przyjmuje materiały od 51 do 180 mm i waży 26 kg. Ma metalową ramę i obudowę, a w ofercie zastąpiła serię 170Xi4.',
      'W rozdzielczości 203 lub 300 dpi osiąga do 305 mm na sekundę. Etykieta może mieć do 991 mm długości, a wydruk ciągły do 2032 mm. Wersja 600 dpi nie jest dostępna dla tej szerokości.',
      'Na ZT620 mieści się cała etykieta logistyczna A5 (148 × 210 mm). Szerokość wydruku pozwala też ułożyć obok siebie dwie etykiety po 80 mm.',
      'Do środka wchodzi rolka etykiet o średnicy do 203 mm na tulejce 76 mm oraz taśma barwiąca o długości 450 metrów i szerokości od 51 do 170 mm.',
      'Obsługę ułatwia kolorowy ekran dotykowy 4,3 cala. Drukarka ma 1 GB RAM, 2 GB Flash, Gigabit Ethernet, USB, RS-232, Bluetooth 4.1, dwa porty USB Host i znacznik NFC.',
      'Gilotynę lub nawijak wybiera się przy zamówieniu, ponieważ montuje je producent. RFID UHF, interfejs aplikatora i kartę Wi-Fi można dołożyć u użytkownika również po zakupie.',
    ],
    zweryfikowano: '2026-09-03',
    poradniki: [
      'serwis-drukarki-zebra-zt610-zt620-diagnostyka-naprawa',
      'drukarka-zebra-nie-drukuje-przyczyny-rozwiazania',
      'blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
    ],
    opis: [
      <>
        Zebra ZT620 jest szerszym wariantem{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt610"
          className="font-medium text-gray-900 underline"
        >
          Zebry ZT610
        </Link>{' '}
        z głowicą o szerokości 168 mm. Zachowuje metalową ramę i obudowę przystosowane do
        pracy ciągłej, ekran dotykowy, pamięć oraz możliwość rozbudowy o RFID i interfejs
        aplikatora. Ma jednak obudowę szerszą o 79 mm i obsługuje etykiety do 180 mm. To
        model do pracy na trzy zmiany wszędzie tam, gdzie 114 mm nie wystarcza: przy
        etykietach logistycznych A5 na palety, oznaczeniach opakowań zbiorczych, dźwigarów
        czy profili.
      </>,
      <>
        W obu dostępnych rozdzielczościach, 203 i 300 dpi, ZT620 drukuje z prędkością do
        305 mm na sekundę. Wydruk ciągły może mieć 2032 mm, więc urządzenie radzi sobie
        także z długimi oznaczeniami. Rolka o średnicy do 203 mm i taśma o nawoju 450 metrów
        oznaczają mniej przerw na materiały. Do zadruku całych 168 mm potrzebna jest taśma
        o szerokości 170 mm; węższa nie osłoni głowicy przy brzegach. W porównaniu z{' '}
        <Link
          href="/sklep/drukarki-etykiet/zebra-zt421"
          className="font-medium text-gray-900 underline"
        >
          Zebrą ZT421
        </Link>{' '}
        o tej samej szerokości wydruku ma cięższą konstrukcję (26 kg zamiast 18,14 kg),
        Gigabit Ethernet, więcej pamięci i mechanizm przygotowany do druku przez całą dobę.
      </>,
      <>
        Sposób odbioru etykiet trzeba określić przy zamówieniu. Producent montuje gilotynę
        albo nawijak, który może zwijać pełną rolkę na tulejkę 76 mm lub pracować jako
        odklejak z nawijaniem podkładu. Przy gilotynie materiał może mieć najwyżej 0,18 mm
        grubości. Pozostałe opcje da się zamontować później u użytkownika. Moduł RFID UHF
        koduje znaczniki podczas druku, również na szerokich etykietach paletowych,
        a interfejs aplikatora przekazuje sygnały do automatycznego systemu etykietowania.
        Dwa wolne gniazda można przeznaczyć na kartę Wi-Fi, drugi Ethernet lub port
        równoległy.
      </>,
    ],
    osie: [
      {
        tytul: 'Jakość druku',
        pozycje: [
          { termin: '203 dpi', opis: 'etykiety paletowe, wysyłkowe i magazynowe, typowe kody kreskowe' },
          { termin: '300 dpi', opis: 'drobny tekst i małe kody dwuwymiarowe na szerokiej etykiecie' },
        ],
      },
      {
        tytul: 'Wyposażenie',
        pozycje: [
          { termin: 'Standard', opis: 'etykiety wychodzą na wstędze i są odrywane ręcznie' },
          { termin: 'Gilotyna', opis: 'odcina wydruk pojedynczo albo w paskach; materiał do 0,18 mm grubości' },
          {
            termin: 'Nawijak',
            opis: 'zwija pełną rolkę zadrukowanych etykiet na tulejkę 76 mm albo pracuje jako odklejak z nawijakiem podkładu',
          },
        ],
      },
      {
        tytul: 'Rozbudowa po zakupie',
        pozycje: [
          { termin: 'RFID UHF', opis: 'moduł kodujący znaczniki EPC gen. 2 wersja 2.1 / ISO 18000-63, instalowany u użytkownika' },
          { termin: 'Aplikator', opis: 'interfejs sygnałów statusu i sterowania dla systemów automatycznego etykietowania' },
          { termin: 'Wi-Fi', opis: 'karta 802.11ax z Bluetooth 5.3 do jednego z dwóch wolnych gniazd; wersja z fabryczną kartą też w ofercie' },
        ],
      },
    ],
    faqNaglowek: 'Najczęstsze pytania o ZT620',
    faq: [
      {
        q: 'Czym ZT620 różni się od ZT610?',
        a: 'Wyłącznie szerokością wydruku i jej konsekwencjami: 168 mm zamiast 104 mm, etykiety do 180 mm, obudowa szersza o 79 mm, waga 26 kg zamiast 22,7 kg, druk do 305 zamiast 356 mm na sekundę i brak wersji 600 dpi. Ekran dotykowy, pamięć, Gigabit Ethernet, rolka do 203 mm, taśma 450 metrów oraz rozbudowa o RFID i aplikator są takie same.',
        href: '/sklep/drukarki-etykiet/zebra-zt610',
        link: 'Zobacz Zebra ZT610',
      },
      {
        q: 'ZT620 czy ZT421 — obie drukują 168 mm?',
        a: 'Tak, szerokość wydruku jest ta sama. ZT620 jest cięższa (26 kg wobec 18,14 kg), ma metalową ramę i obudowę, Gigabit Ethernet, 1 GB pamięci RAM oraz mechanizm przewidziany na pracę ciągłą, na trzy zmiany. ZT421 wystarcza, gdy szerokie etykiety drukuje się w cyklu dziennym, z przerwami. Rolka, taśma, ekran dotykowy i rozbudowa o RFID są w obu podobne.',
        href: '/sklep/drukarki-etykiet/zebra-zt421',
        link: 'Zobacz Zebra ZT421',
      },
      {
        q: 'Jakie etykiety i taśmy pasują do ZT620?',
        a: 'Etykiety o szerokości od 51 do 180 mm i grubości od 0,076 do 0,305 mm (z gilotyną do 0,18 mm), w rolce o średnicy do 203 mm na tulejce 76 mm. Taśma barwiąca ma 450 metrów nawoju, szerokość od 51 do 170 mm i tulejkę 25,4 mm. Taśma musi być szersza od etykiety, inaczej brzegi pozostają niezadrukowane, a głowica pracuje bez ochrony.',
        href: '/blog/blady-wydruk-drukarka-zebra-przyczyny-rozwiazania',
        link: 'Dlaczego wydruk blednie',
      },
      {
        q: 'Czy ZT620 obsługuje RFID?',
        a: 'Tak. Moduł RFID UHF instaluje się u użytkownika, także po zakupie, i koduje znaczniki zgodne z UHF EPC generacji 2 wersji 2.1 oraz ISO/IEC 18000-63 w trakcie druku. Na etykietach paletowych A5 znacznik ma dużo miejsca, więc kodowanie nie wymaga specjalnego układu etykiety.',
        href: '/blog/serwis-drukarki-zebra-zt610-zt620-diagnostyka-naprawa',
        link: 'Diagnostyka ZT610 i ZT620',
      },
      {
        q: 'Czy gilotynę i nawijak można mieć razem?',
        a: 'Nie. Gilotyna nie współpracuje z nawijakiem ani odklejakiem — wybiera się jedno przy zamówieniu, bo obie opcje montuje producent. Po zakupie rozbudowuje się RFID, interfejs aplikatora i łączność. Przy etykietach paletowych schodzących do aplikatora wybiera się nawijak podkładu; gilotynę tam, gdzie wydruki mają zmienną długość.',
        href: '/instrukcje/zebra-zt620',
        link: 'Instrukcja ZT620 po polsku',
      },
    ],
    spec: [
      ['Producent', 'Zebra'],
      ['Model', 'ZT620'],
      ['Klasa', 'Przemysłowa'],
      ['Technologia druku', 'Termotransferowa i termiczna'],
      ['Rozdzielczość', '203 albo 300 DPI'],
      ['Szerokość druku', '168 mm'],
      ['Prędkość druku', 'do 305 mm/s'],
      ['Maks. długość etykiety', '991 mm; wydruk ciągły 2032 mm'],
      ['Szerokość etykiet', '51–180 mm'],
      ['Grubość materiału', '0,076–0,305 mm; z gilotyną do 0,18 mm'],
      ['Maks. średnica rolki', '203 mm na gilzie 76 mm'],
      ['Taśma barwiąca', 'nawój 450 m, szerokość 51–170 mm, gilza 25,4 mm'],
      ['Pamięć', '2 GB Flash, 1 GB SDRAM'],
      ['Panel', 'Kolorowy ekran dotykowy 4,3 cala'],
      ['Łączność', 'Gigabit Ethernet, USB 2.0, RS-232, Bluetooth 4.1, dwa porty USB Host, znacznik NFC'],
      ['Łączność opcjonalna', 'Wi-Fi 802.11ax z Bluetooth 5.3, drugi Ethernet, port równoległy, interfejs aplikatora'],
      ['Wyposażenie', 'Odrywanie, gilotyna albo nawijak (pełna rolka lub odklejak z nawijakiem podkładu)'],
      ['RFID', 'UHF EPC gen. 2 wersja 2.1, ISO/IEC 18000-63 — montaż u użytkownika'],
      ['Temperatura pracy', '5–40°C (termotransfer); 0–40°C (termiczna)'],
      ['Zasilanie', '90–265 V, 250 W'],
      ['Wymiary (D×S×W)', '505 × 342 × 396 mm'],
      ['Waga', '26 kg'],
      ['Języki', 'ZPL, ZPL II'],
      ['Stan', 'Nowy, oryginalny'],
      ['Gwarancja', '24 miesiące'],
    ],
  },
}

export const trescKarty = (slug: string): TrescKarty | undefined => TRESC_KART[slug]
