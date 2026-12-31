'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Header from '@/components/Header'
import { 
  Play, 
  Clock, 
  Filter,
  Printer,
  Smartphone,
  ScanBarcode,
  Search,
  ChevronRight,
  PlayCircle,
  X,
  Tablet
} from 'lucide-react'

type VideoCategory = 'wszystkie' | 'drukarki' | 'terminale' | 'skanery'

interface Video {
  id: string
  title: string
  description: string
  youtubeId: string
  thumbnail: string
  duration: string
  category: VideoCategory
  tags: string[]
  featured?: boolean
  /** Data publikacji na YouTube (RRRR-MM-DD) do danych strukturalnych */
  dodano?: string
}

// Filmy poradnikowe - prawdziwe materiały serwisowe
const videos: Video[] = [
  {
    id: '184',
    title: 'Zebra ZD220d miga na czerwono, chociaż etykiety są w środku: ustaw czujnik',
    description: 'Zebra ZD220d miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, ustawić żółty czujnik (przerwa: środek, czarny znacznik: pod nim), wyczyścić go i zrobić kalibrację przyciskiem.',
    youtubeId: 'ALUPPAwvAD8',
    thumbnail: '/wideo/zd220d-brak-etykiet.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD220d', 'czerwona dioda', 'Media Out', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-24',
    featured: true
  },
  // Usterki ZD620 i ZD621: jeden film na usterkę i model
  {
    id: '393',
    title: 'Zebra ZD620d: błąd Media Out, brak etykiet',
    description: 'Zebra ZD620d świeci na czerwono i zgłasza Media Out, chociaż etykiety są w środku. Jak znaleźć brakującą etykietę, ustawić żółty czujnik, dosunąć prowadnice i zrobić kalibrację przyciskami pauzy i anulowania.',
    youtubeId: '6mOkvn7KWVI',
    thumbnail: '/wideo/zd620d-brak-etykiet.jpg',
    duration: '1:06',
    category: 'drukarki',
    tags: ['ZD620d', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-30',
    featured: true
  },
  {
    id: '394',
    title: 'Zebra ZD620d: błąd Head Open, otwarta głowica',
    description: 'Zebra ZD620d zgłasza Head Open, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'zI_s7_5bK88',
    thumbnail: '/wideo/zd620d-otwarta-glowica.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620d', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-30'
  },
  {
    id: '395',
    title: 'Zebra ZD620d staje i świeci na żółto: Printhead Over Temp, przegrzana głowica',
    description: 'Zebra ZD620d staje w połowie pracy, świeci na żółto i pokazuje Printhead Over Temp. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: '6qCUduqiU_E',
    thumbnail: '/wideo/zd620d-przegrzana-glowica.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD620d', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-30'
  },
  {
    id: '396',
    title: 'Zebra ZD620d miga na żółto: Printhead Under Temp, za zimna głowica',
    description: 'Zebra ZD620d miga na żółto i pokazuje Printhead Under Temp: głowica jest za zimna. Jak bezpiecznie ogrzać drukarkę, dlaczego nie wolno używać suszarki i kiedy zepsuty jest czujnik temperatury w głowicy.',
    youtubeId: 'GwgvXvFDjLY',
    thumbnail: '/wideo/zd620d-zimna-glowica.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZD620d', 'żółta dioda', 'zimna głowica', 'czujnik temperatury', 'magazyn zimą'],
    dodano: '2026-12-30'
  },
  {
    id: '397',
    title: 'Zebra ZD620d: dwie diody migają na czerwono, drukarka wyłączyła głowicę',
    description: 'W Zebrze ZD620d dwie diody migają na czerwono, a ekran pokazuje Printhead Shutdown: drukarka wyłączyła głowicę. Jak ją ostudzić, uruchomić ponownie, wydrukować etykietę na próbę i kiedy wysłać do serwisu.',
    youtubeId: 'bhykE8vWV0g',
    thumbnail: '/wideo/zd620d-awaria-glowicy.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZD620d', 'czerwona dioda', 'awaria głowicy', 'przegrzanie'],
    dodano: '2026-12-30'
  },
  {
    id: '398',
    title: 'Zebra ZD620d: czerwona dioda po wymianie głowicy, nierozpoznana głowica',
    description: 'Zebra ZD620d świeci na czerwono po wymianie głowicy. Jak odróżnić nieoryginalną głowicę od źle wpiętej wtyczki, docisnąć zatrzask, sprawdzić 203 i 300 dpi oraz dlaczego nie wolno wpinać głowicy pod prądem.',
    youtubeId: 'h-67JbMalBE',
    thumbnail: '/wideo/zd620d-nie-rozpoznaje-glowicy.jpg',
    duration: '1:05',
    category: 'drukarki',
    tags: ['ZD620d', 'czerwona dioda', 'wymiana głowicy', '203 dpi', '300 dpi'],
    dodano: '2026-12-30'
  },
  {
    id: '399',
    title: 'Zebra ZD620d: Cut Error, zacięty obcinak',
    description: 'Zebra ZD620d z obcinakiem świeci na czerwono i pokazuje Cut Error: nóż stanął w połowie drogi. Jak bezpiecznie uruchomić drukarkę ponownie, czego nie wkładać do szczeliny i jak ustawić cięcie w przerwie.',
    youtubeId: 'qjZBAbfgIHo',
    thumbnail: '/wideo/zd620d-blad-obcinaka.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD620d', 'czerwona dioda', 'obcinak', 'gilotyna', 'nóż'],
    dodano: '2026-12-30'
  },
  {
    id: '400',
    title: 'Zebra ZD620d: komunikat Out Of Memory, brak pamięci',
    description: 'Zebra ZD620d pokazuje Out Of Memory: w pamięci zabrakło miejsca. Jak sprawdzić szerokość etykiety w sterowniku, zmniejszyć projekt, usunąć stare grafiki i czcionki oraz opróżnić pamięć roboczą drukarki.',
    youtubeId: '_rwGvIlDgto',
    thumbnail: '/wideo/zd620d-brak-pamieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZD620d', 'żółta dioda', 'Out Of Memory', 'brak pamięci', 'grafiki i czcionki'],
    dodano: '2026-12-30'
  },
  {
    id: '401',
    title: 'Zebra ZD620d nie drukuje, druga dioda świeci na żółto: pauza',
    description: 'Zebra ZD620d nie drukuje, a druga dioda świeci na żółto: druk jest zatrzymany. Jak wznowić go przyciskiem pauzy, sprawdzić pokrywę, skasować stare wydruki przyciskiem anulowania i kiedy winny jest panel.',
    youtubeId: 'KvTNipX93yo',
    thumbnail: '/wideo/zd620d-pauza.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD620d', 'żółta dioda', 'pauza', 'przycisk PAUSE', 'anulowanie wydruku'],
    dodano: '2026-12-30'
  },
  {
    id: '402',
    title: 'Zebra ZD620d nie włącza się, żadna dioda nie świeci: co sprawdzić',
    description: 'Zebra ZD620d nie włącza się i nie świeci żadna dioda. Oba kable zasilacza, zielona dioda na zasilaczu, podłączenie prosto do ściany, właściwy zasilacz i drukarka na podstawie z akumulatorem.',
    youtubeId: 'LYwVHzXxoqs',
    thumbnail: '/wideo/zd620d-nie-wlacza-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD620d', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-30'
  },
  {
    id: '403',
    title: 'Zebra ZD620d zawiesza się przy starcie, wszystkie diody świecą',
    description: 'Zebra ZD620d zawiesza się przy starcie: świecą wszystkie diody i nie gasną. Jak ją wyłączyć i uruchomić ponownie, przywrócić ustawienia fabryczne, zrobić kalibrację i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'fPTUgD3wouc',
    thumbnail: '/wideo/zd620d-zawieszona.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620d', 'zawiesza się', 'wszystkie diody', 'ustawienia fabryczne', 'firmware'],
    dodano: '2026-12-30'
  },
  {
    id: '404',
    title: 'Zebra ZD620d: akumulator świeci na czerwono i nie ładuje się',
    description: 'Akumulator w Zebrze ZD620d świeci na czerwono i się nie ładuje. Co znaczą kolory jego diody, gdzie podłączyć zasilacz, dlaczego ładowanie rusza dopiero poniżej 90% i kiedy akumulator trzeba wymienić.',
    youtubeId: 'Vd8hCSGFBNU',
    thumbnail: '/wideo/zd620d-akumulator-nie-laduje.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620d', 'akumulator', 'ładowanie', 'podstawa z akumulatorem'],
    dodano: '2026-12-30'
  },
  {
    id: '405',
    title: 'Zebra ZD620d nie drukuje, chociaż etykieta została wysłana',
    description: 'Komputer wysłał etykietę, a Zebra ZD620d nic nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po trzeciej diodzie, czy dane docierają, i wybrać w sterowniku właściwy port oraz wersję ZPL.',
    youtubeId: 'SeV1oCZ2B_w',
    thumbnail: '/wideo/zd620d-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD620d', 'nie drukuje', 'sterownik', 'ZPL', 'port drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '406',
    title: 'Zebra ZD620d gubi ustawienia po wyłączeniu',
    description: 'Zebra ZD620d po wyłączeniu gubi ustawienia. Jak porównać dwie etykiety z ustawieniami, sprawdzić, czy winny jest program, czy sterownik, przywrócić ustawienia fabryczne i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'NweK7LKx_Is',
    thumbnail: '/wideo/zd620d-nie-zapisuje-ustawien.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD620d', 'ustawienia', 'polecenie JUS', 'sterownik', 'ustawienia fabryczne'],
    dodano: '2026-12-30'
  },
  {
    id: '407',
    title: 'Komputer nie widzi drukarki Zebra ZD620d przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD620d podłączonej przez USB. Jak sprawdzić kabel, zainstalować Zebra Setup Utilities we właściwej kolejności, dodać drukarkę ręcznie i wydrukować etykietę testową.',
    youtubeId: 'IE4pXtIIdRk',
    thumbnail: '/wideo/zd620d-komputer-nie-widzi-drukarki.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620d', 'USB', 'sterownik', 'Zebra Setup Utilities', 'instalacja drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '408',
    title: 'Zebra ZD620d niewidoczna w sieci: kabel, dioda i adres IP',
    description: 'Zebry ZD620d nie widać w sieci. Co mówi piąta dioda, jak sprawdzić kabel, znaleźć adres na drugiej etykiecie z ustawieniami, włączyć DHCP, ustawić stały adres i dodać drukarkę w komputerze.',
    youtubeId: 'Cwwh03yIF1U',
    thumbnail: '/wideo/zd620d-brak-sieci.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620d', 'Ethernet', 'adres IP', 'DHCP', 'dioda sieci'],
    dodano: '2026-12-30'
  },
  {
    id: '409',
    title: 'Zebra ZD620d nie łączy się z Wi-Fi: co pokazuje dioda sieci',
    description: 'Zebra ZD620d nie łączy się z Wi-Fi. Co znaczą kolory piątej diody, jak wpisać nazwę sieci i hasło w programie Zebra Setup Utilities, dlaczego potrzebny jest reset sieci i kiedy winna jest karta Wi-Fi.',
    youtubeId: 'mF2l7vDkgpk',
    thumbnail: '/wideo/zd620d-wifi.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD620d', 'Wi-Fi', 'dioda sieci', 'Zebra Setup Utilities', 'nazwa sieci'],
    dodano: '2026-12-30'
  },
  {
    id: '410',
    title: 'Zebra ZD620d drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra ZD620d drukuje za jasno i kody ledwo widać. Jak wyczyścić głowicę alkoholem izopropylowym, ustawić zaczernienie i prędkość w sterowniku, porównać inną rolkę etykiet i kiedy głowica jest zużyta.',
    youtubeId: 'gJytbnwMGY8',
    thumbnail: '/wideo/zd620d-blady-wydruk.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD620d', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie'],
    dodano: '2026-12-30'
  },
  {
    id: '411',
    title: 'Zebra ZD620d: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Białe linie wzdłuż etykiety w Zebrze ZD620d. Jak wyczyścić głowicę i wałek, zrobić test przyciskiem wysuwu i rozpoznać, czy punkt na głowicy jest tylko brudny, czy spalony i trzeba ją wymienić.',
    youtubeId: 'VOwSPNTRW0w',
    thumbnail: '/wideo/zd620d-biale-linie.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD620d', 'białe linie', 'czyszczenie głowicy', 'spalony punkt', 'wymiana głowicy'],
    dodano: '2026-12-30'
  },
  {
    id: '412',
    title: 'Zebra ZD620d: kody kreskowe się nie skanują, ustawienie zaczernienia',
    description: 'Skaner nie czyta kodów kreskowych z Zebry ZD620d. Jak rozpoznać druk za ciemny i za jasny, wydrukować test jakości przyciskiem wysuwu, wpisać poprawkę zaczernienia w sterowniku i zostawić miejsce wokół kodu.',
    youtubeId: 'wUPvVDAfHSA',
    thumbnail: '/wideo/zd620d-kody-sie-nie-skanuja.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD620d', 'kod kreskowy', 'skaner', 'zaczernienie', 'test jakości druku'],
    dodano: '2026-12-30'
  },
  {
    id: '413',
    title: 'Zebra ZD620d drukuje puste etykiety: etykiety termiczne i próba paznokciem',
    description: 'Z Zebry ZD620d wychodzą puste etykiety. Jak paznokciem sprawdzić, czy etykiety są termiczne, ułożyć je stroną do druku w stronę głowicy, wyczyścić głowicę i wydrukować etykietę z ustawieniami.',
    youtubeId: 'bUDsmONjzoY',
    thumbnail: '/wideo/zd620d-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD620d', 'puste etykiety', 'biała etykieta', 'druk termiczny', 'test paznokciem'],
    dodano: '2026-12-30'
  },
  {
    id: '414',
    title: 'Zebra ZD620d pomija co drugą etykietę: czujnik i kalibracja',
    description: 'Zebra ZD620d zostawia pustą co drugą etykietę. Jak ustawić żółty czujnik na środku, zrobić kalibrację przyciskami pauzy i anulowania oraz wpisać w sterowniku etykiety z przerwami i właściwą wysokość.',
    youtubeId: 'NbgOHv9S9aU',
    thumbnail: '/wideo/zd620d-co-druga-etykieta.jpg',
    duration: '0:47',
    category: 'drukarki',
    tags: ['ZD620d', 'pomija etykiety', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-30'
  },
  {
    id: '415',
    title: 'Zebra ZD620d: wydruk przesuwa się na następną etykietę',
    description: 'Zebra ZD620d drukuje z przesunięciem i tekst wchodzi na następną etykietę. Jak dosunąć prowadnice, ustawić czujnik, wyczyścić wałek, zrobić kalibrację i sprawdzić rozmiar etykiety w sterowniku.',
    youtubeId: 'hbKh8jtlm8E',
    thumbnail: '/wideo/zd620d-przesuniety-wydruk.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZD620d', 'przesunięty wydruk', 'wałek', 'kalibracja', 'rozmiar etykiety'],
    dodano: '2026-12-30'
  },
  {
    id: '416',
    title: 'Zebra ZD620d nie odkleja etykiet: jak przewlec podkład przez odklejak',
    description: 'Zebra ZD620d z odklejakiem nie oddziela etykiet od podkładu. Jak ustawić odklejanie w sterowniku, otworzyć drzwiczki złotym zatrzaskiem, przeprowadzić i napiąć podkład oraz wyczyścić krawędź i czujnik.',
    youtubeId: 'zaYLr1skIZQ',
    thumbnail: '/wideo/zd620d-nie-odkleja-etykiet.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD620d', 'odklejak', 'Peel-Off', 'podkład etykiet'],
    dodano: '2026-12-30'
  },
  {
    id: '417',
    title: 'Zebra ZD620t: błąd Media Out, brak etykiet',
    description: 'Zebra ZD620t świeci na czerwono i zgłasza Media Out, chociaż etykiety są w środku. Jak znaleźć brakującą etykietę, ustawić żółty czujnik, dosunąć prowadnice i zrobić kalibrację przyciskami pauzy i anulowania.',
    youtubeId: 'vc0g3grpQ-k',
    thumbnail: '/wideo/zd620t-brak-etykiet.jpg',
    duration: '1:06',
    category: 'drukarki',
    tags: ['ZD620t', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-30'
  },
  {
    id: '418',
    title: 'Zebra ZD620t: błąd Ribbon Out, jak założyć nową taśmę barwiącą',
    description: 'W Zebrze ZD620t skończyła się taśma barwiąca i jest komunikat Ribbon Out. Jak przełożyć pustą gilzę z dołu na górę, założyć nową rolkę na dół, przeprowadzić taśmę przed głowicą i dokończyć wydruk.',
    youtubeId: '4l1EgecWqOY',
    thumbnail: '/wideo/zd620t-brak-tasmy.jpg',
    duration: '1:04',
    category: 'drukarki',
    tags: ['ZD620t', 'czerwona dioda', 'Ribbon Out', 'brak taśmy', 'taśma barwiąca', 'ribbon'],
    dodano: '2026-12-30'
  },
  {
    id: '419',
    title: 'Zebra ZD620t: błąd Head Open, otwarta głowica',
    description: 'Zebra ZD620t zgłasza Head Open, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet, taśmę i pustą gilzę oraz kiedy winny jest czujnik pokrywy.',
    youtubeId: '7Zfqmtk3-oQ',
    thumbnail: '/wideo/zd620t-otwarta-glowica.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620t', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-30'
  },
  {
    id: '420',
    title: 'Zebra ZD620t staje i świeci na żółto: Printhead Over Temp, przegrzana głowica',
    description: 'Zebra ZD620t staje w połowie pracy, świeci na żółto i pokazuje Printhead Over Temp. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: 'r3l7tlR4ZUM',
    thumbnail: '/wideo/zd620t-przegrzana-glowica.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD620t', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-30'
  },
  {
    id: '421',
    title: 'Zebra ZD620t miga na żółto: Printhead Under Temp, za zimna głowica',
    description: 'Zebra ZD620t miga na żółto i pokazuje Printhead Under Temp: głowica jest za zimna. Jak bezpiecznie ogrzać drukarkę, dlaczego nie wolno używać suszarki i kiedy zepsuty jest czujnik temperatury w głowicy.',
    youtubeId: 'dFUx2I-NyhQ',
    thumbnail: '/wideo/zd620t-zimna-glowica.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZD620t', 'żółta dioda', 'zimna głowica', 'czujnik temperatury', 'magazyn zimą'],
    dodano: '2026-12-30'
  },
  {
    id: '422',
    title: 'Zebra ZD620t: dwie diody migają na czerwono, drukarka wyłączyła głowicę',
    description: 'W Zebrze ZD620t dwie diody migają na czerwono, a ekran pokazuje Printhead Shutdown: drukarka wyłączyła głowicę. Jak ją ostudzić, uruchomić ponownie, wydrukować etykietę na próbę i kiedy wysłać do serwisu.',
    youtubeId: 'biSCkfqDdus',
    thumbnail: '/wideo/zd620t-awaria-glowicy.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZD620t', 'czerwona dioda', 'awaria głowicy', 'przegrzanie'],
    dodano: '2026-12-30'
  },
  {
    id: '423',
    title: 'Zebra ZD620t: czerwona dioda po wymianie głowicy, nierozpoznana głowica',
    description: 'Zebra ZD620t świeci na czerwono po wymianie głowicy. Jak odróżnić nieoryginalną głowicę od źle wpiętej wtyczki, docisnąć zatrzask, sprawdzić 203 i 300 dpi oraz dlaczego nie wolno wpinać głowicy pod prądem.',
    youtubeId: 'gAzeuk2uwVo',
    thumbnail: '/wideo/zd620t-nie-rozpoznaje-glowicy.jpg',
    duration: '1:05',
    category: 'drukarki',
    tags: ['ZD620t', 'czerwona dioda', 'wymiana głowicy', '203 dpi', '300 dpi'],
    dodano: '2026-12-30'
  },
  {
    id: '424',
    title: 'Zebra ZD620t: Cut Error, zacięty obcinak',
    description: 'Zebra ZD620t z obcinakiem świeci na czerwono i pokazuje Cut Error: nóż stanął w połowie drogi. Jak bezpiecznie uruchomić drukarkę ponownie, czego nie wkładać do szczeliny i jak ustawić cięcie w przerwie.',
    youtubeId: 'Rfz455neESY',
    thumbnail: '/wideo/zd620t-blad-obcinaka.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD620t', 'czerwona dioda', 'obcinak', 'gilotyna', 'nóż'],
    dodano: '2026-12-30'
  },
  {
    id: '425',
    title: 'Zebra ZD620t: komunikat Out Of Memory, brak pamięci',
    description: 'Zebra ZD620t pokazuje Out Of Memory: w pamięci zabrakło miejsca. Jak sprawdzić szerokość etykiety w sterowniku, zmniejszyć projekt, usunąć stare grafiki i czcionki oraz opróżnić pamięć roboczą drukarki.',
    youtubeId: '3hHNx76J1X0',
    thumbnail: '/wideo/zd620t-brak-pamieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZD620t', 'żółta dioda', 'Out Of Memory', 'brak pamięci', 'grafiki i czcionki'],
    dodano: '2026-12-30'
  },
  {
    id: '426',
    title: 'Zebra ZD620t nie drukuje, druga dioda świeci na żółto: pauza',
    description: 'Zebra ZD620t nie drukuje, a druga dioda świeci na żółto: druk jest zatrzymany. Jak wznowić go przyciskiem pauzy, sprawdzić pokrywę, skasować stare wydruki przyciskiem anulowania i kiedy winny jest panel.',
    youtubeId: 'Hlki7X6YGnk',
    thumbnail: '/wideo/zd620t-pauza.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD620t', 'żółta dioda', 'pauza', 'przycisk PAUSE', 'anulowanie wydruku'],
    dodano: '2026-12-30'
  },
  {
    id: '427',
    title: 'Zebra ZD620t nie włącza się, żadna dioda nie świeci: co sprawdzić',
    description: 'Zebra ZD620t nie włącza się i nie świeci żadna dioda. Oba kable zasilacza, zielona dioda na zasilaczu, podłączenie prosto do ściany, właściwy zasilacz i drukarka na podstawie z akumulatorem.',
    youtubeId: 'r44ByYbSqWY',
    thumbnail: '/wideo/zd620t-nie-wlacza-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD620t', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-30'
  },
  {
    id: '428',
    title: 'Zebra ZD620t zawiesza się przy starcie, wszystkie diody świecą',
    description: 'Zebra ZD620t zawiesza się przy starcie: świecą wszystkie diody i nie gasną. Jak ją wyłączyć i uruchomić ponownie, przywrócić ustawienia fabryczne, zrobić kalibrację i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'f4cKxdj2WRA',
    thumbnail: '/wideo/zd620t-zawieszona.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620t', 'zawiesza się', 'wszystkie diody', 'ustawienia fabryczne', 'firmware'],
    dodano: '2026-12-30'
  },
  {
    id: '429',
    title: 'Zebra ZD620t: akumulator świeci na czerwono i nie ładuje się',
    description: 'Akumulator w Zebrze ZD620t świeci na czerwono i się nie ładuje. Co znaczą kolory jego diody, gdzie podłączyć zasilacz, dlaczego ładowanie rusza dopiero poniżej 90% i kiedy akumulator trzeba wymienić.',
    youtubeId: 'lUHTPR1G1SU',
    thumbnail: '/wideo/zd620t-akumulator-nie-laduje.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620t', 'akumulator', 'ładowanie', 'podstawa z akumulatorem'],
    dodano: '2026-12-30'
  },
  {
    id: '430',
    title: 'Zebra ZD620t nie drukuje, chociaż etykieta została wysłana',
    description: 'Komputer wysłał etykietę, a Zebra ZD620t nic nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po trzeciej diodzie, czy dane docierają, i wybrać w sterowniku właściwy port oraz wersję ZPL.',
    youtubeId: 'GpDlUqEnIa0',
    thumbnail: '/wideo/zd620t-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD620t', 'nie drukuje', 'sterownik', 'ZPL', 'port drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '431',
    title: 'Zebra ZD620t gubi ustawienia po wyłączeniu',
    description: 'Zebra ZD620t po wyłączeniu gubi ustawienia. Jak porównać dwie etykiety z ustawieniami, sprawdzić, czy winny jest program, czy sterownik, przywrócić ustawienia fabryczne i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'LiE0hoVK4XU',
    thumbnail: '/wideo/zd620t-nie-zapisuje-ustawien.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD620t', 'ustawienia', 'polecenie JUS', 'sterownik', 'ustawienia fabryczne'],
    dodano: '2026-12-30'
  },
  {
    id: '432',
    title: 'Komputer nie widzi drukarki Zebra ZD620t przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD620t podłączonej przez USB. Jak sprawdzić kabel, zainstalować Zebra Setup Utilities we właściwej kolejności, dodać drukarkę ręcznie i wydrukować etykietę testową.',
    youtubeId: '4xkR-9Q1PZ4',
    thumbnail: '/wideo/zd620t-komputer-nie-widzi-drukarki.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620t', 'USB', 'sterownik', 'Zebra Setup Utilities', 'instalacja drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '433',
    title: 'Zebra ZD620t niewidoczna w sieci: kabel, dioda i adres IP',
    description: 'Zebry ZD620t nie widać w sieci. Co mówi piąta dioda, jak sprawdzić kabel, znaleźć adres na drugiej etykiecie z ustawieniami, włączyć DHCP, ustawić stały adres i dodać drukarkę w komputerze.',
    youtubeId: 'zxBys_WkYe0',
    thumbnail: '/wideo/zd620t-brak-sieci.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD620t', 'Ethernet', 'adres IP', 'DHCP', 'dioda sieci'],
    dodano: '2026-12-30'
  },
  {
    id: '434',
    title: 'Zebra ZD620t nie łączy się z Wi-Fi: co pokazuje dioda sieci',
    description: 'Zebra ZD620t nie łączy się z Wi-Fi. Co znaczą kolory piątej diody, jak wpisać nazwę sieci i hasło w programie Zebra Setup Utilities, dlaczego potrzebny jest reset sieci i kiedy winna jest karta Wi-Fi.',
    youtubeId: 'upA9eiPtK2U',
    thumbnail: '/wideo/zd620t-wifi.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD620t', 'Wi-Fi', 'dioda sieci', 'Zebra Setup Utilities', 'nazwa sieci'],
    dodano: '2026-12-30'
  },
  {
    id: '435',
    title: 'Zebra ZD620t drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra ZD620t drukuje za jasno i kody ledwo widać. Jak wyczyścić głowicę alkoholem izopropylowym, ustawić zaczernienie i prędkość w sterowniku, dobrać taśmę do etykiet i kiedy głowica jest zużyta.',
    youtubeId: '6aoaJu6CRXo',
    thumbnail: '/wideo/zd620t-blady-wydruk.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD620t', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie'],
    dodano: '2026-12-30'
  },
  {
    id: '436',
    title: 'Zebra ZD620t: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Białe linie wzdłuż etykiety w Zebrze ZD620t. Jak wyczyścić głowicę i wałek, obejrzeć taśmę barwiącą, zrobić test przyciskiem wysuwu i rozpoznać, czy punkt na głowicy jest brudny, czy spalony.',
    youtubeId: 'UhIpn_cy6YA',
    thumbnail: '/wideo/zd620t-biale-linie.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD620t', 'białe linie', 'czyszczenie głowicy', 'spalony punkt', 'wymiana głowicy'],
    dodano: '2026-12-30'
  },
  {
    id: '437',
    title: 'Zebra ZD620t: marszczy się taśma barwiąca, ukośne kreski na etykiecie',
    description: 'Taśma barwiąca w Zebrze ZD620t się marszczy i na etykietach są ukośne jasne kreski. Jak ją napiąć górnym pokrętłem, sprawdzić wycięcia i średnicę gilz, założyć taśmę prosto i dobrać jej szerokość.',
    youtubeId: 'gxh6VRhXzMI',
    thumbnail: '/wideo/zd620t-marszczenie-tasmy.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD620t', 'taśma barwiąca', 'ribbon', 'ukośne kreski', 'gilza'],
    dodano: '2026-12-30'
  },
  {
    id: '438',
    title: 'Zebra ZD620t: wydruk się rozmazuje, czarne smugi na etykiecie',
    description: 'Druk z Zebry ZD620t schodzi pod palcem albo zostawia czarne smugi. Jak dobrać taśmę woskową lub żywiczną do etykiet, zmniejszyć prędkość i zaczernienie oraz wyczyścić głowicę i wałek.',
    youtubeId: 'NQPGEqNOPQ8',
    thumbnail: '/wideo/zd620t-wydruk-sie-rozmazuje.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD620t', 'rozmazany wydruk', 'czarne smugi', 'taśma żywiczna', 'taśma woskowa'],
    dodano: '2026-12-30'
  },
  {
    id: '439',
    title: 'Zebra ZD620t: kody kreskowe się nie skanują, ustawienie zaczernienia',
    description: 'Skaner nie czyta kodów kreskowych z Zebry ZD620t. Jak rozpoznać druk za ciemny i za jasny, wydrukować test jakości przyciskiem wysuwu, wpisać poprawkę zaczernienia w sterowniku i zostawić miejsce wokół kodu.',
    youtubeId: 'RHLVJbZdq2I',
    thumbnail: '/wideo/zd620t-kody-sie-nie-skanuja.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD620t', 'kod kreskowy', 'skaner', 'zaczernienie', 'test jakości druku'],
    dodano: '2026-12-30'
  },
  {
    id: '440',
    title: 'Zebra ZD620t drukuje puste etykiety: taśma barwiąca i rodzaj druku',
    description: 'Z Zebry ZD620t wychodzą puste etykiety. Jak sprawdzić taśmę barwiącą i jej stronę z farbą, ustawić w sterowniku druk termotransferowy albo termiczny i wydrukować na próbę etykietę z ustawieniami.',
    youtubeId: '752LucwFk9w',
    thumbnail: '/wideo/zd620t-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD620t', 'puste etykiety', 'biała etykieta', 'druk termiczny', 'test paznokciem'],
    dodano: '2026-12-30'
  },
  {
    id: '441',
    title: 'Zebra ZD620t pomija co drugą etykietę: czujnik i kalibracja',
    description: 'Zebra ZD620t zostawia pustą co drugą etykietę. Jak ustawić żółty czujnik na środku, zrobić kalibrację przyciskami pauzy i anulowania oraz wpisać w sterowniku etykiety z przerwami i właściwą wysokość.',
    youtubeId: 'Rb-Rsg3uEu0',
    thumbnail: '/wideo/zd620t-co-druga-etykieta.jpg',
    duration: '0:47',
    category: 'drukarki',
    tags: ['ZD620t', 'pomija etykiety', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-30'
  },
  {
    id: '442',
    title: 'Zebra ZD620t: wydruk przesuwa się na następną etykietę',
    description: 'Zebra ZD620t drukuje z przesunięciem i tekst wchodzi na następną etykietę. Jak dosunąć prowadnice, ustawić czujnik, wyczyścić wałek, zrobić kalibrację i sprawdzić rozmiar etykiety w sterowniku.',
    youtubeId: 'gUFkllfoxOQ',
    thumbnail: '/wideo/zd620t-przesuniety-wydruk.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZD620t', 'przesunięty wydruk', 'wałek', 'kalibracja', 'rozmiar etykiety'],
    dodano: '2026-12-30'
  },
  {
    id: '443',
    title: 'Zebra ZD620t nie odkleja etykiet: jak przewlec podkład przez odklejak',
    description: 'Zebra ZD620t z odklejakiem nie oddziela etykiet od podkładu. Jak ustawić odklejanie w sterowniku, otworzyć drzwiczki złotym zatrzaskiem, przeprowadzić i napiąć podkład oraz wyczyścić krawędź i czujnik.',
    youtubeId: 'vON9cyqJ0OA',
    thumbnail: '/wideo/zd620t-nie-odkleja-etykiet.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD620t', 'odklejak', 'Peel-Off', 'podkład etykiet'],
    dodano: '2026-12-30'
  },
  {
    id: '444',
    title: 'Zebra ZD621d: błąd Media Out, brak etykiet',
    description: 'Zebra ZD621d świeci na czerwono i zgłasza Media Out, chociaż etykiety są w środku. Jak znaleźć brakującą etykietę, ustawić żółty czujnik, dosunąć prowadnice i zrobić kalibrację przyciskami pauzy i anulowania.',
    youtubeId: 'nqo_vtMp6eo',
    thumbnail: '/wideo/zd621d-brak-etykiet.jpg',
    duration: '1:06',
    category: 'drukarki',
    tags: ['ZD621d', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-30'
  },
  {
    id: '445',
    title: 'Zebra ZD621d: błąd Head Open, otwarta głowica',
    description: 'Zebra ZD621d zgłasza Head Open, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'PHA7wAjIpvY',
    thumbnail: '/wideo/zd621d-otwarta-glowica.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621d', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-30'
  },
  {
    id: '446',
    title: 'Zebra ZD621d staje i świeci na żółto: Head Over Temp, przegrzana głowica',
    description: 'Zebra ZD621d staje w połowie pracy, świeci na żółto i pokazuje Head Over Temp. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: '7GG-qBgwwMI',
    thumbnail: '/wideo/zd621d-przegrzana-glowica.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD621d', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-30'
  },
  {
    id: '447',
    title: 'Zebra ZD621d miga na żółto: Head Under Temp, za zimna głowica',
    description: 'Zebra ZD621d miga na żółto i pokazuje Head Under Temp: głowica jest za zimna. Jak bezpiecznie ogrzać drukarkę, dlaczego nie wolno używać suszarki i kiedy zepsuty jest czujnik temperatury w głowicy.',
    youtubeId: 'KEbT-5pEZQY',
    thumbnail: '/wideo/zd621d-zimna-glowica.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZD621d', 'żółta dioda', 'zimna głowica', 'czujnik temperatury', 'magazyn zimą'],
    dodano: '2026-12-30'
  },
  {
    id: '448',
    title: 'Zebra ZD621d: dwie diody migają na czerwono, drukarka wyłączyła głowicę',
    description: 'W Zebrze ZD621d pierwsza i druga dioda migają na czerwono: drukarka wyłączyła głowicę. Jak ją ostudzić, uruchomić ponownie, wydrukować jedną etykietę na próbę i kiedy wysłać drukarkę do serwisu.',
    youtubeId: 'h9Ol-jvri3k',
    thumbnail: '/wideo/zd621d-awaria-glowicy.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZD621d', 'czerwona dioda', 'awaria głowicy', 'przegrzanie'],
    dodano: '2026-12-30'
  },
  {
    id: '449',
    title: 'Zebra ZD621d: czerwona dioda po wymianie głowicy, nierozpoznana głowica',
    description: 'Zebra ZD621d świeci na czerwono po wymianie głowicy. Jak odróżnić nieoryginalną głowicę od źle wpiętej wtyczki, docisnąć zatrzask, sprawdzić 203 i 300 dpi oraz dlaczego nie wolno wpinać głowicy pod prądem.',
    youtubeId: 'GHPmWFo4aOY',
    thumbnail: '/wideo/zd621d-nie-rozpoznaje-glowicy.jpg',
    duration: '1:05',
    category: 'drukarki',
    tags: ['ZD621d', 'czerwona dioda', 'wymiana głowicy', '203 dpi', '300 dpi'],
    dodano: '2026-12-30'
  },
  {
    id: '450',
    title: 'Zebra ZD621d: Cutter Error, zacięty obcinak',
    description: 'Zebra ZD621d z obcinakiem świeci na czerwono i pokazuje Cutter Error: nóż stanął w połowie drogi. Jak bezpiecznie uruchomić drukarkę ponownie, czego nie wkładać do szczeliny i jak ustawić cięcie w przerwie.',
    youtubeId: 'EJoHtp77Sew',
    thumbnail: '/wideo/zd621d-blad-obcinaka.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD621d', 'czerwona dioda', 'obcinak', 'gilotyna', 'nóż'],
    dodano: '2026-12-30'
  },
  {
    id: '451',
    title: 'Zebra ZD621d: komunikat Out Of Memory, brak pamięci',
    description: 'Zebra ZD621d pokazuje Out Of Memory: w pamięci zabrakło miejsca. Jak sprawdzić szerokość etykiety w sterowniku, zmniejszyć projekt, usunąć stare grafiki i czcionki oraz opróżnić pamięć roboczą drukarki.',
    youtubeId: 'Bo1kZQGqa8g',
    thumbnail: '/wideo/zd621d-brak-pamieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZD621d', 'żółta dioda', 'Out Of Memory', 'brak pamięci', 'grafiki i czcionki'],
    dodano: '2026-12-30'
  },
  {
    id: '452',
    title: 'Zebra ZD621d nie drukuje, druga dioda świeci na żółto: pauza',
    description: 'Zebra ZD621d nie drukuje, a druga dioda świeci na żółto: druk jest zatrzymany. Jak wznowić go przyciskiem pauzy, sprawdzić pokrywę, skasować stare wydruki przyciskiem anulowania i kiedy winny jest panel.',
    youtubeId: 'syeesCRgxfA',
    thumbnail: '/wideo/zd621d-pauza.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD621d', 'żółta dioda', 'pauza', 'przycisk PAUSE', 'anulowanie wydruku'],
    dodano: '2026-12-30'
  },
  {
    id: '453',
    title: 'Zebra ZD621d nie włącza się, żadna dioda nie świeci: co sprawdzić',
    description: 'Zebra ZD621d nie włącza się i nie świeci żadna dioda. Oba kable zasilacza, zielona dioda na zasilaczu, podłączenie prosto do ściany, właściwy zasilacz i drukarka na podstawie z akumulatorem.',
    youtubeId: 'qo4MJ8_wiX0',
    thumbnail: '/wideo/zd621d-nie-wlacza-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD621d', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-30'
  },
  {
    id: '454',
    title: 'Zebra ZD621d zawiesza się przy starcie, wszystkie diody świecą',
    description: 'Zebra ZD621d zawiesza się przy starcie: świecą wszystkie diody i nie gasną. Jak ją wyłączyć i uruchomić ponownie, przywrócić ustawienia fabryczne, zrobić kalibrację i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'ZuKyuxN8mo0',
    thumbnail: '/wideo/zd621d-zawieszona.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621d', 'zawiesza się', 'wszystkie diody', 'ustawienia fabryczne', 'firmware'],
    dodano: '2026-12-30'
  },
  {
    id: '455',
    title: 'Zebra ZD621d: akumulator świeci na czerwono i nie ładuje się',
    description: 'Akumulator w Zebrze ZD621d świeci na czerwono i się nie ładuje. Co znaczą kolory jego diody, gdzie podłączyć zasilacz, dlaczego ładowanie rusza dopiero poniżej 90% i kiedy akumulator trzeba wymienić.',
    youtubeId: 'wyyd7zHoSd4',
    thumbnail: '/wideo/zd621d-akumulator-nie-laduje.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621d', 'akumulator', 'ładowanie', 'podstawa z akumulatorem'],
    dodano: '2026-12-30'
  },
  {
    id: '456',
    title: 'Zebra ZD621d: ekran dotykowy nie reaguje, kalibracja ekranu',
    description: 'Ekran dotykowy w Zebrze ZD621d nie reaguje albo reaguje obok palca. Jak go wyczyścić, uruchomić drukarkę ponownie, zrobić kalibrację ekranu i dlaczego na czas naprawy można dalej drukować.',
    youtubeId: 'OTJqCR5TjAU',
    thumbnail: '/wideo/zd621d-ekran-nie-reaguje.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD621d', 'ekran dotykowy', 'kalibracja ekranu', 'menu drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '457',
    title: 'Zebra ZD621d: hasło na ekranie, hasło fabryczne i zmiana',
    description: 'Ekran w Zebrze ZD621d pyta o hasło, którego nikt nie zna. Kiedy działa fabryczne 1234, co się zmieniło w drukarkach kupionych po 1 sierpnia 2025 roku, gdzie ustawić nowe hasło i czym jest tryb chroniony.',
    youtubeId: '8N_UDAQlgV4',
    thumbnail: '/wideo/zd621d-haslo-panelu.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD621d', 'hasło', 'tryb chroniony', '1234', 'dyrektywa RED'],
    dodano: '2026-12-30'
  },
  {
    id: '458',
    title: 'Zebra ZD621d nie drukuje, chociaż etykieta została wysłana',
    description: 'Komputer wysłał etykietę, a Zebra ZD621d nic nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po trzeciej diodzie, czy dane docierają, i wybrać w sterowniku właściwy port oraz wersję ZPL.',
    youtubeId: 'dwmK7EEnq9U',
    thumbnail: '/wideo/zd621d-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD621d', 'nie drukuje', 'sterownik', 'ZPL', 'port drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '459',
    title: 'Zebra ZD621d gubi ustawienia po wyłączeniu',
    description: 'Zebra ZD621d po wyłączeniu gubi ustawienia. Jak porównać dwie etykiety z ustawieniami, sprawdzić, czy winny jest program, czy sterownik, przywrócić ustawienia fabryczne i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'PVCncgLshcs',
    thumbnail: '/wideo/zd621d-nie-zapisuje-ustawien.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD621d', 'ustawienia', 'polecenie JUS', 'sterownik', 'ustawienia fabryczne'],
    dodano: '2026-12-30'
  },
  {
    id: '460',
    title: 'Komputer nie widzi drukarki Zebra ZD621d przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD621d podłączonej przez USB. Jak sprawdzić kabel, zainstalować Zebra Setup Utilities we właściwej kolejności, dodać drukarkę ręcznie i wydrukować etykietę testową.',
    youtubeId: '8fdI-UTLchs',
    thumbnail: '/wideo/zd621d-komputer-nie-widzi-drukarki.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621d', 'USB', 'sterownik', 'Zebra Setup Utilities', 'instalacja drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '461',
    title: 'Zebra ZD621d niewidoczna w sieci: kabel, dioda i adres IP',
    description: 'Zebry ZD621d nie widać w sieci. Co mówi piąta dioda, jak sprawdzić kabel, znaleźć adres na drugiej etykiecie z ustawieniami, włączyć DHCP i co zrobić, gdy opcje sieci blokuje hasło trybu chronionego.',
    youtubeId: 'zR9GxFVpxdM',
    thumbnail: '/wideo/zd621d-brak-sieci.jpg',
    duration: '1:03',
    category: 'drukarki',
    tags: ['ZD621d', 'Ethernet', 'adres IP', 'DHCP', 'dioda sieci'],
    dodano: '2026-12-30'
  },
  {
    id: '462',
    title: 'Zebra ZD621d nie łączy się z Wi-Fi: co pokazuje dioda sieci',
    description: 'Zebra ZD621d nie łączy się z Wi-Fi. Co znaczą kolory piątej diody, jak wpisać nazwę sieci i hasło w programie Zebra Setup Utilities, kiedy potrzebne jest hasło trybu chronionego i kiedy winna jest karta Wi-Fi.',
    youtubeId: 'NznvFP1BBFc',
    thumbnail: '/wideo/zd621d-wifi.jpg',
    duration: '1:02',
    category: 'drukarki',
    tags: ['ZD621d', 'Wi-Fi', 'dioda sieci', 'Zebra Setup Utilities', 'nazwa sieci'],
    dodano: '2026-12-30'
  },
  {
    id: '463',
    title: 'Zebra ZD621d drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra ZD621d drukuje za jasno i kody ledwo widać. Jak wyczyścić głowicę alkoholem izopropylowym, ustawić zaczernienie i prędkość w sterowniku, porównać inną rolkę etykiet i kiedy głowica jest zużyta.',
    youtubeId: 'OsnlIm9nag8',
    thumbnail: '/wideo/zd621d-blady-wydruk.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD621d', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie'],
    dodano: '2026-12-30'
  },
  {
    id: '464',
    title: 'Zebra ZD621d: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Białe linie wzdłuż etykiety w Zebrze ZD621d. Jak wyczyścić głowicę i wałek, zrobić test przyciskiem wysuwu i rozpoznać, czy punkt na głowicy jest tylko brudny, czy spalony i trzeba ją wymienić.',
    youtubeId: 'Bau2ilrwlo4',
    thumbnail: '/wideo/zd621d-biale-linie.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZD621d', 'białe linie', 'czyszczenie głowicy', 'spalony punkt', 'wymiana głowicy'],
    dodano: '2026-12-30'
  },
  {
    id: '465',
    title: 'Zebra ZD621d: kody kreskowe się nie skanują, ustawienie zaczernienia',
    description: 'Skaner nie czyta kodów kreskowych z Zebry ZD621d. Jak rozpoznać druk za ciemny i za jasny, wydrukować test jakości przyciskiem wysuwu, wpisać poprawkę zaczernienia w sterowniku i zostawić miejsce wokół kodu.',
    youtubeId: 'SK62s0v8CF4',
    thumbnail: '/wideo/zd621d-kody-sie-nie-skanuja.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD621d', 'kod kreskowy', 'skaner', 'zaczernienie', 'test jakości druku'],
    dodano: '2026-12-30'
  },
  {
    id: '466',
    title: 'Zebra ZD621d drukuje puste etykiety: etykiety termiczne i próba paznokciem',
    description: 'Z Zebry ZD621d wychodzą puste etykiety. Jak paznokciem sprawdzić, czy etykiety są termiczne, ułożyć je stroną do druku w stronę głowicy, wyczyścić głowicę i wydrukować etykietę z ustawieniami.',
    youtubeId: '2t5nbIlvypo',
    thumbnail: '/wideo/zd621d-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD621d', 'puste etykiety', 'biała etykieta', 'druk termiczny', 'test paznokciem'],
    dodano: '2026-12-30'
  },
  {
    id: '467',
    title: 'Zebra ZD621d pomija co drugą etykietę: czujnik i kalibracja',
    description: 'Zebra ZD621d zostawia pustą co drugą etykietę. Jak ustawić żółty czujnik na środku, zrobić kalibrację przyciskami pauzy i anulowania oraz wpisać w sterowniku etykiety z przerwami i właściwą wysokość.',
    youtubeId: 'IqFnzVWPYF4',
    thumbnail: '/wideo/zd621d-co-druga-etykieta.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZD621d', 'pomija etykiety', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-30'
  },
  {
    id: '468',
    title: 'Zebra ZD621d: wydruk przesuwa się na następną etykietę',
    description: 'Zebra ZD621d drukuje z przesunięciem i tekst wchodzi na następną etykietę. Jak dosunąć prowadnice, ustawić czujnik, wyczyścić wałek, zrobić kalibrację i sprawdzić rozmiar etykiety w sterowniku.',
    youtubeId: 'G8Syh3dtUeY',
    thumbnail: '/wideo/zd621d-przesuniety-wydruk.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZD621d', 'przesunięty wydruk', 'wałek', 'kalibracja', 'rozmiar etykiety'],
    dodano: '2026-12-30'
  },
  {
    id: '469',
    title: 'Zebra ZD621d nie odkleja etykiet: jak przewlec podkład przez odklejak',
    description: 'Zebra ZD621d z odklejakiem nie oddziela etykiet od podkładu. Jak ustawić odklejanie w sterowniku, otworzyć drzwiczki złotym zatrzaskiem, przeprowadzić i napiąć podkład oraz wyczyścić krawędź i czujnik.',
    youtubeId: 'c-BlUOP4ja8',
    thumbnail: '/wideo/zd621d-nie-odkleja-etykiet.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD621d', 'odklejak', 'Peel-Off', 'podkład etykiet'],
    dodano: '2026-12-30'
  },
  {
    id: '470',
    title: 'Zebra ZD621t: błąd Media Out, brak etykiet',
    description: 'Zebra ZD621t świeci na czerwono i zgłasza Media Out, chociaż etykiety są w środku. Jak znaleźć brakującą etykietę, ustawić żółty czujnik, dosunąć prowadnice i zrobić kalibrację przyciskami pauzy i anulowania.',
    youtubeId: 'zPHTQYo1PaI',
    thumbnail: '/wideo/zd621t-brak-etykiet.jpg',
    duration: '1:06',
    category: 'drukarki',
    tags: ['ZD621t', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-30'
  },
  {
    id: '471',
    title: 'Zebra ZD621t: błąd Ribbon Out, jak założyć nową taśmę barwiącą',
    description: 'W Zebrze ZD621t skończyła się taśma barwiąca i jest komunikat Ribbon Out. Jak przełożyć pustą gilzę z dołu na górę, założyć nową rolkę na dół, przeprowadzić taśmę przed głowicą i dokończyć wydruk.',
    youtubeId: 'ArFf1DK-JuI',
    thumbnail: '/wideo/zd621t-brak-tasmy.jpg',
    duration: '1:04',
    category: 'drukarki',
    tags: ['ZD621t', 'czerwona dioda', 'Ribbon Out', 'brak taśmy', 'taśma barwiąca', 'ribbon'],
    dodano: '2026-12-30'
  },
  {
    id: '472',
    title: 'Zebra ZD621t: błąd Head Open, otwarta głowica',
    description: 'Zebra ZD621t zgłasza Head Open, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet, taśmę i pustą gilzę oraz kiedy winny jest czujnik pokrywy.',
    youtubeId: '5NMsI1zB08U',
    thumbnail: '/wideo/zd621t-otwarta-glowica.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621t', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-30'
  },
  {
    id: '473',
    title: 'Zebra ZD621t staje i świeci na żółto: Head Over Temp, przegrzana głowica',
    description: 'Zebra ZD621t staje w połowie pracy, świeci na żółto i pokazuje Head Over Temp. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: 'Rbso49L9-W0',
    thumbnail: '/wideo/zd621t-przegrzana-glowica.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZD621t', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-30'
  },
  {
    id: '474',
    title: 'Zebra ZD621t miga na żółto: Head Under Temp, za zimna głowica',
    description: 'Zebra ZD621t miga na żółto i pokazuje Head Under Temp: głowica jest za zimna. Jak bezpiecznie ogrzać drukarkę, dlaczego nie wolno używać suszarki i kiedy zepsuty jest czujnik temperatury w głowicy.',
    youtubeId: 'sP8EjBO5e8g',
    thumbnail: '/wideo/zd621t-zimna-glowica.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZD621t', 'żółta dioda', 'zimna głowica', 'czujnik temperatury', 'magazyn zimą'],
    dodano: '2026-12-30'
  },
  {
    id: '475',
    title: 'Zebra ZD621t: dwie diody migają na czerwono, drukarka wyłączyła głowicę',
    description: 'W Zebrze ZD621t pierwsza i druga dioda migają na czerwono: drukarka wyłączyła głowicę. Jak ją ostudzić, uruchomić ponownie, wydrukować jedną etykietę na próbę i kiedy wysłać drukarkę do serwisu.',
    youtubeId: 'W_lHKckINVY',
    thumbnail: '/wideo/zd621t-awaria-glowicy.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZD621t', 'czerwona dioda', 'awaria głowicy', 'przegrzanie'],
    dodano: '2026-12-30'
  },
  {
    id: '476',
    title: 'Zebra ZD621t: czerwona dioda po wymianie głowicy, nierozpoznana głowica',
    description: 'Zebra ZD621t świeci na czerwono po wymianie głowicy. Jak odróżnić nieoryginalną głowicę od źle wpiętej wtyczki, docisnąć zatrzask, sprawdzić 203 i 300 dpi oraz dlaczego nie wolno wpinać głowicy pod prądem.',
    youtubeId: 'IqGFUoB4Q_c',
    thumbnail: '/wideo/zd621t-nie-rozpoznaje-glowicy.jpg',
    duration: '1:05',
    category: 'drukarki',
    tags: ['ZD621t', 'czerwona dioda', 'wymiana głowicy', '203 dpi', '300 dpi'],
    dodano: '2026-12-30'
  },
  {
    id: '477',
    title: 'Zebra ZD621t: Cutter Error, zacięty obcinak',
    description: 'Zebra ZD621t z obcinakiem świeci na czerwono i pokazuje Cutter Error: nóż stanął w połowie drogi. Jak bezpiecznie uruchomić drukarkę ponownie, czego nie wkładać do szczeliny i jak ustawić cięcie w przerwie.',
    youtubeId: 'efXVr76hS1E',
    thumbnail: '/wideo/zd621t-blad-obcinaka.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD621t', 'czerwona dioda', 'obcinak', 'gilotyna', 'nóż'],
    dodano: '2026-12-30'
  },
  {
    id: '478',
    title: 'Zebra ZD621t: komunikat Out Of Memory, brak pamięci',
    description: 'Zebra ZD621t pokazuje Out Of Memory: w pamięci zabrakło miejsca. Jak sprawdzić szerokość etykiety w sterowniku, zmniejszyć projekt, usunąć stare grafiki i czcionki oraz opróżnić pamięć roboczą drukarki.',
    youtubeId: 'SP6nyRXP6ks',
    thumbnail: '/wideo/zd621t-brak-pamieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZD621t', 'żółta dioda', 'Out Of Memory', 'brak pamięci', 'grafiki i czcionki'],
    dodano: '2026-12-30'
  },
  {
    id: '479',
    title: 'Zebra ZD621t nie drukuje, druga dioda świeci na żółto: pauza',
    description: 'Zebra ZD621t nie drukuje, a druga dioda świeci na żółto: druk jest zatrzymany. Jak wznowić go przyciskiem pauzy, sprawdzić pokrywę, skasować stare wydruki przyciskiem anulowania i kiedy winny jest panel.',
    youtubeId: 'qRGe6oXtdb0',
    thumbnail: '/wideo/zd621t-pauza.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD621t', 'żółta dioda', 'pauza', 'przycisk PAUSE', 'anulowanie wydruku'],
    dodano: '2026-12-30'
  },
  {
    id: '480',
    title: 'Zebra ZD621t nie włącza się, żadna dioda nie świeci: co sprawdzić',
    description: 'Zebra ZD621t nie włącza się i nie świeci żadna dioda. Oba kable zasilacza, zielona dioda na zasilaczu, podłączenie prosto do ściany, właściwy zasilacz i drukarka na podstawie z akumulatorem.',
    youtubeId: 'yfXRHKeb4KM',
    thumbnail: '/wideo/zd621t-nie-wlacza-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD621t', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-30'
  },
  {
    id: '481',
    title: 'Zebra ZD621t zawiesza się przy starcie, wszystkie diody świecą',
    description: 'Zebra ZD621t zawiesza się przy starcie: świecą wszystkie diody i nie gasną. Jak ją wyłączyć i uruchomić ponownie, przywrócić ustawienia fabryczne, zrobić kalibrację i kiedy uszkodzona jest płyta główna.',
    youtubeId: 'eNzhWx8vXsA',
    thumbnail: '/wideo/zd621t-zawieszona.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621t', 'zawiesza się', 'wszystkie diody', 'ustawienia fabryczne', 'firmware'],
    dodano: '2026-12-30'
  },
  {
    id: '482',
    title: 'Zebra ZD621t: akumulator świeci na czerwono i nie ładuje się',
    description: 'Akumulator w Zebrze ZD621t świeci na czerwono i się nie ładuje. Co znaczą kolory jego diody, gdzie podłączyć zasilacz, dlaczego ładowanie rusza dopiero poniżej 90% i kiedy akumulator trzeba wymienić.',
    youtubeId: 'q-BlHkSl-xE',
    thumbnail: '/wideo/zd621t-akumulator-nie-laduje.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621t', 'akumulator', 'ładowanie', 'podstawa z akumulatorem'],
    dodano: '2026-12-30'
  },
  {
    id: '483',
    title: 'Zebra ZD621t: ekran dotykowy nie reaguje, kalibracja ekranu',
    description: 'Ekran dotykowy w Zebrze ZD621t nie reaguje albo reaguje obok palca. Jak go wyczyścić, uruchomić drukarkę ponownie, zrobić kalibrację ekranu i dlaczego na czas naprawy można dalej drukować.',
    youtubeId: 'vTfNMJvrr94',
    thumbnail: '/wideo/zd621t-ekran-nie-reaguje.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD621t', 'ekran dotykowy', 'kalibracja ekranu', 'menu drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '484',
    title: 'Zebra ZD621t: hasło na ekranie, hasło fabryczne i zmiana',
    description: 'Ekran w Zebrze ZD621t pyta o hasło, którego nikt nie zna. Kiedy działa fabryczne 1234, co się zmieniło w drukarkach kupionych po 1 sierpnia 2025 roku, gdzie ustawić nowe hasło i czym jest tryb chroniony.',
    youtubeId: 'rezRNljvbWI',
    thumbnail: '/wideo/zd621t-haslo-panelu.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD621t', 'hasło', 'tryb chroniony', '1234', 'dyrektywa RED'],
    dodano: '2026-12-30'
  },
  {
    id: '485',
    title: 'Zebra ZD621t nie drukuje, chociaż etykieta została wysłana',
    description: 'Komputer wysłał etykietę, a Zebra ZD621t nic nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po trzeciej diodzie, czy dane docierają, i wybrać w sterowniku właściwy port oraz wersję ZPL.',
    youtubeId: 'wHmTLHgqiuQ',
    thumbnail: '/wideo/zd621t-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD621t', 'nie drukuje', 'sterownik', 'ZPL', 'port drukarki'],
    dodano: '2026-12-30'
  },
  {
    id: '486',
    title: 'Zebra ZD621t drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra ZD621t drukuje za jasno i kody ledwo widać. Jak wyczyścić głowicę alkoholem izopropylowym, ustawić zaczernienie i prędkość w sterowniku, dobrać taśmę do etykiet i kiedy głowica jest zużyta.',
    youtubeId: 'T9wl_p2mpuo',
    thumbnail: '/wideo/zd621t-blady-wydruk.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD621t', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie'],
    dodano: '2026-12-30'
  },
  {
    id: '487',
    title: 'Zebra ZD621t: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Białe linie wzdłuż etykiety w Zebrze ZD621t. Jak wyczyścić głowicę i wałek, obejrzeć taśmę barwiącą, zrobić test przyciskiem wysuwu i rozpoznać, czy punkt na głowicy jest brudny, czy spalony.',
    youtubeId: 'VQGYnhGf0lM',
    thumbnail: '/wideo/zd621t-biale-linie.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD621t', 'białe linie', 'czyszczenie głowicy', 'spalony punkt', 'wymiana głowicy'],
    dodano: '2026-12-30'
  },
  {
    id: '488',
    title: 'Zebra ZD621t: marszczy się taśma barwiąca, ukośne kreski na etykiecie',
    description: 'Taśma barwiąca w Zebrze ZD621t się marszczy i na etykietach są ukośne jasne kreski. Jak ją napiąć górnym pokrętłem, sprawdzić wycięcia i średnicę gilz, założyć taśmę prosto i dobrać jej szerokość.',
    youtubeId: 'dTczS2zk6y4',
    thumbnail: '/wideo/zd621t-marszczenie-tasmy.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD621t', 'taśma barwiąca', 'ribbon', 'ukośne kreski', 'gilza'],
    dodano: '2026-12-30'
  },
  {
    id: '489',
    title: 'Zebra ZD621t: wydruk się rozmazuje, czarne smugi na etykiecie',
    description: 'Druk z Zebry ZD621t schodzi pod palcem albo zostawia czarne smugi. Jak dobrać taśmę woskową lub żywiczną do etykiet, zmniejszyć prędkość i zaczernienie oraz wyczyścić głowicę i wałek.',
    youtubeId: 'YJWj3CQLYYs',
    thumbnail: '/wideo/zd621t-wydruk-sie-rozmazuje.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZD621t', 'rozmazany wydruk', 'czarne smugi', 'taśma żywiczna', 'taśma woskowa'],
    dodano: '2026-12-30'
  },
  {
    id: '490',
    title: 'Zebra ZD621t: kody kreskowe się nie skanują, ustawienie zaczernienia',
    description: 'Skaner nie czyta kodów kreskowych z Zebry ZD621t. Jak rozpoznać druk za ciemny i za jasny, wydrukować test jakości przyciskiem wysuwu, wpisać poprawkę zaczernienia w sterowniku i zostawić miejsce wokół kodu.',
    youtubeId: 'A2pm8csLpsw',
    thumbnail: '/wideo/zd621t-kody-sie-nie-skanuja.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD621t', 'kod kreskowy', 'skaner', 'zaczernienie', 'test jakości druku'],
    dodano: '2026-12-30'
  },
  {
    id: '491',
    title: 'Zebra ZD621t drukuje puste etykiety: taśma barwiąca i rodzaj druku',
    description: 'Z Zebry ZD621t wychodzą puste etykiety. Jak sprawdzić taśmę barwiącą i jej stronę z farbą, ustawić w sterowniku druk termotransferowy albo termiczny i wydrukować na próbę etykietę z ustawieniami.',
    youtubeId: 'vylvgnlvSHk',
    thumbnail: '/wideo/zd621t-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD621t', 'puste etykiety', 'biała etykieta', 'druk termiczny', 'test paznokciem'],
    dodano: '2026-12-30'
  },
  {
    id: '492',
    title: 'Zebra ZD621t pomija co drugą etykietę: czujnik i kalibracja',
    description: 'Zebra ZD621t zostawia pustą co drugą etykietę. Jak ustawić żółty czujnik na środku, zrobić kalibrację przyciskami pauzy i anulowania oraz wpisać w sterowniku etykiety z przerwami i właściwą wysokość.',
    youtubeId: 'PpuA3qt8-Qg',
    thumbnail: '/wideo/zd621t-co-druga-etykieta.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZD621t', 'pomija etykiety', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-30'
  },
  {
    id: '493',
    title: 'Zebra ZD621t: wydruk przesuwa się na następną etykietę',
    description: 'Zebra ZD621t drukuje z przesunięciem i tekst wchodzi na następną etykietę. Jak dosunąć prowadnice, ustawić czujnik, wyczyścić wałek, zrobić kalibrację i sprawdzić rozmiar etykiety w sterowniku.',
    youtubeId: '8jQbg_jrUnM',
    thumbnail: '/wideo/zd621t-przesuniety-wydruk.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZD621t', 'przesunięty wydruk', 'wałek', 'kalibracja', 'rozmiar etykiety'],
    dodano: '2026-12-30'
  },
  {
    id: '494',
    title: 'Zebra ZD621t gubi ustawienia po wyłączeniu',
    description: 'Zebra ZD621t po wyłączeniu gubi ustawienia. Jak porównać dwie etykiety z ustawieniami, sprawdzić, czy winny jest program, czy sterownik, przywrócić ustawienia fabryczne i kiedy uszkodzona jest płyta główna.',
    youtubeId: '4eer7tItgnw',
    thumbnail: '/wideo/zd621t-nie-zapisuje-ustawien.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD621t', 'ustawienia', 'polecenie JUS', 'sterownik', 'ustawienia fabryczne'],
    dodano: '2026-12-31'
  },
  {
    id: '495',
    title: 'Komputer nie widzi drukarki Zebra ZD621t przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD621t podłączonej przez USB. Jak sprawdzić kabel, zainstalować Zebra Setup Utilities we właściwej kolejności, dodać drukarkę ręcznie i wydrukować etykietę testową.',
    youtubeId: 'c-GBTcwACfQ',
    thumbnail: '/wideo/zd621t-komputer-nie-widzi-drukarki.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZD621t', 'USB', 'sterownik', 'Zebra Setup Utilities', 'instalacja drukarki'],
    dodano: '2026-12-31'
  },
  {
    id: '496',
    title: 'Zebra ZD621t niewidoczna w sieci: kabel, dioda i adres IP',
    description: 'Zebry ZD621t nie widać w sieci. Co mówi piąta dioda, jak sprawdzić kabel, znaleźć adres na drugiej etykiecie z ustawieniami, włączyć DHCP i co zrobić, gdy opcje sieci blokuje hasło trybu chronionego.',
    youtubeId: 'Qd2dDz0Wq8Q',
    thumbnail: '/wideo/zd621t-brak-sieci.jpg',
    duration: '1:03',
    category: 'drukarki',
    tags: ['ZD621t', 'Ethernet', 'adres IP', 'DHCP', 'dioda sieci'],
    dodano: '2026-12-31'
  },
  {
    id: '497',
    title: 'Zebra ZD621t nie łączy się z Wi-Fi: co pokazuje dioda sieci',
    description: 'Zebra ZD621t nie łączy się z Wi-Fi. Co znaczą kolory piątej diody, jak wpisać nazwę sieci i hasło w programie Zebra Setup Utilities, kiedy potrzebne jest hasło trybu chronionego i kiedy winna jest karta Wi-Fi.',
    youtubeId: '9sBGQ5ZrYlk',
    thumbnail: '/wideo/zd621t-wifi.jpg',
    duration: '1:02',
    category: 'drukarki',
    tags: ['ZD621t', 'Wi-Fi', 'dioda sieci', 'Zebra Setup Utilities', 'nazwa sieci'],
    dodano: '2026-12-31'
  },
  {
    id: '498',
    title: 'Zebra ZD621t nie odkleja etykiet: jak przewlec podkład przez odklejak',
    description: 'Zebra ZD621t z odklejakiem nie oddziela etykiet od podkładu. Jak ustawić odklejanie w sterowniku, otworzyć drzwiczki złotym zatrzaskiem, przeprowadzić i napiąć podkład oraz wyczyścić krawędź i czujnik.',
    youtubeId: 'HUY1mGbjeoQ',
    thumbnail: '/wideo/zd621t-nie-odkleja-etykiet.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD621t', 'odklejak', 'Peel-Off', 'podkład etykiet'],
    dodano: '2026-12-31'
  },
  // Usterki GK420 i GC420: jeden film na usterkę i model
  {
    id: '305',
    title: 'Zebra GK420d miga na czerwono, chociaż etykiety są w środku: co zrobić',
    description: 'Zebra GK420d miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, przetrzeć czujniki, wsunąć etykiety pod prowadnice i zrobić kalibrację przyciskiem wysuwu.',
    youtubeId: '2kHHd9z-keE',
    thumbnail: '/wideo/gk420d-brak-etykiet.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['GK420d', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-28',
    featured: true
  },
  {
    id: '306',
    title: 'Zebra GK420d miga na czerwono, chociaż pokrywa jest zamknięta',
    description: 'Zebra GK420d miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć pokrywę z obu stron, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'Ml5w8yq-xxY',
    thumbnail: '/wideo/gk420d-otwarta-glowica.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420d', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-28'
  },
  {
    id: '307',
    title: 'Zebra GK420d staje i miga na żółto: przegrzana głowica',
    description: 'Zebra GK420d staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: '5a02LqYQx9k',
    thumbnail: '/wideo/gk420d-przegrzana-glowica.jpg',
    duration: '0:44',
    category: 'drukarki',
    tags: ['GK420d', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-28'
  },
  {
    id: '308',
    title: 'Zebra GK420d świeci na żółto i nie drukuje: co oznacza żółta dioda',
    description: 'Zebra GK420d świeci na żółto i nie drukuje. Dlaczego przez około 10 sekund po włączeniu to normalne, jak uruchomić drukarkę ponownie, ostudzić głowicę i kiedy wysłać drukarkę do serwisu.',
    youtubeId: 'dHwRXF-mw7o',
    thumbnail: '/wideo/gk420d-swieci-na-zolto.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GK420d', 'żółta dioda', 'błąd pamięci', 'autotest'],
    dodano: '2026-12-28'
  },
  {
    id: '309',
    title: 'Zebra GK420d miga dwa razy na czerwono i raz na zielono: awaria głowicy lub silnika',
    description: 'Dioda w Zebrze GK420d miga dwa razy na czerwono i raz na zielono: zepsuła się głowica albo silnik. Jak ostudzić drukarkę, sprawdzić wałek, uruchomić ją na próbę i kiedy wysłać do serwisu.',
    youtubeId: 'RufCddu4mRk',
    thumbnail: '/wideo/gk420d-awaria-glowicy.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['GK420d', 'czerwona dioda', 'awaria głowicy', 'awaria silnika'],
    dodano: '2026-12-28'
  },
  {
    id: '310',
    title: 'Zebra GK420d miga na zielono i czerwono: brak oprogramowania w pamięci',
    description: 'Dioda w Zebrze GK420d miga na przemian na zielono i czerwono: w pamięci brakuje oprogramowania albo drukarka czeka na nowe. Jak uruchomić ją bez dotykania przycisku i kiedy potrzebny jest serwis.',
    youtubeId: 'skFWCckOEKE',
    thumbnail: '/wideo/gk420d-pamiec-flash.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GK420d', 'czerwona dioda', 'pamięć FLASH', 'firmware'],
    dodano: '2026-12-28'
  },
  {
    id: '311',
    title: 'Zebra GK420d miga na czerwono, żółto i zielono: nie wyłączaj drukarki',
    description: 'Dioda w Zebrze GK420d miga po kolei na czerwono, żółto i zielono: drukarka porządkuje pamięć. Dlaczego nie wolno jej wtedy wyłączać i jak zmienić projekt etykiety, gdy zdarza się to często.',
    youtubeId: '9Q3yBbhRLC0',
    thumbnail: '/wideo/gk420d-porzadkuje-pamiec.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['GK420d', 'dioda', 'porządkowanie pamięci', 'ustawienia fabryczne'],
    dodano: '2026-12-28'
  },
  {
    id: '312',
    title: 'Zebra GK420d nie drukuje i miga na zielono po dwa razy: pauza',
    description: 'Zebra GK420d nie drukuje i miga na zielono po dwa razy: druk jest zatrzymany. Jak wznowić go przyciskiem wysuwu, odróżnić pauzę od odbierania danych i usunąć stare wydruki z kolejki.',
    youtubeId: 'X-OBymtsYRg',
    thumbnail: '/wideo/gk420d-pauza.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GK420d', 'zielona dioda', 'pauza', 'przycisk FEED'],
    dodano: '2026-12-28'
  },
  {
    id: '313',
    title: 'Zebra GK420d nie włącza się, dioda nie świeci: co sprawdzić',
    description: 'Zebra GK420d nie włącza się, a dioda nie świeci. Przełącznik z tyłu, oba kable zasilacza, dioda na zasilaczu, podłączenie prosto do ściany i właściwy zasilacz.',
    youtubeId: 'XyXpJvz1XQw',
    thumbnail: '/wideo/gk420d-nie-wlacza-sie.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GK420d', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-28'
  },
  {
    id: '314',
    title: 'Zebra GK420d świeci na zielono, ale nie drukuje: port i sterownik',
    description: 'Zebra GK420d świeci na zielono, ale nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po diodzie, czy dane docierają, i ustawić port oraz sterownik ZPL albo EPL.',
    youtubeId: 'B3IXyVW0ay0',
    thumbnail: '/wideo/gk420d-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420d', 'zielona dioda', 'nie drukuje', 'sterownik', 'port USB'],
    dodano: '2026-12-28'
  },
  {
    id: '315',
    title: 'Zebra GK420d drukuje przypadkowe litery i cyfry zamiast etykiet',
    description: 'Zebra GK420d zamiast etykiet drukuje rzędy liter i cyfr. Jak wyjść z trybu diagnostycznego, wybrać sterownik Zebry do właściwego modelu i zainstalować drukarkę od nowa.',
    youtubeId: 'Kw7FEsv7w6s',
    thumbnail: '/wideo/gk420d-drukuje-znaki.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['GK420d', 'tryb diagnostyczny', 'DUMP', 'sterownik', 'ZPL'],
    dodano: '2026-12-28'
  },
  {
    id: '316',
    title: 'Komputer nie widzi drukarki Zebra GK420d podłączonej przez USB',
    description: 'Komputer nie widzi drukarki Zebra GK420d podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: 'RBcsV6jnICE',
    thumbnail: '/wideo/gk420d-nie-widzi-usb.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['GK420d', 'USB', 'komputer nie widzi drukarki', 'Zebra Setup Utilities', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '317',
    title: 'Zebra GK420d nie widać w sieci: kabel, adres IP i DHCP',
    description: 'Drukarki Zebra GK420d nie widać w sieci. Diody przy gnieździe sieciowym, kabel, wydruk z adresem IP, włączenie DHCP i ustawienie stałego adresu.',
    youtubeId: 'uiFV9fKVzJc',
    thumbnail: '/wideo/gk420d-brak-sieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['GK420d', 'Ethernet', 'sieć', 'adres IP', 'DHCP'],
    dodano: '2026-12-28'
  },
  {
    id: '318',
    title: 'Zebra GK420d drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra GK420d drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku, porównać wydruk na nowej rolce etykiet i sprawdzić zasilacz.',
    youtubeId: 'lUh6rhZQawY',
    thumbnail: '/wideo/gk420d-blady-wydruk.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GK420d', 'blady wydruk', 'zaczernienie', 'prędkość druku', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '319',
    title: 'Zebra GK420d: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Zebra GK420d zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'yGTrQJl-tkM',
    thumbnail: '/wideo/gk420d-biale-linie.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GK420d', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '320',
    title: 'Zebra GK420d: skaner nie czyta kodów kreskowych, ustaw zaczernienie',
    description: 'Skaner nie czyta kodów kreskowych z Zebry GK420d. Jak ustawić zaczernienie przyciskiem po sześciu mignięciach, wpisać je w sterowniku, wyczyścić głowicę i zostawić puste miejsce wokół kodu.',
    youtubeId: 'zp68hrquTmE',
    thumbnail: '/wideo/gk420d-kody-sie-nie-skanuja.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['GK420d', 'kody kreskowe', 'zaczernienie', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '321',
    title: 'Zebra GK420d wysuwa puste etykiety: test paznokciem i strona etykiet',
    description: 'Zebra GK420d wysuwa puste etykiety. Test paznokciem, strona etykiety do druku, czyszczenie głowicy i etykieta testowa wydrukowana przyciskiem wysuwu.',
    youtubeId: 'Q3i9xez33wo',
    thumbnail: '/wideo/gk420d-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['GK420d', 'puste etykiety', 'nie drukuje', 'test paznokciem', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '322',
    title: 'Zebra GK420d drukuje co drugą etykietę: kalibracja',
    description: 'Zebra GK420d pomija co drugą etykietę. Jak ułożyć etykiety pod prowadnicami, zrobić kalibrację przyciskiem po dwóch mignięciach, a przy etykietach z nadrukiem po siedmiu, i wpisać wysokość etykiety w sterowniku.',
    youtubeId: 'sKka7nH_PYA',
    thumbnail: '/wideo/gk420d-co-druga-etykieta.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GK420d', 'co druga etykieta', 'kalibracja', 'kalibracja ręczna', 'czujnik etykiet'],
    dodano: '2026-12-28'
  },
  {
    id: '323',
    title: 'Zebra GK420d: przesunięty wydruk, tekst wchodzi na następną etykietę',
    description: 'W Zebrze GK420d wydruk przesuwa się i wchodzi na następną etykietę. Ułożenie etykiet pod prowadnicami, czyszczenie czujników i wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'QNuBpzwEOlA',
    thumbnail: '/wideo/gk420d-przesuniety-wydruk.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GK420d', 'przesunięty wydruk', 'kalibracja', 'prowadnice', 'czyszczenie wałka'],
    dodano: '2026-12-28'
  },
  {
    id: '324',
    title: 'Zebra GK420d nie wysuwa etykiet, chociaż słychać silnik: czyszczenie wałka',
    description: 'Zebra GK420d nie wysuwa etykiet, chociaż słychać silnik. Jak odgiąć zaczepy na zewnątrz, wyjąć wałek, wyczyścić go alkoholem izopropylowym i założyć z powrotem kołem zębatym w lewo.',
    youtubeId: 'rEiyNt2n8Ic',
    thumbnail: '/wideo/gk420d-nie-pobiera-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['GK420d', 'nie wysuwa etykiet', 'wałek dociskowy', 'czyszczenie wałka', 'silnik'],
    dodano: '2026-12-28'
  },
  {
    id: '325',
    title: 'Zebra GK420d nie odkleja etykiet od podkładu: odklejak i ustawienia',
    description: 'Zebra GK420d nie odkleja etykiet od podkładu. Ustawienie odklejania w sterowniku, przełożenie podkładu przez drzwiczki odklejaka, czyszczenie krawędzi i czujnika.',
    youtubeId: 'xoSk88w7afI',
    thumbnail: '/wideo/gk420d-nie-odkleja-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420d', 'odklejak', 'odklejanie etykiet', 'czujnik odklejaka'],
    dodano: '2026-12-28'
  },
  {
    id: '326',
    title: 'Zebra GK420t miga na czerwono, chociaż etykiety są w środku: co zrobić',
    description: 'Zebra GK420t miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, przetrzeć czujniki, wsunąć etykiety pod prowadnice i zrobić kalibrację przyciskiem wysuwu.',
    youtubeId: 'E9e1PIz4K8g',
    thumbnail: '/wideo/gk420t-brak-etykiet.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['GK420t', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-28'
  },
  {
    id: '327',
    title: 'Zebra GK420t: koniec taśmy barwiącej, miga na czerwono. Jak założyć nową',
    description: 'W Zebrze GK420t skończyła się taśma barwiąca i dioda miga na czerwono. Jak przełożyć pustą gilzę z dołu na górę, założyć nową rolkę na dół, przeprowadzić taśmę przed głowicą i ją napiąć.',
    youtubeId: 'YwxH-Qx_7zo',
    thumbnail: '/wideo/gk420t-brak-tasmy.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['GK420t', 'czerwona dioda', 'Ribbon Out', 'brak taśmy', 'taśma barwiąca', 'ribbon'],
    dodano: '2026-12-28'
  },
  {
    id: '328',
    title: 'Zebra GK420t miga na czerwono, chociaż pokrywa jest zamknięta',
    description: 'Zebra GK420t miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć pokrywę z obu stron, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet, taśmę i gilzę oraz kiedy winny jest czujnik pokrywy.',
    youtubeId: 'T_rY7_8xZkc',
    thumbnail: '/wideo/gk420t-otwarta-glowica.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['GK420t', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-28'
  },
  {
    id: '329',
    title: 'Zebra GK420t staje i miga na żółto: przegrzana głowica',
    description: 'Zebra GK420t staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: '68qie8Q7enM',
    thumbnail: '/wideo/gk420t-przegrzana-glowica.jpg',
    duration: '0:44',
    category: 'drukarki',
    tags: ['GK420t', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-28'
  },
  {
    id: '330',
    title: 'Zebra GK420t świeci na żółto i nie drukuje: co oznacza żółta dioda',
    description: 'Zebra GK420t świeci na żółto i nie drukuje. Dlaczego przez około 10 sekund po włączeniu to normalne, jak uruchomić drukarkę ponownie, ostudzić głowicę i kiedy wysłać drukarkę do serwisu.',
    youtubeId: '0HtJMJgK_Yc',
    thumbnail: '/wideo/gk420t-swieci-na-zolto.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GK420t', 'żółta dioda', 'błąd pamięci', 'autotest'],
    dodano: '2026-12-28'
  },
  {
    id: '331',
    title: 'Zebra GK420t miga dwa razy na czerwono i raz na zielono: awaria głowicy lub silnika',
    description: 'Dioda w Zebrze GK420t miga dwa razy na czerwono i raz na zielono: zepsuła się głowica albo silnik. Jak ostudzić drukarkę, sprawdzić wałek, uruchomić ją na próbę i kiedy wysłać do serwisu.',
    youtubeId: 'qH9YFVXeZuU',
    thumbnail: '/wideo/gk420t-awaria-glowicy.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['GK420t', 'czerwona dioda', 'awaria głowicy', 'awaria silnika'],
    dodano: '2026-12-28'
  },
  {
    id: '332',
    title: 'Zebra GK420t miga na zielono i czerwono: brak oprogramowania w pamięci',
    description: 'Dioda w Zebrze GK420t miga na przemian na zielono i czerwono: w pamięci brakuje oprogramowania albo drukarka czeka na nowe. Jak uruchomić ją bez dotykania przycisku i kiedy potrzebny jest serwis.',
    youtubeId: 'MnNtfmLh3Q8',
    thumbnail: '/wideo/gk420t-pamiec-flash.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GK420t', 'czerwona dioda', 'pamięć FLASH', 'firmware'],
    dodano: '2026-12-28'
  },
  {
    id: '333',
    title: 'Zebra GK420t miga na czerwono, żółto i zielono: nie wyłączaj drukarki',
    description: 'Dioda w Zebrze GK420t miga po kolei na czerwono, żółto i zielono: drukarka porządkuje pamięć. Dlaczego nie wolno jej wtedy wyłączać i jak zmienić projekt etykiety, gdy zdarza się to często.',
    youtubeId: '6BvS4pE219U',
    thumbnail: '/wideo/gk420t-porzadkuje-pamiec.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['GK420t', 'dioda', 'porządkowanie pamięci', 'ustawienia fabryczne'],
    dodano: '2026-12-28'
  },
  {
    id: '334',
    title: 'Zebra GK420t nie drukuje i miga na zielono po dwa razy: pauza',
    description: 'Zebra GK420t nie drukuje i miga na zielono po dwa razy: druk jest zatrzymany. Jak wznowić go przyciskiem wysuwu, odróżnić pauzę od odbierania danych i usunąć stare wydruki z kolejki.',
    youtubeId: 'qGU3HTf8VBs',
    thumbnail: '/wideo/gk420t-pauza.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GK420t', 'zielona dioda', 'pauza', 'przycisk FEED'],
    dodano: '2026-12-28'
  },
  {
    id: '335',
    title: 'Zebra GK420t nie włącza się, dioda nie świeci: co sprawdzić',
    description: 'Zebra GK420t nie włącza się, a dioda nie świeci. Przełącznik z tyłu, oba kable zasilacza, dioda na zasilaczu, podłączenie prosto do ściany i właściwy zasilacz.',
    youtubeId: 'qoLA33SfczE',
    thumbnail: '/wideo/gk420t-nie-wlacza-sie.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GK420t', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-28'
  },
  {
    id: '336',
    title: 'Zebra GK420t świeci na zielono, ale nie drukuje: port i sterownik',
    description: 'Zebra GK420t świeci na zielono, ale nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po diodzie, czy dane docierają, i ustawić port oraz sterownik ZPL albo EPL.',
    youtubeId: 'P4olyL4rZ3s',
    thumbnail: '/wideo/gk420t-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420t', 'zielona dioda', 'nie drukuje', 'sterownik', 'port USB'],
    dodano: '2026-12-28'
  },
  {
    id: '337',
    title: 'Zebra GK420t drukuje przypadkowe litery i cyfry zamiast etykiet',
    description: 'Zebra GK420t zamiast etykiet drukuje rzędy liter i cyfr. Jak wyjść z trybu diagnostycznego, wybrać sterownik Zebry do właściwego modelu i zainstalować drukarkę od nowa.',
    youtubeId: 'DoNzoU7pjLs',
    thumbnail: '/wideo/gk420t-drukuje-znaki.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['GK420t', 'tryb diagnostyczny', 'DUMP', 'sterownik', 'ZPL'],
    dodano: '2026-12-28'
  },
  {
    id: '338',
    title: 'Komputer nie widzi drukarki Zebra GK420t podłączonej przez USB',
    description: 'Komputer nie widzi drukarki Zebra GK420t podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: 'mfyb_3YAnzQ',
    thumbnail: '/wideo/gk420t-nie-widzi-usb.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['GK420t', 'USB', 'komputer nie widzi drukarki', 'Zebra Setup Utilities', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '339',
    title: 'Zebra GK420t nie widać w sieci: kabel, adres IP i DHCP',
    description: 'Drukarki Zebra GK420t nie widać w sieci. Diody przy gnieździe sieciowym, kabel, wydruk z adresem IP, włączenie DHCP i ustawienie stałego adresu.',
    youtubeId: 'F8DoUbBvZvk',
    thumbnail: '/wideo/gk420t-brak-sieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['GK420t', 'Ethernet', 'sieć', 'adres IP', 'DHCP'],
    dodano: '2026-12-28'
  },
  {
    id: '340',
    title: 'Zebra GK420t drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra GK420t drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku, sprawdzić, czy taśma barwiąca pasuje do etykiet, i obejrzeć zasilacz.',
    youtubeId: 'ks6xc9lJ6zI',
    thumbnail: '/wideo/gk420t-blady-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GK420t', 'blady wydruk', 'zaczernienie', 'prędkość druku', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '341',
    title: 'Zebra GK420t: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Zebra GK420t zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, obejrzeć taśmę barwiącą, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'yr2lC-bN1j0',
    thumbnail: '/wideo/gk420t-biale-linie.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GK420t', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '342',
    title: 'Zebra GK420t: taśma barwiąca się marszczy, ukośne kreski na wydruku',
    description: 'W Zebrze GK420t taśma barwiąca się marszczy, a na etykietach widać ukośne kreski. Jak ją napiąć pokrętłem, sprawdzić wycięcia w gilzach i założyć taśmę prosto.',
    youtubeId: '1Je6zoH87ms',
    thumbnail: '/wideo/gk420t-marszczenie-tasmy.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420t', 'marszczenie taśmy', 'taśma barwiąca', 'ribbon', 'gilza'],
    dodano: '2026-12-28'
  },
  {
    id: '343',
    title: 'Zebra GK420t: wydruk się rozmazuje, taśma nie pasuje do etykiet',
    description: 'Wydruk z Zebry GK420t rozmazuje się i zostawia czarne smugi. Jak dobrać taśmę woskową albo żywiczną, zmniejszyć prędkość i zaczernienie oraz wyczyścić głowicę i wałek.',
    youtubeId: 'JXswtJUc3pk',
    thumbnail: '/wideo/gk420t-rozmazuje-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['GK420t', 'rozmazany wydruk', 'czarne smugi', 'taśma barwiąca', 'taśma żywiczna'],
    dodano: '2026-12-28'
  },
  {
    id: '344',
    title: 'Zebra GK420t: skaner nie czyta kodów kreskowych, ustaw zaczernienie',
    description: 'Skaner nie czyta kodów kreskowych z Zebry GK420t. Jak ustawić zaczernienie przyciskiem po sześciu mignięciach, wpisać je w sterowniku, wyczyścić głowicę i zostawić puste miejsce wokół kodu.',
    youtubeId: 'ZYrh55aU8kc',
    thumbnail: '/wideo/gk420t-kody-sie-nie-skanuja.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['GK420t', 'kody kreskowe', 'zaczernienie', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '345',
    title: 'Zebra GK420t wysuwa puste etykiety: taśma barwiąca i sterownik',
    description: 'Zebra GK420t wysuwa puste etykiety. Jak sprawdzić taśmę barwiącą i stronę z farbą, ustawić w sterowniku druk termotransferowy i wydrukować etykietę testową przyciskiem wysuwu.',
    youtubeId: 'MjFXhVKAk8U',
    thumbnail: '/wideo/gk420t-puste-etykiety.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420t', 'puste etykiety', 'nie drukuje', 'test paznokciem', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '346',
    title: 'Zebra GK420t drukuje co drugą etykietę: kalibracja',
    description: 'Zebra GK420t pomija co drugą etykietę. Jak ułożyć etykiety pod prowadnicami, zrobić kalibrację przyciskiem po dwóch mignięciach, a przy etykietach z nadrukiem po siedmiu, i wpisać wysokość etykiety w sterowniku.',
    youtubeId: '8a3-5jnZQbo',
    thumbnail: '/wideo/gk420t-co-druga-etykieta.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GK420t', 'co druga etykieta', 'kalibracja', 'kalibracja ręczna', 'czujnik etykiet'],
    dodano: '2026-12-28'
  },
  {
    id: '347',
    title: 'Zebra GK420t: przesunięty wydruk, tekst wchodzi na następną etykietę',
    description: 'W Zebrze GK420t wydruk przesuwa się i wchodzi na następną etykietę. Ułożenie etykiet pod prowadnicami, czyszczenie czujników i wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'CKZSg3EboUU',
    thumbnail: '/wideo/gk420t-przesuniety-wydruk.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GK420t', 'przesunięty wydruk', 'kalibracja', 'prowadnice', 'czyszczenie wałka'],
    dodano: '2026-12-28'
  },
  {
    id: '348',
    title: 'Zebra GK420t nie wysuwa etykiet, chociaż słychać silnik: czyszczenie wałka',
    description: 'Zebra GK420t nie wysuwa etykiet, chociaż słychać silnik. Jak odgiąć zaczepy na zewnątrz, wyjąć wałek, wyczyścić go alkoholem izopropylowym i założyć z powrotem kołem zębatym w lewo.',
    youtubeId: 'L1b2Zyvxw_Y',
    thumbnail: '/wideo/gk420t-nie-pobiera-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['GK420t', 'nie wysuwa etykiet', 'wałek dociskowy', 'czyszczenie wałka', 'silnik'],
    dodano: '2026-12-28'
  },
  {
    id: '349',
    title: 'Zebra GK420t nie odkleja etykiet od podkładu: odklejak i ustawienia',
    description: 'Zebra GK420t nie odkleja etykiet od podkładu. Ustawienie odklejania w sterowniku, przełożenie podkładu przez drzwiczki odklejaka, czyszczenie krawędzi i czujnika.',
    youtubeId: 'TtmZO-wVqEY',
    thumbnail: '/wideo/gk420t-nie-odkleja-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GK420t', 'odklejak', 'odklejanie etykiet', 'czujnik odklejaka'],
    dodano: '2026-12-28'
  },
  {
    id: '350',
    title: 'Zebra GC420d miga na czerwono, chociaż etykiety są w środku: co zrobić',
    description: 'Zebra GC420d miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, przetrzeć czujniki, dosunąć prowadnice pokrętłem i zrobić kalibrację przyciskiem wysuwu.',
    youtubeId: 'lkdFljb6rn0',
    thumbnail: '/wideo/gc420d-brak-etykiet.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['GC420d', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-28'
  },
  {
    id: '351',
    title: 'Zebra GC420d miga na czerwono, chociaż pokrywa jest zamknięta',
    description: 'Zebra GC420d miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć pokrywę z obu stron, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'ucTiiZTT0J8',
    thumbnail: '/wideo/gc420d-otwarta-glowica.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GC420d', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-28'
  },
  {
    id: '352',
    title: 'Zebra GC420d staje i miga na żółto: przegrzana głowica',
    description: 'Zebra GC420d staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: '_49ZS4EcQwQ',
    thumbnail: '/wideo/gc420d-przegrzana-glowica.jpg',
    duration: '0:44',
    category: 'drukarki',
    tags: ['GC420d', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-28'
  },
  {
    id: '353',
    title: 'Zebra GC420d świeci na żółto i nie drukuje: co oznacza żółta dioda',
    description: 'Zebra GC420d świeci na żółto i nie drukuje. Dlaczego przez około 10 sekund po włączeniu to normalne, jak uruchomić drukarkę ponownie, ostudzić głowicę i kiedy wysłać drukarkę do serwisu.',
    youtubeId: 'p-cI0FJFC8I',
    thumbnail: '/wideo/gc420d-swieci-na-zolto.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GC420d', 'żółta dioda', 'błąd pamięci', 'autotest'],
    dodano: '2026-12-28'
  },
  {
    id: '354',
    title: 'Zebra GC420d miga dwa razy na czerwono i raz na zielono: awaria głowicy lub silnika',
    description: 'Dioda w Zebrze GC420d miga dwa razy na czerwono i raz na zielono: zepsuła się głowica albo silnik. Jak ostudzić drukarkę, sprawdzić wałek, uruchomić ją na próbę i kiedy wysłać do serwisu.',
    youtubeId: '539lYPwyKXA',
    thumbnail: '/wideo/gc420d-awaria-glowicy.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['GC420d', 'czerwona dioda', 'awaria głowicy', 'awaria silnika'],
    dodano: '2026-12-28'
  },
  {
    id: '355',
    title: 'Zebra GC420d miga na zielono i czerwono: brak oprogramowania w pamięci',
    description: 'Dioda w Zebrze GC420d miga na przemian na zielono i czerwono: w pamięci brakuje oprogramowania albo drukarka czeka na nowe. Jak uruchomić ją bez dotykania przycisku i kiedy potrzebny jest serwis.',
    youtubeId: 'Cuou4hgK9D0',
    thumbnail: '/wideo/gc420d-pamiec-flash.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GC420d', 'czerwona dioda', 'pamięć FLASH', 'firmware'],
    dodano: '2026-12-28'
  },
  {
    id: '356',
    title: 'Zebra GC420d miga na czerwono, żółto i zielono: nie wyłączaj drukarki',
    description: 'Dioda w Zebrze GC420d miga po kolei na czerwono, żółto i zielono: drukarka porządkuje pamięć. Dlaczego nie wolno jej wtedy wyłączać i jak zmienić projekt etykiety, gdy zdarza się to często.',
    youtubeId: '3bDXNcboxDk',
    thumbnail: '/wideo/gc420d-porzadkuje-pamiec.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['GC420d', 'dioda', 'porządkowanie pamięci', 'ustawienia fabryczne'],
    dodano: '2026-12-28'
  },
  {
    id: '357',
    title: 'Zebra GC420d nie drukuje i miga na zielono po dwa razy: pauza',
    description: 'Zebra GC420d nie drukuje i miga na zielono po dwa razy: druk jest zatrzymany. Jak wznowić go przyciskiem wysuwu, odróżnić pauzę od odbierania danych i usunąć stare wydruki z kolejki.',
    youtubeId: 'h5DjpI4yxUU',
    thumbnail: '/wideo/gc420d-pauza.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GC420d', 'zielona dioda', 'pauza', 'przycisk FEED'],
    dodano: '2026-12-28'
  },
  {
    id: '358',
    title: 'Zebra GC420d nie włącza się, dioda nie świeci: co sprawdzić',
    description: 'Zebra GC420d nie włącza się, a dioda nie świeci. Przełącznik z tyłu, oba kable zasilacza, dioda na zasilaczu, podłączenie prosto do ściany i właściwy zasilacz.',
    youtubeId: 'VOcAtzH2CVA',
    thumbnail: '/wideo/gc420d-nie-wlacza-sie.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GC420d', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-28'
  },
  {
    id: '359',
    title: 'Zebra GC420d świeci na zielono, ale nie drukuje: port i sterownik',
    description: 'Zebra GC420d świeci na zielono, ale nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po diodzie, czy dane docierają, i ustawić port oraz sterownik ZPL albo EPL.',
    youtubeId: 'pqINUpvBc5E',
    thumbnail: '/wideo/gc420d-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GC420d', 'zielona dioda', 'nie drukuje', 'sterownik', 'port USB'],
    dodano: '2026-12-28'
  },
  {
    id: '360',
    title: 'Zebra GC420d drukuje przypadkowe litery i cyfry zamiast etykiet',
    description: 'Zebra GC420d zamiast etykiet drukuje rzędy liter i cyfr. Jak wyjść z trybu diagnostycznego, wybrać sterownik Zebry do właściwego modelu i zainstalować drukarkę od nowa.',
    youtubeId: 'yXA1K0nueUM',
    thumbnail: '/wideo/gc420d-drukuje-znaki.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['GC420d', 'tryb diagnostyczny', 'DUMP', 'sterownik', 'ZPL'],
    dodano: '2026-12-28'
  },
  {
    id: '361',
    title: 'Komputer nie widzi drukarki Zebra GC420d podłączonej przez USB',
    description: 'Komputer nie widzi drukarki Zebra GC420d podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: 'N8mvsp9BUho',
    thumbnail: '/wideo/gc420d-nie-widzi-usb.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['GC420d', 'USB', 'komputer nie widzi drukarki', 'Zebra Setup Utilities', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '362',
    title: 'Zebra GC420d drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra GC420d drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku, porównać wydruk na nowej rolce etykiet i sprawdzić zasilacz.',
    youtubeId: 'cf8H0lhe0-E',
    thumbnail: '/wideo/gc420d-blady-wydruk.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GC420d', 'blady wydruk', 'zaczernienie', 'prędkość druku', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '363',
    title: 'Zebra GC420d: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Zebra GC420d zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'WrWHALmRKXQ',
    thumbnail: '/wideo/gc420d-biale-linie.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GC420d', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '364',
    title: 'Zebra GC420d: skaner nie czyta kodów kreskowych, ustaw zaczernienie',
    description: 'Skaner nie czyta kodów kreskowych z Zebry GC420d. Jak ustawić zaczernienie przyciskiem po sześciu mignięciach, wpisać je w sterowniku, wyczyścić głowicę i zostawić puste miejsce wokół kodu.',
    youtubeId: 'aiPhQZaBmFQ',
    thumbnail: '/wideo/gc420d-kody-sie-nie-skanuja.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['GC420d', 'kody kreskowe', 'zaczernienie', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '365',
    title: 'Zebra GC420d wysuwa puste etykiety: test paznokciem i strona etykiet',
    description: 'Zebra GC420d wysuwa puste etykiety. Test paznokciem, strona etykiety do druku, czyszczenie głowicy i etykieta testowa wydrukowana przyciskiem wysuwu.',
    youtubeId: 'hl65ZzBfqeY',
    thumbnail: '/wideo/gc420d-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['GC420d', 'puste etykiety', 'nie drukuje', 'test paznokciem', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '366',
    title: 'Zebra GC420d drukuje co drugą etykietę: kalibracja',
    description: 'Zebra GC420d pomija co drugą etykietę. Jak ułożyć etykiety pod prowadnicami, zrobić kalibrację przyciskiem po dwóch mignięciach, a przy etykietach z nadrukiem po siedmiu, i wpisać wysokość etykiety w sterowniku.',
    youtubeId: 'HNJMquxKqEk',
    thumbnail: '/wideo/gc420d-co-druga-etykieta.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GC420d', 'co druga etykieta', 'kalibracja', 'kalibracja ręczna', 'czujnik etykiet'],
    dodano: '2026-12-28'
  },
  {
    id: '367',
    title: 'Zebra GC420d: przesunięty wydruk, tekst wchodzi na następną etykietę',
    description: 'W Zebrze GC420d wydruk przesuwa się i wchodzi na następną etykietę. Ustawienie prowadnic pokrętłem, czyszczenie czujników i wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'VIayAKWEJCE',
    thumbnail: '/wideo/gc420d-przesuniety-wydruk.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GC420d', 'przesunięty wydruk', 'kalibracja', 'prowadnice', 'czyszczenie wałka'],
    dodano: '2026-12-28'
  },
  {
    id: '368',
    title: 'Zebra GC420d nie wysuwa etykiet, chociaż słychać silnik: czyszczenie wałka',
    description: 'Zebra GC420d nie wysuwa etykiet, chociaż słychać silnik. Jak pociągnąć zaczepy do przodu, wyjąć wałek, wyczyścić go alkoholem izopropylowym i założyć z powrotem kołem zębatym w lewo.',
    youtubeId: 'RWXYXP_68Ww',
    thumbnail: '/wideo/gc420d-nie-pobiera-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['GC420d', 'nie wysuwa etykiet', 'wałek dociskowy', 'czyszczenie wałka', 'silnik'],
    dodano: '2026-12-28'
  },
  {
    id: '369',
    title: 'Zebra GC420d nie odkleja etykiet od podkładu: odklejak i ustawienia',
    description: 'Zebra GC420d nie odkleja etykiet od podkładu. Ustawienie odklejania w sterowniku, przełożenie podkładu przez drzwiczki odklejaka, czyszczenie krawędzi i czujnika.',
    youtubeId: 'E0v-rq8fxEE',
    thumbnail: '/wideo/gc420d-nie-odkleja-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GC420d', 'odklejak', 'odklejanie etykiet', 'czujnik odklejaka'],
    dodano: '2026-12-28'
  },
  {
    id: '370',
    title: 'Zebra GC420t miga na czerwono, chociaż etykiety są w środku: co zrobić',
    description: 'Zebra GC420t miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, przetrzeć czujniki, dosunąć prowadnice pokrętłem, zwolnić blokadę pokrywy i zrobić kalibrację przyciskiem wysuwu.',
    youtubeId: 'qo-zO7twpOI',
    thumbnail: '/wideo/gc420t-brak-etykiet.jpg',
    duration: '1:04',
    category: 'drukarki',
    tags: ['GC420t', 'czerwona dioda', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-28'
  },
  {
    id: '371',
    title: 'Zebra GC420t: koniec taśmy barwiącej, miga na czerwono. Jak założyć nową',
    description: 'W Zebrze GC420t skończyła się taśma barwiąca i dioda miga na czerwono. Jak przełożyć pustą gilzę z góry na dół, założyć nową rolkę na górę, przeprowadzić taśmę pod głowicą i ją napiąć.',
    youtubeId: 'JTSZ_6EzfWo',
    thumbnail: '/wideo/gc420t-brak-tasmy.jpg',
    duration: '1:02',
    category: 'drukarki',
    tags: ['GC420t', 'czerwona dioda', 'Ribbon Out', 'brak taśmy', 'taśma barwiąca', 'ribbon'],
    dodano: '2026-12-28'
  },
  {
    id: '372',
    title: 'Zebra GC420t miga na czerwono, chociaż pokrywa jest zamknięta',
    description: 'Zebra GC420t miga na czerwono, chociaż pokrywa jest zamknięta. Jak zwolnić blokadę pokrywy, docisnąć ją z obu stron, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet, taśmę i gilzę oraz kiedy winny jest czujnik pokrywy.',
    youtubeId: 'l3ne4zdf7Yc',
    thumbnail: '/wideo/gc420t-otwarta-glowica.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['GC420t', 'czerwona dioda', 'Head Open', 'otwarta głowica', 'zatrzask pokrywy'],
    dodano: '2026-12-28'
  },
  {
    id: '373',
    title: 'Zebra GC420t staje i miga na żółto: przegrzana głowica',
    description: 'Zebra GC420t staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i co zmienić w sterowniku, żeby głowica się nie przegrzewała.',
    youtubeId: 'Wep-AC6d9Ks',
    thumbnail: '/wideo/gc420t-przegrzana-glowica.jpg',
    duration: '0:44',
    category: 'drukarki',
    tags: ['GC420t', 'żółta dioda', 'przegrzana głowica', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-28'
  },
  {
    id: '374',
    title: 'Zebra GC420t świeci na żółto i nie drukuje: co oznacza żółta dioda',
    description: 'Zebra GC420t świeci na żółto i nie drukuje. Dlaczego przez około 10 sekund po włączeniu to normalne, jak uruchomić drukarkę ponownie, ostudzić głowicę i kiedy wysłać drukarkę do serwisu.',
    youtubeId: 'FVo6R86PcnA',
    thumbnail: '/wideo/gc420t-swieci-na-zolto.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GC420t', 'żółta dioda', 'błąd pamięci', 'autotest'],
    dodano: '2026-12-28'
  },
  {
    id: '375',
    title: 'Zebra GC420t miga dwa razy na czerwono i raz na zielono: awaria głowicy lub silnika',
    description: 'Dioda w Zebrze GC420t miga dwa razy na czerwono i raz na zielono: zepsuła się głowica albo silnik. Jak ostudzić drukarkę, sprawdzić wałek, uruchomić ją na próbę i kiedy wysłać do serwisu.',
    youtubeId: 'gCs3m92Q_hk',
    thumbnail: '/wideo/gc420t-awaria-glowicy.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['GC420t', 'czerwona dioda', 'awaria głowicy', 'awaria silnika'],
    dodano: '2026-12-28'
  },
  {
    id: '376',
    title: 'Zebra GC420t miga na zielono i czerwono: brak oprogramowania w pamięci',
    description: 'Dioda w Zebrze GC420t miga na przemian na zielono i czerwono: w pamięci brakuje oprogramowania albo drukarka czeka na nowe. Jak uruchomić ją bez dotykania przycisku i kiedy potrzebny jest serwis.',
    youtubeId: 'GRQxdBSjDnI',
    thumbnail: '/wideo/gc420t-pamiec-flash.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GC420t', 'czerwona dioda', 'pamięć FLASH', 'firmware'],
    dodano: '2026-12-28'
  },
  {
    id: '377',
    title: 'Zebra GC420t miga na czerwono, żółto i zielono: nie wyłączaj drukarki',
    description: 'Dioda w Zebrze GC420t miga po kolei na czerwono, żółto i zielono: drukarka porządkuje pamięć. Dlaczego nie wolno jej wtedy wyłączać i jak zmienić projekt etykiety, gdy zdarza się to często.',
    youtubeId: 'WMh_dYoZzco',
    thumbnail: '/wideo/gc420t-porzadkuje-pamiec.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['GC420t', 'dioda', 'porządkowanie pamięci', 'ustawienia fabryczne'],
    dodano: '2026-12-28'
  },
  {
    id: '378',
    title: 'Zebra GC420t nie drukuje i miga na zielono po dwa razy: pauza',
    description: 'Zebra GC420t nie drukuje i miga na zielono po dwa razy: druk jest zatrzymany. Jak wznowić go przyciskiem wysuwu, odróżnić pauzę od odbierania danych i usunąć stare wydruki z kolejki.',
    youtubeId: 'aDMMk55vLVc',
    thumbnail: '/wideo/gc420t-pauza.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['GC420t', 'zielona dioda', 'pauza', 'przycisk FEED'],
    dodano: '2026-12-28'
  },
  {
    id: '379',
    title: 'Zebra GC420t nie włącza się, dioda nie świeci: co sprawdzić',
    description: 'Zebra GC420t nie włącza się, a dioda nie świeci. Przełącznik z tyłu, oba kable zasilacza, dioda na zasilaczu, podłączenie prosto do ściany i właściwy zasilacz.',
    youtubeId: '-yK1NtiK4ys',
    thumbnail: '/wideo/gc420t-nie-wlacza-sie.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['GC420t', 'nie włącza się', 'zasilacz', 'brak zasilania'],
    dodano: '2026-12-28'
  },
  {
    id: '380',
    title: 'Zebra GC420t świeci na zielono, ale nie drukuje: port i sterownik',
    description: 'Zebra GC420t świeci na zielono, ale nie drukuje. Jak wydrukować etykietę z ustawieniami, sprawdzić po diodzie, czy dane docierają, i ustawić port oraz sterownik ZPL albo EPL.',
    youtubeId: '5E15cBSVYAM',
    thumbnail: '/wideo/gc420t-nic-nie-drukuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GC420t', 'zielona dioda', 'nie drukuje', 'sterownik', 'port USB'],
    dodano: '2026-12-28'
  },
  {
    id: '381',
    title: 'Zebra GC420t drukuje przypadkowe litery i cyfry zamiast etykiet',
    description: 'Zebra GC420t zamiast etykiet drukuje rzędy liter i cyfr. Jak wyjść z trybu diagnostycznego, wybrać sterownik Zebry do właściwego modelu i zainstalować drukarkę od nowa.',
    youtubeId: 'ImMkYYOGbIQ',
    thumbnail: '/wideo/gc420t-drukuje-znaki.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['GC420t', 'tryb diagnostyczny', 'DUMP', 'sterownik', 'ZPL'],
    dodano: '2026-12-28'
  },
  {
    id: '382',
    title: 'Komputer nie widzi drukarki Zebra GC420t podłączonej przez USB',
    description: 'Komputer nie widzi drukarki Zebra GC420t podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: 'b7RXXBHiIHw',
    thumbnail: '/wideo/gc420t-nie-widzi-usb.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['GC420t', 'USB', 'komputer nie widzi drukarki', 'Zebra Setup Utilities', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '383',
    title: 'Zebra GC420t drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra GC420t drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku, sprawdzić, czy taśma barwiąca pasuje do etykiet, i obejrzeć zasilacz.',
    youtubeId: 'b9LRpHQt5e4',
    thumbnail: '/wideo/gc420t-blady-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GC420t', 'blady wydruk', 'zaczernienie', 'prędkość druku', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '384',
    title: 'Zebra GC420t: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Zebra GC420t zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, obejrzeć taśmę barwiącą, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'fAVDeuNWRAM',
    thumbnail: '/wideo/gc420t-biale-linie.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['GC420t', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '385',
    title: 'Zebra GC420t: taśma barwiąca się marszczy, ukośne kreski na wydruku',
    description: 'W Zebrze GC420t taśma barwiąca się marszczy, a na etykietach widać ukośne kreski. Jak ją napiąć pokrętłem, sprawdzić wycięcia w gilzach i założyć taśmę prosto.',
    youtubeId: '1Y4_l2pSJfA',
    thumbnail: '/wideo/gc420t-marszczenie-tasmy.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GC420t', 'marszczenie taśmy', 'taśma barwiąca', 'ribbon', 'gilza'],
    dodano: '2026-12-28'
  },
  {
    id: '386',
    title: 'Zebra GC420t: wydruk się rozmazuje, taśma nie pasuje do etykiet',
    description: 'Wydruk z Zebry GC420t rozmazuje się i zostawia czarne smugi. Jak dobrać taśmę woskową albo żywiczną, zmniejszyć prędkość i zaczernienie oraz wyczyścić głowicę i wałek.',
    youtubeId: 'oHYNtkGFBXE',
    thumbnail: '/wideo/gc420t-rozmazuje-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['GC420t', 'rozmazany wydruk', 'czarne smugi', 'taśma barwiąca', 'taśma żywiczna'],
    dodano: '2026-12-28'
  },
  {
    id: '387',
    title: 'Zebra GC420t: skaner nie czyta kodów kreskowych, ustaw zaczernienie',
    description: 'Skaner nie czyta kodów kreskowych z Zebry GC420t. Jak ustawić zaczernienie przyciskiem po sześciu mignięciach, wpisać je w sterowniku, wyczyścić głowicę i zostawić puste miejsce wokół kodu.',
    youtubeId: 'dSmPEUPuoW0',
    thumbnail: '/wideo/gc420t-kody-sie-nie-skanuja.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['GC420t', 'kody kreskowe', 'zaczernienie', 'czyszczenie głowicy'],
    dodano: '2026-12-28'
  },
  {
    id: '388',
    title: 'Zebra GC420t wysuwa puste etykiety: taśma barwiąca i sterownik',
    description: 'Zebra GC420t wysuwa puste etykiety. Jak sprawdzić taśmę barwiącą i stronę z farbą, ustawić w sterowniku druk termotransferowy i wydrukować etykietę testową przyciskiem wysuwu.',
    youtubeId: 'lAOwSFavSng',
    thumbnail: '/wideo/gc420t-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['GC420t', 'puste etykiety', 'nie drukuje', 'test paznokciem', 'sterownik'],
    dodano: '2026-12-28'
  },
  {
    id: '389',
    title: 'Zebra GC420t drukuje co drugą etykietę: kalibracja',
    description: 'Zebra GC420t pomija co drugą etykietę. Jak ułożyć etykiety pod prowadnicami, zrobić kalibrację przyciskiem po dwóch mignięciach, a przy etykietach z nadrukiem po siedmiu, i wpisać wysokość etykiety w sterowniku.',
    youtubeId: 'L_sqm6k-YBM',
    thumbnail: '/wideo/gc420t-co-druga-etykieta.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GC420t', 'co druga etykieta', 'kalibracja', 'kalibracja ręczna', 'czujnik etykiet'],
    dodano: '2026-12-28'
  },
  {
    id: '390',
    title: 'Zebra GC420t: przesunięty wydruk, tekst wchodzi na następną etykietę',
    description: 'W Zebrze GC420t wydruk przesuwa się i wchodzi na następną etykietę. Ustawienie prowadnic pokrętłem, czyszczenie czujników i wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'Tbu9PAvWwa0',
    thumbnail: '/wideo/gc420t-przesuniety-wydruk.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['GC420t', 'przesunięty wydruk', 'kalibracja', 'prowadnice', 'czyszczenie wałka'],
    dodano: '2026-12-28'
  },
  {
    id: '391',
    title: 'Zebra GC420t nie wysuwa etykiet, chociaż słychać silnik: czyszczenie wałka',
    description: 'Zebra GC420t nie wysuwa etykiet, chociaż słychać silnik. Jak pociągnąć zaczepy do przodu, wyjąć wałek, wyczyścić go alkoholem izopropylowym i założyć z powrotem kołem zębatym w lewo.',
    youtubeId: 'moAOdhfaaF0',
    thumbnail: '/wideo/gc420t-nie-pobiera-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['GC420t', 'nie wysuwa etykiet', 'wałek dociskowy', 'czyszczenie wałka', 'silnik'],
    dodano: '2026-12-28'
  },
  {
    id: '392',
    title: 'Zebra GC420t nie odkleja etykiet od podkładu: odklejak i ustawienia',
    description: 'Zebra GC420t nie odkleja etykiet od podkładu. Ustawienie odklejania w sterowniku, przełożenie podkładu przez drzwiczki odklejaka, czyszczenie krawędzi i czujnika.',
    youtubeId: 'hGkRM3B816M',
    thumbnail: '/wideo/gc420t-nie-odkleja-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['GC420t', 'odklejak', 'odklejanie etykiet', 'czujnik odklejaka'],
    dodano: '2026-12-28'
  },
  // Usterki ZT220 i ZT230: jeden film na usterkę i model
  {
    id: '240',
    title: 'Zebra ZT220: czerwone diody STATUS i SUPPLIES, brak etykiet',
    description: 'Zebra ZT220 świeci na czerwono diodami STATUS i SUPPLIES, chociaż etykiety są w środku. Jak wsunąć je w szczelinę czujnika, ustawić prowadnicę, przedmuchać czujnik i zrobić kalibrację przyciskami PAUSE i CANCEL.',
    youtubeId: '8FNEpYZJj18',
    thumbnail: '/wideo/zt220-brak-etykiet.jpg',
    duration: '1:07',
    category: 'drukarki',
    tags: ['ZT220', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-25',
    featured: true
  },
  {
    id: '241',
    title: 'Zebra ZT220: SUPPLIES miga na czerwono, brak taśmy barwiącej',
    description: 'W Zebrze ZT220 SUPPLIES miga na czerwono, chociaż taśma barwiąca jest w środku. Jak wsunąć rolkę i gilzę do samej ścianki, przeciągnąć taśmę przez czujnik i skalibrować drukarkę.',
    youtubeId: 'mWw1cyI91sQ',
    thumbnail: '/wideo/zt220-brak-tasmy.jpg',
    duration: '1:07',
    category: 'drukarki',
    tags: ['ZT220', 'Ribbon Out', 'brak taśmy', 'taśma barwiąca', 'kalibracja'],
    dodano: '2026-12-25'
  },
  {
    id: '242',
    title: 'Zebra ZT220: SUPPLIES miga na żółto, taśma w trybie bez taśmy',
    description: 'W Zebrze ZT220 STATUS świeci, a SUPPLIES miga na żółto: taśma jest założona, a drukarka ma ustawiony druk bez taśmy. Jak sprawdzić etykiety paznokciem i kiedy wyjąć taśmę, a kiedy zmienić rodzaj druku w sterowniku.',
    youtubeId: 'TfdCZhC1OaY',
    thumbnail: '/wideo/zt220-tasma-w-trybie-bez-tasmy.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT220', 'Ribbon In', 'taśma barwiąca', 'druk termiczny', 'druk termotransferowy'],
    dodano: '2026-12-25'
  },
  {
    id: '243',
    title: 'Zebra ZT220: czerwony STATUS i żółta PAUSE, otwarta głowica',
    description: 'Zebra ZT220 świeci na czerwono (STATUS) i na żółto (PAUSE): głowica jest otwarta. Jak sprawdzić, co ją blokuje, i zamknąć dźwignię do samego końca.',
    youtubeId: 'B79fUKC1gRQ',
    thumbnail: '/wideo/zt220-otwarta-glowica.jpg',
    duration: '0:47',
    category: 'drukarki',
    tags: ['ZT220', 'Head Open', 'otwarta głowica', 'dźwignia głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '244',
    title: 'Zebra ZT220: STATUS świeci na żółto, przegrzana głowica',
    description: 'Zebra ZT220 staje w połowie pracy, a STATUS świeci na żółto: głowica jest za gorąca. Co zrobić, gdy dzieje się to często: wolne miejsce wokół drukarki, prędkość druku i zaczernienie.',
    youtubeId: 'fUvDO5Qv6d4',
    thumbnail: '/wideo/zt220-przegrzana-glowica.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT220', 'przegrzana głowica', 'Print Head Overtemp', 'zaczernienie'],
    dodano: '2026-12-25'
  },
  {
    id: '245',
    title: 'Zebra ZT220: STATUS miga na żółto, za zimna głowica',
    description: 'W Zebrze ZT220 STATUS miga na żółto: głowica jest za zimna. Jaka temperatura jest potrzebna w pomieszczeniu i kiedy winny jest przegrzany zasilacz albo płyta główna.',
    youtubeId: 'DC09-UMI7sI',
    thumbnail: '/wideo/zt220-zimna-glowica.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT220', 'zimna głowica', 'Head Cold', 'temperatura pracy'],
    dodano: '2026-12-25'
  },
  {
    id: '246',
    title: 'Zebra ZT220: trzy czerwone diody, nieoryginalna głowica',
    description: 'W Zebrze ZT220 świecą naraz trzy czerwone diody: STATUS, PAUSE i DATA. Drukarka nie przyjmuje nieoryginalnej głowicy. Co sprawdzić i jaka głowica jest potrzebna: 203 czy 300 dpi.',
    youtubeId: 'hjb31pzXSx0',
    thumbnail: '/wideo/zt220-nieoryginalna-glowica.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT220', 'nieoryginalna głowica', 'PH Not Authenticated', 'wymiana głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '247',
    title: 'Zebra ZT220: STATUS miga na czerwono, nierozpoznana głowica',
    description: 'W Zebrze ZT220 STATUS miga na czerwono: drukarka nie odczytała, czy ma głowicę 203, czy 300 dpi. Co sprawdzić: restart, kabel głowicy i jej wersję.',
    youtubeId: '3aUosGcuNLo',
    thumbnail: '/wideo/zt220-nie-rozpoznaje-glowicy.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT220', 'STATUS miga na czerwono', 'głowica', 'kabel głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '248',
    title: 'Zebra ZT220 z gilotyną: czerwony STATUS i żółta PAUSE, zacięte ostrze',
    description: 'Zebra ZT220 z gilotyną staje i świeci na czerwono i na żółto. Jak bezpiecznie wyczyścić zacięte ostrze z kleju, nasmarować je i uruchomić drukarkę.',
    youtubeId: 'J9Ouqo6s_8M',
    thumbnail: '/wideo/zt220-blad-gilotyny.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZT220', 'gilotyna', 'Cut Error', 'obcinak', 'czyszczenie'],
    dodano: '2026-12-25'
  },
  {
    id: '249',
    title: 'Zebra ZT220 nie włącza się, żadna dioda nie świeci: co sprawdzić',
    description: 'Zebra ZT220 nie włącza się i nie świeci żadna dioda. Co sprawdzić po kolei: przełącznik, kabel z obu stron, gniazdko i listwę.',
    youtubeId: '049wFoAuMsI',
    thumbnail: '/wideo/zt220-nie-wlacza-sie.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT220', 'nie włącza się', 'brak zasilania', 'zasilacz'],
    dodano: '2026-12-25'
  },
  {
    id: '250',
    title: 'Zebra ZT220 zatrzymuje się przy starcie: nowe oprogramowanie',
    description: 'Zebra ZT220 zatrzymuje się przy starcie, a diody świecą i nie gasną. Winne bywa stare oprogramowanie. Jak wgrać nowsze przez USB, także gdy drukarka nie reaguje.',
    youtubeId: 'Mqpjq8eWQH8',
    thumbnail: '/wideo/zt220-staje-przy-starcie.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT220', 'firmware', 'oprogramowanie', 'ZDownloader', 'staje przy starcie'],
    dodano: '2026-12-25'
  },
  {
    id: '251',
    title: 'Zebra ZT220 drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra ZT220 drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę i wałek, podnieść zaczernienie, zmniejszyć prędkość druku i sprawdzić taśmę barwiącą.',
    youtubeId: 'l_CVcHmLQqI',
    thumbnail: '/wideo/zt220-blady-wydruk.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT220', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-25'
  },
  {
    id: '252',
    title: 'Zebra ZT220 drukuje blado z jednej strony: docisk głowicy',
    description: 'Zebra ZT220 drukuje blado z jednej strony etykiety. Jak wyrównać docisk głowicy dwoma pokrętłami: wewnętrznym i zewnętrznym.',
    youtubeId: 'dKAmr4efHbE',
    thumbnail: '/wideo/zt220-blado-z-jednej-strony.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT220', 'blady wydruk', 'docisk głowicy', 'pokrętła docisku'],
    dodano: '2026-12-25'
  },
  {
    id: '253',
    title: 'Zebra ZT220: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Zebra ZT220 zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i poznać, czy punkt głowicy jest spalony.',
    youtubeId: 'WE-OsjH85hQ',
    thumbnail: '/wideo/zt220-biale-linie.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT220', 'białe linie', 'czyszczenie głowicy', 'spalony punkt', 'wymiana głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '254',
    title: 'Zebra ZT220: marszczy się taśma barwiąca, ukośne kreski na etykiecie',
    description: 'W Zebrze ZT220 marszczy się taśma barwiąca, a na etykietach widać ukośne kreski. Jak założyć taśmę od nowa, ustawić naciąg na obu trzpieniach i wyrównać docisk głowicy.',
    youtubeId: 'J-2AeWZ3Wt4',
    thumbnail: '/wideo/zt220-marszczenie-tasmy.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT220', 'marszczenie taśmy', 'naciąg taśmy', 'taśma barwiąca', 'docisk głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '255',
    title: 'Zebra ZT220 zrywa taśmę barwiącą: zaczernienie i czysta głowica',
    description: 'Zebra ZT220 ciągle zrywa taśmę barwiącą. Jak wyczyścić głowicę, założyć taśmę od nowa, zmniejszyć zaczernienie i sprawdzić, po której stronie jest farba.',
    youtubeId: 'GDL8_ispG8A',
    thumbnail: '/wideo/zt220-zrywa-tasme.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZT220', 'zrywa taśmę', 'taśma barwiąca', 'zaczernienie'],
    dodano: '2026-12-25'
  },
  {
    id: '256',
    title: 'Zebra ZT220: kody kreskowe się nie skanują, ustawienie zaczernienia',
    description: 'Skaner nie czyta kodów z Zebry ZT220. Jak zrobić próbę zaczernienia przyciskiem FEED, wybrać najlepszą etykietę i zostawić puste miejsce wokół kodu.',
    youtubeId: '1eDTO2TlWls',
    thumbnail: '/wideo/zt220-kody-sie-nie-skanuja.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT220', 'kody kreskowe', 'skanowanie', 'zaczernienie', 'test FEED'],
    dodano: '2026-12-25'
  },
  {
    id: '257',
    title: 'Zebra ZT220: rozmazany wydruk i czarne smugi',
    description: 'Wydruk z Zebry ZT220 rozmazuje się i zostawia czarne smugi. Jak dobrać taśmę do etykiet, wyczyścić głowicę i kiedy zmniejszyć naciąg taśmy.',
    youtubeId: '11SrOqXqoSE',
    thumbnail: '/wideo/zt220-wydruk-sie-rozmazuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT220', 'rozmazany wydruk', 'czarne smugi', 'taśma woskowa', 'taśma żywiczna'],
    dodano: '2026-12-25'
  },
  {
    id: '258',
    title: 'Zebra ZT220 pomija co drugą etykietę: kalibracja czujnika',
    description: 'Zebra ZT220 pomija co drugą etykietę albo drukuje na przerwie. Jak skalibrować czujnik przyciskami PAUSE i CANCEL i sprawdzić rodzaj etykiet w ustawieniach.',
    youtubeId: '3pf-I1Ma6pY',
    thumbnail: '/wideo/zt220-drukuje-co-druga-etykiete.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT220', 'kalibracja', 'co druga etykieta', 'Media Type', 'czujnik etykiet'],
    dodano: '2026-12-25'
  },
  {
    id: '259',
    title: 'Zebra ZT220: nieudana kalibracja etykiet, co sprawdzić',
    description: 'Zebra ZT220 po kalibracji dalej gubi etykiety. Co sprawdzić: czujniki, ułożenie etykiet, przerwę od 2 do 4 milimetrów i rodzaj etykiet w ustawieniach.',
    youtubeId: '69LHuyhOv9g',
    thumbnail: '/wideo/zt220-nieudana-kalibracja.jpg',
    duration: '1:05',
    category: 'drukarki',
    tags: ['ZT220', 'kalibracja', 'czujnik etykiet', 'Media Type'],
    dodano: '2026-12-25'
  },
  {
    id: '260',
    title: 'Zebra ZT220: etykiety uciekają na bok, prowadnice i docisk głowicy',
    description: 'Etykiety w Zebrze ZT220 uciekają na bok. Jak ustawić rolkę i prowadnice, a potem docisk głowicy na zewnętrznym i wewnętrznym pokrętle.',
    youtubeId: 'q9LXOVj0cpw',
    thumbnail: '/wideo/zt220-etykiety-uciekaja-na-bok.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT220', 'etykiety uciekają', 'prowadnice', 'docisk głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '261',
    title: 'Zebra ZT220 wysuwa puste etykiety: test drukarki i taśma barwiąca',
    description: 'Zebra ZT220 wysuwa puste etykiety. Jak wydrukować test bez komputera, sprawdzić etykiety paznokciem i poprawnie założyć taśmę barwiącą.',
    youtubeId: 'y8yZ-zNVCyo',
    thumbnail: '/wideo/zt220-puste-etykiety.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT220', 'puste etykiety', 'taśma barwiąca', 'etykieta konfiguracyjna'],
    dodano: '2026-12-25'
  },
  {
    id: '262',
    title: 'Zebra ZT220 nie drukuje, PAUSE świeci na żółto',
    description: 'Zebra ZT220 nie drukuje, a dioda PAUSE świeci na żółto. Jak wznowić druk, skasować stare wydruki i co zrobić, gdy pauza włącza się sama.',
    youtubeId: 'akDN4te7Wts',
    thumbnail: '/wideo/zt220-pauza.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT220', 'PAUSE', 'nie drukuje', 'pauza'],
    dodano: '2026-12-25'
  },
  {
    id: '263',
    title: 'Zebra ZT220 nie odkleja etykiet od podkładu: moduł odklejania',
    description: 'Zebra ZT220 nie odkleja etykiet od podkładu. Jak otworzyć moduł odklejania, wyczyścić wałek i listwę, przełożyć podkład i sprawdzić tryb druku.',
    youtubeId: 'o4NF_U23G9g',
    thumbnail: '/wideo/zt220-nie-odkleja-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT220', 'odklejanie etykiet', 'Peel Off', 'moduł odklejania'],
    dodano: '2026-12-25'
  },
  {
    id: '264',
    title: 'Zebra ZT220: etykieta odrywa się w złym miejscu, pozycja odrywania',
    description: 'Etykieta z Zebry ZT220 odrywa się w złym miejscu. Jak ustawić pozycję odrywania (TEAR OFF), wyczyścić wałek i kiedy zrobić kalibrację.',
    youtubeId: 'h5mSFHrjVTw',
    thumbnail: '/wideo/zt220-odrywa-w-zlym-miejscu.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT220', 'Tear Off', 'pozycja odrywania', 'kalibracja'],
    dodano: '2026-12-25'
  },
  {
    id: '265',
    title: 'Zebra ZT220: komputer nie widzi drukarki przez USB',
    description: 'Komputer nie widzi Zebry ZT220 podłączonej kablem USB. Jak sprawdzić drukarkę bez komputera, podłączyć kabel i zainstalować ją w programie Zebra Setup Utilities.',
    youtubeId: 'kwXxQjVYmjQ',
    thumbnail: '/wideo/zt220-komputer-nie-widzi-drukarki.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT220', 'USB', 'sterownik', 'Zebra Setup Utilities'],
    dodano: '2026-12-25'
  },
  {
    id: '266',
    title: 'Zebra ZT220: drukarki nie widać w sieci, dioda NETWORK i adres IP',
    description: 'Zebry ZT220 nie widać w sieci. Co pokazuje dioda NETWORK, jak sprawdzić adres IP drukarki i ustawić stały adres.',
    youtubeId: 'JT4gHDG8SzQ',
    thumbnail: '/wideo/zt220-brak-sieci.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT220', 'sieć', 'Ethernet', 'adres IP', 'NETWORK'],
    dodano: '2026-12-25'
  },
  {
    id: '267',
    title: 'Zebra ZT220 nie łączy się z Wi-Fi: co pokazuje dioda NETWORK',
    description: 'Zebra ZT220 nie łączy się z Wi-Fi. Co znaczą kolory diody NETWORK i jak ustawić nazwę sieci i hasło programem Zebra Setup Utilities.',
    youtubeId: 'OYTp4-O8n3U',
    thumbnail: '/wideo/zt220-wifi.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT220', 'Wi-Fi', 'NETWORK', 'Zebra Setup Utilities'],
    dodano: '2026-12-25'
  },
  {
    id: '268',
    title: 'Zebra ZT220: DATA miga, a drukarka nie drukuje',
    description: 'W Zebrze ZT220 miga dioda DATA, a nic się nie drukuje. Jak sprawdzić sterownik ZPL, wyjść z trybu testowego i przywrócić ustawienia fabryczne.',
    youtubeId: '8Nvo1pQCHG4',
    thumbnail: '/wideo/zt220-miga-data.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT220', 'DATA', 'sterownik ZPL', 'ustawienia fabryczne'],
    dodano: '2026-12-25'
  },
  {
    id: '269',
    title: 'Zebra ZT220 gubi ustawienia po wyłączeniu: sterownik i oprogramowanie',
    description: 'Zebra ZT220 gubi ustawienia po wyłączeniu. Jak wydrukować etykietę z ustawieniami, sprawdzić sterownik i wersję oprogramowania drukarki.',
    youtubeId: 'o2BT8t4tE4o',
    thumbnail: '/wideo/zt220-nie-zapisuje-ustawien.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT220', 'ustawienia', 'firmware', 'sterownik', 'ZDownloader'],
    dodano: '2026-12-25'
  },
  {
    id: '270',
    title: 'Zebra ZT230: błąd Media Out, brak etykiet',
    description: 'Zebra ZT230 pokazuje MEDIA OUT / LOAD MEDIA, chociaż etykiety są w środku. Jak wsunąć je w szczelinę czujnika, ustawić prowadnicę, przedmuchać czujnik i zrobić kalibrację przyciskami PAUSE i CANCEL.',
    youtubeId: '-fOGn1AubYo',
    thumbnail: '/wideo/zt230-brak-etykiet.jpg',
    duration: '1:09',
    category: 'drukarki',
    tags: ['ZT230', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-25'
  },
  {
    id: '271',
    title: 'Zebra ZT230: błąd Ribbon Out, brak taśmy barwiącej',
    description: 'Zebra ZT230 pokazuje ALERT / RIBBON OUT, chociaż taśma barwiąca jest w środku. Jak wsunąć rolkę i gilzę do samej ścianki, przeciągnąć taśmę przez czujnik i skalibrować drukarkę.',
    youtubeId: 'oureF69_kWc',
    thumbnail: '/wideo/zt230-brak-tasmy.jpg',
    duration: '1:08',
    category: 'drukarki',
    tags: ['ZT230', 'Ribbon Out', 'brak taśmy', 'taśma barwiąca', 'kalibracja'],
    dodano: '2026-12-25'
  },
  {
    id: '272',
    title: 'Zebra ZT230: komunikat Ribbon In, taśma w trybie bez taśmy',
    description: 'Zebra ZT230 pokazuje WARNING / RIBBON IN: taśma jest założona, a drukarka ma ustawiony druk bez taśmy. Jak sprawdzić etykiety paznokciem i kiedy wyjąć taśmę, a kiedy zmienić PRINT METHOD.',
    youtubeId: 'l8VtO8zuv6Y',
    thumbnail: '/wideo/zt230-tasma-w-trybie-bez-tasmy.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT230', 'Ribbon In', 'taśma barwiąca', 'druk termiczny', 'druk termotransferowy'],
    dodano: '2026-12-25'
  },
  {
    id: '273',
    title: 'Zebra ZT230: błąd Head Open, otwarta głowica',
    description: 'Zebra ZT230 pokazuje HEAD OPEN / CLOSE HEAD, chociaż głowica wygląda na zamkniętą. Jak sprawdzić, co ją blokuje, i zamknąć dźwignię do samego końca.',
    youtubeId: 'c5Qca-w5kzE',
    thumbnail: '/wideo/zt230-otwarta-glowica.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZT230', 'Head Open', 'otwarta głowica', 'dźwignia głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '274',
    title: 'Zebra ZT230: Print Head Overtemp, przegrzana głowica',
    description: 'Zebra ZT230 pokazuje PRINT HEAD OVERTEMP / PRINTING HALTED: głowica jest za gorąca. Co zrobić, gdy dzieje się to często: wolne miejsce wokół drukarki, prędkość druku i zaczernienie.',
    youtubeId: 'X63MdhSsSuA',
    thumbnail: '/wideo/zt230-przegrzana-glowica.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT230', 'przegrzana głowica', 'Print Head Overtemp', 'zaczernienie'],
    dodano: '2026-12-25'
  },
  {
    id: '275',
    title: 'Zebra ZT230: komunikat Head Cold, za zimna głowica',
    description: 'Zebra ZT230 miga na żółto i pokazuje HEAD COLD: głowica jest za zimna. Jaka temperatura jest potrzebna w pomieszczeniu i kiedy winny jest kabel głowicy albo jej czujnik temperatury.',
    youtubeId: 'MdPLsdvwljo',
    thumbnail: '/wideo/zt230-zimna-glowica.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT230', 'zimna głowica', 'Head Cold', 'temperatura pracy'],
    dodano: '2026-12-25'
  },
  {
    id: '276',
    title: 'Zebra ZT230: komunikat Thermistor, czujnik temperatury głowicy',
    description: 'Zebra ZT230 pokazuje THERMISTOR / REPLACE PRINTHEAD na zmianę z HEAD COLD. Co sprawdzić po kolei: restart, kabel głowicy i kiedy trzeba wymienić całą głowicę.',
    youtubeId: 'xlCJ60n8o3Y',
    thumbnail: '/wideo/zt230-czujnik-temperatury-glowicy.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT230', 'Thermistor', 'Replace Printhead', 'czujnik temperatury', 'wymiana głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '277',
    title: 'Zebra ZT230: PH Not Authenticated, nieoryginalna głowica',
    description: 'Zebra ZT230 pokazuje PH NOT AUTHENTICATED / REPLACE PRINT HEAD. Drukarka nie przyjmuje nieoryginalnej głowicy. Co sprawdzić i jaka głowica jest potrzebna: 203 czy 300 dpi.',
    youtubeId: 'pkcQR79RmAc',
    thumbnail: '/wideo/zt230-nieoryginalna-glowica.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT230', 'nieoryginalna głowica', 'PH Not Authenticated', 'wymiana głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '278',
    title: 'Zebra ZT230: STATUS miga na czerwono, nierozpoznana głowica',
    description: 'W Zebrze ZT230 STATUS miga na czerwono: drukarka nie odczytała, czy ma głowicę 203, czy 300 dpi. Co sprawdzić: restart, kabel głowicy i jej wersję.',
    youtubeId: '38otYbelupQ',
    thumbnail: '/wideo/zt230-nie-rozpoznaje-glowicy.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT230', 'STATUS miga na czerwono', 'głowica', 'kabel głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '279',
    title: 'Zebra ZT230: Cut Error, zacięta gilotyna',
    description: 'Zebra ZT230 z gilotyną pokazuje CUT ERROR. Jak bezpiecznie wyczyścić zacięte ostrze z kleju, nasmarować je i uruchomić drukarkę.',
    youtubeId: 'YjHcKwLhHJk',
    thumbnail: '/wideo/zt230-blad-gilotyny.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT230', 'gilotyna', 'Cut Error', 'obcinak', 'czyszczenie'],
    dodano: '2026-12-25'
  },
  {
    id: '280',
    title: 'Zebra ZT230: Out Of Memory, brak pamięci drukarki',
    description: 'Zebra ZT230 pokazuje OUT OF MEMORY. Co znaczy drugi wiersz komunikatu, jak ustawić szerokość druku (PRINT WIDTH) i odchudzić projekt etykiety.',
    youtubeId: 'JvG-M0piICc',
    thumbnail: '/wideo/zt230-brak-pamieci.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT230', 'Out Of Memory', 'brak pamięci', 'Print Width'],
    dodano: '2026-12-25'
  },
  {
    id: '281',
    title: 'Zebra ZT230: Error Condition Power Supply, błąd zasilania',
    description: 'Zebra ZT230 pokazuje ERROR CONDITION POWER SUPPLY. Co sprawdzić po kolei: odłączenie od prądu, inne gniazdko i kabel, przegrzanie i nowsze oprogramowanie.',
    youtubeId: 'XQEpk47sSS8',
    thumbnail: '/wideo/zt230-blad-zasilania.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT230', 'Power Supply', 'błąd zasilania', 'zasilacz'],
    dodano: '2026-12-25'
  },
  {
    id: '282',
    title: 'Zebra ZT230 nie włącza się, pusty ekran: co sprawdzić',
    description: 'Zebra ZT230 nie włącza się, a ekran jest pusty. Co sprawdzić po kolei: przełącznik, kabel z obu stron, gniazdko i listwę.',
    youtubeId: 'Kgi3GoW1dFQ',
    thumbnail: '/wideo/zt230-nie-wlacza-sie.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT230', 'nie włącza się', 'brak zasilania', 'zasilacz'],
    dodano: '2026-12-25'
  },
  {
    id: '283',
    title: 'Zebra ZT230 zatrzymuje się na logo Zebry: nowe oprogramowanie',
    description: 'Zebra ZT230 zatrzymuje się na logo Zebry. Winne bywa stare oprogramowanie. Jak wgrać nowsze przez USB, także gdy drukarka nie reaguje.',
    youtubeId: 'f60HkqmnYrg',
    thumbnail: '/wideo/zt230-staje-przy-starcie.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZT230', 'firmware', 'oprogramowanie', 'ZDownloader', 'staje przy starcie'],
    dodano: '2026-12-25'
  },
  {
    id: '284',
    title: 'Zebra ZT230 drukuje blado: głowica, zaczernienie i prędkość druku',
    description: 'Zebra ZT230 drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę i wałek, podnieść zaczernienie, zmniejszyć prędkość druku i sprawdzić taśmę barwiącą.',
    youtubeId: 'iRguGz0kwRw',
    thumbnail: '/wideo/zt230-blady-wydruk.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT230', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie', 'prędkość druku'],
    dodano: '2026-12-25'
  },
  {
    id: '285',
    title: 'Zebra ZT230 drukuje blado z jednej strony: docisk głowicy',
    description: 'Zebra ZT230 drukuje blado z jednej strony etykiety. Jak wyrównać docisk głowicy dwoma pokrętłami: wewnętrznym i zewnętrznym.',
    youtubeId: 'YgqPA6xZfBM',
    thumbnail: '/wideo/zt230-blado-z-jednej-strony.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT230', 'blady wydruk', 'docisk głowicy', 'pokrętła docisku'],
    dodano: '2026-12-25'
  },
  {
    id: '286',
    title: 'Zebra ZT230: białe linie na wydruku, brudna lub spalona głowica',
    description: 'Zebra ZT230 zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i poznać, czy punkt głowicy jest spalony.',
    youtubeId: 'rUe3zOX6Ay8',
    thumbnail: '/wideo/zt230-biale-linie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT230', 'białe linie', 'czyszczenie głowicy', 'spalony punkt', 'wymiana głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '287',
    title: 'Zebra ZT230: marszczy się taśma barwiąca, ukośne kreski na etykiecie',
    description: 'W Zebrze ZT230 marszczy się taśma barwiąca, a na etykietach widać ukośne kreski. Jak założyć taśmę od nowa, ustawić naciąg na obu trzpieniach i wyrównać docisk głowicy.',
    youtubeId: 'Wm7Py1yHRnQ',
    thumbnail: '/wideo/zt230-marszczenie-tasmy.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT230', 'marszczenie taśmy', 'naciąg taśmy', 'taśma barwiąca', 'docisk głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '288',
    title: 'Zebra ZT230 zrywa taśmę barwiącą: zaczernienie i czysta głowica',
    description: 'Zebra ZT230 ciągle zrywa taśmę barwiącą. Jak wyczyścić głowicę, założyć taśmę od nowa, zmniejszyć zaczernienie i sprawdzić, po której stronie jest farba.',
    youtubeId: 'UHwRR_nXYzk',
    thumbnail: '/wideo/zt230-zrywa-tasme.jpg',
    duration: '1:02',
    category: 'drukarki',
    tags: ['ZT230', 'zrywa taśmę', 'taśma barwiąca', 'zaczernienie'],
    dodano: '2026-12-25'
  },
  {
    id: '289',
    title: 'Zebra ZT230: kody kreskowe się nie skanują, ustawienie zaczernienia',
    description: 'Skaner nie czyta kodów z Zebry ZT230. Jak zrobić próbę zaczernienia przyciskiem FEED, wybrać najlepszą etykietę i zostawić puste miejsce wokół kodu.',
    youtubeId: '6O_WMv0lJpI',
    thumbnail: '/wideo/zt230-kody-sie-nie-skanuja.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT230', 'kody kreskowe', 'skanowanie', 'zaczernienie', 'test FEED'],
    dodano: '2026-12-25'
  },
  {
    id: '290',
    title: 'Zebra ZT230: rozmazany wydruk i czarne smugi',
    description: 'Wydruk z Zebry ZT230 rozmazuje się i zostawia czarne smugi. Jak dobrać taśmę do etykiet, wyczyścić głowicę i kiedy zmniejszyć naciąg taśmy.',
    youtubeId: 'iXyQV8bTPvU',
    thumbnail: '/wideo/zt230-wydruk-sie-rozmazuje.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT230', 'rozmazany wydruk', 'czarne smugi', 'taśma woskowa', 'taśma żywiczna'],
    dodano: '2026-12-25'
  },
  {
    id: '291',
    title: 'Zebra ZT230 pomija co drugą etykietę: kalibracja czujnika',
    description: 'Zebra ZT230 pomija co drugą etykietę albo drukuje na przerwie. Jak skalibrować czujnik przyciskami PAUSE i CANCEL i sprawdzić rodzaj etykiet w ustawieniach.',
    youtubeId: 'aV-B8g8yf_I',
    thumbnail: '/wideo/zt230-drukuje-co-druga-etykiete.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT230', 'kalibracja', 'co druga etykieta', 'Media Type', 'czujnik etykiet'],
    dodano: '2026-12-25'
  },
  {
    id: '292',
    title: 'Zebra ZT230: nieudana kalibracja etykiet, co sprawdzić',
    description: 'Zebra ZT230 po kalibracji dalej gubi etykiety. Co sprawdzić: czujniki, ułożenie etykiet, przerwę od 2 do 4 milimetrów i rodzaj etykiet w ustawieniach.',
    youtubeId: 'rgYX5Ct_R3Y',
    thumbnail: '/wideo/zt230-nieudana-kalibracja.jpg',
    duration: '1:05',
    category: 'drukarki',
    tags: ['ZT230', 'kalibracja', 'czujnik etykiet', 'Media Type'],
    dodano: '2026-12-25'
  },
  {
    id: '293',
    title: 'Zebra ZT230: etykiety uciekają na bok, prowadnice i docisk głowicy',
    description: 'Etykiety w Zebrze ZT230 uciekają na bok. Jak ustawić rolkę i prowadnice, a potem docisk głowicy na zewnętrznym i wewnętrznym pokrętle.',
    youtubeId: 'TzdFPh4q-jo',
    thumbnail: '/wideo/zt230-etykiety-uciekaja-na-bok.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT230', 'etykiety uciekają', 'prowadnice', 'docisk głowicy'],
    dodano: '2026-12-25'
  },
  {
    id: '294',
    title: 'Zebra ZT230 wysuwa puste etykiety: test drukarki i taśma barwiąca',
    description: 'Zebra ZT230 wysuwa puste etykiety. Jak wydrukować test bez komputera, sprawdzić etykiety paznokciem i poprawnie założyć taśmę barwiącą.',
    youtubeId: 'xdQ8TSILbNw',
    thumbnail: '/wideo/zt230-puste-etykiety.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT230', 'puste etykiety', 'taśma barwiąca', 'etykieta konfiguracyjna'],
    dodano: '2026-12-25'
  },
  {
    id: '295',
    title: 'Zebra ZT230 nie drukuje, PAUSE świeci na żółto',
    description: 'Zebra ZT230 nie drukuje, a dioda PAUSE świeci na żółto. Jak wznowić druk, skasować stare wydruki i co zrobić, gdy pauza włącza się sama.',
    youtubeId: 'qaGbZ4feceE',
    thumbnail: '/wideo/zt230-pauza.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT230', 'PAUSE', 'nie drukuje', 'pauza'],
    dodano: '2026-12-25'
  },
  {
    id: '296',
    title: 'Zebra ZT230 nie odkleja etykiet od podkładu: moduł odklejania',
    description: 'Zebra ZT230 nie odkleja etykiet od podkładu. Jak otworzyć moduł odklejania, wyczyścić wałek i listwę, przełożyć podkład i sprawdzić tryb druku.',
    youtubeId: 'KBubqc-eFhE',
    thumbnail: '/wideo/zt230-nie-odkleja-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT230', 'odklejanie etykiet', 'Peel Off', 'moduł odklejania'],
    dodano: '2026-12-25'
  },
  {
    id: '297',
    title: 'Zebra ZT230: etykieta odrywa się w złym miejscu, pozycja odrywania',
    description: 'Etykieta z Zebry ZT230 odrywa się w złym miejscu. Jak ustawić pozycję odrywania (TEAR OFF), wyczyścić wałek i kiedy zrobić kalibrację.',
    youtubeId: 'QSU4WQPRDSk',
    thumbnail: '/wideo/zt230-odrywa-w-zlym-miejscu.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT230', 'Tear Off', 'pozycja odrywania', 'kalibracja'],
    dodano: '2026-12-25'
  },
  {
    id: '298',
    title: 'Zebra ZT230: komputer nie widzi drukarki przez USB',
    description: 'Komputer nie widzi Zebry ZT230 podłączonej kablem USB. Jak sprawdzić drukarkę bez komputera, podłączyć kabel i zainstalować ją w programie Zebra Setup Utilities.',
    youtubeId: '6Tucc9TAqUI',
    thumbnail: '/wideo/zt230-komputer-nie-widzi-drukarki.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT230', 'USB', 'sterownik', 'Zebra Setup Utilities'],
    dodano: '2026-12-25'
  },
  {
    id: '299',
    title: 'Zebra ZT230: drukarki nie widać w sieci, dioda NETWORK i adres IP',
    description: 'Zebry ZT230 nie widać w sieci. Co pokazuje dioda NETWORK, jak sprawdzić adres IP drukarki i ustawić stały adres.',
    youtubeId: 'oVZcCefNEL0',
    thumbnail: '/wideo/zt230-brak-sieci.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT230', 'sieć', 'Ethernet', 'adres IP', 'NETWORK'],
    dodano: '2026-12-25'
  },
  {
    id: '300',
    title: 'Zebra ZT230 nie łączy się z Wi-Fi: co pokazuje dioda NETWORK',
    description: 'Zebra ZT230 nie łączy się z Wi-Fi. Co znaczą kolory diody NETWORK i jak ustawić nazwę sieci i hasło programem Zebra Setup Utilities.',
    youtubeId: 'RDF7R1BPToU',
    thumbnail: '/wideo/zt230-wifi.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT230', 'Wi-Fi', 'NETWORK', 'Zebra Setup Utilities'],
    dodano: '2026-12-25'
  },
  {
    id: '301',
    title: 'Zebra ZT230: DATA miga, a drukarka nie drukuje',
    description: 'W Zebrze ZT230 miga dioda DATA, a nic się nie drukuje. Jak sprawdzić sterownik ZPL, wyjść z trybu testowego i przywrócić ustawienia fabryczne.',
    youtubeId: '3WHNbdP8s7Y',
    thumbnail: '/wideo/zt230-miga-data.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT230', 'DATA', 'sterownik ZPL', 'ustawienia fabryczne'],
    dodano: '2026-12-25'
  },
  {
    id: '302',
    title: 'Zebra ZT230 gubi ustawienia po wyłączeniu: sterownik i oprogramowanie',
    description: 'Zebra ZT230 gubi ustawienia po wyłączeniu. Jak wydrukować etykietę z ustawieniami, sprawdzić sterownik i wersję oprogramowania drukarki.',
    youtubeId: 'Ur8Q93nQcDc',
    thumbnail: '/wideo/zt230-nie-zapisuje-ustawien.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT230', 'ustawienia', 'firmware', 'sterownik', 'ZDownloader'],
    dodano: '2026-12-25'
  },
  {
    id: '303',
    title: 'Zebra ZT230: zmiana języka na ekranie drukarki',
    description: 'Ekran Zebry ZT230 jest w obcym języku. Jak przejść w menu na ikonę języka, wybrać angielski i co zrobić, gdy język zmienia się po każdym wydruku.',
    youtubeId: 'No7JM66oggg',
    thumbnail: '/wideo/zt230-obcy-jezyk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT230', 'język menu', 'wyświetlacz', '^KL'],
    dodano: '2026-12-25'
  },
  {
    id: '304',
    title: 'Zebra ZT230: na ekranie brakuje liter, kontrast i wyświetlacz',
    description: 'Na ekranie Zebry ZT230 brakuje liter albo ich fragmentów. Jak zmienić kontrast (LCD CONTRAST) i poznać, że uszkodzony jest wyświetlacz.',
    youtubeId: 'N-aRkWHovTw',
    thumbnail: '/wideo/zt230-brakuje-znakow.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT230', 'LCD Contrast', 'wyświetlacz', 'ekran'],
    dodano: '2026-12-25'
  },
  // Usterki ZD220 i ZD230: jeden film na usterkę i model
  {
    id: '185',
    title: 'Zebra ZD220t miga na czerwono, chociaż etykiety są w środku: ustaw czujnik',
    description: 'Zebra ZD220t miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, ustawić żółty czujnik (przerwa: środek, czarny znacznik: pod nim), wyczyścić go i zrobić kalibrację przyciskiem.',
    youtubeId: 'gLoi-RRMwcU',
    thumbnail: '/wideo/zd220t-brak-etykiet.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD220t', 'czerwona dioda', 'Media Out', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-24'
  },
  {
    id: '186',
    title: 'Zebra ZD230d miga na czerwono, chociaż etykiety są w środku: ustaw czujnik',
    description: 'Zebra ZD230d miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, ustawić żółty czujnik (przerwa: środek, czarny znacznik: pod nim), wyczyścić go i zrobić kalibrację przyciskiem.',
    youtubeId: 'jZqPfAa0N1M',
    thumbnail: '/wideo/zd230d-brak-etykiet.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD230d', 'czerwona dioda', 'Media Out', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-24'
  },
  {
    id: '187',
    title: 'Zebra ZD230t miga na czerwono, chociaż etykiety są w środku: ustaw czujnik',
    description: 'Zebra ZD230t miga na czerwono, chociaż etykiety są w środku. Jak sprawdzić, czy na podkładzie nie brakuje etykiety, ustawić żółty czujnik (przerwa: środek, czarny znacznik: pod nim), wyczyścić go i zrobić kalibrację przyciskiem.',
    youtubeId: 'qV8epbVJnq8',
    thumbnail: '/wideo/zd230t-brak-etykiet.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZD230t', 'czerwona dioda', 'Media Out', 'czujnik etykiet', 'kalibracja', 'SmartCal'],
    dodano: '2026-12-24'
  },
  {
    id: '188',
    title: 'Zebra ZD220d miga na czerwono, chociaż pokrywa jest zamknięta: dwa zatrzaski',
    description: 'Zebra ZD220d miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'Fn-FyecYIM0',
    thumbnail: '/wideo/zd220d-otwarta-pokrywa.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD220d', 'czerwona dioda', 'Head Open', 'zatrzaski pokrywy', 'czujnik pokrywy'],
    dodano: '2026-12-24'
  },
  {
    id: '189',
    title: 'Zebra ZD220t miga na czerwono, chociaż pokrywa jest zamknięta: dwa zatrzaski',
    description: 'Zebra ZD220t miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'sXAmfzW_3no',
    thumbnail: '/wideo/zd220t-otwarta-pokrywa.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD220t', 'czerwona dioda', 'Head Open', 'zatrzaski pokrywy', 'czujnik pokrywy'],
    dodano: '2026-12-24'
  },
  {
    id: '190',
    title: 'Zebra ZD230d miga na czerwono, chociaż pokrywa jest zamknięta: dwa zatrzaski',
    description: 'Zebra ZD230d miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'Tp5wJO45nk0',
    thumbnail: '/wideo/zd230d-otwarta-pokrywa.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD230d', 'czerwona dioda', 'Head Open', 'zatrzaski pokrywy', 'czujnik pokrywy'],
    dodano: '2026-12-24'
  },
  {
    id: '191',
    title: 'Zebra ZD230t miga na czerwono, chociaż pokrywa jest zamknięta: dwa zatrzaski',
    description: 'Zebra ZD230t miga na czerwono, chociaż pokrywa jest zamknięta. Jak docisnąć oba przednie rogi, żeby kliknęły dwa zatrzaski, sprawdzić rolkę etykiet (najwyżej 12,7 cm) i kiedy winny jest czujnik pokrywy.',
    youtubeId: 'VM2aIrflKrs',
    thumbnail: '/wideo/zd230t-otwarta-pokrywa.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZD230t', 'czerwona dioda', 'Head Open', 'zatrzaski pokrywy', 'czujnik pokrywy'],
    dodano: '2026-12-24'
  },
  {
    id: '192',
    title: 'Zebra ZD220t miga na czerwono, bo skończyła się taśma: jak założyć nową',
    description: 'W Zebrze ZD220t skończyła się taśma barwiąca i dioda miga na czerwono. Jak przełożyć pustą gilzę na górę, założyć nową rolkę na dół, przeprowadzić taśmę przed głowicą i ją napiąć.',
    youtubeId: 'hODvhw_rOLE',
    thumbnail: '/wideo/zd220t-brak-tasmy.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD220t', 'czerwona dioda', 'Ribbon Out', 'taśma barwiąca', 'ribbon', 'wymiana taśmy'],
    dodano: '2026-12-24'
  },
  {
    id: '193',
    title: 'Zebra ZD230t miga na czerwono, bo skończyła się taśma: jak założyć nową',
    description: 'W Zebrze ZD230t skończyła się taśma barwiąca i dioda miga na czerwono. Jak przełożyć pustą gilzę na górę, założyć nową rolkę na dół, przeprowadzić taśmę przed głowicą i ją napiąć.',
    youtubeId: 'Vf1EEvaLNPY',
    thumbnail: '/wideo/zd230t-brak-tasmy.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZD230t', 'czerwona dioda', 'Ribbon Out', 'taśma barwiąca', 'ribbon', 'wymiana taśmy'],
    dodano: '2026-12-24'
  },
  {
    id: '194',
    title: 'Zebra ZD220d wysuwa puste etykiety i nic nie drukuje: co sprawdzić',
    description: 'Zebra ZD220d wysuwa puste etykiety. Test paznokciem, strona etykiety do druku, czyszczenie głowicy i raport testowy wydrukowany przyciskiem.',
    youtubeId: 'QIgBkPwiadY',
    thumbnail: '/wideo/zd220d-puste-etykiety.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD220d', 'puste etykiety', 'nie drukuje', 'test paznokciem', 'czyszczenie głowicy'],
    dodano: '2026-12-24'
  },
  {
    id: '195',
    title: 'Zebra ZD220t wysuwa puste etykiety i nic nie drukuje: co sprawdzić',
    description: 'Zebra ZD220t wysuwa puste etykiety. Jak sprawdzić taśmę barwiącą i stronę z farbą, ustawić w sterowniku druk termotransferowy i wydrukować raport testowy przyciskiem.',
    youtubeId: '3D6FjMGvtkk',
    thumbnail: '/wideo/zd220t-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD220t', 'puste etykiety', 'nie drukuje', 'taśma barwiąca', 'druk termotransferowy'],
    dodano: '2026-12-24'
  },
  {
    id: '196',
    title: 'Zebra ZD230d wysuwa puste etykiety i nic nie drukuje: co sprawdzić',
    description: 'Zebra ZD230d wysuwa puste etykiety. Test paznokciem, strona etykiety do druku, czyszczenie głowicy i raport testowy wydrukowany przyciskiem.',
    youtubeId: 'ia6xgcudymM',
    thumbnail: '/wideo/zd230d-puste-etykiety.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD230d', 'puste etykiety', 'nie drukuje', 'test paznokciem', 'czyszczenie głowicy'],
    dodano: '2026-12-24'
  },
  {
    id: '197',
    title: 'Zebra ZD230t wysuwa puste etykiety i nic nie drukuje: co sprawdzić',
    description: 'Zebra ZD230t wysuwa puste etykiety. Jak sprawdzić taśmę barwiącą i stronę z farbą, ustawić w sterowniku druk termotransferowy i wydrukować raport testowy przyciskiem.',
    youtubeId: 'g7Ma_nZoXI8',
    thumbnail: '/wideo/zd230t-puste-etykiety.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZD230t', 'puste etykiety', 'nie drukuje', 'taśma barwiąca', 'druk termotransferowy'],
    dodano: '2026-12-24'
  },
  {
    id: '198',
    title: 'Zebra ZD220d drukuje blado: czyszczenie głowicy, zaczernienie i prędkość druku',
    description: 'Zebra ZD220d drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku w sterowniku i sprawdzić zasilacz.',
    youtubeId: 'Z9-RkWgBEoQ',
    thumbnail: '/wideo/zd220d-blady-wydruk.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD220d', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie', 'Darkness', 'prędkość druku'],
    dodano: '2026-12-24'
  },
  {
    id: '199',
    title: 'Zebra ZD220t drukuje blado: czyszczenie głowicy, zaczernienie i prędkość druku',
    description: 'Zebra ZD220t drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku w sterowniku i sprawdzić zasilacz.',
    youtubeId: '0selq3V1kYc',
    thumbnail: '/wideo/zd220t-blady-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD220t', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie', 'Darkness', 'prędkość druku'],
    dodano: '2026-12-24'
  },
  {
    id: '200',
    title: 'Zebra ZD230d drukuje blado: czyszczenie głowicy, zaczernienie i prędkość druku',
    description: 'Zebra ZD230d drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku w sterowniku i sprawdzić zasilacz.',
    youtubeId: 'Gut0hzlwix8',
    thumbnail: '/wideo/zd230d-blady-wydruk.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD230d', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie', 'Darkness', 'prędkość druku'],
    dodano: '2026-12-24'
  },
  {
    id: '201',
    title: 'Zebra ZD230t drukuje blado: czyszczenie głowicy, zaczernienie i prędkość druku',
    description: 'Zebra ZD230t drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę, podnieść zaczernienie, zmniejszyć prędkość druku w sterowniku i sprawdzić zasilacz.',
    youtubeId: 'h97TObHUji4',
    thumbnail: '/wideo/zd230t-blady-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD230t', 'blady wydruk', 'czyszczenie głowicy', 'zaczernienie', 'Darkness', 'prędkość druku'],
    dodano: '2026-12-24'
  },
  {
    id: '202',
    title: 'Zebra ZD220d zostawia białe linie na wydruku: brudna czy spalona głowica',
    description: 'Zebra ZD220d zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'dtCeROHzleg',
    thumbnail: '/wideo/zd220d-biale-linie.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD220d', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-24'
  },
  {
    id: '203',
    title: 'Zebra ZD220t zostawia białe linie na wydruku: brudna czy spalona głowica',
    description: 'Zebra ZD220t zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'qWt4ObCz5Nw',
    thumbnail: '/wideo/zd220t-biale-linie.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD220t', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-24'
  },
  {
    id: '204',
    title: 'Zebra ZD230d zostawia białe linie na wydruku: brudna czy spalona głowica',
    description: 'Zebra ZD230d zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'eJR_xoSMRBM',
    thumbnail: '/wideo/zd230d-biale-linie.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD230d', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-24'
  },
  {
    id: '205',
    title: 'Zebra ZD230t zostawia białe linie na wydruku: brudna czy spalona głowica',
    description: 'Zebra ZD230t zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek, wydrukować test i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: 'A3wj3Qwvjg0',
    thumbnail: '/wideo/zd230t-biale-linie.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD230t', 'białe linie', 'spalony punkt głowicy', 'czyszczenie głowicy', 'wymiana głowicy'],
    dodano: '2026-12-24'
  },
  {
    id: '206',
    title: 'Zebra ZD220t marszczy taśmę i zostawia ukośne kreski na etykietach',
    description: 'W Zebrze ZD220t taśma barwiąca się marszczy, a na etykietach widać ukośne kreski. Jak ją napiąć pokrętłem, sprawdzić wycięcia i średnicę gilz oraz założyć taśmę prosto.',
    youtubeId: 'a85bfvv2SXY',
    thumbnail: '/wideo/zd220t-marszczenie-tasmy.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD220t', 'marszczenie taśmy', 'ribbon', 'taśma barwiąca', 'ukośne kreski'],
    dodano: '2026-12-24'
  },
  {
    id: '207',
    title: 'Zebra ZD230t marszczy taśmę i zostawia ukośne kreski na etykietach',
    description: 'W Zebrze ZD230t taśma barwiąca się marszczy, a na etykietach widać ukośne kreski. Jak ją napiąć pokrętłem, sprawdzić wycięcia i średnicę gilz oraz założyć taśmę prosto.',
    youtubeId: 'yCnCSfKEGDo',
    thumbnail: '/wideo/zd230t-marszczenie-tasmy.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZD230t', 'marszczenie taśmy', 'ribbon', 'taśma barwiąca', 'ukośne kreski'],
    dodano: '2026-12-24'
  },
  {
    id: '208',
    title: 'Zebra ZD220d: wydruk przesuwa się i wchodzi na następną etykietę',
    description: 'W Zebrze ZD220d wydruk przesuwa się i wchodzi na następną etykietę. Prowadnice rolki, położenie czujnika, czyszczenie wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'dYmq_olRP-M',
    thumbnail: '/wideo/zd220d-przesuniety-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD220d', 'przesunięty wydruk', 'kalibracja', 'wałek', 'rozmiar etykiety'],
    dodano: '2026-12-24'
  },
  {
    id: '209',
    title: 'Zebra ZD220t: wydruk przesuwa się i wchodzi na następną etykietę',
    description: 'W Zebrze ZD220t wydruk przesuwa się i wchodzi na następną etykietę. Prowadnice rolki, położenie czujnika, czyszczenie wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: '0tMZ2lHaXdo',
    thumbnail: '/wideo/zd220t-przesuniety-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD220t', 'przesunięty wydruk', 'kalibracja', 'wałek', 'rozmiar etykiety'],
    dodano: '2026-12-24'
  },
  {
    id: '210',
    title: 'Zebra ZD230d: wydruk przesuwa się i wchodzi na następną etykietę',
    description: 'W Zebrze ZD230d wydruk przesuwa się i wchodzi na następną etykietę. Prowadnice rolki, położenie czujnika, czyszczenie wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'f2Gg4OXFLQo',
    thumbnail: '/wideo/zd230d-przesuniety-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD230d', 'przesunięty wydruk', 'kalibracja', 'wałek', 'rozmiar etykiety'],
    dodano: '2026-12-24'
  },
  {
    id: '211',
    title: 'Zebra ZD230t: wydruk przesuwa się i wchodzi na następną etykietę',
    description: 'W Zebrze ZD230t wydruk przesuwa się i wchodzi na następną etykietę. Prowadnice rolki, położenie czujnika, czyszczenie wałka, kalibracja i rozmiar etykiety w sterowniku.',
    youtubeId: 'e4_44Cml4Os',
    thumbnail: '/wideo/zd230t-przesuniety-wydruk.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD230t', 'przesunięty wydruk', 'kalibracja', 'wałek', 'rozmiar etykiety'],
    dodano: '2026-12-24'
  },
  {
    id: '212',
    title: 'Zebra ZD220d pomija co drugą etykietę: ustaw czujnik i zrób kalibrację',
    description: 'Zebra ZD220d pomija co drugą etykietę. Jak ustawić czujnik na środku, zrobić kalibrację przyciskiem i wpisać w sterowniku prawdziwą wysokość etykiety.',
    youtubeId: '-A32wlqn-NE',
    thumbnail: '/wideo/zd220d-co-druga-etykieta.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD220d', 'pomija etykiety', 'co druga etykieta', 'kalibracja', 'SmartCal', 'czujnik etykiet'],
    dodano: '2026-12-24'
  },
  {
    id: '213',
    title: 'Zebra ZD220t pomija co drugą etykietę: ustaw czujnik i zrób kalibrację',
    description: 'Zebra ZD220t pomija co drugą etykietę. Jak ustawić czujnik na środku, zrobić kalibrację przyciskiem i wpisać w sterowniku prawdziwą wysokość etykiety.',
    youtubeId: 'HsDaDaFMrCo',
    thumbnail: '/wideo/zd220t-co-druga-etykieta.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD220t', 'pomija etykiety', 'co druga etykieta', 'kalibracja', 'SmartCal', 'czujnik etykiet'],
    dodano: '2026-12-24'
  },
  {
    id: '214',
    title: 'Zebra ZD230d pomija co drugą etykietę: ustaw czujnik i zrób kalibrację',
    description: 'Zebra ZD230d pomija co drugą etykietę. Jak ustawić czujnik na środku, zrobić kalibrację przyciskiem i wpisać w sterowniku prawdziwą wysokość etykiety.',
    youtubeId: 'sKkukKmfOeU',
    thumbnail: '/wideo/zd230d-co-druga-etykieta.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD230d', 'pomija etykiety', 'co druga etykieta', 'kalibracja', 'SmartCal', 'czujnik etykiet'],
    dodano: '2026-12-24'
  },
  {
    id: '215',
    title: 'Zebra ZD230t pomija co drugą etykietę: ustaw czujnik i zrób kalibrację',
    description: 'Zebra ZD230t pomija co drugą etykietę. Jak ustawić czujnik na środku, zrobić kalibrację przyciskiem i wpisać w sterowniku prawdziwą wysokość etykiety.',
    youtubeId: 'wOD0SNnUtEU',
    thumbnail: '/wideo/zd230t-co-druga-etykieta.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD230t', 'pomija etykiety', 'co druga etykieta', 'kalibracja', 'SmartCal', 'czujnik etykiet'],
    dodano: '2026-12-24'
  },
  {
    id: '216',
    title: 'Zebra ZD220d staje i miga na żółto: przegrzana głowica',
    description: 'Zebra ZD220d staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i gdzie postawić drukarkę, żeby się nie przegrzewała.',
    youtubeId: 'EOZSng9xbOI',
    thumbnail: '/wideo/zd220d-przegrzana-glowica.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD220d', 'żółta dioda', 'przegrzana głowica', 'Over Temp', 'duże wydruki'],
    dodano: '2026-12-24'
  },
  {
    id: '217',
    title: 'Zebra ZD220t staje i miga na żółto: przegrzana głowica',
    description: 'Zebra ZD220t staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i gdzie postawić drukarkę, żeby się nie przegrzewała.',
    youtubeId: 'K_P-yM2QMv8',
    thumbnail: '/wideo/zd220t-przegrzana-glowica.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD220t', 'żółta dioda', 'przegrzana głowica', 'Over Temp', 'duże wydruki'],
    dodano: '2026-12-24'
  },
  {
    id: '218',
    title: 'Zebra ZD230d staje i miga na żółto: przegrzana głowica',
    description: 'Zebra ZD230d staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i gdzie postawić drukarkę, żeby się nie przegrzewała.',
    youtubeId: '4Qr0U0Oq5HI',
    thumbnail: '/wideo/zd230d-przegrzana-glowica.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD230d', 'żółta dioda', 'przegrzana głowica', 'Over Temp', 'duże wydruki'],
    dodano: '2026-12-24'
  },
  {
    id: '219',
    title: 'Zebra ZD230t staje i miga na żółto: przegrzana głowica',
    description: 'Zebra ZD230t staje w połowie pracy i miga na żółto. Dlaczego nie trzeba jej wyłączać, jak podzielić duże zadania i gdzie postawić drukarkę, żeby się nie przegrzewała.',
    youtubeId: 'RPu3WX-IWPg',
    thumbnail: '/wideo/zd230t-przegrzana-glowica.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD230t', 'żółta dioda', 'przegrzana głowica', 'Over Temp', 'duże wydruki'],
    dodano: '2026-12-24'
  },
  {
    id: '220',
    title: 'Zebra ZD220d nie drukuje w zimnym pomieszczeniu: za zimna głowica',
    description: 'Zebra ZD220d stoi w zimnym pomieszczeniu i nie drukuje. Najniższa temperatura pracy, spokojne ogrzanie drukarki bez suszarki i kiedy winny jest czujnik temperatury w głowicy.',
    youtubeId: '9kUEhK9WDus',
    thumbnail: '/wideo/zd220d-zimna-glowica.jpg',
    duration: '0:46',
    category: 'drukarki',
    tags: ['ZD220d', 'zimna głowica', 'Under Temp', 'temperatura pracy', 'magazyn'],
    dodano: '2026-12-24'
  },
  {
    id: '221',
    title: 'Zebra ZD220t nie drukuje w zimnym pomieszczeniu: za zimna głowica',
    description: 'Zebra ZD220t stoi w zimnym pomieszczeniu i nie drukuje. Najniższa temperatura pracy, spokojne ogrzanie drukarki bez suszarki i kiedy winny jest czujnik temperatury w głowicy.',
    youtubeId: 'hr12idtEBDs',
    thumbnail: '/wideo/zd220t-zimna-glowica.jpg',
    duration: '0:46',
    category: 'drukarki',
    tags: ['ZD220t', 'zimna głowica', 'Under Temp', 'temperatura pracy', 'magazyn'],
    dodano: '2026-12-24'
  },
  {
    id: '222',
    title: 'Zebra ZD230d nie drukuje w zimnym pomieszczeniu: za zimna głowica',
    description: 'Zebra ZD230d stoi w zimnym pomieszczeniu i nie drukuje. Najniższa temperatura pracy, spokojne ogrzanie drukarki bez suszarki i kiedy winny jest czujnik temperatury w głowicy.',
    youtubeId: 'KHSJgrDjGno',
    thumbnail: '/wideo/zd230d-zimna-glowica.jpg',
    duration: '0:46',
    category: 'drukarki',
    tags: ['ZD230d', 'zimna głowica', 'Under Temp', 'temperatura pracy', 'magazyn'],
    dodano: '2026-12-24'
  },
  {
    id: '223',
    title: 'Zebra ZD230t nie drukuje w zimnym pomieszczeniu: za zimna głowica',
    description: 'Zebra ZD230t stoi w zimnym pomieszczeniu i nie drukuje. Najniższa temperatura pracy, spokojne ogrzanie drukarki bez suszarki i kiedy winny jest czujnik temperatury w głowicy.',
    youtubeId: 'pUllMojLl9E',
    thumbnail: '/wideo/zd230t-zimna-glowica.jpg',
    duration: '0:46',
    category: 'drukarki',
    tags: ['ZD230t', 'zimna głowica', 'Under Temp', 'temperatura pracy', 'magazyn'],
    dodano: '2026-12-24'
  },
  {
    id: '224',
    title: 'Zebra ZD220d miga: czerwony, czerwony, zielony. Awaria głowicy albo silnika',
    description: 'Dioda w Zebrze ZD220d miga dwa razy na czerwono i raz na zielono: głowica jest mocno przegrzana albo zepsuła się głowica lub silnik. Jak ostudzić drukarkę, sprawdzić ją po włączeniu i kiedy wysłać do serwisu.',
    youtubeId: 'LZUH4e7qcNE',
    thumbnail: '/wideo/zd220d-awaria-glowicy.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD220d', 'czerwony czerwony zielony', 'awaria głowicy', 'awaria silnika', 'Critical Over Temp'],
    dodano: '2026-12-24'
  },
  {
    id: '225',
    title: 'Zebra ZD220t miga: czerwony, czerwony, zielony. Awaria głowicy albo silnika',
    description: 'Dioda w Zebrze ZD220t miga dwa razy na czerwono i raz na zielono: głowica jest mocno przegrzana albo zepsuła się głowica lub silnik. Jak ostudzić drukarkę, sprawdzić ją po włączeniu i kiedy wysłać do serwisu.',
    youtubeId: 'ywQnv4uR7tw',
    thumbnail: '/wideo/zd220t-awaria-glowicy.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD220t', 'czerwony czerwony zielony', 'awaria głowicy', 'awaria silnika', 'Critical Over Temp'],
    dodano: '2026-12-24'
  },
  {
    id: '226',
    title: 'Zebra ZD230d miga: czerwony, czerwony, zielony. Awaria głowicy albo silnika',
    description: 'Dioda w Zebrze ZD230d miga dwa razy na czerwono i raz na zielono: głowica jest mocno przegrzana albo zepsuła się głowica lub silnik. Jak ostudzić drukarkę, sprawdzić ją po włączeniu i kiedy wysłać do serwisu.',
    youtubeId: 'eP9aMe395bc',
    thumbnail: '/wideo/zd230d-awaria-glowicy.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD230d', 'czerwony czerwony zielony', 'awaria głowicy', 'awaria silnika', 'Critical Over Temp'],
    dodano: '2026-12-24'
  },
  {
    id: '227',
    title: 'Zebra ZD230t miga: czerwony, czerwony, zielony. Awaria głowicy albo silnika',
    description: 'Dioda w Zebrze ZD230t miga dwa razy na czerwono i raz na zielono: głowica jest mocno przegrzana albo zepsuła się głowica lub silnik. Jak ostudzić drukarkę, sprawdzić ją po włączeniu i kiedy wysłać do serwisu.',
    youtubeId: 'EmCZptEcFvM',
    thumbnail: '/wideo/zd230t-awaria-glowicy.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZD230t', 'czerwony czerwony zielony', 'awaria głowicy', 'awaria silnika', 'Critical Over Temp'],
    dodano: '2026-12-24'
  },
  {
    id: '228',
    title: 'Zebra ZD230d z obcinakiem miga na czerwono: zablokowany nóż',
    description: 'Zebra ZD230d z obcinakiem stanęła i miga na czerwono. Jak odblokować nóż wyłączeniem i włączeniem drukarki, czego nie wkładać do szczeliny i jaka jest najmniejsza długość odcinka.',
    youtubeId: 'zjrD4DwDHWU',
    thumbnail: '/wideo/zd230d-blad-obcinaka.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD230d', 'obcinak', 'gilotyna', 'Cut Error', 'czerwona dioda'],
    dodano: '2026-12-24'
  },
  {
    id: '229',
    title: 'Zebra ZD230t z obcinakiem miga na czerwono: zablokowany nóż',
    description: 'Zebra ZD230t z obcinakiem stanęła i miga na czerwono. Jak odblokować nóż wyłączeniem i włączeniem drukarki, czego nie wkładać do szczeliny i jaka jest najmniejsza długość odcinka.',
    youtubeId: '0_sw44D_jNE',
    thumbnail: '/wideo/zd230t-blad-obcinaka.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZD230t', 'obcinak', 'gilotyna', 'Cut Error', 'czerwona dioda'],
    dodano: '2026-12-24'
  },
  {
    id: '230',
    title: 'Komputer nie widzi drukarki Zebra ZD220d przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD220d podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: 'pxrsoy15tP4',
    thumbnail: '/wideo/zd220d-nie-widzi-usb.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD220d', 'USB', 'sterownik', 'Zebra Setup Utilities', 'Windows', 'instalacja drukarki'],
    dodano: '2026-12-24'
  },
  {
    id: '231',
    title: 'Komputer nie widzi drukarki Zebra ZD220t przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD220t podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: 'v_Z2xlz60Yo',
    thumbnail: '/wideo/zd220t-nie-widzi-usb.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD220t', 'USB', 'sterownik', 'Zebra Setup Utilities', 'Windows', 'instalacja drukarki'],
    dodano: '2026-12-24'
  },
  {
    id: '232',
    title: 'Komputer nie widzi drukarki Zebra ZD230d przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD230d podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: '5y9x9LPK2ao',
    thumbnail: '/wideo/zd230d-nie-widzi-usb.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD230d', 'USB', 'sterownik', 'Zebra Setup Utilities', 'Windows', 'instalacja drukarki'],
    dodano: '2026-12-24'
  },
  {
    id: '233',
    title: 'Komputer nie widzi drukarki Zebra ZD230t przez USB: kabel i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZD230t podłączonej kablem USB. Kabel, rozgałęziacz, instalacja programu Zebra Setup Utilities w dobrej kolejności, wybór portu USB i etykieta testowa.',
    youtubeId: '6KzGP6FN_2I',
    thumbnail: '/wideo/zd230t-nie-widzi-usb.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZD230t', 'USB', 'sterownik', 'Zebra Setup Utilities', 'Windows', 'instalacja drukarki'],
    dodano: '2026-12-24'
  },
  {
    id: '234',
    title: 'Zebra ZD230d nie łączy się z siecią po kablu: diody, adres IP i DHCP',
    description: 'Zebra ZD230d jest podłączona kablem do sieci, ale komputery jej nie widzą. Dwie diody przy gnieździe, raport z adresem IP, DHCP i hasło w drukarkach kupionych po 1 sierpnia 2025 roku.',
    youtubeId: 'rzgQwBrsSJ0',
    thumbnail: '/wideo/zd230d-brak-sieci.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD230d', 'Ethernet', 'adres IP', 'DHCP', 'sieć', 'raport konfiguracji'],
    dodano: '2026-12-24'
  },
  {
    id: '235',
    title: 'Zebra ZD230t nie łączy się z siecią po kablu: diody, adres IP i DHCP',
    description: 'Zebra ZD230t jest podłączona kablem do sieci, ale komputery jej nie widzą. Dwie diody przy gnieździe, raport z adresem IP, DHCP i hasło w drukarkach kupionych po 1 sierpnia 2025 roku.',
    youtubeId: 'VJnxHWb9yp0',
    thumbnail: '/wideo/zd230t-brak-sieci.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZD230t', 'Ethernet', 'adres IP', 'DHCP', 'sieć', 'raport konfiguracji'],
    dodano: '2026-12-24'
  },
  {
    id: '236',
    title: 'Zebra ZD220d świeci na żółto i nie reaguje: restart i ustawienia fabryczne',
    description: 'Zebra ZD220d świeci na żółto i na nic nie reaguje. Wyłączenie przyciskiem lub kablem, ustawienia fabryczne po trzech mignięciach i ponowne wgranie oprogramowania drukarki.',
    youtubeId: 'uWhjkY2UFOs',
    thumbnail: '/wideo/zd220d-zawieszona.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD220d', 'nie reaguje', 'restart', 'ustawienia fabryczne', 'reset', 'firmware'],
    dodano: '2026-12-24'
  },
  {
    id: '237',
    title: 'Zebra ZD220t świeci na żółto i nie reaguje: restart i ustawienia fabryczne',
    description: 'Zebra ZD220t świeci na żółto i na nic nie reaguje. Wyłączenie przyciskiem lub kablem, ustawienia fabryczne po trzech mignięciach i ponowne wgranie oprogramowania drukarki.',
    youtubeId: 'cqQ3FZ3aoos',
    thumbnail: '/wideo/zd220t-zawieszona.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD220t', 'nie reaguje', 'restart', 'ustawienia fabryczne', 'reset', 'firmware'],
    dodano: '2026-12-24'
  },
  {
    id: '238',
    title: 'Zebra ZD230d świeci na żółto i nie reaguje: restart i ustawienia fabryczne',
    description: 'Zebra ZD230d świeci na żółto i na nic nie reaguje. Wyłączenie przyciskiem lub kablem, ustawienia fabryczne po trzech mignięciach i ponowne wgranie oprogramowania drukarki.',
    youtubeId: 'lckf8-XQDE4',
    thumbnail: '/wideo/zd230d-zawieszona.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD230d', 'nie reaguje', 'restart', 'ustawienia fabryczne', 'reset', 'firmware'],
    dodano: '2026-12-24'
  },
  {
    id: '239',
    title: 'Zebra ZD230t świeci na żółto i nie reaguje: restart i ustawienia fabryczne',
    description: 'Zebra ZD230t świeci na żółto i na nic nie reaguje. Wyłączenie przyciskiem lub kablem, ustawienia fabryczne po trzech mignięciach i ponowne wgranie oprogramowania drukarki.',
    youtubeId: 'pXKvmrZN_10',
    thumbnail: '/wideo/zd230t-zawieszona.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZD230t', 'nie reaguje', 'restart', 'ustawienia fabryczne', 'reset', 'firmware'],
    dodano: '2026-12-24'
  },
  {
    id: '150',
    title: 'Zebra ZT610 pokazuje Media Out, chociaż etykiety są założone',
    description: 'Zebra ZT610 pokazuje „Media Out”, chociaż etykiety są założone. Jak poprowadzić je pod napinaczem i przez czujnik, ustawić zielone światło na etykietach złotym pokrętłem, zrobić Manual Calibration i wybrać Label Type.',
    youtubeId: '9-NgOu5nBA0',
    thumbnail: '/wideo/zt610-media-out.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT610', 'Media Out', 'czujnik etykiet', 'kalibracja', 'Gap/Notch'],
    dodano: '2026-12-22',
    featured: true
  },
  // Usterki ZT610 i ZT620: jeden film na usterkę
  {
    id: '151',
    title: 'Zebra ZT610 pokazuje Ribbon Out, chociaż taśma jest założona',
    description: 'Zebra ZT610 pokazuje „Ribbon Out”, chociaż taśma barwiąca jest w środku. Dlaczego etykiety założone górą zasłaniają czujnik taśmy, jak dosunąć taśmę do ścianki, zrobić kalibrację i kiedy wybrać Direct Thermal.',
    youtubeId: 'tM5Mc93Wq-M',
    thumbnail: '/wideo/zt610-ribbon-out.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT610', 'Ribbon Out', 'taśma barwiąca', 'czujnik taśmy', 'Direct Thermal'],
    dodano: '2026-12-22'
  },
  {
    id: '152',
    title: 'Zebra ZT610 pokazuje Head Open, chociaż głowica jest zamknięta',
    description: 'Zebra ZT610 pokazuje „Head Open”, chociaż głowica jest zamknięta. Co sprawdzić pod głowicą, jak obrócić dźwignię do samego końca i kiedy winny jest czujnik zamknięcia głowicy.',
    youtubeId: 'xo3vhKYXyB0',
    thumbnail: '/wideo/zt610-head-open.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZT610', 'Head Open', 'głowica', 'dźwignia głowicy'],
    dodano: '2026-12-22'
  },
  {
    id: '153',
    title: 'Zebra ZT610 drukuje blado: czyszczenie głowicy, Darkness i Print Speed',
    description: 'Zebra ZT610 drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę i wałek, podnieść Darkness, zwolnić druk (Print Speed) i sprawdzić, czy Print Type pasuje do etykiet.',
    youtubeId: 'jnUisrXTbWc',
    thumbnail: '/wideo/zt610-blady-wydruk.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT610', 'blady wydruk', 'czyszczenie głowicy', 'Darkness', 'Print Speed'],
    dodano: '2026-12-22'
  },
  {
    id: '154',
    title: 'Zebra ZT610: etykiety uciekają na bok, druk jaśniejszy z jednej strony. Ustaw docisk głowicy',
    description: 'W Zebrze ZT610 etykiety uciekają na bok albo druk jest jaśniejszy z jednej strony. Jak ustawić prowadnicę i dwa dociski głowicy, wewnętrzny i zewnętrzny, i który z nich zwiększyć.',
    youtubeId: 'Be44LTKBKxc',
    thumbnail: '/wideo/zt610-docisk.jpg',
    duration: '1:03',
    category: 'drukarki',
    tags: ['ZT610', 'docisk głowicy', 'blady druk z jednej strony', 'prowadnica etykiet'],
    dodano: '2026-12-22'
  },
  {
    id: '155',
    title: 'Zebra ZT610 marszczy taśmę i zostawia szare skośne kreski na etykietach',
    description: 'Zebra ZT610 marszczy taśmę barwiącą i zostawia na etykietach szare skośne kreski. Jak założyć taśmę od nowa, który docisk zwiększyć, zależnie od kierunku zmarszczek, i kiedy obniżyć Darkness.',
    youtubeId: 'nz3npv_yTGI',
    thumbnail: '/wideo/zt610-marszczenie-tasmy.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT610', 'marszczenie taśmy', 'skośne kreski', 'taśma barwiąca', 'Darkness'],
    dodano: '2026-12-22'
  },
  {
    id: '156',
    title: 'Zebra ZT610: białe pionowe linie na etykietach. Głowica brudna czy spalona?',
    description: 'Zebra ZT610 zostawia na etykietach białe pionowe linie. Jak wyczyścić głowicę i wałek, zrobić test z przyciskiem PAUSE i sprawdzić, czy głowica jest tylko brudna, czy spalona.',
    youtubeId: 'WPJsY3MqU4E',
    thumbnail: '/wideo/zt610-biale-linie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT610', 'białe linie', 'czyszczenie głowicy', 'spalony punkt głowicy', 'test PAUSE'],
    dodano: '2026-12-22'
  },
  {
    id: '157',
    title: 'Zebra ZT610 staje i pokazuje Head Over Temp: głowica jest za gorąca',
    description: 'Zebra ZT610 staje w połowie pracy i pokazuje „Head Over Temp”. Dlaczego trzeba poczekać, jak zapewnić drukarce przewiew i jak zmniejszyć Print Speed oraz Darkness, żeby głowica się nie przegrzewała.',
    youtubeId: 'VKJ676Rlqac',
    thumbnail: '/wideo/zt610-head-over-temp.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT610', 'Head Over Temp', 'przegrzana głowica', 'Print Speed', 'Darkness'],
    dodano: '2026-12-22'
  },
  {
    id: '158',
    title: 'Zebra ZT610 pokazuje Head Under Temp: głowica jest za zimna. STATUS miga na żółto',
    description: 'Zebra ZT610 pokazuje „Head Under Temp”, a STATUS miga na żółto. Jakiej temperatury potrzebuje drukarka, kiedy można drukować dalej i co znaczy komunikat „Head Thermistor Fault”.',
    youtubeId: 'rMH7mzP2C38',
    thumbnail: '/wideo/zt610-head-under-temp.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZT610', 'Head Under Temp', 'Head Thermistor Fault', 'zimna głowica', 'dioda STATUS'],
    dodano: '2026-12-22'
  },
  {
    id: '159',
    title: 'Cutter Error w Zebrze ZT610: jak odblokować i wyczyścić gilotynę',
    description: 'Zebra ZT610 z gilotyną pokazuje „Cutter Error”. Jak bezpiecznie odłączyć drukarkę, wyjąć zacięte etykiety, zdjąć osłonę, wyczyścić ostrze i nałożyć cienką warstwę oleju silikonowego.',
    youtubeId: '000wxnrN3ao',
    thumbnail: '/wideo/zt610-cutter-error.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT610', 'Cutter Error', 'gilotyna', 'obcinak', 'zacięte etykiety'],
    dodano: '2026-12-22'
  },
  {
    id: '160',
    title: 'Zebra ZT610 nie ma sieci i pokazuje adres IP 0.0.0.0',
    description: 'Zebra ZT610 nie ma sieci i pokazuje adres 0.0.0.0. Co znaczy dioda NETWORK, jak sprawdzić kabel i Wired IP Protocol, ustawić stały adres i co zmienia tryb chroniony w nowych drukarkach.',
    youtubeId: '1BqtRo4j7ww',
    thumbnail: '/wideo/zt610-brak-sieci.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT610', 'brak sieci', 'Ethernet', 'adres IP', 'Reset Network'],
    dodano: '2026-12-22'
  },
  {
    id: '161',
    title: 'Zebra ZT610 pokazuje Out of Memory: ustaw Label Width',
    description: 'Zebra ZT610 pokazuje „Out of Memory”. Jak ustawić Label Width na szerokość etykiety, odchudzić projekt i sprawdzić, w jakiej pamięci program zapisuje grafiki i czcionki.',
    youtubeId: 'E2D0J5RlOkc',
    thumbnail: '/wideo/zt610-out-of-memory.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZT610', 'Out of Memory', 'Label Width', 'pamięć drukarki'],
    dodano: '2026-12-22'
  },
  {
    id: '162',
    title: 'Zebra ZT610 nie włącza się i ma czarny ekran: co sprawdzić',
    description: 'Zebra ZT610 nie włącza się i ma czarny ekran. Jak sprawdzić przełącznik z tyłu, kabel z obu stron i gniazdko, dlaczego ominąć listwę i co zrobić, gdy świecą wszystkie diody, a ekran jest pusty.',
    youtubeId: 'TX9QiWxc0oU',
    thumbnail: '/wideo/zt610-nie-wlacza-sie.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT610', 'nie włącza się', 'czarny ekran', 'brak zasilania', 'włącznik'],
    dodano: '2026-12-22'
  },
  {
    id: '163',
    title: 'Zebra ZT610 nie podaje etykiet albo pokazuje Paper Jam',
    description: 'Zebra ZT610 nie podaje etykiet albo pokazuje „Paper Jam”. Jak sprawdzić ją przyciskiem FEED, odwinąć etykietę z wałka, zetrzeć klej alkoholem izopropylowym i założyć etykiety od nowa.',
    youtubeId: 'ymV3YGjPe3s',
    thumbnail: '/wideo/zt610-nie-podaje-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT610', 'Paper Jam', 'zacięcie etykiet', 'czyszczenie wałka', 'FEED'],
    dodano: '2026-12-22'
  },
  {
    id: '164',
    title: 'Skaner nie czyta kodów z Zebry ZT610: ustaw Darkness i Print Speed',
    description: 'Skaner nie czyta kodów z drukarki Zebra ZT610. Jak poznać za ciemny i za jasny druk, znaleźć najniższe dobre zaczernienie (Darkness), zwolnić Print Speed i zostawić puste miejsce wokół kodu.',
    youtubeId: 'qxlIfrzFWGY',
    thumbnail: '/wideo/zt610-kody-sie-nie-skanuja.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT610', 'nieczytelny kod', 'Darkness', 'Print Speed', 'jakość druku'],
    dodano: '2026-12-22'
  },
  {
    id: '165',
    title: 'Zebra ZT610 pomija co drugą etykietę: kalibracja czujnika i Label Type',
    description: 'Zebra ZT610 pomija co drugą etykietę albo drukuje na przerwie. Jak wybrać Label Type, zrobić Manual Calibration i pokazać czujnikowi sam podkład, żeby drukarka zmierzyła przerwę.',
    youtubeId: 'Uijfl9-k1m0',
    thumbnail: '/wideo/zt610-drukuje-co-druga-etykiete.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT610', 'pomija etykiety', 'Manual Calibration', 'Label Type', 'Gap/Notch'],
    dodano: '2026-12-22'
  },
  {
    id: '166',
    title: 'Zebra ZT610 pokazuje Head Identification Failed: nie rozpoznaje głowicy',
    description: 'Zebra ZT610 pokazuje „Head Identification Failed”. Dlaczego drukarka nie rozpoznaje głowicy, kiedy wystarczy ją uruchomić ponownie i jak dobrać oryginalną głowicę: 203, 300 albo 600 dpi.',
    youtubeId: 'ef6Kwu2zIUo',
    thumbnail: '/wideo/zt610-nie-rozpoznaje-glowicy.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT610', 'Head Identification Failed', 'głowica', 'kabel głowicy', 'dioda STATUS'],
    dodano: '2026-12-22'
  },
  {
    id: '167',
    title: 'Zebra ZT620 pokazuje Media Out, chociaż etykiety są założone',
    description: 'Zebra ZT620 pokazuje „Media Out”, a etykiety są w środku. Droga etykiet do głowicy, przesuwanie zielonego światła czujnika złotym pokrętłem, etykiety z otworem, Manual Calibration i właściwy Label Type.',
    youtubeId: 'nC9wzOWGvCk',
    thumbnail: '/wideo/zt620-media-out.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT620', 'Media Out', 'czujnik etykiet', 'kalibracja', 'Gap/Notch'],
    dodano: '2026-12-22'
  },
  {
    id: '168',
    title: 'Zebra ZT620 pokazuje Ribbon Out, chociaż taśma jest założona',
    description: 'Zebra ZT620 pokazuje „Ribbon Out” mimo założonej taśmy barwiącej. Etykiety dołem, taśma aż do ścianki, Manual Calibration na ekranie dotykowym i Print Type dla etykiet termicznych.',
    youtubeId: 'LjZ5FgIbqxk',
    thumbnail: '/wideo/zt620-ribbon-out.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT620', 'Ribbon Out', 'taśma barwiąca', 'czujnik taśmy', 'Direct Thermal'],
    dodano: '2026-12-22'
  },
  {
    id: '169',
    title: 'Zebra ZT620 pokazuje Head Open, chociaż głowica jest zamknięta',
    description: 'Zebra ZT620 pokazuje „Head Open”, a STATUS świeci na czerwono. Pogięte etykiety pod głowicą, dźwignia obrócona do końca, przycisk PAUSE i czujnik zamknięcia głowicy.',
    youtubeId: 'J4ZsIi8J2hM',
    thumbnail: '/wideo/zt620-head-open.jpg',
    duration: '0:44',
    category: 'drukarki',
    tags: ['ZT620', 'Head Open', 'głowica', 'dźwignia głowicy'],
    dodano: '2026-12-22'
  },
  {
    id: '170',
    title: 'Zebra ZT620 drukuje blado: czyszczenie głowicy, Darkness i Print Speed',
    description: 'Zebra ZT620 drukuje blado. Czyszczenie głowicy i wałka alkoholem izopropylowym, wyższe Darkness, wolniejszy Print Speed, właściwy Print Type i objawy zużytej głowicy.',
    youtubeId: 'lR5S12oL1T0',
    thumbnail: '/wideo/zt620-blady-wydruk.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT620', 'blady wydruk', 'czyszczenie głowicy', 'Darkness', 'Print Speed'],
    dodano: '2026-12-22'
  },
  {
    id: '171',
    title: 'Zebra ZT620: etykiety uciekają na bok, druk jaśniejszy z jednej strony. Ustaw docisk głowicy',
    description: 'W Zebrze ZT620 jedna strona druku jest jaśniejsza albo etykiety jadą na bok. Prowadnica, rozstaw dwóch docisków głowicy i ich nakrętki: który docisk zwiększyć i dlaczego nie za mocno.',
    youtubeId: 'e-1VJULseyE',
    thumbnail: '/wideo/zt620-docisk.jpg',
    duration: '1:03',
    category: 'drukarki',
    tags: ['ZT620', 'docisk głowicy', 'blady druk z jednej strony', 'prowadnica etykiet'],
    dodano: '2026-12-22'
  },
  {
    id: '172',
    title: 'Zebra ZT620 marszczy taśmę i zostawia szare skośne kreski na etykietach',
    description: 'Zebra ZT620 marszczy taśmę barwiącą, a na etykietach są szare skośne kreski. Taśma szersza niż etykiety, dociski głowicy dobrane do kierunku zmarszczek i niższe zaczernienie.',
    youtubeId: 'u3UO767WQOE',
    thumbnail: '/wideo/zt620-marszczenie-tasmy.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT620', 'marszczenie taśmy', 'skośne kreski', 'taśma barwiąca', 'Darkness'],
    dodano: '2026-12-22'
  },
  {
    id: '173',
    title: 'Zebra ZT620: białe pionowe linie na etykietach. Głowica brudna czy spalona?',
    description: 'Zebra ZT620 drukuje białe pionowe linie przez całą etykietę. Czyszczenie paska głowicy, taśma bez zmarszczek, test 15 etykiet z przyciskiem PAUSE i objawy spalonego punktu głowicy.',
    youtubeId: 'qztAx7CpoCs',
    thumbnail: '/wideo/zt620-biale-linie.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT620', 'białe linie', 'czyszczenie głowicy', 'spalony punkt głowicy', 'test PAUSE'],
    dodano: '2026-12-22'
  },
  {
    id: '174',
    title: 'Zebra ZT620 staje i pokazuje Head Over Temp: głowica jest za gorąca',
    description: 'Zebra ZT620 pokazuje „Head Over Temp”, a STATUS świeci na żółto. Przerwa na ostygnięcie, wolne miejsce wokół drukarki, najwyżej 40 stopni w pomieszczeniu, wolniejszy druk i niższe zaczernienie.',
    youtubeId: 'eCwi1bWf044',
    thumbnail: '/wideo/zt620-head-over-temp.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT620', 'Head Over Temp', 'przegrzana głowica', 'Print Speed', 'Darkness'],
    dodano: '2026-12-22'
  },
  {
    id: '175',
    title: 'Zebra ZT620 pokazuje Head Under Temp: głowica jest za zimna. STATUS miga na żółto',
    description: 'Zebra ZT620 pokazuje „Head Under Temp”. Co najmniej 5 stopni z taśmą barwiącą, 0 stopni na etykietach termicznych i dwa komunikaty na zmianę, które oznaczają kabel albo czujnik głowicy.',
    youtubeId: '8nPx45HzCMo',
    thumbnail: '/wideo/zt620-head-under-temp.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT620', 'Head Under Temp', 'Head Thermistor Fault', 'zimna głowica', 'dioda STATUS'],
    dodano: '2026-12-22'
  },
  {
    id: '176',
    title: 'Cutter Error w Zebrze ZT620: jak odblokować i wyczyścić gilotynę',
    description: 'Zebra ZT620 z gilotyną pokazuje „Cutter Error”, a STATUS świeci na czerwono. Odłączenie od prądu, zacięte etykiety, zdjęcie osłony, czyszczenie ostrza i cienka warstwa oleju silikonowego.',
    youtubeId: 'q7y1eOLOITc',
    thumbnail: '/wideo/zt620-cutter-error.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT620', 'Cutter Error', 'gilotyna', 'obcinak', 'zacięte etykiety'],
    dodano: '2026-12-22'
  },
  {
    id: '177',
    title: 'Zebra ZT620 nie ma sieci i pokazuje adres IP 0.0.0.0',
    description: 'Zebra ZT620 nie ma sieci, a w Printer Info są same zera. Dioda NETWORK, kabel z obu stron, DHCP albo stały adres (Permanent), Reset Network i hasło w trybie chronionym.',
    youtubeId: 'otcB9kA3a0s',
    thumbnail: '/wideo/zt620-brak-sieci.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT620', 'brak sieci', 'Ethernet', 'adres IP', 'Reset Network'],
    dodano: '2026-12-22'
  },
  {
    id: '178',
    title: 'Zebra ZT620 pokazuje Out of Memory: ustaw Label Width',
    description: 'Zebra ZT620 pokazuje „Out of Memory”. Szerokość druku ustawiona na szerokość etykiety, mniej dużych grafik i czcionek w projekcie oraz pamięć, której drukarka nie ma.',
    youtubeId: '8VXuz1Lgt_s',
    thumbnail: '/wideo/zt620-out-of-memory.jpg',
    duration: '0:45',
    category: 'drukarki',
    tags: ['ZT620', 'Out of Memory', 'Label Width', 'pamięć drukarki'],
    dodano: '2026-12-22'
  },
  {
    id: '179',
    title: 'Zebra ZT620 nie włącza się i ma czarny ekran: co sprawdzić',
    description: 'Zebra ZT620 ma czarny ekran i nie reaguje na włącznik. Kabel wciśnięty do końca, gniazdko sprawdzone lampką, podłączenie prosto do ściany i usterki, które naprawia już serwis: kabel panelu, zasilacz, płyta główna.',
    youtubeId: 'VgtIqME7V-A',
    thumbnail: '/wideo/zt620-nie-wlacza-sie.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT620', 'nie włącza się', 'czarny ekran', 'brak zasilania', 'włącznik'],
    dodano: '2026-12-22'
  },
  {
    id: '180',
    title: 'Zebra ZT620 nie podaje etykiet albo pokazuje Paper Jam',
    description: 'Zebra ZT620 pokazuje „Paper Jam”, wałek się kręci, a etykieta stoi. Odwijanie etykiety z wałka bez noża i śrubokręta, czyszczenie kleju, droga etykiet pod napinaczem i przez czujnik.',
    youtubeId: 'sIff78aUIo0',
    thumbnail: '/wideo/zt620-nie-podaje-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT620', 'Paper Jam', 'zacięcie etykiet', 'czyszczenie wałka', 'FEED'],
    dodano: '2026-12-22'
  },
  {
    id: '181',
    title: 'Skaner nie czyta kodów z Zebry ZT620: ustaw Darkness i Print Speed',
    description: 'Kody z drukarki Zebra ZT620 się nie skanują. Zalane litery albo poszarpane kreski, Darkness zmieniane po trochu, wolniejszy druk, ponad 3 mm wolnego miejsca wokół kodu i objawy zużytej głowicy.',
    youtubeId: 'Sdjze-4amK8',
    thumbnail: '/wideo/zt620-kody-sie-nie-skanuja.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT620', 'nieczytelny kod', 'Darkness', 'Print Speed', 'jakość druku'],
    dodano: '2026-12-22'
  },
  {
    id: '182',
    title: 'Zebra ZT620 pomija co drugą etykietę: kalibracja czujnika i Label Type',
    description: 'Zebra ZT620 drukuje co drugą etykietę. Rodzaj etykiet Gap/Notch, ręczna kalibracja krok po kroku, brudny wałek, który się ślizga, i przerwy między etykietami od 2 do 4 mm.',
    youtubeId: '4K9AduunO9A',
    thumbnail: '/wideo/zt620-drukuje-co-druga-etykiete.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT620', 'pomija etykiety', 'Manual Calibration', 'Label Type', 'Gap/Notch'],
    dodano: '2026-12-22'
  },
  {
    id: '183',
    title: 'Zebra ZT620 pokazuje Head Identification Failed: nie rozpoznaje głowicy',
    description: 'Zebra ZT620 pokazuje „Head Identification Failed”, a STATUS, PAUSE i DATA świecą na czerwono. Oryginalna głowica 203 albo 300 dpi, uszkodzony kabel głowicy i dioda STATUS migająca na czerwono.',
    youtubeId: 'DsMoh1gnOaU',
    thumbnail: '/wideo/zt620-nie-rozpoznaje-glowicy.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT620', 'Head Identification Failed', 'głowica', 'kabel głowicy', 'dioda STATUS'],
    dodano: '2026-12-22'
  },
  {
    id: '138',
    title: 'Zebra ZT510 pokazuje MEDIA OUT, chociaż etykiety są założone',
    description: 'Zebra ZT510 pokazuje „MEDIA OUT”, chociaż etykiety są założone. Jak poprowadzić etykiety dołem, ustawić oko czujnika nad etykietami, uruchomić kalibrację przyciskami PAUSE i CANCEL i wybrać właściwy MEDIA TYPE.',
    youtubeId: 'r26xfkkc2lA',
    thumbnail: '/wideo/zt510-media-out.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZT510', 'MEDIA OUT', 'czujnik etykiet', 'kalibracja', 'GAP/NOTCH'],
    dodano: '2026-12-22',
    featured: true
  },
  // Usterki ZT510: jeden film na usterkę
  {
    id: '139',
    title: 'Zebra ZT510 pokazuje RIBBON OUT, chociaż taśma jest założona',
    description: 'Zebra ZT510 pokazuje „RIBBON OUT”, chociaż taśma barwiąca jest w środku. Dlaczego etykiety założone górą zasłaniają czujnik taśmy, jak poprowadzić je dołem i jak uruchomić kalibrację przyciskami PAUSE i CANCEL.',
    youtubeId: '-ub8FBuU6jE',
    thumbnail: '/wideo/zt510-ribbon-out.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZT510', 'RIBBON OUT', 'taśma barwiąca', 'czujnik taśmy', 'DIRECT THERMAL'],
    dodano: '2026-12-22'
  },
  {
    id: '140',
    title: 'Zebra ZT510 pokazuje HEAD OPEN, chociaż głowica jest zamknięta',
    description: 'Zebra ZT510 pokazuje „HEAD OPEN”, chociaż głowica jest zamknięta. Co sprawdzić pod głowicą, jak obrócić dźwignię do samego końca i kiedy winny jest czujnik zamknięcia głowicy.',
    youtubeId: 'tnz4gB2ex9k',
    thumbnail: '/wideo/zt510-head-open.jpg',
    duration: '0:44',
    category: 'drukarki',
    tags: ['ZT510', 'HEAD OPEN', 'głowica', 'dźwignia głowicy'],
    dodano: '2026-12-22'
  },
  {
    id: '141',
    title: 'Zebra ZT510 drukuje blado: czyszczenie głowicy, DARKNESS i test FEED',
    description: 'Zebra ZT510 drukuje blado, a kody ledwo widać. Jak wyczyścić głowicę i wałek, podnieść DARKNESS, zwolnić druk (PRINT SPEED) i testem z przyciskiem FEED znaleźć najlepsze ustawienia.',
    youtubeId: 'Z_EVM169jq0',
    thumbnail: '/wideo/zt510-blady-wydruk.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT510', 'blady wydruk', 'czyszczenie głowicy', 'DARKNESS', 'test FEED'],
    dodano: '2026-12-22'
  },
  {
    id: '142',
    title: 'Zebra ZT510: etykiety uciekają na bok, druk jaśniejszy z jednej strony. Ustaw docisk głowicy',
    description: 'W Zebrze ZT510 etykiety uciekają na bok albo druk jest jaśniejszy z jednej strony. Jak ustawić prowadnicę i dwa dociski głowicy, wewnętrzny i zewnętrzny, i który z nich zwiększyć.',
    youtubeId: 'Jzv4heIY7vY',
    thumbnail: '/wideo/zt510-docisk.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZT510', 'docisk głowicy', 'blady druk z jednej strony', 'prowadnica etykiet'],
    dodano: '2026-12-22'
  },
  {
    id: '143',
    title: 'Zebra ZT510 marszczy taśmę i zostawia szare skośne kreski na etykietach',
    description: 'Zebra ZT510 marszczy taśmę barwiącą i zostawia na etykietach szare skośne kreski. Jak założyć taśmę do samej ścianki i nawinąć ją na trzpień, kiedy obniżyć DARKNESS i jak sprawdzić dociski.',
    youtubeId: 'vnGUfdNrt70',
    thumbnail: '/wideo/zt510-marszczenie-tasmy.jpg',
    duration: '1:02',
    category: 'drukarki',
    tags: ['ZT510', 'marszczenie taśmy', 'skośne kreski', 'taśma barwiąca', 'DARKNESS'],
    dodano: '2026-12-22'
  },
  {
    id: '144',
    title: 'Zebra ZT510: białe pionowe linie na etykietach. Głowica brudna czy spalona?',
    description: 'Zebra ZT510 zostawia na etykietach białe pionowe linie. Jak wyczyścić głowicę i wałek alkoholem izopropylowym, zrobić test z przyciskiem PAUSE i sprawdzić, czy głowica jest tylko brudna, czy spalona.',
    youtubeId: 'QBsf8j8OoCQ',
    thumbnail: '/wideo/zt510-biale-linie.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT510', 'białe linie', 'czyszczenie głowicy', 'spalony punkt głowicy', 'test PAUSE'],
    dodano: '2026-12-22'
  },
  {
    id: '145',
    title: 'Zebra ZT510 staje i pokazuje PRINT HEAD OVERTEMP: głowica jest za gorąca',
    description: 'Zebra ZT510 staje w połowie pracy i pokazuje „PRINT HEAD OVERTEMP”. Dlaczego trzeba poczekać, jak zapewnić drukarce przewiew i jak zmniejszyć PRINT SPEED oraz DARKNESS, żeby głowica się nie przegrzewała.',
    youtubeId: '3YvAFVzNyts',
    thumbnail: '/wideo/zt510-head-over-temp.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT510', 'PRINT HEAD OVERTEMP', 'przegrzana głowica', 'PRINT SPEED', 'DARKNESS'],
    dodano: '2026-12-22'
  },
  {
    id: '146',
    title: 'Zebra ZT510 pokazuje HEAD COLD: głowica jest za zimna. STATUS miga na żółto',
    description: 'Zebra ZT510 pokazuje „HEAD COLD”, a STATUS miga na żółto. Jakiej temperatury potrzebuje drukarka, kiedy można drukować dalej i co znaczy żółta dioda bez migania albo napis „THERMISTOR”.',
    youtubeId: 'E7-9jUSkw-U',
    thumbnail: '/wideo/zt510-head-cold.jpg',
    duration: '0:46',
    category: 'drukarki',
    tags: ['ZT510', 'HEAD COLD', 'zimna głowica', 'THERMISTOR', 'dioda STATUS'],
    dodano: '2026-12-22'
  },
  {
    id: '147',
    title: 'CUT ERROR w Zebrze ZT510: jak odblokować i wyczyścić gilotynę',
    description: 'Zebra ZT510 z gilotyną pokazuje „CUT ERROR”. Jak bezpiecznie odłączyć drukarkę, wyjąć zacięte etykiety, zdjąć osłonę, wyczyścić ostrze i nałożyć cienką warstwę oleju silikonowego.',
    youtubeId: 'IGuBpLm31O0',
    thumbnail: '/wideo/zt510-cut-error.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT510', 'CUT ERROR', 'gilotyna', 'obcinak', 'zacięte etykiety'],
    dodano: '2026-12-22'
  },
  {
    id: '148',
    title: 'Zebra ZT510 nie ma sieci i pokazuje adres IP 0.0.0.0',
    description: 'Zebra ZT510 nie ma sieci i zamiast adresu pokazuje same zera. Co znaczy dioda NETWORK, jak sprawdzić kabel i WIRED IP PROTOCOL, ustawić stały adres i co zmienia tryb chroniony w nowych drukarkach.',
    youtubeId: 'UQbAcwnZ-x8',
    thumbnail: '/wideo/zt510-brak-sieci.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT510', 'brak sieci', 'Ethernet', 'adres IP', 'RESET NETWORK'],
    dodano: '2026-12-22'
  },
  {
    id: '149',
    title: 'Zebra ZT510 pokazuje OUT OF MEMORY: ustaw PRINT WIDTH',
    description: 'Zebra ZT510 pokazuje „OUT OF MEMORY”. Jak ustawić PRINT WIDTH na szerokość etykiety, odchudzić projekt i sprawdzić, w jakiej pamięci program zapisuje grafiki i czcionki.',
    youtubeId: 'XPHd9eVdIiI',
    thumbnail: '/wideo/zt510-out-of-memory.jpg',
    duration: '0:42',
    category: 'drukarki',
    tags: ['ZT510', 'OUT OF MEMORY', 'PRINT WIDTH', 'pamięć drukarki'],
    dodano: '2026-12-22'
  },
  {
    id: '104',
    title: 'Zebra ZT411 pokazuje Media Out, chociaż etykiety są założone',
    description: 'Zebra ZT411 pokazuje „Media Out”, chociaż etykiety są założone. Jak znaleźć światło ruchomego czujnika etykiet, przesunąć go żółtym suwakiem nad przerwę albo otwór i zrobić kalibrację ręczną z ekranu (Manual Calibration).',
    youtubeId: 'pfS4NHNONZc',
    thumbnail: '/wideo/zt411-media-out.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT411', 'Media Out', 'czujnik etykiet', 'kalibracja', 'Manual Calibration'],
    dodano: '2026-12-21',
    featured: true
  },
  {
    id: '120',
    title: 'Zebra ZT421 pokazuje Media Out, chociaż etykiety są założone',
    description: 'Zebra ZT421 pokazuje „Media Out”, chociaż etykiety są założone. Jak znaleźć światło ruchomego czujnika etykiet, przesunąć go żółtym suwakiem nad przerwę albo otwór i zrobić kalibrację ręczną z ekranu (Manual Calibration).',
    youtubeId: '6RETWgG5aTY',
    thumbnail: '/wideo/zt421-media-out.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT421', 'Media Out', 'czujnik etykiet', 'kalibracja', 'Manual Calibration'],
    dodano: '2026-12-21',
    featured: true
  },
  // Usterki ZT411 i ZT421: jeden film na usterkę
  {
    id: '105',
    title: 'Zebra ZT411 pokazuje Ribbon Out, chociaż taśma jest założona',
    description: 'Zebra ZT411 pokazuje „Ribbon Out”, chociaż taśma barwiąca jest w środku. Jak wsunąć rolkę i gilzę do samej ścianki, przeciągnąć taśmę tuż przy ściance, gdzie widzi ją czujnik, i kiedy zmienić Print Type na Direct Thermal.',
    youtubeId: 'YEygXFdeoR8',
    thumbnail: '/wideo/zt411-ribbon-out.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT411', 'Ribbon Out', 'taśma barwiąca', 'czujnik taśmy', 'Ribbon In'],
    dodano: '2026-12-21'
  },
  {
    id: '106',
    title: 'Zebra ZT411 pokazuje Head Open, chociaż głowica jest zamknięta',
    description: 'Zebra ZT411 pokazuje „Head Open”, chociaż głowica jest zamknięta. Co sprawdzić pod głowicą i jak opuścić dźwignię do samego końca, żeby drukarka zobaczyła zamkniętą głowicę.',
    youtubeId: 'JA6yYZaQwxE',
    thumbnail: '/wideo/zt411-head-open.jpg',
    duration: '0:47',
    category: 'drukarki',
    tags: ['ZT411', 'Head Open', 'otwarta głowica', 'dźwignia głowicy'],
    dodano: '2026-12-21'
  },
  {
    id: '107',
    title: 'Zebra ZT411 nie włącza się i ma czarny ekran: co sprawdzić',
    description: 'Zebra ZT411 nie włącza się, a ekran jest czarny. Co sprawdzić po kolei: przełącznik z tyłu, kabel z obu stron, gniazdko i listwę. Kiedy to już kabel panelu, zasilacz albo płyta główna.',
    youtubeId: '9byQizPGgi0',
    thumbnail: '/wideo/zt411-nie-wlacza-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT411', 'nie włącza się', 'brak zasilania', 'czarny ekran'],
    dodano: '2026-12-21'
  },
  {
    id: '108',
    title: 'Zebra ZT411 nie podaje etykiet albo pokazuje Paper Jam',
    description: 'Zebra ZT411 nie podaje etykiet albo pokazuje „Paper Jam”. Jak sprawdzić podawanie przyciskiem FEED, odwinąć etykietę z wałka, zetrzeć klej i założyć etykiety od nowa.',
    youtubeId: 'b_4cqi_exok',
    thumbnail: '/wideo/zt411-nie-podaje-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT411', 'Paper Jam', 'nie podaje etykiet', 'zacięcie etykiet', 'wałek dociskowy'],
    dodano: '2026-12-21'
  },
  {
    id: '109',
    title: 'Zebra ZT411 drukuje blado z jednej strony: ustaw docisk głowicy',
    description: 'Zebra ZT411 drukuje blado z jednej strony etykiety. Które żółte pokrętło docisku jest które, ustawienia na start według szerokości etykiet i jak poprawić druk blady po lewej albo po prawej.',
    youtubeId: 'VBuQRhtwe_k',
    thumbnail: '/wideo/zt411-docisk.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT411', 'docisk głowicy', 'blady wydruk', 'pokrętła docisku'],
    dodano: '2026-12-21'
  },
  {
    id: '110',
    title: 'Zebra ZT411 zostawia ukośne kreski na etykietach: marszczy się taśma',
    description: 'Zebra ZT411 zostawia na etykietach cienkie, ukośne kreski, bo marszczy się taśma barwiąca. Jak założyć taśmę od nowa, ustawić temperaturę druku, docisk i prowadnicę.',
    youtubeId: 'X0_WzLmDgc4',
    thumbnail: '/wideo/zt411-kreski.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT411', 'ukośne kreski', 'marszczenie taśmy', 'taśma barwiąca', 'Darkness'],
    dodano: '2026-12-21'
  },
  {
    id: '111',
    title: 'Zebra ZT411: białe linie na etykietach. Głowica brudna czy spalona?',
    description: 'Zebra ZT411 zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek alkoholem izopropylowym, zrobić wydruk testowy i poznać, kiedy punkt głowicy jest spalony.',
    youtubeId: 'Zo20vXuELIw',
    thumbnail: '/wideo/zt411-biale-linie.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT411', 'białe linie', 'czyszczenie głowicy', 'spalona głowica', 'wałek'],
    dodano: '2026-12-21'
  },
  {
    id: '112',
    title: 'Skaner nie czyta kodów z Zebry ZT411: ustaw Darkness i Print Speed',
    description: 'Skaner nie czyta kodów z drukarki Zebra ZT411. Jak po wyglądzie kresek poznać druk za ciemny albo za jasny, ustawić Darkness i Print Speed i zostawić wolne miejsce wokół kodu.',
    youtubeId: 'EE7tyAMQoz4',
    thumbnail: '/wideo/zt411-kody-sie-nie-skanuja.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT411', 'kody kreskowe', 'skaner nie czyta', 'Darkness', 'Print Speed'],
    dodano: '2026-12-21'
  },
  {
    id: '113',
    title: 'Zebra ZT411 pomija co drugą etykietę? Kalibracja czujnika',
    description: 'Zebra ZT411 pomija co drugą etykietę albo drukuje na przerwie. Jak sprawdzić Label Type, zrobić kalibrację ręczną (Manual Calibration) i co jeszcze przesuwa wydruk.',
    youtubeId: 'zYWlWcl4grU',
    thumbnail: '/wideo/zt411-drukuje-co-druga-etykiete.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT411', 'pomija etykiety', 'druk na przerwie', 'kalibracja', 'Label Type'],
    dodano: '2026-12-21'
  },
  {
    id: '114',
    title: 'Etykiety uciekają na bok w Zebrze ZT411: prowadnica i docisk',
    description: 'Etykiety w drukarce Zebra ZT411 uciekają na bok. Jak ustawić prowadnicę, w którą stronę odrywać etykiety i które pokrętło docisku przekręcić, gdy pas jedzie w lewo albo w prawo.',
    youtubeId: 'Zs0CRq25l6w',
    thumbnail: '/wideo/zt411-etykiety-uciekaja-na-bok.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT411', 'etykiety uciekają', 'prowadnica', 'docisk głowicy'],
    dodano: '2026-12-21'
  },
  {
    id: '115',
    title: 'Zebra ZT411 pokazuje Head Identification Failed: nie rozpoznaje głowicy',
    description: 'Zebra ZT411 pokazuje „Head Identification Failed”, czyli nie rozpoznaje głowicy. Co zrobić po wymianie głowicy, jaka rozdzielczość jest potrzebna i kiedy winny jest kabel głowicy.',
    youtubeId: '8r6n4qv-zMM',
    thumbnail: '/wideo/zt411-nie-rozpoznaje-glowicy.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT411', 'Head Identification Failed', 'głowica', 'kabel głowicy'],
    dodano: '2026-12-21'
  },
  {
    id: '116',
    title: 'Zebra ZT411 staje i pokazuje Head Over Temp: głowica jest za gorąca',
    description: 'Zebra ZT411 staje w połowie pracy i pokazuje „Head Over Temp”. Dlaczego głowica jest za gorąca, gdzie postawić drukarkę i jak ustawić prędkość i temperaturę druku.',
    youtubeId: 'SkkbiWzS95Q',
    thumbnail: '/wideo/zt411-head-over-temp.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT411', 'Head Over Temp', 'przegrzanie głowicy', 'Print Speed', 'Darkness'],
    dodano: '2026-12-21'
  },
  {
    id: '117',
    title: 'Cutter Error w Zebrze ZT411: jak odblokować gilotynę',
    description: 'Zebra ZT411 z gilotyną pokazuje „Cutter Error”. Jak bezpiecznie zdjąć osłonę, zetrzeć klej z ostrza, nasmarować je olejem silikonowym i odblokować gilotynę.',
    youtubeId: '0vI2Dkohpbg',
    thumbnail: '/wideo/zt411-cutter-error.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT411', 'Cutter Error', 'gilotyna', 'obcinacz', 'czyszczenie ostrza'],
    dodano: '2026-12-21'
  },
  {
    id: '118',
    title: 'Zebra ZT411 nie ma sieci i pokazuje adres IP 0.0.0.0',
    description: 'Zebra ZT411 nie ma sieci i zamiast adresu pokazuje same zera. Co znaczy dioda NETWORK, jak sprawdzić kabel i port, zresetować sieć (Reset Network) i ustawić stały adres.',
    youtubeId: 'jy_PAEFURhQ',
    thumbnail: '/wideo/zt411-brak-sieci.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT411', 'brak sieci', 'Ethernet', 'adres IP', 'Reset Network'],
    dodano: '2026-12-21'
  },
  {
    id: '119',
    title: 'Zebra ZT411 bez Wi-Fi: co znaczy migająca dioda NETWORK',
    description: 'Zebra ZT411 nie łączy się z Wi-Fi. Co znaczy czerwone, żółte i zielone miganie diody NETWORK, co sprawdzić na każdym etapie i po co Reset Network.',
    youtubeId: 'TXTyqCdXfSE',
    thumbnail: '/wideo/zt411-wifi.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT411', 'Wi-Fi', 'dioda NETWORK', 'sieć bezprzewodowa', 'Reset Network'],
    dodano: '2026-12-21'
  },
  {
    id: '121',
    title: 'Zebra ZT421 pokazuje Ribbon Out, chociaż taśma jest założona',
    description: 'Zebra ZT421 pokazuje „Ribbon Out”, chociaż taśma barwiąca jest w środku. Jak wsunąć rolkę i gilzę do samej ścianki, przeciągnąć taśmę tuż przy ściance, gdzie widzi ją czujnik, i kiedy zmienić Print Type na Direct Thermal.',
    youtubeId: 'StXkLX5JSC0',
    thumbnail: '/wideo/zt421-ribbon-out.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZT421', 'Ribbon Out', 'taśma barwiąca', 'czujnik taśmy', 'Ribbon In'],
    dodano: '2026-12-21'
  },
  {
    id: '122',
    title: 'Zebra ZT421 pokazuje Head Open, chociaż głowica jest zamknięta',
    description: 'Zebra ZT421 pokazuje „Head Open”, chociaż głowica jest zamknięta. Co sprawdzić pod głowicą i jak opuścić dźwignię do samego końca, żeby drukarka zobaczyła zamkniętą głowicę.',
    youtubeId: 'tLunkqTuujI',
    thumbnail: '/wideo/zt421-head-open.jpg',
    duration: '0:47',
    category: 'drukarki',
    tags: ['ZT421', 'Head Open', 'otwarta głowica', 'dźwignia głowicy'],
    dodano: '2026-12-21'
  },
  {
    id: '123',
    title: 'Zebra ZT421 nie włącza się i ma czarny ekran: co sprawdzić',
    description: 'Zebra ZT421 nie włącza się, a ekran jest czarny. Co sprawdzić po kolei: przełącznik z tyłu, kabel z obu stron, gniazdko i listwę. Kiedy to już kabel panelu, zasilacz albo płyta główna.',
    youtubeId: '3mn7-a6vcY0',
    thumbnail: '/wideo/zt421-nie-wlacza-sie.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT421', 'nie włącza się', 'brak zasilania', 'czarny ekran'],
    dodano: '2026-12-21'
  },
  {
    id: '124',
    title: 'Zebra ZT421 nie podaje etykiet albo pokazuje Paper Jam',
    description: 'Zebra ZT421 nie podaje etykiet albo pokazuje „Paper Jam”. Jak sprawdzić podawanie przyciskiem FEED, odwinąć etykietę z wałka, zetrzeć klej i założyć etykiety od nowa.',
    youtubeId: 'gtsFZVxHSIY',
    thumbnail: '/wideo/zt421-nie-podaje-etykiet.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT421', 'Paper Jam', 'nie podaje etykiet', 'zacięcie etykiet', 'wałek dociskowy'],
    dodano: '2026-12-21'
  },
  {
    id: '125',
    title: 'Zebra ZT421 drukuje blado z jednej strony: ustaw docisk głowicy',
    description: 'Zebra ZT421 drukuje blado z jednej strony etykiety. Które żółte pokrętło docisku jest które, ustawienia na start według szerokości etykiet i jak poprawić druk blady po lewej albo po prawej.',
    youtubeId: 'oa39JO3YqHw',
    thumbnail: '/wideo/zt421-docisk.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT421', 'docisk głowicy', 'blady wydruk', 'pokrętła docisku'],
    dodano: '2026-12-21'
  },
  {
    id: '126',
    title: 'Zebra ZT421 zostawia ukośne kreski na etykietach: marszczy się taśma',
    description: 'Zebra ZT421 zostawia na etykietach cienkie, ukośne kreski, bo marszczy się taśma barwiąca. Jak założyć taśmę od nowa, ustawić temperaturę druku, docisk i prowadnicę.',
    youtubeId: '9K1c7tx2UmM',
    thumbnail: '/wideo/zt421-kreski.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT421', 'ukośne kreski', 'marszczenie taśmy', 'taśma barwiąca', 'Darkness'],
    dodano: '2026-12-21'
  },
  {
    id: '127',
    title: 'Zebra ZT421: białe linie na etykietach. Głowica brudna czy spalona?',
    description: 'Zebra ZT421 zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek alkoholem izopropylowym, zrobić wydruk testowy i poznać, kiedy punkt głowicy jest spalony.',
    youtubeId: 'bv5FV7hTKcY',
    thumbnail: '/wideo/zt421-biale-linie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT421', 'białe linie', 'czyszczenie głowicy', 'spalona głowica', 'wałek'],
    dodano: '2026-12-21'
  },
  {
    id: '128',
    title: 'Skaner nie czyta kodów z Zebry ZT421: ustaw Darkness i Print Speed',
    description: 'Skaner nie czyta kodów z drukarki Zebra ZT421. Jak po wyglądzie kresek poznać druk za ciemny albo za jasny, ustawić Darkness i Print Speed i zostawić wolne miejsce wokół kodu.',
    youtubeId: 'IglLk3zsALw',
    thumbnail: '/wideo/zt421-kody-sie-nie-skanuja.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT421', 'kody kreskowe', 'skaner nie czyta', 'Darkness', 'Print Speed'],
    dodano: '2026-12-21'
  },
  {
    id: '129',
    title: 'Zebra ZT421 pomija co drugą etykietę? Kalibracja czujnika',
    description: 'Zebra ZT421 pomija co drugą etykietę albo drukuje na przerwie. Jak sprawdzić Label Type, zrobić kalibrację ręczną (Manual Calibration) i co jeszcze przesuwa wydruk.',
    youtubeId: '7PejUNg_8PI',
    thumbnail: '/wideo/zt421-drukuje-co-druga-etykiete.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT421', 'pomija etykiety', 'druk na przerwie', 'kalibracja', 'Label Type'],
    dodano: '2026-12-21'
  },
  {
    id: '130',
    title: 'Etykiety uciekają na bok w Zebrze ZT421: prowadnica i docisk',
    description: 'Etykiety w drukarce Zebra ZT421 uciekają na bok. Jak ustawić prowadnicę, w którą stronę odrywać etykiety i które pokrętło docisku przekręcić, gdy pas jedzie w lewo albo w prawo.',
    youtubeId: '1dIWW_f-LUM',
    thumbnail: '/wideo/zt421-etykiety-uciekaja-na-bok.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT421', 'etykiety uciekają', 'prowadnica', 'docisk głowicy'],
    dodano: '2026-12-21'
  },
  {
    id: '131',
    title: 'Zebra ZT421 pokazuje Head Identification Failed: nie rozpoznaje głowicy',
    description: 'Zebra ZT421 pokazuje „Head Identification Failed”, czyli nie rozpoznaje głowicy. Co zrobić po wymianie głowicy, jaka rozdzielczość jest potrzebna i kiedy winny jest kabel głowicy.',
    youtubeId: 'PViJUXKToXw',
    thumbnail: '/wideo/zt421-nie-rozpoznaje-glowicy.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT421', 'Head Identification Failed', 'głowica', 'kabel głowicy'],
    dodano: '2026-12-21'
  },
  {
    id: '132',
    title: 'Zebra ZT421 staje i pokazuje Head Over Temp: głowica jest za gorąca',
    description: 'Zebra ZT421 staje w połowie pracy i pokazuje „Head Over Temp”. Dlaczego głowica jest za gorąca, gdzie postawić drukarkę i jak ustawić prędkość i temperaturę druku.',
    youtubeId: 'hDG7_k0Rm3o',
    thumbnail: '/wideo/zt421-head-over-temp.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT421', 'Head Over Temp', 'przegrzanie głowicy', 'Print Speed', 'Darkness'],
    dodano: '2026-12-21'
  },
  {
    id: '133',
    title: 'Cutter Error w Zebrze ZT421: jak odblokować gilotynę',
    description: 'Zebra ZT421 z gilotyną pokazuje „Cutter Error”. Jak bezpiecznie zdjąć osłonę, zetrzeć klej z ostrza, nasmarować je olejem silikonowym i odblokować gilotynę.',
    youtubeId: 'q-bZcUADp1I',
    thumbnail: '/wideo/zt421-cutter-error.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT421', 'Cutter Error', 'gilotyna', 'obcinacz', 'czyszczenie ostrza'],
    dodano: '2026-12-21'
  },
  {
    id: '134',
    title: 'Zebra ZT421 nie ma sieci i pokazuje adres IP 0.0.0.0',
    description: 'Zebra ZT421 nie ma sieci i zamiast adresu pokazuje same zera. Co znaczy dioda NETWORK, jak sprawdzić kabel i port, zresetować sieć (Reset Network) i ustawić stały adres.',
    youtubeId: 'xzKGYgwTZ-I',
    thumbnail: '/wideo/zt421-brak-sieci.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZT421', 'brak sieci', 'Ethernet', 'adres IP', 'Reset Network'],
    dodano: '2026-12-21'
  },
  {
    id: '135',
    title: 'Zebra ZT421 bez Wi-Fi: co znaczy migająca dioda NETWORK',
    description: 'Zebra ZT421 nie łączy się z Wi-Fi. Co znaczy czerwone, żółte i zielone miganie diody NETWORK, co sprawdzić na każdym etapie i po co Reset Network.',
    youtubeId: 'qsiEjx1GLsY',
    thumbnail: '/wideo/zt421-wifi.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT421', 'Wi-Fi', 'dioda NETWORK', 'sieć bezprzewodowa', 'Reset Network'],
    dodano: '2026-12-21'
  },
  {
    id: '136',
    title: 'Zebra ZT411 RFID drukuje VOID na każdej etykiecie. Kalibracja RFID',
    description: 'Zebra ZT411 RFID drukuje „VOID” na każdej etykiecie. Jak sprawdzić etykiety RFID Gen 2, skalibrować etykiety, uruchomić kalibrację RFID (RFID Calibrate) i sprawdzić odczyt i zapis w RFID Test.',
    youtubeId: 'uaFP19GvGnE',
    thumbnail: '/wideo/zt411-rfid-void.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT411', 'RFID', 'VOID', 'RFID Calibrate', 'etykiety RFID'],
    dodano: '2026-12-21'
  },
  {
    id: '137',
    title: 'Zebra ZT421 RFID drukuje VOID na każdej etykiecie. Kalibracja RFID',
    description: 'Zebra ZT421 RFID drukuje „VOID” na każdej etykiecie. Jak sprawdzić etykiety RFID Gen 2, skalibrować etykiety, uruchomić kalibrację RFID (RFID Calibrate) i sprawdzić odczyt i zapis w RFID Test.',
    youtubeId: '5M5PmAQ9h0o',
    thumbnail: '/wideo/zt421-rfid-void.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT421', 'RFID', 'VOID', 'RFID Calibrate', 'etykiety RFID'],
    dodano: '2026-12-21'
  },
  {
    id: '67',
    title: 'Zebra ZT231 „Media Out”, a etykiety są w środku? Sprawdź czujnik i zrób kalibrację',
    description: 'Zebra ZT231 świeci na czerwono i pokazuje „Media Out”, chociaż rolka jest w środku. Jak włożyć etykiety w szczelinę czujnika, ustawić prowadnicę, oczyścić czujnik, wybrać rodzaj etykiet (Label Type) i zrobić kalibrację ręczną z ekranu.',
    youtubeId: 'B1CS9Kv97tI',
    thumbnail: '/wideo/zt231-media-out.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT231', 'Media Out', 'brak etykiet', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-20',
    featured: true
  },
  {
    id: '84',
    title: 'Zebra ZT111 świeci na czerwono i nie drukuje? Co znaczą diody',
    description: 'Zebra ZT111 nie drukuje i świeci na czerwono. Jak po drugiej zapalonej diodzie poznać brak etykiet, brak taśmy albo otwartą głowicę oraz jak skalibrować drukarkę przyciskami PAUSE i CANCEL.',
    youtubeId: 'FLHzIUPf6FE',
    thumbnail: '/wideo/zt111-dioda.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZT111', 'czerwona dioda', 'diody LED', 'STATUS', 'SUPPLIES', 'kalibracja'],
    dodano: '2026-12-20',
    featured: true
  },
  // Usterki ZT231 i ZT111: jeden film na usterkę
  {
    id: '68',
    title: 'Ribbon Out w Zebrze ZT231, chociaż taśma jest w środku',
    description: 'Zebra ZT231 pokazuje „Ribbon Out”, chociaż taśma barwiąca jest w środku. Jak założyć rolkę i gilzę do samej ścianki, przeciągnąć taśmę przez czujnik, skalibrować drukarkę i kiedy zmienić Print Type na Direct Thermal.',
    youtubeId: 's7_JT560CGA',
    thumbnail: '/wideo/zt231-ribbon-out.jpg',
    duration: '1:00',
    category: 'drukarki',
    tags: ['ZT231', 'Ribbon Out', 'taśma barwiąca', 'kalka', 'czujnik taśmy'],
    dodano: '2026-12-20'
  },
  {
    id: '69',
    title: 'Zebra ZT231 pokazuje Head Open, chociaż głowica jest zamknięta',
    description: 'Zebra ZT231 pokazuje „Head Open”, chociaż głowica jest zamknięta. Co sprawdzić pod głowicą, jak mocno opuścić dźwignię i gdzie jest zaczep, który wchodzi w czujnik.',
    youtubeId: '_Zlkg0byih0',
    thumbnail: '/wideo/zt231-head-open.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT231', 'Head Open', 'otwarta głowica', 'czujnik głowicy'],
    dodano: '2026-12-20'
  },
  {
    id: '70',
    title: 'Zebra ZT231 nie włącza się, ekran jest czarny. Co sprawdzić',
    description: 'Zebra ZT231 nie włącza się, a ekran jest czarny. Co sprawdzić po kolei: przełącznik, kabel z obu stron, gniazdko i listwę. Kiedy to już zasilacz, kabel panelu albo płyta główna.',
    youtubeId: '1EoeSp42liQ',
    thumbnail: '/wideo/zt231-nie-wlacza-sie.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT231', 'nie włącza się', 'brak zasilania', 'czarny ekran'],
    dodano: '2026-12-20'
  },
  {
    id: '71',
    title: 'Paper Jam w Zebrze ZT231: etykieta owinęła się na wałku',
    description: 'Zebra ZT231 nie podaje etykiet albo pokazuje „Paper Jam”. Jak sprawdzić podawanie przyciskiem FEED, odwinąć etykietę z wałka, zetrzeć klej i założyć etykiety od nowa.',
    youtubeId: 'CHpF1vZdysk',
    thumbnail: '/wideo/zt231-nie-podaje-etykiet.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT231', 'Paper Jam', 'nie podaje etykiet', 'zacięcie etykiet', 'wałek dociskowy'],
    dodano: '2026-12-20'
  },
  {
    id: '72',
    title: 'Zebra ZT231 drukuje blado z jednej strony? Ustaw docisk głowicy dwoma pokrętłami',
    description: 'Zebra ZT231 drukuje blado z jednej strony etykiety. Które pokrętło docisku jest które, ustawienia na start dla etykiet 25, 51, 76 i od 89 mm oraz jak poprawić druk blady po lewej albo po prawej.',
    youtubeId: 'y64broOCtYs',
    thumbnail: '/wideo/zt231-docisk.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT231', 'docisk głowicy', 'blady wydruk', 'pokrętła docisku'],
    dodano: '2026-12-20'
  },
  {
    id: '73',
    title: 'Zebra ZT231 zostawia ukośne kreski na etykietach? Marszczy się taśma barwiąca',
    description: 'Zebra ZT231 zostawia na etykietach cienkie, ukośne kreski, bo marszczy się taśma barwiąca. Jak założyć taśmę od nowa, ustawić napięcie na obu trzpieniach, dobrać Darkness, prowadnicę i docisk głowicy.',
    youtubeId: 'rbK9idXY3io',
    thumbnail: '/wideo/zt231-kreski.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT231', 'ukośne kreski', 'marszczenie taśmy', 'napięcie taśmy', 'taśma barwiąca'],
    dodano: '2026-12-20'
  },
  {
    id: '74',
    title: 'Zebra ZT231: białe linie na etykietach. Głowica brudna czy spalona?',
    description: 'Zebra ZT231 zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek alkoholem izopropylowym, zrobić test przyciskiem PAUSE i rozpoznać, czy punkt głowicy jest brudny, czy spalony.',
    youtubeId: '2me_pH8gJpQ',
    thumbnail: '/wideo/zt231-biale-linie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT231', 'białe linie', 'czyszczenie głowicy', 'spalona głowica', 'jakość druku'],
    dodano: '2026-12-20'
  },
  {
    id: '75',
    title: 'Kody kreskowe z Zebry ZT231 się nie skanują? Ustaw Darkness',
    description: 'Skaner nie czyta kodów z drukarki Zebra ZT231. Jak po kreskach poznać, że druk jest za ciemny albo za jasny, ustawić Darkness i Print Speed oraz ile pustego miejsca zostawić wokół kodu.',
    youtubeId: 'CTo13xxgCAI',
    thumbnail: '/wideo/zt231-kody-sie-nie-skanuja.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT231', 'kody kreskowe', 'Darkness', 'Print Speed', 'jakość druku'],
    dodano: '2026-12-20'
  },
  {
    id: '76',
    title: 'Zebra ZT231 pomija co drugą etykietę? Kalibracja czujnika',
    description: 'Zebra ZT231 pomija co drugą etykietę albo drukuje na przerwie. Kalibracja ręczna z ekranu krok po kroku: Label Type, Manual Calibration, sam podkład w czujniku, a potem etykieta.',
    youtubeId: 'yvwduAWSvhs',
    thumbnail: '/wideo/zt231-drukuje-co-druga-etykiete.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT231', 'pomija etykiety', 'kalibracja', 'Manual Calibration', 'Gap/Notch'],
    dodano: '2026-12-20'
  },
  {
    id: '77',
    title: 'Etykiety uciekają na bok w Zebrze ZT231: prowadnica i docisk',
    description: 'Etykiety w drukarce Zebra ZT231 uciekają na bok. Jak ustawić prowadnicę, w którą stronę odrywać etykietę i które pokrętło docisku zwiększyć, gdy etykiety jadą w lewo albo w prawo.',
    youtubeId: 'gArYB3VR7VI',
    thumbnail: '/wideo/zt231-etykiety-uciekaja-na-bok.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZT231', 'etykiety uciekają', 'prowadnica', 'docisk głowicy'],
    dodano: '2026-12-20'
  },
  {
    id: '78',
    title: 'Head Identification Failed: Zebra ZT231 nie rozpoznaje głowicy',
    description: 'Zebra ZT231 pokazuje „Head Identification Failed” i nie rozpoznaje głowicy. Co zrobić po wymianie głowicy, jak sprawdzić wersję 203 albo 300 dpi i jakie błędy daje luźny kabel.',
    youtubeId: '-oMxm2Msak4',
    thumbnail: '/wideo/zt231-nie-rozpoznaje-glowicy.jpg',
    duration: '0:50',
    category: 'drukarki',
    tags: ['ZT231', 'Head Identification Failed', 'głowica', '203 dpi', '300 dpi'],
    dodano: '2026-12-20'
  },
  {
    id: '79',
    title: 'Head Over Temp w Zebrze ZT231: drukarka staje w połowie pracy',
    description: 'Zebra ZT231 staje w połowie pracy i pokazuje „Head Over Temp”. Ile miejsca zostawić wokół drukarki, jaka może być temperatura w pomieszczeniu i jak ustawić Print Speed oraz Darkness.',
    youtubeId: 'eXKSTFo9tr8',
    thumbnail: '/wideo/zt231-head-over-temp.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT231', 'Head Over Temp', 'przegrzana głowica', 'Print Speed'],
    dodano: '2026-12-20'
  },
  {
    id: '80',
    title: 'Cutter Error w Zebrze ZT231: jak odblokować gilotynę',
    description: 'Zebra ZT231 z gilotyną pokazuje „Cutter Error”. Jak bezpiecznie odblokować ostrze: odłączenie od prądu, zdjęcie osłony, czyszczenie obu ostrzy, olej silikonowy i ponowne uruchomienie.',
    youtubeId: 'QitT0IlyasA',
    thumbnail: '/wideo/zt231-cutter-error.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT231', 'Cutter Error', 'gilotyna', 'obcinak', 'czyszczenie gilotyny'],
    dodano: '2026-12-20'
  },
  {
    id: '81',
    title: 'Zebra ZT231 nie ma sieci i pokazuje adres IP 0.0.0.0',
    description: 'Zebra ZT231 nie ma sieci i pokazuje adres IP 0.0.0.0. Co znaczy zgaszona i czerwona dioda NETWORK, jak sprawdzić kabel i port, zrobić Reset Network i wpisać stały adres.',
    youtubeId: 'GS_LtKlWaas',
    thumbnail: '/wideo/zt231-brak-sieci.jpg',
    duration: '0:58',
    category: 'drukarki',
    tags: ['ZT231', 'Ethernet', 'adres IP', 'dioda NETWORK', 'Reset Network'],
    dodano: '2026-12-20'
  },
  {
    id: '82',
    title: 'Zebra ZT231 nie łączy się z Wi-Fi? Sprawdź kolor diody NETWORK',
    description: 'Zebra ZT231 nie łączy się z Wi-Fi. Co znaczy dioda NETWORK, która miga na czerwono, żółto albo zielono, jak sprawdzić nazwę sieci (ESSID), hasło i antenę i dlaczego na końcu trzeba wybrać Reset Network.',
    youtubeId: 'kdZZLiCzcyg',
    thumbnail: '/wideo/zt231-wifi.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT231', 'Wi-Fi', 'WLAN', 'dioda NETWORK', 'ESSID'],
    dodano: '2026-12-20'
  },
  {
    id: '83',
    title: 'Zebra ZT231R drukuje VOID na każdej etykiecie. Kalibracja RFID',
    description: 'Zebra ZT231R drukuje „VOID” na każdej etykiecie, bo nie zapisuje chipa RFID. Jakie etykiety wybrać (Gen 2), jak skalibrować drukarkę, uruchomić RFID Calibrate i sprawdzić wynik w RFID Test.',
    youtubeId: 'hZ0JlZRQGaw',
    thumbnail: '/wideo/zt231r-rfid-void.jpg',
    duration: '0:59',
    category: 'drukarki',
    tags: ['ZT231R', 'RFID', 'VOID', 'RFID Calibrate', 'Gen 2'],
    dodano: '2026-12-20'
  },
  {
    id: '85',
    title: 'Zebra ZT111 nie widzi etykiet: świecą STATUS i SUPPLIES',
    description: 'Zebra ZT111 nie widzi etykiet: STATUS i SUPPLIES świecą na czerwono bez przerwy. Jak wsunąć etykiety w czujnik, ustawić prowadnicę, usunąć kurz i zrobić kalibrację przyciskami.',
    youtubeId: 'BTDPhR_qLZw',
    thumbnail: '/wideo/zt111-nie-widzi-etykiet.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT111', 'brak etykiet', 'Media Out', 'czujnik etykiet', 'kalibracja'],
    dodano: '2026-12-20'
  },
  {
    id: '86',
    title: 'Zebra ZT111 nie widzi taśmy barwiącej: SUPPLIES miga na czerwono',
    description: 'W drukarce Zebra ZT111 SUPPLIES miga na czerwono, chociaż taśma barwiąca jest w środku. Jak założyć rolkę i gilzę, przeciągnąć taśmę przez czujnik, zrobić kalibrację i co znaczy SUPPLIES migająca na żółto.',
    youtubeId: '2OLhlsPdWdg',
    thumbnail: '/wideo/zt111-nie-widzi-tasmy.jpg',
    duration: '1:01',
    category: 'drukarki',
    tags: ['ZT111', 'Ribbon Out', 'taśma barwiąca', 'kalka', 'SUPPLIES'],
    dodano: '2026-12-20'
  },
  {
    id: '87',
    title: 'Zebra ZT111 świeci na czerwono i na żółto: głowica jest otwarta',
    description: 'Zebra ZT111 świeci na czerwono i na żółto, bo głowica jest otwarta. Co wyjąć spod głowicy, jak mocno opuścić dźwignię i gdzie jest zaczep, który wchodzi w czujnik.',
    youtubeId: 'IXG6TicpRZw',
    thumbnail: '/wideo/zt111-glowica-otwarta.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZT111', 'Head Open', 'otwarta głowica', 'diody LED'],
    dodano: '2026-12-20'
  },
  {
    id: '88',
    title: 'Zebra ZT111 nie włącza się i nie świeci żadna dioda',
    description: 'Zebra ZT111 nie włącza się i nie świeci żadna dioda. Co sprawdzić po kolei: przełącznik, kabel z obu stron, gniazdko i listwę. Kiedy to już zasilacz, kabel panelu albo płyta główna.',
    youtubeId: 'rXfJKsxtggw',
    thumbnail: '/wideo/zt111-nie-wlacza-sie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT111', 'nie włącza się', 'brak zasilania'],
    dodano: '2026-12-20'
  },
  {
    id: '89',
    title: 'Zebra ZT111 nie podaje etykiet, chociaż wałek się kręci',
    description: 'Zebra ZT111 nie podaje etykiet, chociaż wałek się kręci. Jak sprawdzić podawanie przyciskiem FEED, odwinąć etykietę z wałka, zetrzeć klej i założyć etykiety od nowa.',
    youtubeId: 'w5yKsqpJC0s',
    thumbnail: '/wideo/zt111-nie-podaje-etykiet.jpg',
    duration: '0:52',
    category: 'drukarki',
    tags: ['ZT111', 'nie podaje etykiet', 'zacięcie etykiet', 'wałek dociskowy'],
    dodano: '2026-12-20'
  },
  {
    id: '90',
    title: 'Zebra ZT111 drukuje puste etykiety. Drukarka czy komputer?',
    description: 'Zebra ZT111 wysuwa puste etykiety. Test bez komputera przyciskiem CANCEL, który pokazuje, czy błąd jest w drukarce, czy w komputerze, oraz jak poznać etykietę termiczną i założyć taśmę barwiącą.',
    youtubeId: '9y8Q0CE8Kow',
    thumbnail: '/wideo/zt111-puste-etykiety.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT111', 'puste etykiety', 'test drukarki', 'taśma barwiąca'],
    dodano: '2026-12-20'
  },
  {
    id: '91',
    title: 'Komputer nie widzi drukarki Zebra ZT111? Kabel USB i sterownik',
    description: 'Komputer nie widzi drukarki Zebra ZT111. Jak sprawdzić samą drukarkę, kabel USB i sterownik oraz co mówi dioda DATA, gdy wysyłasz etykietę.',
    youtubeId: 'Ub_bOPA2Vic',
    thumbnail: '/wideo/zt111-komputer-nie-widzi-drukarki.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT111', 'USB', 'sterownik', 'Windows', 'dioda DATA'],
    dodano: '2026-12-20'
  },
  {
    id: '92',
    title: 'Blady wydruk po lewej albo po prawej stronie w Zebrze ZT111',
    description: 'Zebra ZT111 drukuje blado z jednej strony etykiety. Które pokrętło docisku jest które, jak je ustawić na start dla szerokich i wąskich etykiet i co zrobić, gdy blado jest po lewej albo po prawej.',
    youtubeId: 'z1OoFyh2lJE',
    thumbnail: '/wideo/zt111-blado-z-jednej-strony.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT111', 'docisk głowicy', 'blady wydruk', 'pokrętła docisku'],
    dodano: '2026-12-20'
  },
  {
    id: '93',
    title: 'Taśma marszczy się w Zebrze ZT111 i zostawia ukośne kreski',
    description: 'Zebra ZT111 zostawia na etykietach cienkie, ukośne kreski, bo marszczy się taśma barwiąca. Jak założyć taśmę od nowa, ustawić końcówki obu trzpieni, temperaturę druku w sterowniku, prowadnicę i docisk.',
    youtubeId: 'xKFd-mGvT08',
    thumbnail: '/wideo/zt111-ukosne-kreski.jpg',
    duration: '0:57',
    category: 'drukarki',
    tags: ['ZT111', 'ukośne kreski', 'marszczenie taśmy', 'napięcie taśmy'],
    dodano: '2026-12-20'
  },
  {
    id: '94',
    title: 'Biała linia na każdej etykiecie z Zebry ZT111? Wyczyść głowicę',
    description: 'Zebra ZT111 zostawia na etykietach białe linie. Jak wyczyścić głowicę i wałek alkoholem izopropylowym, zrobić test przyciskiem PAUSE i rozpoznać spalony punkt głowicy.',
    youtubeId: 'vRyAlvlsqqk',
    thumbnail: '/wideo/zt111-biale-linie.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT111', 'białe linie', 'czyszczenie głowicy', 'jakość druku'],
    dodano: '2026-12-20'
  },
  {
    id: '95',
    title: 'Skaner nie czyta kodów z Zebry ZT111? Druk za ciemny lub za jasny',
    description: 'Skaner nie czyta kodów z drukarki Zebra ZT111. Jak po kreskach poznać, że druk jest za ciemny albo za jasny, wydrukować serię testową przyciskiem FEED i wpisać poprawkę temperatury w sterowniku.',
    youtubeId: 'kG--OJ2ikpw',
    thumbnail: '/wideo/zt111-kody-sie-nie-skanuja.jpg',
    duration: '0:49',
    category: 'drukarki',
    tags: ['ZT111', 'kody kreskowe', 'Darkness', 'test FEED', 'jakość druku'],
    dodano: '2026-12-20'
  },
  {
    id: '96',
    title: 'Zebra ZT111 drukuje na przerwie między etykietami. Kalibracja',
    description: 'Zebra ZT111 pomija co drugą etykietę albo drukuje na przerwie między etykietami. Kalibracja przyciskami PAUSE i CANCEL krok po kroku, czyszczenie wałka i wymagana przerwa między etykietami.',
    youtubeId: 'jE2GddnXq-w',
    thumbnail: '/wideo/zt111-drukuje-co-druga-etykiete.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT111', 'pomija etykiety', 'kalibracja', 'PAUSE i CANCEL'],
    dodano: '2026-12-20'
  },
  {
    id: '97',
    title: 'Zebra ZT111: etykiety jadą w lewo albo w prawo. Co ustawić',
    description: 'Etykiety w drukarce Zebra ZT111 jadą w lewo albo w prawo. Jak ustawić prowadnicę, w którą stronę odrywać etykietę i które pokrętło docisku zwiększyć.',
    youtubeId: 'dpN-6Me3dKc',
    thumbnail: '/wideo/zt111-etykiety-uciekaja-na-bok.jpg',
    duration: '0:48',
    category: 'drukarki',
    tags: ['ZT111', 'etykiety uciekają', 'prowadnica', 'docisk głowicy'],
    dodano: '2026-12-20'
  },
  {
    id: '98',
    title: 'Zebra ZT111: STATUS miga na czerwono. Problem z głowicą',
    description: 'W drukarce Zebra ZT111 STATUS miga na czerwono, bo drukarka nie odczytuje głowicy. Co znaczą trzy czerwone diody, jak sprawdzić wersję 203 albo 300 dpi i kiedy winny jest kabel.',
    youtubeId: 'OpWwWsQjO38',
    thumbnail: '/wideo/zt111-nie-rozpoznaje-glowicy.jpg',
    duration: '0:41',
    category: 'drukarki',
    tags: ['ZT111', 'głowica', 'STATUS miga', '203 dpi', '300 dpi'],
    dodano: '2026-12-20'
  },
  {
    id: '99',
    title: 'Zebra ZT111 staje i świeci na żółto: głowica jest za gorąca',
    description: 'Zebra ZT111 staje i świeci na żółto, bo głowica jest za gorąca. Ile miejsca zostawić wokół drukarki, jaka może być temperatura w pomieszczeniu, gdzie zwolnić drukowanie i co znaczy żółty STATUS, który miga.',
    youtubeId: 'e3aTBmwfPtQ',
    thumbnail: '/wideo/zt111-zolta-dioda.jpg',
    duration: '0:53',
    category: 'drukarki',
    tags: ['ZT111', 'żółta dioda', 'przegrzana głowica', 'STATUS'],
    dodano: '2026-12-20'
  },
  {
    id: '100',
    title: 'Zebra ZT111 nie tnie etykiet? Czyszczenie gilotyny',
    description: 'Zebra ZT111 z gilotyną świeci na czerwono i nie tnie etykiet. Jak bezpiecznie wyczyścić ostrza: odłączenie od prądu, zdjęcie osłony, alkohol izopropylowy, olej silikonowy i ponowne uruchomienie.',
    youtubeId: 'uSkv01mafhs',
    thumbnail: '/wideo/zt111-gilotyna.jpg',
    duration: '0:55',
    category: 'drukarki',
    tags: ['ZT111', 'gilotyna', 'obcinak', 'czyszczenie gilotyny'],
    dodano: '2026-12-20'
  },
  {
    id: '101',
    title: 'Zebra ZT111 nie odkleja etykiet od podkładu. Co wyczyścić',
    description: 'Zebra ZT111 nie odkleja etykiet od podkładu. Jak otworzyć klapkę odklejaka, wyczyścić wałek i listwę, przełożyć podkład i zamknąć klapkę.',
    youtubeId: 'yLkuLz5e940',
    thumbnail: '/wideo/zt111-nie-odkleja-etykiet.jpg',
    duration: '0:51',
    category: 'drukarki',
    tags: ['ZT111', 'odklejak', 'Peel-Off', 'podkład', 'czyszczenie wałka'],
    dodano: '2026-12-20'
  },
  {
    id: '102',
    title: 'Zebry ZT111 nie widać w sieci? Reset sieci i wydruk adresu IP',
    description: 'Drukarki Zebra ZT111 nie widać w sieci. Co znaczy zgaszona i czerwona dioda NETWORK, jak sprawdzić kabel i port, zresetować ustawienia sieci i wydrukować adres IP przyciskami.',
    youtubeId: 'FNxWtbURPvU',
    thumbnail: '/wideo/zt111-brak-sieci.jpg',
    duration: '0:56',
    category: 'drukarki',
    tags: ['ZT111', 'Ethernet', 'adres IP', 'dioda NETWORK', 'reset sieci'],
    dodano: '2026-12-20'
  },
  {
    id: '103',
    title: 'Zebra ZT111 bez Wi-Fi: co znaczy migająca dioda NETWORK',
    description: 'Zebra ZT111 nie łączy się z Wi-Fi. Co znaczy dioda NETWORK, która miga na czerwono, żółto albo zielono, jak sprawdzić nazwę sieci (ESSID), hasło i antenę i jak zmienić ustawienia z komputera.',
    youtubeId: 'K5W20UkfDig',
    thumbnail: '/wideo/zt111-wifi.jpg',
    duration: '0:54',
    category: 'drukarki',
    tags: ['ZT111', 'Wi-Fi', 'WLAN', 'dioda NETWORK', 'ESSID'],
    dodano: '2026-12-20'
  },
  {
    id: '28',
    title: 'Zebra ZD421 miga na czerwono? Co oznaczają diody: 27 układów świateł',
    description: 'Pięć ikon panelu Zebra ZD421 i wszystkie 27 układów świateł z dokumentacji Zebry: praca drukarki, etykiety i taśma (także model z kasetą), głowica i pokrywa, pamięć i obcinacz, Ethernet, Wi-Fi i Bluetooth. Dla ZD421t i ZD421d.',
    youtubeId: 'Yrt2vvnlT7w',
    thumbnail: '/wideo/diody-zebra-zd421.jpg',
    duration: '3:53',
    category: 'drukarki',
    tags: ['ZD421', 'ZD421t', 'ZD421d', 'diody LED', 'kody błędów', 'czerwona dioda', 'kalibracja'],
    featured: true
  },
  {
    id: '21',
    title: 'Zakładanie taśmy (kalki) w drukarce Zebra ZD421t',
    description: 'Zakładanie taśmy termotransferowej, czyli kalki, w Zebra ZD421t: koniec taśmy i zdjęcie zużytej rolki, dobór taśmy, gilza odbiorcza i rolka podająca, przyklejenie i nawinięcie taśmy, taśma 300 m z adapterami. Na końcu FEED, tryb druku termotransferowego i raport konfiguracji. W ZD621t i ZD621R taśmę zakłada się tak samo.',
    youtubeId: 'NK0PaDKg4lg',
    thumbnail: '/wideo/zakladanie-tasmy-zebra-zd421t-v4.jpg',
    duration: '5:18',
    category: 'drukarki',
    tags: ['ZD421t', 'ZD621t', 'ZD621R', 'taśma termotransferowa', 'kalka', 'ribbon', 'zakładanie taśmy', 'gilza', 'raport konfiguracji'],
    featured: true
  },
  {
    id: '29',
    title: 'Wymiana taśmy (kalki) w Zebra ZD220t i ZD230t krok po kroku',
    description: 'Jak wymienić taśmę termotransferową, potocznie kalkę, w Zebra ZD220t i ZD230t: czerwona dioda i srebrny pasek na końcu taśmy, zdjęcie zużytej rolki, pusta gilza na górne trzpienie, nowa rolka, początek taśmy przed głowicą i nawinięcie. Do tego FEED, raport konfiguracji oraz taśmy 300 m z adapterami w ZD230t.',
    youtubeId: 'Sm-XEp75oIw',
    thumbnail: '/wideo/wymiana-tasmy-zebra-zd220t.jpg',
    duration: '3:02',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'taśma termotransferowa', 'kalka', 'ribbon', 'wymiana taśmy', 'gilza', 'raport konfiguracji'],
    featured: true
  },
  {
    id: '30',
    title: 'Pierwsze uruchomienie drukarki Zebra ZD220d i ZD230d krok po kroku',
    description: 'Jak przygotować do pracy nową drukarkę Zebra ZD220d i ZD230d: zawartość pudełka, sterownik z serwis-zebry.pl, zasilanie i kabel USB, zakładanie etykiet, włączenie, tryb pauzy, kalibracja pod etykiety i raport konfiguracji.',
    youtubeId: 'xdlRa8iAnfQ',
    thumbnail: '/wideo/pierwsze-uruchomienie-zebra-zd220d.jpg',
    duration: '3:13',
    category: 'drukarki',
    tags: ['ZD220d', 'ZD230d', 'pierwsze uruchomienie', 'instalacja drukarki', 'sterownik', 'zakładanie etykiet', 'kalibracja', 'raport konfiguracji'],
    featured: true
  },
  {
    id: '31',
    title: 'Jak skalibrować drukarkę Zebra ZD220d i ZD230d pod swoje etykiety',
    description: 'Kalibracja Zebra ZD220d i ZD230d krok po kroku: kiedy pomaga (etykieta staje w złym miejscu, pusta etykieta między wydrukami), co mierzy drukarka, ustawienie ruchomego czujnika, przytrzymanie FEED do dwóch mignięć diody, sprawdzenie wyniku i kiedy kalibrację powtórzyć.',
    youtubeId: 'dtO2m7LP11Y',
    thumbnail: '/wideo/kalibracja-zebra-zd220d.jpg',
    duration: '2:13',
    category: 'drukarki',
    tags: ['ZD220d', 'ZD230d', 'kalibracja', 'SmartCal', 'FEED', 'czujnik etykiet', 'przerwa między etykietami'],
    featured: true
  },
  {
    id: '32',
    title: 'Jak korzystać z obcinaka w drukarce Zebra ZD230d',
    description: 'Obcinak (gilotyna) w Zebra ZD230d krok po kroku: co można nim ciąć (podkład, papier do paragonów, cienki karton), minimalny odcinek 25,4 mm, zakładanie etykiet przez szczelinę obcinaka, kalibracja, tryb pracy z obcinakiem w sterowniku, cięcie bez drukowania komendą C i bezpieczna praca z ostrzem. Obcinak jest opcją fabryczną ZD230d, drukarka ZD220d go nie ma.',
    youtubeId: 'tdRmdYcLuJ4',
    thumbnail: '/wideo/obcinak-zebra-zd230d.jpg',
    duration: '2:41',
    category: 'drukarki',
    tags: ['ZD230d', 'obcinak', 'gilotyna', 'nóż', 'cutter', 'cięcie etykiet', 'tryb obcinania'],
    featured: true
  },
  {
    id: '33',
    title: 'Czyszczenie drukarki Zebra ZD220d i ZD230d: głowica, wałek i czujniki',
    description: 'Czyszczenie Zebra ZD220d i ZD230d krok po kroku: przybory (alkohol izopropylowy co najmniej 90%, sprężone powietrze, pisak do głowicy), czujniki, wnętrze drukarki, wyjmowanie i czyszczenie wałka, odklejak, obcinak bez patyczków i alkoholu, obudowa oraz głowica co pięć rolek.',
    youtubeId: 'XLqfM-dAP4o',
    thumbnail: '/wideo/czyszczenie-zebra-zd220d.jpg',
    duration: '4:51',
    category: 'drukarki',
    tags: ['ZD220d', 'ZD230d', 'czyszczenie', 'głowica', 'pisak czyszczący', 'wałek dociskowy', 'czujniki', 'konserwacja'],
    featured: true
  },
  {
    id: '34',
    title: 'Pierwsze uruchomienie drukarki Zebra ZD220t i ZD230t krok po kroku',
    description: 'Jak przygotować do pracy nową drukarkę Zebra ZD220t i ZD230t: zawartość pudełka (w ZD230t także gilza 300 m i adaptery), sterownik z serwis-zebry.pl, zasilanie i kabel USB, zakładanie etykiet i taśmy termotransferowej, włączenie, tryb pauzy, kalibracja pod etykiety i raport konfiguracji z trybem THERMAL-TRANS.',
    youtubeId: 'ELjvw30iWeM',
    thumbnail: '/wideo/pierwsze-uruchomienie-zebra-zd220t.jpg',
    duration: '5:10',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'pierwsze uruchomienie', 'instalacja drukarki', 'sterownik', 'zakładanie etykiet', 'taśma termotransferowa', 'kalibracja', 'raport konfiguracji'],
    featured: true
  },
  {
    id: '35',
    title: 'Jak skalibrować drukarkę Zebra ZD220t i ZD230t pod swoje etykiety',
    description: 'Kalibracja Zebra ZD220t i ZD230t krok po kroku: kiedy pomaga (etykieta staje w złym miejscu, pusta etykieta między wydrukami), co mierzy drukarka, taśma termotransferowa przed kalibracją, ustawienie ruchomego czujnika, przytrzymanie FEED do dwóch mignięć diody, sprawdzenie wyniku i kiedy kalibrację powtórzyć.',
    youtubeId: 'L1ACoQzrGcM',
    thumbnail: '/wideo/kalibracja-zebra-zd220t.jpg',
    duration: '2:26',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'kalibracja', 'SmartCal', 'FEED', 'czujnik etykiet', 'taśma termotransferowa'],
    featured: true
  },
  {
    id: '36',
    title: 'Jak zmienić tryb druku w drukarce Zebra ZD220t i ZD230t: sterownik i Zebra Setup Utilities',
    description: 'Termotransfer z taśmą czy druk termiczny bezpośredni bez taśmy: jak rozpoznać etykiety testem paznokciem, jak zmienić tryb druku w sterowniku ZDesigner (Printing mode) i w Zebra Setup Utilities (Print Mode) oraz jak sprawdzić PRINT METHOD na raporcie konfiguracji Zebra ZD220t i ZD230t.',
    youtubeId: 'oU0h6IgePYE',
    thumbnail: '/wideo/tryb-druku-zebra-zd220t.jpg',
    duration: '2:43',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'tryb druku', 'termotransfer', 'druk termiczny bezpośredni', 'sterownik ZDesigner', 'Zebra Setup Utilities', 'raport konfiguracji'],
    featured: true
  },
  {
    id: '37',
    title: 'Jak korzystać z obcinaka w drukarce Zebra ZD230t',
    description: 'Obcinak (gilotyna) w Zebra ZD230t krok po kroku: co można nim ciąć, minimalny odcinek 25,4 mm, zakładanie etykiet przez szczelinę obcinaka i taśmy termotransferowej, kalibracja, tryb pracy z obcinakiem, cięcie bez drukowania komendą C i bezpieczna praca z ostrzem. Obcinak jest opcją fabryczną ZD230t, drukarka ZD220t go nie ma.',
    youtubeId: 'gcjmI65mknk',
    thumbnail: '/wideo/obcinak-zebra-zd230t.jpg',
    duration: '3:08',
    category: 'drukarki',
    tags: ['ZD230t', 'obcinak', 'gilotyna', 'nóż', 'cutter', 'cięcie etykiet', 'taśma termotransferowa', 'tryb obcinania'],
    featured: true
  },
  {
    id: '38',
    title: 'Czyszczenie drukarki Zebra ZD220t i ZD230t: głowica, wałek i czujniki',
    description: 'Czyszczenie Zebra ZD220t i ZD230t krok po kroku: przybory (alkohol izopropylowy co najmniej 90%, sprężone powietrze, pisak do głowicy), czujniki, wnętrze drukarki, wyjmowanie i czyszczenie wałka, odklejak, obcinak w ZD230t bez patyczków i alkoholu, obudowa oraz głowica po zdjęciu taśmy, co pięć rolek albo przy nowej rolce etykiet.',
    youtubeId: '2VfncppErL8',
    thumbnail: '/wideo/czyszczenie-zebra-zd220t.jpg',
    duration: '5:39',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'czyszczenie', 'głowica', 'pisak czyszczący', 'wałek dociskowy', 'czujniki', 'konserwacja'],
    featured: true
  },
  {
    id: '39',
    title: 'Jak korzystać z odklejaka w drukarce Zebra ZD220t i ZD230t',
    description: 'Odklejak (dispenser, peel-off) w Zebra ZD220t i ZD230t krok po kroku: jak oddziela etykietę od podkładu, zakładanie etykiet i taśmy termotransferowej, kalibracja, przełożenie podkładu między drzwiczki a korpus, tryb Peel-Off w sterowniku, w Zebra Setup Utilities i komendą ZPL oraz czyszczenie listwy, rolki i czujnika pobrania etykiety.',
    youtubeId: 'jgjQNMyaZXc',
    thumbnail: '/wideo/odklejak-zebra-zd220t.jpg',
    duration: '3:48',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'odklejak', 'dispenser', 'peel-off', 'czujnik pobrania etykiety', 'taśma termotransferowa', 'kalibracja'],
    featured: true
  },
  {
    id: '40',
    title: 'Budowa drukarki Zebra ZD220t i ZD230t: przyciski, złącza i wnętrze',
    description: 'Budowa Zebra ZD220t i ZD230t: przycisk zasilania, dioda stanu i FEED (raport konfiguracji, kalibracja, ustawienia fabryczne), złącza z tyłu (USB w obu modelach, Ethernet albo Wi-Fi i Bluetooth tylko w ZD230t), wnętrze z uchwytami rolki, trzpieniami taśmy i czujnikami, głowica drukująca oraz odklejak i obcinak (obcinak tylko w ZD230t).',
    youtubeId: 'zGZbkyPhuhQ',
    thumbnail: '/wideo/budowa-zebra-zd220t.jpg',
    duration: '4:35',
    category: 'drukarki',
    tags: ['ZD220t', 'ZD230t', 'budowa drukarki', 'panel sterowania', 'dioda stanu', 'złącza', 'głowica', 'czujnik etykiet'],
    featured: true
  },
  {
    id: '41',
    title: 'Jak korzystać z odklejaka w drukarce Zebra ZD220d i ZD230d',
    description: 'Odklejak (dispenser, peel-off) w Zebra ZD220d i ZD230d krok po kroku: jak oddziela etykietę od podkładu, zakładanie etykiet, kalibracja, przełożenie podkładu między drzwiczki a korpus, tryb Peel-Off w sterowniku, w Zebra Setup Utilities i komendą ZPL oraz czyszczenie listwy, rolki i czujnika pobrania etykiety.',
    youtubeId: 'DN8bXpS9x-g',
    thumbnail: '/wideo/odklejak-zebra-zd220d.jpg',
    duration: '4:19',
    category: 'drukarki',
    tags: ['ZD220d', 'ZD230d', 'odklejak', 'dispenser', 'peel-off', 'czujnik pobrania etykiety', 'kalibracja'],
    featured: true
  },
  {
    id: '42',
    title: 'Jak wymienić etykiety w drukarce Zebra ZD220d i ZD230d',
    description: 'Wymiana etykiet w Zebra ZD220d i ZD230d: czerwona dioda przy końcu etykiet, nowa rolka takich samych etykiet bez kalibracji, przejście na materiał ciągły, etykiety z czarnym znacznikiem lub otworami, ustawienie ruchomego czujnika i kalibracja pod nowe etykiety.',
    youtubeId: '0eWE-MpNMCY',
    thumbnail: '/wideo/wymiana-etykiet-zebra-zd220d.jpg',
    duration: '4:31',
    category: 'drukarki',
    tags: ['ZD220d', 'ZD230d', 'wymiana etykiet', 'zakładanie etykiet', 'czarny znacznik', 'materiał ciągły', 'kalibracja'],
    featured: true
  },
  {
    id: '43',
    title: 'Jak wymienić etykiety w drukarce Zebra ZD411d i ZD611d',
    description: 'Wymiana etykiet w Zebra ZD411d i ZD611d: czerwone diody STATUS i SUPPLIES przy końcu etykiet, nowa rolka stroną do druku do góry i pod obie prowadnice, ruchomy czujnik w pozycji domyślnej dla etykiet z przerwami i na środku czarnego znacznika, a na koniec FEED przy takich samych etykietach albo kalibracja SmartCal (PAUSE + CANCEL przez 2 sekundy) przy innych.',
    youtubeId: '9rzpSqfPfIk',
    thumbnail: '/wideo/wymiana-etykiet-zebra-zd411d.jpg',
    duration: '3:13',
    category: 'drukarki',
    tags: ['ZD411d', 'ZD611d', 'wymiana etykiet', 'zakładanie etykiet', 'czujnik etykiet', 'czarny znacznik', 'kalibracja SmartCal'],
    featured: true
  },
  {
    id: '44',
    title: 'Ręczna kalibracja drukarki Zebra ZD411 i ZD611, gdy SmartCal nie wykrywa etykiet',
    description: 'Ręczna kalibracja Zebra ZD411 i ZD611 dla etykiet, których nie rozpoznaje SmartCal (PAUSE + CANCEL przez 2 sekundy): tryb zaawansowany po przytrzymaniu PAUSE przez 2 sekundy, ustawienie ruchomego czujnika, około 80 mm samego podkładu na wałku, pomiar podkładu, potem pomiar etykiet i sprawdzenie przyciskiem FEED.',
    youtubeId: 'PqqyaVzDLF4',
    thumbnail: '/wideo/kalibracja-zebra-zd411.jpg',
    duration: '3:50',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'ręczna kalibracja', 'kalibracja', 'SmartCal', 'tryb zaawansowany', 'czujnik etykiet'],
    featured: true
  },
  {
    id: '45',
    title: 'Jak ustawić szerokość druku w drukarce Zebra ZD411 i ZD611',
    description: 'Szerokość druku w Zebra ZD411 i ZD611 ustawiana przyciskami, nie szerzej niż etykieta (najwięcej 56 mm): tryb zaawansowany po przytrzymaniu PAUSE przez 2 sekundy, jedno naciśnięcie FEED wybiera regulację szerokości, PAUSE drukuje coraz szersze ramki testowe, a FEED zapisuje szerokość równą etykiecie.',
    youtubeId: 'ejWwfGa-9NE',
    thumbnail: '/wideo/szerokosc-druku-zebra-zd411.jpg',
    duration: '2:30',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'szerokość druku', 'print width', 'tryb zaawansowany', 'ramki testowe'],
    featured: true
  },
  {
    id: '46',
    title: 'Jak zamontować odklejak w drukarce Zebra ZD411 i ZD611 (Label Dispenser)',
    description: 'Montaż odklejaka (Label Dispenser) w Zebra ZD411 i ZD611: zdjęcie listwy do odrywania po wykręceniu dwóch śrub kluczem Torx T10, montaż modułu na środku przodu drukarki, aktualizacja oprogramowania (firmware), podkład przeprowadzony przez drzwiczki odklejaka i tryb Peel-Off w sterowniku.',
    youtubeId: 'JJO6-mV23ds',
    thumbnail: '/wideo/odklejak-zebra-zd411.jpg',
    duration: '4:05',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'odklejak', 'Label Dispenser', 'Peel-Off', 'montaż odklejaka', 'Torx T10'],
    featured: true
  },
  {
    id: '47',
    title: 'Jak ustawić zaczernienie druku w drukarce Zebra ZD411 i ZD611',
    description: 'Zaczernienie druku w Zebra ZD411 i ZD611 ustawiane przyciskami: tryb zaawansowany po przytrzymaniu PAUSE przez 2 sekundy, dwa naciśnięcia FEED wybierają regulację zaczernienia, PAUSE drukuje wzory testowe z kolejnymi poziomami, a FEED zapisuje wzór z pełnymi, równymi czarnymi liniami. Za niskie zaczernienie daje niepełne kreski i nieczytelne drobne znaki, za wysokie grube kreski i zlane małe litery. Skala od 0 do 30, fabrycznie 10; zaczernienie zmienisz też w Zebra Setup Utilities albo komendą ZPL ~SD.',
    youtubeId: 'pq6QNk4glBk',
    thumbnail: '/wideo/zaczernienie-druku-zebra-zd411.jpg',
    duration: '3:21',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'zaczernienie druku', 'print darkness', 'tryb zaawansowany', 'wzory testowe', 'blady wydruk'],
    featured: true
  },
  {
    id: '48',
    title: 'Jak wymienić wałek dociskowy w drukarce Zebra ZD411 i ZD611 (Platen Roller)',
    description: 'Wymiana wałka dociskowego w Zebra ZD411 i ZD611, w wersjach d i t, bez narzędzi: zatrzaski łożysk po obu stronach pociągasz do przodu i obracasz do góry, wyjmujesz wałek, a zębatkę i oba łożyska przekładasz na nowy wałek. Wałek zakładasz zębatką w lewo i zatrzaskujesz łożyska. Przed zamknięciem pokrywy odczekaj minutę. Wałek czyścisz niepylącym wacikiem z alkoholem izopropylowym o czystości co najmniej 99,7%, od środka do brzegów; jeśli etykiety nadal się ślizgają albo zacinają, wałek trzeba wymienić.',
    youtubeId: 'x4J-v5PEcow',
    thumbnail: '/wideo/wymiana-walka-zebra-zd411.jpg',
    duration: '3:25',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'wałek dociskowy', 'platen roller', 'wymiana wałka', 'czyszczenie wałka', 'poślizg etykiet'],
    featured: true
  },
  {
    id: '49',
    title: 'Jak zamontować adaptery do rolek w drukarce Zebra ZD421 i ZD621 (Media Roll Adapter)',
    description: 'Bez adapterów Zebra ZD421 i ZD621 przyjmują rolki z gilzą 12,7 albo 25,4 mm, a z adapterami rolki z gilzą 38,1, 50,8 lub 76,2 mm. W zestawie są trzy pary adapterów. W żółte uchwyty rolki wkręcasz kluczem Torx samogwintujące śruby, adapter przykładasz od wewnątrz gładką stroną do środka drukarki i dokręcasz śruby tylko do zniknięcia szczeliny, bo mocniej zerwiesz gwint. Po zmianie rodzaju etykiet uruchom kalibrację SmartCal.',
    youtubeId: 'RHGKzlEjXbU',
    thumbnail: '/wideo/adaptery-rolek-zebra-zd421.jpg',
    duration: '3:13',
    category: 'drukarki',
    tags: ['ZD421', 'ZD621', 'adapter rolki', 'Media Roll Adapter', 'gilza 76,2 mm', 'gilza 3 cale', 'Torx'],
    featured: true
  },
  {
    id: '50',
    title: 'Jak zamontować obcinak w drukarce Zebra ZD411 i ZD611 (Media Cutter)',
    description: 'Obcinak do Zebra ZD411 i ZD611, w wersjach d i t, montujesz sam: wyjmujesz rolkę, odłączasz zasilacz i kable, kluczem Torx T10 z zestawu wykręcasz dwie śruby listwy do odrywania, a w jej miejsce przykręcasz obcinak. Etykiety przeprowadzasz przez szczelinę obcinaka, a tryb cięcia włączasz w sterowniku albo komendą ZPL ^MMC. Obcinak przecina podkład między etykietami, papier do paragonów i cienki karton; nie tnij nim przez etykiety ani klej, a między cięciami zostaw co najmniej 25,4 mm. Ostrza nie czyścisz; przy błędzie cięcia ikona STATUS świeci na czerwono.',
    youtubeId: '6GaZUlUscek',
    thumbnail: '/wideo/obcinak-zebra-zd411.jpg',
    duration: '4:23',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'obcinak', 'Media Cutter', 'gilotyna', 'tryb cięcia', 'Cut Error'],
    featured: true
  },
  {
    id: '51',
    title: 'Zebra Print Touch w drukarce ZD411: jak połączyć telefon przez NFC',
    description: 'Print Touch to znacznik NFC na panelu Zebra ZD411d i ZD411t, pod przyciskiem zasilania. Działa w drukarkach z fabrycznym modułem Bluetooth LE. Telefon albo tablet z włączonym NFC przykładasz tyłem do znacznika i odczytujesz z niego adres strony pomocy Zebry, adresy MAC drukarki, numer katalogowy i numer seryjny. Znacznik ułatwia parowanie przez Bluetooth, może uruchomić aplikację albo otworzyć stronę w przeglądarce, a z telefonu wydrukujesz etykietę z wpisanymi danymi.',
    youtubeId: 'QR425RYvqFY',
    thumbnail: '/wideo/print-touch-zebra-zd411.jpg',
    duration: '1:54',
    category: 'drukarki',
    tags: ['ZD411', 'Print Touch', 'NFC', 'Bluetooth LE', 'parowanie z telefonem', 'drukowanie z telefonu'],
    featured: true
  },
  {
    id: '52',
    title: 'Jak zamontować port szeregowy RS-232 w drukarce Zebra ZD411 i ZD611 (moduł Serial)',
    description: 'Moduł RS-232 ze złączem DB-9 wkładasz w gniazdo łączności z tyłu Zebra ZD411 albo ZD611, bez narzędzi: odłączasz zasilacz i kable, zdejmujesz zaślepkę, w razie potrzeby przestawiasz zworkę AUTO, wsuwasz płytkę i zatrzaskujesz osłonę. Drukarka sama wykrywa moduł, a Zebra zaleca potem aktualizację oprogramowania. Z komputerem łączy ją kabel null-modem z męskim wtykiem DB-9, najwyżej 1,83 m. Ustawienia portu muszą być takie same po obu stronach: fabrycznie 9600 bodów, 8 bitów, bez parzystości, 1 bit stopu, XON/XOFF; zmienisz je komendą ZPL ^SC.',
    youtubeId: 'nAVvr1W81pQ',
    thumbnail: '/wideo/port-rs232-zebra-zd411.jpg',
    duration: '5:17',
    category: 'drukarki',
    tags: ['ZD411', 'ZD611', 'RS-232', 'port szeregowy', 'moduł Serial', 'DB-9', 'null-modem'],
    featured: true
  },
  {
    id: '53',
    title: 'Jak zamontować i ładować akumulator w drukarce Zebra ZD421 i ZD621 (Battery Option)',
    description: 'Podstawę z akumulatorem przykręcasz pod Zebra ZD421 albo ZD621 kluczem Torx T10 z zestawu: trzy śruby w drukarce do druku termicznego, cztery w drukarce z taśmą. Akumulator wsuwasz od tyłu przy odłączonym zasilaczu. Nowy przychodzi wyłączony, więc podłączasz do niego zasilacz drukarki i ładujesz go do pełna, około dwóch godzin. Błyskawica pokazuje stan (zielona sprawny, żółta ładowanie, czerwona błąd), kreski poziom naładowania. Z podłączonym zasilaczem akumulator działa jak zasilacz awaryjny; bez zasilacza najpierw naciskasz jego przycisk, a w ciągu minuty włączasz drukarkę.',
    youtubeId: 'D3ReRThe_Uk',
    thumbnail: '/wideo/akumulator-zebra-zd421.jpg',
    duration: '4:54',
    category: 'drukarki',
    tags: ['ZD421', 'ZD621', 'akumulator', 'Battery Option', 'podstawa z akumulatorem', 'ładowanie', 'zasilacz awaryjny'],
    featured: true
  },
  {
    id: '54',
    title: 'Jak wymienić głowicę drukującą w drukarce Zebra ZD411d i ZD611d (Printhead)',
    description: 'Głowicę w Zebra ZD411d i ZD611d (wersje do druku termicznego) wymieniasz bez narzędzi: wyłączasz drukarkę, czekasz, aż głowica ostygnie, odsuwasz zatrzask, wysuwasz głowicę spod pokrywy i odłączasz dwa złącza oraz przewód uziemienia. Nową głowicę podłączasz, wsuwasz lewym końcem w szczelinę, ustawiasz wycięciem na drucie sprężyny i dociskasz do zatrzaśnięcia. Potem czyścisz ją nowym pisakiem, zakładasz rolkę na pełną szerokość i drukujesz raport konfiguracji (FEED + CANCEL przez 2 sekundy). Zakładaj tylko oryginalną głowicę Zebry.',
    youtubeId: 'E5laLKlpROY',
    thumbnail: '/wideo/wymiana-glowicy-zebra-zd411d.jpg',
    duration: '3:56',
    category: 'drukarki',
    tags: ['ZD411d', 'ZD611d', 'głowica drukująca', 'printhead', 'wymiana głowicy', 'puste miejsca na wydruku'],
    featured: true
  },
  {
    id: '55',
    title: 'Jak wymienić taśmę (kalkę) w drukarce Zebra ZD411t i ZD611t',
    description: 'Gdy taśma się skończy, ikona STATUS świeci na czerwono, a SUPPLIES miga na czerwono. Zebra ZD411t i ZD611t przyjmują taśmy 74 m na gilzie 12,7 mm, z nacięciami po lewej stronie; taśma musi być szersza od etykiet. Pustą gilzę zakładasz na górne trzpienie, nową rolkę na dolne, początek taśmy przyklejasz prosto do gilzy i nawijasz piastę górą do tyłu. Po zamknięciu pokrywy naciskasz FEED. Jeśli drukarka drukowała bez taśmy, przestaw tryb druku na termotransferowy, a przy nowym rodzaju etykiet uruchom kalibrację SmartCal.',
    youtubeId: 'zERiwpSgS0A',
    thumbnail: '/wideo/wymiana-tasmy-zebra-zd411t.jpg',
    duration: '3:57',
    category: 'drukarki',
    tags: ['ZD411t', 'ZD611t', 'taśma termotransferowa', 'kalka', 'ribbon', 'wymiana taśmy', 'taśma 74 m'],
    featured: true
  },
  {
    id: '56',
    title: 'Czyszczenie drukarki Zebra ZD411d i ZD611d: głowica, wałek i czujniki',
    description: 'Konserwacja Zebra ZD411d i ZD611d krok po kroku. Głowicę czyścisz nowym pisakiem po każdych 5 rolkach etykiet, od środka do brzegów; ścieżkę etykiet, wałek dociskowy i czujniki w razie potrzeby, patyczkami i ściereczkami lekko zwilżonymi alkoholem izopropylowym o czystości co najmniej 99,7% oraz sprężonym powietrzem z puszki (nie ze sprężarki). Ostrza obcinaka nie czyścisz, przecierasz tylko plastikowe powierzchnie szczeliny bez alkoholu. W odklejaku czyścisz listwę, rolkę dociskową i okienko czujnika. Przed zamknięciem pokrywy odczekaj minutę, aż alkohol odparuje.',
    youtubeId: 'RJi0zyewBGw',
    thumbnail: '/wideo/czyszczenie-zebra-zd411d.jpg',
    duration: '6:19',
    category: 'drukarki',
    tags: ['ZD411d', 'ZD611d', 'czyszczenie drukarki', 'konserwacja', 'czyszczenie głowicy', 'pisak czyszczący', 'alkohol izopropylowy'],
    featured: true
  },
  {
    id: '57',
    title: 'Materiały eksploatacyjne do drukarek kart Zebra ZC100 i ZC300: taśmy, karty PVC i karty czyszczące',
    description: 'Materiały eksploatacyjne do drukarek kart Zebra ZC100 i ZC300: wkłady z taśmą barwiącą, karty PVC oraz karty czyszczące. Do drukowania kart potrzebny jest wkład z taśmą barwiącą, karty i sterownik drukarki zainstalowany na komputerze.',
    youtubeId: 'bA-non0Dj0k',
    thumbnail: '/wideo/materialy-zebra-zc100-zc300.jpg',
    duration: '4:33',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'taśma zebra zc300', 'taśma zebra zc100', 'taśma YMCKO', 'karty PVC', 'karty czyszczące zebra', 'materiały eksploatacyjne zebra'],
    featured: true
  },
  {
    id: '58',
    title: 'Wymiana rolki podajnika kart w drukarce Zebra ZC300',
    description: 'Wymiana rolki podajnika kart w drukarce Zebra ZC300. Nowa rolka to zestaw serwisowy Zebra P1094879-064 (Kit, Feeder Roller). Przy błędzie podawania kart najpierw sprawdza się karty i czyści drukarkę. Wymiana rolki wymaga częściowego demontażu drukarki.',
    youtubeId: 'WtXUGeNWRXE',
    thumbnail: '/wideo/rolka-podajnika-zebra-zc300.jpg',
    duration: '4:24',
    category: 'drukarki',
    tags: ['zebra zc300', 'rolka podajnika zebra zc300', 'wymiana rolki podajnika', 'feeder roller zc300', 'zc300 rolka podajnika', 'P1094879-064', 'drukarka kart zebra', 'drukarka do kart plastikowych'],
    featured: true
  },
  {
    id: '59',
    title: 'Budowa drukarki kart Zebra ZC300: podajnik, wyświetlacz, wskaźniki i złącza',
    description: 'Elementy drukarki kart Zebra ZC300: co znajduje się z przodu, z tyłu i na górze drukarki oraz do czego służy.',
    youtubeId: 'YnasCd-rARg',
    thumbnail: '/wideo/budowa-zebra-zc300.jpg',
    duration: '4:26',
    category: 'drukarki',
    tags: ['zebra zc300', 'drukarka kart zebra', 'budowa drukarki kart', 'zc300 złącza', 'zc300 wskaźniki', 'podajnik kart zebra', 'print touch nfc', 'drukarka kart plastikowych'],
    featured: true
  },
  {
    id: '60',
    title: 'Pierwsze uruchomienie drukarki kart Zebra ZC100 i ZC300: zasilanie, USB, Ethernet i sterownik',
    description: 'Pierwsze uruchomienie drukarek kart Zebra ZC100 i ZC300: podłączenie zasilacza, włączenie drukarki, połączenie z komputerem kablem USB lub z siecią kablem Ethernet oraz instalacja sterownika. Zasilanie i kabel USB podłącza się w obu modelach tak samo. Miejsce pracy drukarki: temperatura od 15 do 35 °C, wilgotność od 20 do 80 % bez kondensacji. Opakowanie drukarki należy zachować, ponieważ jest potrzebne przy wysyłce urządzenia.',
    youtubeId: '9OYkAcwoBY0',
    thumbnail: '/wideo/uruchomienie-zebra-zc100-zc300.jpg',
    duration: '3:08',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'uruchomienie zebra zc300', 'instalacja zebra zc100', 'sterownik zebra zc300', 'sterownik zebra zc100', 'drukarka kart zebra', 'drukarka do kart plastikowych'],
    featured: true
  },
  {
    id: '61',
    title: 'Ręczne podawanie pojedynczych kart w drukarce Zebra ZC100 i ZC300',
    description: 'Ręczne podawanie pojedynczych kart w drukarkach Zebra ZC100 i ZC300. W obu modelach przebiega ono tak samo. Szczelina podawania ręcznego znajduje się z przodu drukarki, bezpośrednio pod podajnikiem kart. Korzysta się z niej, gdy trzeba wydrukować jedną kartę innego rodzaju niż karty w podajniku. Przez tę samą szczelinę wprowadza się kartę czyszczącą podczas czyszczenia drukarki.',
    youtubeId: '2erR1I2QAkk',
    thumbnail: '/wideo/podawanie-reczne-zebra-zc100-zc300.jpg',
    duration: '2:39',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'podawanie ręczne zebra', 'manual feed zebra', 'szczelina podawania ręcznego', 'drukarka kart zebra', 'sterownik zebra zc100', 'karta czyszcząca zebra'],
    featured: true
  },
  {
    id: '62',
    title: 'Wyświetlacz i menu drukarki kart Zebra ZC300: przyciski, ikony i komunikaty',
    description: 'Obsługa wyświetlacza drukarki kart Zebra ZC300. Pod wyświetlaczem znajdują się trzy przyciski funkcyjne; każdy z nich odpowiada symbolowi wyświetlanemu bezpośrednio nad nim, a po zmianie menu zmienia się również funkcja przycisków. Drukarka Zebra ZC100 nie ma wyświetlacza.',
    youtubeId: 'MkprCJxSlSI',
    thumbnail: '/wideo/wyswietlacz-zebra-zc300.jpg',
    duration: '3:45',
    category: 'drukarki',
    tags: ['zebra zc300', 'drukarka kart zebra', 'wyświetlacz zc300', 'menu drukarki zebra', 'zc300 menu', 'drukarka kart plastikowych', 'karty PVC', 'zebra zc300 język polski'],
    featured: true
  },
  {
    id: '63',
    title: 'Drukowanie karty testowej w drukarce kart Zebra ZC100 i ZC300',
    description: 'Drukowanie karty testowej w drukarkach kart Zebra ZC100 i ZC300. Kartę testową drukuje się ze sterownika drukarki, w obu modelach w ten sam sposób.',
    youtubeId: 'RbyIzmDSPFs',
    thumbnail: '/wideo/karta-testowa-zebra-zc100-zc300.jpg',
    duration: '2:25',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'karta testowa zebra', 'karta testowa zc300', 'karta testowa zc100', 'drukowanie karty testowej', 'sterownik zebra zc300', 'preferencje drukowania'],
    featured: true
  },
  {
    id: '64',
    title: 'Wyjmowanie odrzuconej karty z drukarki Zebra ZC100 i ZC300',
    description: 'Wyjmowanie odrzuconej karty z drukarek kart Zebra ZC100 i ZC300. Jeśli podczas drukowania wystąpi błąd, drukarka odrzuca kartę. Miejsce, do którego karta trafia, zależy od wyposażenia drukarki.',
    youtubeId: 'OctL8hy3iQo',
    thumbnail: '/wideo/karta-odrzucona-zebra-zc100-zc300.jpg',
    duration: '2:01',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'odrzucona karta zebra', 'pojemnik odrzutów zebra zc300', 'odbiornik kart zebra', 'zebra zc300 druk dwustronny', 'moduł obracania kart', 'wskaźnik czyszczenia zebra'],
    featured: true
  },
  {
    id: '65',
    title: 'Pakowanie drukarki kart Zebra ZC100 i ZC300 do transportu i wysyłki do serwisu',
    description: 'Przygotowanie i zapakowanie drukarki kart Zebra ZC100 i ZC300 do transportu lub wysyłki do serwisu. W obu modelach procedura jest taka sama. Drukarkę wysyła się i przewozi w oryginalnym opakowaniu. Karton, worek i wkładki należy zachować od chwili rozpakowania drukarki.',
    youtubeId: 'STPBJnAqY-k',
    thumbnail: '/wideo/pakowanie-zebra-zc100-zc300.jpg',
    duration: '2:04',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'pakowanie zebra zc300', 'pakowanie zebra zc100', 'wysyłka drukarki do serwisu', 'transport drukarki kart', 'drukarka kart zebra', 'serwis drukarek kart'],
    featured: true
  },
  {
    id: '66',
    title: 'Usuwanie zaciętej karty z drukarki Zebra ZC100 i ZC300',
    description: 'Usuwanie zaciętej karty z drukarek kart Zebra ZC100 i ZC300. W obu modelach procedura jest taka sama.',
    youtubeId: 'Q0nssePVFAY',
    thumbnail: '/wideo/zaciecie-karty-zebra-zc100-zc300.jpg',
    duration: '2:30',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'zacięta karta zebra', 'zacięcie karty zebra zc300', 'zacięcie karty zebra zc100', 'card jam zebra', 'drukarka kart zebra', 'drukarka do kart plastikowych'],
    featured: true
  },
  {
    id: '24',
    title: 'Rozpakowanie i podłączenie zasilania drukarki kart Zebra ZC100 i ZC300',
    description: 'Rozpakowanie drukarki kart Zebra ZC100 i ZC300, zawartość opakowania, wybór miejsca ustawienia i podłączenie zasilania. W obu modelach procedura jest taka sama. Opakowania nie należy wyrzucać. Karton, worek i wkładki trzeba zachować na wypadek wysyłki drukarki do serwisu lub przewiezienia jej w inne miejsce.',
    youtubeId: 'ByJ3d4kjRL8',
    thumbnail: '/wideo/rozpakowanie-zebra-zc100-zc300.jpg',
    duration: '3:02',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'rozpakowanie zebra zc300', 'rozpakowanie zebra zc100', 'zasilacz zebra zc300', 'instalacja drukarki kart zebra', 'drukarka kart zebra', 'drukarka do kart plastikowych'],
    featured: true
  },
  {
    id: '25',
    title: 'Zakładanie taśmy barwiącej w drukarce kart Zebra ZC100 i ZC300',
    description: 'Zakładanie wkładu z taśmą barwiącą w drukarkach kart Zebra ZC100 i ZC300. W obu modelach procedura jest taka sama. Taśma barwiąca znajduje się we wkładzie z wbudowanym wałkiem czyszczącym karty. Wkład przekazuje drukarce rodzaj taśmy i informację o jej zużyciu, dzięki czemu drukarka wie, kiedy taśma się kończy. Wkłady inne niż Zebra nie są obsługiwane.',
    youtubeId: 'SrsZWpj703g',
    thumbnail: '/wideo/tasma-zebra-zc100-zc300.jpg',
    duration: '2:36',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'taśma zebra zc300', 'taśma zebra zc100', 'zakładanie taśmy zebra', 'wkład z taśmą zebra', 'taśma barwiąca', 'drukarka kart zebra'],
    featured: true
  },
  {
    id: '26',
    title: 'Wkładanie kart PVC do podajnika drukarki Zebra ZC100 i ZC300',
    description: 'Wkładanie kart PVC do podajnika drukarek kart Zebra ZC100 i ZC300. W obu modelach karty wkłada się w ten sam sposób.',
    youtubeId: 'g1ryEuggfqw',
    thumbnail: '/wideo/karty-zebra-zc100-zc300.jpg',
    duration: '3:13',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'karty PVC', 'wkładanie kart zebra', 'podajnik kart zebra', 'karty do drukarki zebra', 'karty z paskiem magnetycznym', 'karty z chipem'],
    featured: true
  },
  {
    id: '27',
    title: 'Czyszczenie drukarki kart Zebra ZC100 i ZC300',
    description: 'Czyszczenie drukarek kart Zebra ZC100 i ZC300 kartą czyszczącą, uruchamiane w sterowniku drukarki. W obu modelach procedura jest taka sama. Karta czyszcząca czyści części niedostępne z zewnątrz: głowicę drukującą, rolki transportowe oraz koder paska magnetycznego w drukarkach z tą opcją. Karty są nasączone alkoholem izopropylowym; zestawy czyszczące Zebra zawierają 2 lub 5 kart (1000 obrazów na kartę). Zalecane czyszczenie należy wykonywać regularnie, ponieważ jest warunkiem zachowania gwarancji fabrycznej.',
    youtubeId: 'gU8xJxHorHI',
    thumbnail: '/wideo/czyszczenie-zebra-zc100-zc300.jpg',
    duration: '3:53',
    category: 'drukarki',
    tags: ['zebra zc100', 'zebra zc300', 'czyszczenie zebra zc300', 'czyszczenie zebra zc100', 'czyszczenie drukarki kart', 'karta czyszcząca zebra', 'czyszczenie głowicy', 'drukarka kart zebra'],
    featured: true
  },
  {
    id: '23',
    title: 'Tryb chroniony (Protected Mode) i EU RED w drukarkach Zebra: hasło i konfiguracja',
    description: 'Drukarki Zebra wprowadzone na rynek w Europie od 1.08.2025 mają fabrycznie włączony tryb chroniony. Film pokazuje, których modeli to dotyczy, co jest fabrycznie wyłączone, jak ustawić hasło w aplikacji Zebra Nucleus Connector i jak włączyć port 9100 oraz strony WWW drukarki.',
    youtubeId: 'j23hH5QW_c8',
    thumbnail: '/wideo/tryb-chroniony-eu-red-zebra.jpg',
    duration: '6:25',
    category: 'drukarki',
    tags: ['EU RED', 'Protected Mode', 'tryb chroniony', 'PrintSecure', 'hasło', 'Nucleus Connector', 'ZD421', 'ZD621', 'ZT411', 'ZQ521', 'port 9100'],
    featured: true
  },
  {
    id: '9',
    title: 'Porty i złącza w Zebra ZD421t',
    description: 'Omówienie portów komunikacyjnych w drukarce termotransferowej Zebra ZD421t: USB Host, USB Device, Ethernet, Serial. Podłączenie i konfiguracja.',
    youtubeId: 'LCzG5DxX9Nk',
    thumbnail: '/zd421t_porty.jpeg',
    duration: '4:15',
    category: 'drukarki',
    tags: ['ZD421t', 'porty', 'USB', 'Ethernet', 'Serial', 'złącza'],
  },
  {
    id: '10',
    title: 'Self-test w Zebra ZD421d / ZD421t - wydruk konfiguracji',
    description: 'Jak wykonać self-test (wydruk testowy) w drukarkach Zebra ZD421d i ZD421t. Sprawdź konfigurację, ustawienia i stan drukarki jednym przyciskiem.',
    youtubeId: '5NEmpFMtZx8',
    thumbnail: '/seltest_zd421d_t.jpeg',
    duration: '2:45',
    category: 'drukarki',
    tags: ['ZD421d', 'ZD421t', 'self-test', 'konfiguracja', 'wydruk testowy'],
  },
  {
    id: '12',
    title: 'Konfiguracja sieci LAN (Ethernet) w drukarkach Zebra ZD411, ZD421, ZD611 i ZD621',
    description: 'Podłączenie drukarki Zebra do sieci przez port Ethernet: przewód UTP i diody portu, adres IP z DHCP lub adres stały, tryb chroniony (Protected Mode) w drukarkach kupionych od 1.08.2025, konfiguracja w Zebra Setup Utilities, raport konfiguracji sieci i strony WWW drukarki.',
    youtubeId: 'toQDjn2_W5U',
    thumbnail: '/wideo/siec-lan-zebra-zd411-zd421-zd611-zd621.jpg',
    duration: '6:07',
    category: 'drukarki',
    tags: ['ZD411', 'ZD421', 'ZD611', 'ZD621', 'LAN', 'Ethernet', 'port Ethernet', 'adres IP', 'DHCP', 'Protected Mode', 'Zebra Setup Utilities'],
  },
  {
    id: '13',
    title: 'Blady wydruk w Zebra ZD421t - jak rozwiązać problem',
    description: 'Rozwiązanie problemu zbyt jasnego, bladego wydruku w drukarce termotransferowej ZD421t. Ustawienia ciemności, prędkości i czyszczenie głowicy.',
    youtubeId: 'mtawoQxhYmU',
    thumbnail: '/blady_wydruk_zd421t.jpeg',
    duration: '4:00',
    category: 'drukarki',
    tags: ['ZD421t', 'blady wydruk', 'jakość druku', 'ciemność', 'darkness'],
  },
  {
    id: '14',
    title: 'Montaż modułu Ethernet w drukarkach Zebra',
    description: 'Jak zamontować moduł sieciowy Ethernet w drukarkach Zebra. Instalacja krok po kroku, podłączenie i konfiguracja połączenia LAN.',
    youtubeId: 'd-CNBSrBzGQ',
    thumbnail: '/motaż_eth.jpeg',
    duration: '6:00',
    category: 'drukarki',
    tags: ['Ethernet', 'montaż', 'moduł sieciowy', 'LAN', 'instalacja'],
  },
  {
    id: '15',
    title: 'Konfiguracja WiFi w Zebra ZD421',
    description: 'Jak skonfigurować połączenie bezprzewodowe WiFi w drukarce Zebra ZD421. Połączenie z siecią WLAN, ustawienia SSID i hasła.',
    youtubeId: 'lF-pJbhYeVM',
    thumbnail: '/wifi_zd421.jpeg',
    duration: '5:30',
    category: 'drukarki',
    tags: ['ZD421', 'WiFi', 'WLAN', 'bezprzewodowe', 'konfiguracja sieci'],
  },
  {
    id: '16',
    title: 'Montaż odklejaka etykiet w Zebra ZD421',
    description: 'Jak zamontować moduł odklejaka etykiet (label dispenser / peel-off) w drukarce Zebra ZD421. Instalacja i konfiguracja krok po kroku.',
    youtubeId: 'hzBiOxz-QbI',
    thumbnail: '/montaż_odklejak_zd421.jpeg',
    duration: '4:30',
    category: 'drukarki',
    tags: ['ZD421', 'odklejak', 'label dispenser', 'peel-off', 'montaż'],
  },
  {
    id: '17',
    title: 'Wymiana głowicy drukującej w Zebra ZD421',
    description: 'Jak wymienić głowicę drukującą w drukarce Zebra ZD421. Instrukcja krok po kroku demontażu starej i montażu nowej głowicy termicznej.',
    youtubeId: 'Q3Mt2LUwm6g',
    thumbnail: '/wymiana_głowicy_zd421.jpeg',
    duration: '5:00',
    category: 'drukarki',
    tags: ['ZD421', 'głowica', 'wymiana głowicy', 'printhead', 'naprawa'],
  },
  {
    id: '19',
    title: 'Wymiana wałka dociskowego w drukarkach Zebra ZD',
    description: 'Instrukcja wymiany wałka dociskowego (platen roller) w drukarkach Zebra serii ZD. Krok po kroku jak bezpiecznie wymienić wałek i przywrócić jakość wydruku.',
    youtubeId: 'jphduV-XSOg',
    thumbnail: '/wymiana_wałka_zd.jpeg',
    duration: '5:00',
    category: 'drukarki',
    tags: ['ZD', 'wałek dociskowy', 'platen roller', 'wymiana', 'jakość wydruku', 'naprawa'],
  },
  {
    id: '22',
    title: 'Zakładanie etykiet w Zebra ZD421t',
    description: 'Jak prawidłowo założyć rolkę etykiet w drukarce termotransferowej Zebra ZD421t. Instrukcja krok po kroku - prowadzenie etykiet przez prowadnice, ustawienie czujnika i zamknięcie pokrywy.',
    youtubeId: '-VtXee8Cn3k',
    thumbnail: '/jak-zalozyc-etykiety-do-drukarki-zebra-zd421t.jpeg',
    duration: '3:30',
    category: 'drukarki',
    tags: ['ZD421t', 'zakładanie etykiet', 'media loading', 'rolka etykiet', 'termotransfer'],
  },
]

const categories = [
  { id: 'wszystkie' as VideoCategory, label: 'Wszystkie', shortLabel: 'Wszystkie', icon: Filter, count: videos.length },
  { id: 'drukarki' as VideoCategory, label: 'Drukarki', shortLabel: 'Drukarki', icon: Printer, count: videos.filter(v => v.category === 'drukarki').length },
  { id: 'terminale' as VideoCategory, label: 'Terminale', shortLabel: 'Terminale', icon: Smartphone, count: videos.filter(v => v.category === 'terminale').length },
  { id: 'skanery' as VideoCategory, label: 'Skanery', shortLabel: 'Skanery', icon: ScanBarcode, count: videos.filter(v => v.category === 'skanery').length },
]

// Modal do odtwarzania video - zoptymalizowany dla mobile
function VideoModal({ video, onClose }: { video: Video; onClose: () => void }) {
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm" 
      onClick={onClose}
    >
      <div className="relative w-full h-full md:h-auto md:max-w-4xl md:p-4" onClick={e => e.stopPropagation()}>
        {/* Close button - większy na mobile */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 rounded-full text-white/90 hover:text-white hover:bg-black/70 transition-all"
        >
          <X className="w-6 h-6" />
        </button>
        
        {/* Video player - pełna szerokość na mobile */}
        <div className="relative w-full h-full md:h-auto md:aspect-video bg-black md:rounded-2xl overflow-hidden flex items-center">
          <iframe
            src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0&playsinline=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 w-full h-full md:rounded-2xl"
          />
        </div>
        
        {/* Video info - ukryte na mobile w trybie pełnoekranowym */}
        <div className="hidden md:block mt-4 text-white px-2">
          <h3 className="text-lg font-semibold mb-1">{video.title}</h3>
          <p className="text-white/60 text-sm line-clamp-2">{video.description}</p>
        </div>
      </div>
    </div>
  )
}

// Karta video - kompaktowa na mobile
function VideoCard({ video, onClick, featured = false }: { video: Video; onClick: () => void; featured?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`group relative flex flex-col bg-white rounded-xl overflow-hidden border border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all duration-300 text-left active:scale-[0.98] ${
        featured ? 'md:col-span-2' : ''
      }`}
    >
      {/* Thumbnail */}
      <div className="relative bg-gradient-to-br from-slate-800 to-slate-900 aspect-video">
        {/* Thumbnail image - zoptymalizowane z Next.js Image */}
        {video.thumbnail && !video.thumbnail.includes('placeholder') ? (
          <Image 
            src={video.thumbnail} 
            alt={video.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover"
            loading="lazy"
            quality={75}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-indigo-600/20" />
        )}
        
        {/* Play button overlay - mniejszy na mobile */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 bg-white/95 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
            <Play className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-gray-900 ml-0.5" fill="currentColor" />
          </div>
        </div>
        
        {/* Duration badge */}
        <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 text-white text-[10px] sm:text-xs font-medium rounded flex items-center gap-1">
          <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
          {video.duration}
        </div>
        
        {/* Featured badge */}
        {featured && (
          <div className="absolute top-2 right-2 px-2 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] sm:text-xs font-bold rounded-full">
            ⭐ Polecane
          </div>
        )}
        
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
      </div>
      
      {/* Content - kompaktowy na mobile */}
      <div className="p-3 sm:p-4">
        <h3 className={`font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 text-sm sm:text-base ${
          featured ? 'md:text-lg' : ''
        }`}>
          {video.title}
        </h3>
        
        {/* Opis - ukryty na mobile */}
        <p className="hidden sm:line-clamp-2 text-gray-500 text-xs sm:text-sm mt-1">
          {video.description}
        </p>
        
        {/* Tags - mniej tagów na mobile */}
        <div className="flex flex-wrap gap-1 mt-2">
          {video.tags.slice(0, 2).map((tag, idx) => (
            <span key={idx} className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-[10px] sm:text-xs rounded">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </button>
  )
}

export default function VideoTutorialsPage() {
  const [activeCategory, setActiveCategory] = useState<VideoCategory>('wszystkie')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)

  const filteredVideos = videos.filter(video => {
    const matchesCategory = activeCategory === 'wszystkie' || video.category === activeCategory
    const matchesSearch = searchQuery === '' || 
      video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      video.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      video.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCategory && matchesSearch
  })

  const featuredVideos = filteredVideos.filter(v => v.featured)
  const regularVideos = filteredVideos.filter(v => !v.featured)

  return (
    <>
      {/* Schema.org VideoObject */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Poradniki wideo Zebra - Kalibracja, konfiguracja, naprawa',
            description: 'Poradniki wideo do drukarek Zebra od autoryzowanego serwisu',
            numberOfItems: videos.length,
            itemListElement: videos.map((video, idx) => ({
              '@type': 'VideoObject',
              position: idx + 1,
              name: video.title,
              description: video.description,
              thumbnailUrl: `https://img.youtube.com/vi/${video.youtubeId}/maxresdefault.jpg`,
              uploadDate: video.dodano ?? '2025-01-01',
              duration: `PT${video.duration.replace(':', 'M')}S`,
              contentUrl: `https://www.youtube.com/watch?v=${video.youtubeId}`,
              embedUrl: `https://www.youtube.com/embed/${video.youtubeId}`,
              publisher: {
                '@type': 'Organization',
                name: 'TAKMA - Serwis Zebra',
                url: 'https://www.serwis-zebry.pl',
                logo: {
                  '@type': 'ImageObject',
                  url: 'https://www.serwis-zebry.pl/takma_logo_1.png'
                }
              }
            }))
          })
        }}
      />
      
      {/* Schema.org FAQPage */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'Jak skalibrować drukarkę Zebra ZD220 / ZD230?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Aby skalibrować drukarkę Zebra ZD220 lub ZD230, włącz ją i poczekaj, aż dioda STATUS zaświeci na zielono. Przytrzymaj przycisk Feed i puść go, gdy dioda mignie dwa razy. Drukarka wysunie kilka etykiet i zmierzy ich długość oraz przerwę. Nie trzymaj przycisku do trzech mignięć, bo to przywraca ustawienia fabryczne.'
                }
              },
              {
                '@type': 'Question',
                name: 'Dlaczego drukarka Zebra drukuje blado?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Blady wydruk może być spowodowany: zbyt niskim ustawieniem ciemności (darkness), za szybką prędkością druku, zużytą głowicą drukującą lub nieodpowiednimi etykietami. Zwiększ wartość darkness lub wyczyść głowicę alkoholem izopropylowym.'
                }
              },
              {
                '@type': 'Question',
                name: 'Jak zrobić reset fabryczny terminala Zebra TC52?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'W terminalu TC52 dostępne są dwa rodzaje resetów: Enterprise Reset (zachowuje dane firmowe) i Factory Reset (usuwa wszystko). Aby wykonać reset, wejdź w Ustawienia → System → Opcje resetowania lub użyj kombinacji przycisków podczas uruchamiania urządzenia.'
                }
              },
              {
                '@type': 'Question',
                name: 'Jak skonfigurować DataWedge w terminalach Zebra?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'DataWedge to aplikacja Zebra do konfiguracji skanowania kodów. Otwórz aplikację DataWedge, utwórz nowy profil, przypisz go do swojej aplikacji i skonfiguruj format wyjściowy (Keyboard, Intent, IP). Możesz też ustawić prefiksy, sufiksy i typ kodów do skanowania.'
                }
              },
              {
                '@type': 'Question',
                name: 'Jak sparować skaner Bluetooth Zebra z cradle\'em?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Aby sparować skaner bezprzewodowy (np. DS2278, DS3678) ze stacją bazową, zeskanuj kod parowania znajdujący się na spodzie cradle\'a lub w instrukcji. Skaner potwierdzi połączenie sygnałem dźwiękowym. W razie problemów wykonaj reset skanera i powtórz procedurę.'
                }
              },
              {
                '@type': 'Question',
                name: 'Jak skonfigurować tablet Zebra ET40/ET45 do sieci WiFi?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Wejdź w Ustawienia → Sieć i internet → WiFi. Włącz WiFi i wybierz swoją sieć z listy. Wprowadź hasło i zapisz. Dla sieci firmowych (WPA2-Enterprise) może być wymagana konfiguracja certyfikatów lub integracja z MDM (Mobile Device Management).'
                }
              },
              {
                '@type': 'Question',
                name: 'Jak często wymieniać głowicę drukującą w drukarce Zebra?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Żywotność głowicy drukującej wynosi średnio 1-3 miliony cm wydruku. Regularne czyszczenie alkoholem izopropylowym przedłuża jej żywotność. Wymiana jest konieczna gdy pojawiają się białe pionowe linie lub trwałe smugi na wydruku.'
                }
              }
            ]
          })
        }}
      />
      
      {/* Schema.org BreadcrumbList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Strona główna',
                item: 'https://www.serwis-zebry.pl'
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Poradniki wideo',
                item: 'https://www.serwis-zebry.pl/poradniki-wideo'
              }
            ]
          })
        }}
      />

      <div className="min-h-screen bg-gray-50">
        <Header currentPage="other" />

        {/* Breadcrumb - kompaktowy */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-3">
            <nav className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-gray-500">
              <Link href="/" className="hover:text-blue-600">Strona główna</Link>
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400" />
              <span className="text-gray-900 font-medium">Poradniki wideo</span>
            </nav>
          </div>
        </div>

        {/* Hero - kompaktowy na mobile */}
        <section className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 py-8 sm:py-12 md:py-16 overflow-hidden">
          {/* Background elements - ukryte na mobile */}
          <div className="hidden sm:block absolute inset-0 overflow-hidden">
            <div className="absolute top-0 left-1/4 w-64 h-64 md:w-96 md:h-96 bg-blue-600/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-0 right-1/4 w-64 h-64 md:w-96 md:h-96 bg-indigo-600/20 rounded-full blur-[100px]" />
          </div>

          <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
            {/* Badge - mniejszy na mobile */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-4 sm:mb-6">
              <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />
              <span className="text-xs sm:text-sm font-medium text-white/90">Poradniki video</span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 sm:mb-4 leading-tight">
              Naucz się sam,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
                napraw szybciej
              </span>
            </h1>

            <p className="text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl mx-auto mb-6 sm:mb-8 leading-relaxed px-2">
              Poradniki video od autoryzowanego serwisu Zebra. Kalibracja, konfiguracja, 
              rozwiązywanie problemów - krok po kroku.
            </p>

            {/* Search bar - pełna szerokość na mobile */}
            <div className="max-w-md mx-auto px-2">
              <div className="relative">
                <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Szukaj poradnika..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 sm:pl-11 pr-3 sm:pr-4 py-3 sm:py-3.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white text-sm sm:text-base placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Stats - kompaktowe na mobile */}
            <div className="flex justify-center gap-6 sm:gap-10 mt-6 sm:mt-10">
              <div className="text-center">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">{videos.length}</div>
                <div className="text-[10px] sm:text-xs text-slate-400">Poradników</div>
              </div>
              <div className="text-center">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">3</div>
                <div className="text-[10px] sm:text-xs text-slate-400">Kategorie</div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories filter - horizontal scroll na mobile */}
        <section className="sticky top-0 z-30 bg-white border-b border-gray-200 py-2.5 sm:py-3">
          <div className="max-w-6xl mx-auto px-3 sm:px-4">
            <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0 sm:overflow-visible sm:justify-center scrollbar-hide">
              {categories.map((cat) => {
                const Icon = cat.icon
                const isActive = activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                      isActive
                        ? 'bg-gray-900 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="sm:inline">{cat.shortLabel}</span>
                    <span className={`text-[10px] sm:text-xs px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-white/20' : 'bg-gray-200'
                    }`}>
                      {cat.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Videos grid - 2 kolumny na mobile */}
        <section className="py-4 sm:py-8 md:py-12">
          <div className="max-w-6xl mx-auto px-3 sm:px-4">
            {filteredVideos.length === 0 ? (
              <div className="text-center py-12 sm:py-16">
                <PlayCircle className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1 sm:mb-2">Brak wyników</h3>
                <p className="text-gray-500 text-sm">Nie znaleziono poradników pasujących do wyszukiwania.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
                {/* Featured videos first */}
                {featuredVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    featured
                    onClick={() => setSelectedVideo(video)}
                  />
                ))}
                {/* Regular videos */}
                {regularVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    onClick={() => setSelectedVideo(video)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SEO Content Section */}
        <section className="py-8 sm:py-12 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 text-center">
              Poradniki wideo do urządzeń Zebra
            </h2>
            
            <div className="prose prose-sm sm:prose max-w-none text-gray-600">
              <p className="mb-4">
                Nasze <strong>poradniki wideo</strong> to kompleksowe instrukcje obsługi i naprawy urządzeń Zebra - 
                <strong>drukarek etykiet, terminali mobilnych, skanerów kodów kreskowych i tabletów przemysłowych</strong>. 
                Materiały przygotowane przez <strong>autoryzowany serwis Zebra</strong> zawierają szczegółowe wyjaśnienia 
                krok po kroku, dzięki którym samodzielnie rozwiążesz najczęstsze problemy.
              </p>
              
              <div className="grid sm:grid-cols-2 gap-4 sm:gap-6 my-6">
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-base flex items-center gap-2">
                    <Printer className="w-4 h-4 text-blue-600" />
                    Drukarki etykiet
                  </h3>
                  <p className="text-sm text-gray-600">
                    <strong>Kalibracja czujnika mediów</strong> w ZD220, ZD230, ZD420, ZD421. Wymiana głowicy drukującej, 
                    konfiguracja WiFi i Ethernet, montaż odklejaka etykiet i cuttera. Rozwiązywanie problemów z wydrukiem.
                  </p>
                </div>
                
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-base flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-blue-600" />
                    Terminale mobilne
                  </h3>
                  <p className="text-sm text-gray-600">
                    <strong>Konfiguracja DataWedge</strong> w TC52, TC72, TC21, MC3300. Reset fabryczny (Factory/Enterprise Reset), 
                    aktualizacja systemu Android, wymiana baterii i rozwiązywanie problemów z ekranem dotykowym.
                  </p>
                </div>
                
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-base flex items-center gap-2">
                    <ScanBarcode className="w-4 h-4 text-blue-600" />
                    Skanery kodów
                  </h3>
                  <p className="text-sm text-gray-600">
                    <strong>Parowanie skanerów Bluetooth</strong> DS2208, DS3678, DS8178, LI3678. Konfiguracja z cradle'em, 
                    programowanie kodami konfiguracyjnymi, reset skanera i rozwiązywanie problemów z połączeniem.
                  </p>
                </div>
                
                <div className="bg-gray-50 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-base flex items-center gap-2">
                    <Tablet className="w-4 h-4 text-blue-600" />
                    Tablety przemysłowe
                  </h3>
                  <p className="text-sm text-gray-600">
                    <strong>Konfiguracja tabletów</strong> ET40, ET45, ET51, ET56, L10. Połączenie WiFi i GSM/LTE, 
                    stacje dokujące, zarządzanie MDM i rozwiązywanie problemów z ładowaniem i baterią.
                  </p>
                </div>
              </div>
              
              <p className="mb-4">
                Wszystkie poradniki obejrzysz <strong>bez rejestracji</strong>. 
                Filmy dotyczą najpopularniejszych modeli: drukarki <strong>ZD220, ZD230, ZD421, ZT410</strong>, 
                terminale <strong>TC52, TC72, MC3300</strong>, skanery <strong>DS2208, DS3678</strong> 
                i tablety <strong>ET40, ET45</strong>. Regularnie dodajemy nowe materiały!
              </p>
              
              <p className="text-sm text-gray-500">
                Jeśli mimo obejrzenia poradnika problem nadal występuje, skorzystaj z naszego <Link href="/" className="text-blue-600 hover:underline">ChatAI do diagnostyki</Link> lub 
                zgłoś urządzenie do <Link href="/#formularz" className="text-blue-600 hover:underline">autoryzowanego serwisu gwarancyjnego Zebra</Link>. 
                Oferujemy naprawy z odbiorem kurierem z całej Polski.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ SEO Section */}
        <section className="py-8 sm:py-12 bg-gray-50 border-t border-gray-200">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">
              Najczęściej zadawane pytania o urządzenia Zebra
            </h2>
            
            <div className="space-y-3 sm:space-y-4">
              {/* Drukarki */}
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Jak skalibrować drukarkę Zebra ZD220 / ZD230?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  Aby skalibrować drukarkę Zebra ZD220 lub ZD230, włącz ją i poczekaj, aż dioda STATUS zaświeci na zielono.
                  Przytrzymaj przycisk Feed i puść go, gdy dioda mignie dwa razy. Drukarka wysunie kilka etykiet i zmierzy ich długość oraz przerwę.
                  Nie trzymaj przycisku do trzech mignięć, bo to przywraca ustawienia fabryczne.
                </p>
              </details>
              
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Dlaczego drukarka Zebra drukuje blado?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  Blady wydruk może być spowodowany: zbyt niskim ustawieniem ciemności (darkness), 
                  za szybką prędkością druku, zużytą głowicą drukującą lub nieodpowiednimi etykietami. 
                  Zwiększ wartość darkness lub wyczyść głowicę alkoholem izopropylowym.
                </p>
              </details>
              
              {/* Terminale */}
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Jak zrobić reset fabryczny terminala Zebra TC52?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  W terminalu TC52 dostępne są dwa rodzaje resetów: Enterprise Reset (zachowuje dane firmowe) i Factory Reset (usuwa wszystko). 
                  Aby wykonać reset, wejdź w Ustawienia → System → Opcje resetowania lub użyj kombinacji przycisków podczas uruchamiania urządzenia.
                </p>
              </details>
              
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Jak skonfigurować DataWedge w terminalach Zebra?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  DataWedge to aplikacja Zebra do konfiguracji skanowania kodów. Otwórz aplikację DataWedge, utwórz nowy profil, 
                  przypisz go do swojej aplikacji i skonfiguruj format wyjściowy (Keyboard, Intent, IP). 
                  Możesz też ustawić prefiksy, sufiksy i typ kodów do skanowania.
                </p>
              </details>
              
              {/* Skanery */}
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Jak sparować skaner Bluetooth Zebra z cradle'em?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  Aby sparować skaner bezprzewodowy (np. DS2278, DS3678) ze stacją bazową, zeskanuj kod parowania znajdujący się 
                  na spodzie cradle'a lub w instrukcji. Skaner potwierdzi połączenie sygnałem dźwiękowym. 
                  W razie problemów wykonaj reset skanera i powtórz procedurę.
                </p>
              </details>
              
              {/* Tablety */}
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Jak skonfigurować tablet Zebra ET40/ET45 do sieci WiFi?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  Wejdź w Ustawienia → Sieć i internet → WiFi. Włącz WiFi i wybierz swoją sieć z listy. 
                  Wprowadź hasło i zapisz. Dla sieci firmowych (WPA2-Enterprise) może być wymagana konfiguracja certyfikatów 
                  lub integracja z MDM (Mobile Device Management).
                </p>
              </details>
              
              <details className="bg-white rounded-xl p-4 border border-gray-200 group">
                <summary className="font-medium text-gray-900 cursor-pointer list-none flex justify-between items-center text-sm sm:text-base">
                  Jak często wymieniać głowicę drukującą w drukarce Zebra?
                  <ChevronRight className="w-5 h-5 text-gray-400 group-open:rotate-90 transition-transform flex-shrink-0" />
                </summary>
                <p className="mt-3 text-sm text-gray-600">
                  Żywotność głowicy drukującej wynosi średnio 1-3 miliony cm wydruku. Regularne czyszczenie alkoholem izopropylowym 
                  przedłuża jej żywotność. Wymiana jest konieczna gdy pojawiają się białe pionowe linie lub trwałe smugi na wydruku.
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* CTA - kompaktowy na mobile */}
        <section className="py-8 sm:py-12 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-gray-900 mb-2 sm:mb-3">
              Nie znalazłeś rozwiązania?
            </h2>
            <p className="text-gray-600 text-sm sm:text-base mb-4 sm:mb-6 max-w-xl mx-auto">
              Skorzystaj z ChatAI lub zgłoś urządzenie do autoryzowanego serwisu gwarancyjnego Zebra.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <Link
                href="/"
                className="px-5 py-2.5 sm:px-6 sm:py-3 bg-gray-900 text-white text-sm sm:text-base font-medium rounded-xl hover:bg-gray-800 transition-colors"
              >
                Zapytaj ChatAI
              </Link>
              <Link
                href="/#formularz"
                className="px-5 py-2.5 sm:px-6 sm:py-3 bg-white text-gray-900 text-sm sm:text-base font-medium rounded-xl border border-gray-300 hover:bg-gray-50 transition-colors"
              >
                Zgłoś naprawę
              </Link>
            </div>
          </div>
        </section>

        {/* Footer - kompaktowy */}
        <footer className="bg-gray-900 text-white py-4 sm:py-6">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <nav aria-label="Skróty" className="mb-3 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs sm:text-sm">
              <a href="/sklep/drukarki-etykiet" className="text-gray-300 hover:text-white">Drukarki etykiet Zebra</a>
              <a href="/instrukcje" className="text-gray-300 hover:text-white">Instrukcje</a>
              <a href="/blog" className="text-gray-300 hover:text-white">Blog</a>
              <a href="/kontakt" className="text-gray-300 hover:text-white">Kontakt</a>
            </nav>
            <p className="text-gray-500 text-[10px] sm:text-xs">
              © 2025-2026 TAKMA - Serwis Zebra. Wszystkie prawa zastrzeżone.
            </p>
          </div>
        </footer>

        {/* Video Modal */}
        {selectedVideo && (
          <VideoModal video={selectedVideo} onClose={() => setSelectedVideo(null)} />
        )}
      </div>

      {/* Custom scrollbar hide for mobile filters */}
      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </>
  )
}
