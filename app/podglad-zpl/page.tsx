import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PodgladZpl from '@/components/podglad-zpl/PodgladZpl'

const URL_STRONY = 'https://www.serwis-zebry.pl/podglad-zpl'

export const metadata: Metadata = {
  title: 'Podgląd etykiet ZPL online',
  description:
    'Wklej kod ZPL i zobacz etykietę bez drukarki: tekst, kody kreskowe, QR, polskie znaki, 203 i 300 dpi. Podgląd działa w przeglądarce, kod nie trafia na serwer.',
  keywords: [
    'podgląd zpl',
    'zpl viewer',
    'zpl online',
    'podgląd etykiety zpl',
    'zpl preview',
    'zpl do png',
    'zpl do pdf',
    'labelary po polsku',
    'kod zpl drukarka zebra',
    'zpl polskie znaki ci28',
  ],
  alternates: { canonical: URL_STRONY },
  openGraph: {
    title: 'Podgląd etykiet ZPL online',
    description: 'Wklej kod ZPL i zobacz etykietę przed wydrukiem. Działa w przeglądarce, kod nie trafia na serwer.',
    url: URL_STRONY,
    siteName: 'TAKMA - Autoryzowany Serwis Zebra',
    locale: 'pl_PL',
    type: 'website',
  },
}

const PYTANIA = [
  {
    q: 'Dlaczego zamiast polskich liter drukują się krzaki?',
    a: 'Brakuje ^CI28 zaraz po ^XA. Bez niego drukarka czyta tekst w starej stronie kodowej 850 i z „ą” robi dwa dziwne znaki. Podgląd pokazuje to tak samo jak drukarka, więc od razu widać, czy poprawka zadziałała.',
  },
  {
    q: 'W podglądzie wszystko się mieści, a na wydruku etykieta jest przesunięta. Co sprawdzić?',
    a: 'Najpierw ^PW (szerokość druku) i ^LH (punkt zerowy) w kodzie. Jeśli tu jest dobrze, przyczyna leży zwykle w drukarce: nieskalibrowany czujnik etykiet, źle ustawiony rozmiar w sterowniku albo zużyty wałek dociskowy.',
  },
  {
    q: 'Kod kreskowy z podglądu nie chce się zeskanować z wydruku',
    a: 'Przy 203 dpi moduł ^BY1 daje kreski o szerokości jednego punktu, czyli bardzo cienkie. Spróbuj ^BY2 albo ^BY3. Jeśli na wydruku widać jasne pionowe pasy, które nie występują w podglądzie, głowica drukująca ma uszkodzone punkty.',
  },
  {
    q: 'Czy mogę wkleić plik .prn zapisany ze sterownika?',
    a: 'Tak, jeśli sterownik ZDesigner zapisał go w języku ZPL. Kliknij „Otwórz plik” albo wklej treść. Plików w EPL i CPCL (starsze modele LP, TLP i drukarki mobilne w trybie CPCL) podgląd nie obsługuje.',
  },
  {
    q: 'Czy kod etykiety trafia na Wasz serwer?',
    a: 'Nie. Etykietę rysuje skrypt w Twojej przeglądarce. Strona zapamiętuje tylko ostatni kod i ustawienia w pamięci przeglądarki na tym komputerze.',
  },
]

const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Strona główna', item: 'https://www.serwis-zebry.pl' },
        { '@type': 'ListItem', position: 2, name: 'Podgląd etykiet ZPL', item: URL_STRONY },
      ],
    },
    {
      '@type': 'WebApplication',
      name: 'Podgląd etykiet ZPL',
      url: URL_STRONY,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Przeglądarka internetowa',
      inLanguage: 'pl',
      description:
        'Podgląd etykiet w języku ZPL drukarek Zebra: tekst, ramki, grafiki, kody Code 128, Code 39, EAN, QR, DataMatrix i PDF417. Rysowanie w przeglądarce, eksport do PNG i PDF.',
      provider: { '@type': 'Organization', name: 'TAKMA - Autoryzowany Serwis Zebra', url: 'https://www.serwis-zebry.pl' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: PYTANIA.map((p) => ({
        '@type': 'Question',
        name: p.q,
        acceptedAnswer: { '@type': 'Answer', text: p.a },
      })),
    },
  ],
}

export default function PodgladZplPage() {
  return (
    <div className="min-h-screen bg-[#f4f4f1]">
      <Header currentPage="other" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <main className="max-w-[1440px] mx-auto px-3 sm:px-6 pb-12">
        <div className="pt-6 pb-4 sm:pt-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0a1228]">Podgląd etykiet ZPL</h1>
          <p className="mt-2 max-w-3xl text-[15px] text-[#586174]">
            Wklej kod ZPL, a podgląd etykiety odświeży się od razu. Strona niczego nie wysyła na serwer: etykietę rysuje
            Twoja przeglądarka, więc adresy i numery przesyłek zostają u Ciebie.
          </p>
        </div>

        <PodgladZpl />

        <div className="mt-10 grid gap-10 lg:grid-cols-2 text-[15px] leading-relaxed text-[#2b3345]">
          <section>
            <h2 className="text-lg font-bold text-[#0a1228] mb-2">Co pokazuje podgląd</h2>
            <p>
              Pola tekstowe, ramki, linie, grafiki ^GF oraz kody kreskowe: Code 128, Code 39, EAN-13, EAN-8, UPC-A, QR,
              DataMatrix i PDF417. Ustawiasz gęstość drukarki (152, 203, 300 albo 600 dpi) i rozmiar etykiety. Przy kilku
              etykietach w jednym kodzie albo przy ^PQ z numeracją ^SN przełączasz się między kolejnymi.
            </p>
            <p className="mt-3">
              Pod edytorem pojawiają się uwagi do kodu: brak ^XZ albo ^FS, polecenia, których drukarka nie zna, pola
              wychodzące poza etykietę i polskie znaki bez ^CI28. Kliknięcie numeru linii przenosi do miejsca w kodzie.
            </p>

            <h2 className="text-lg font-bold text-[#0a1228] mt-8 mb-2">Czym podgląd różni się od wydruku</h2>
            <p>
              Drukarka Zebra pisze czcionką CG Triumvirate, a podgląd używa podobnej Roboto Condensed, więc napisy mogą
              być przesunięte o kilka punktów. Kody kreskowe i QR rysujemy co do punktu. Czcionki bitmapowe A–H są
              przybliżone, a kilku rzadkich kodów (np. MaxiCode, Codabar) podgląd jeszcze nie rysuje. Przed dużym
              nakładem wydrukuj jedną etykietę na próbę.
            </p>

            <div className="mt-8 rounded-md border border-[#d6d6d0] bg-white p-4">
              <p className="font-semibold text-[#0a1228]">Drukarka drukuje inaczej niż podgląd albo nie drukuje wcale?</p>
              <p className="mt-1">
                Jesteśmy autoryzowanym serwisem Zebra. Sprawdzimy głowicę, czujniki i ustawienia drukarki.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                <Link href="/#formularz" className="font-semibold text-[#0a1228] underline">
                  Zgłoś drukarkę do naprawy
                </Link>
                <Link href="/serwis-drukarek-zebra" className="text-[#0a1228] underline">
                  Serwis drukarek Zebra
                </Link>
                <Link href="/sterowniki" className="text-[#0a1228] underline">
                  Sterowniki ZDesigner
                </Link>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold text-[#0a1228] mb-2">Najczęstsze pytania</h2>
            <div className="divide-y divide-[#e3e3dd] border-y border-[#e3e3dd]">
              {PYTANIA.map((p) => (
                <details key={p.q} className="group py-3">
                  <summary className="cursor-pointer font-semibold text-[#0a1228] list-none flex justify-between gap-4">
                    <span>{p.q}</span>
                    <span aria-hidden="true" className="text-[#586174] group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="mt-2">{p.a}</p>
                </details>
              ))}
            </div>
            <p className="mt-6 text-sm text-[#586174]">
              Zebra i ZPL to znaki towarowe Zebra Technologies Corp. Podgląd nie jest powiązany z Labelary.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
