import Image from 'next/image'
import Link from 'next/link'
import {
  FileText,
  Wrench,
  ExternalLink,
  Layers,
  Printer,
  Phone,
  ChevronDown,
  ArrowRight,
} from 'lucide-react'
import content from '@/lib/terminal-content.json'

const box = 'mb-6 scroll-mt-24 rounded-xl border border-gray-200 bg-white p-5 sm:p-7'

const ZALETY = [
  {
    tytul: 'Ekran 6″ Full HD i procesor Qualcomm Dragonwing Q-6690',
    opis: 'Duży, czytelny ekran 6 cali (2160 × 1080) pozwala wygodnie obsługiwać aplikacje magazynowe WMS, listy kompletacyjne i formularze bez ciągłego przewijania. Za płynną pracę systemu Android odpowiada nowy procesor Qualcomm Dragonwing Q-6690 (do 2,0 GHz), dostępny w konfiguracjach 6/64 GB oraz 8/128 GB pod bardziej rozbudowane systemy i pracę offline.',
    obraz: '/sklep_photo/urzadzenia/tc201-opis-ekran.webp',
    alt: 'Terminal mobilny Zebra TC201 — ekran 6 cali Full HD i nowoczesna obudowa',
  },
  {
    tytul: 'Skaner dopasowany do hali: SR500 lub daleki zasięg AC670',
    opis: 'Do codziennego, szybkiego odczytu kodów 1D/2D z ręki podczas przyjęć, pakowania i inwentaryzacji służy standardowy moduł SR500. Gdy operatorzy skanują etykiety na wysokich regałach lub z wózka widłowego, wybierz wariant z modułem dalekiego zasięgu AC670 (do 30 m wg producenta). W ofercie jest też konfiguracja bez skanera (TC201G-3N306BA00-A6).',
    obraz: '/sklep_photo/urzadzenia/tc201-opis-skaner-v2.webp',
    alt: 'Zbliżenie na wbudowany moduł skanera kodów 1D/2D w terminalu Zebra TC201',
  },
  {
    tytul: 'Wi-Fi 7 w magazynie, 5G w terenie',
    opis: 'Zebra TC201 występuje w dwóch rodzinach łączności: WLAN (Wi-Fi 7, numery PN TC2010-*) do pracy wewnątrz magazynu i sklepu oraz WWAN (5G + Wi-Fi 7, PN TC201G-*) dla kurierów, serwisantów i pracy na placu składowym. Wszystkie 13 wersji wyposażono w Bluetooth 6.0 do sprawnego parowania z drukarkami mobilnymi i akcesoriami.',
    obraz: '/sklep_photo/urzadzenia/tc201-opis-lacznosc.webp',
    alt: 'Kurier z terminalem mobilnym Zebra TC201 z łącznością 5G przy rampie załadunkowej',
  },
  {
    tytul: 'Wymienna bateria 3800 lub 5200 mAh i funkcja hot swap',
    opis: 'Akumulatory serii BTRY-TC2L pozwalają dopasować czas pracy do długości zmiany — 3800 mAh na standardowy dzień lub 5200 mAh przy intensywnym skanowaniu. W konfiguracjach z funkcją hot swap (TC2010-083P4BA11-A6 i TC201G-383P4BA11-A6) wymienisz rozładowaną baterię bez wyłączania terminala i bez przerywania sesji w aplikacji WMS.',
    obraz: '/sklep_photo/urzadzenia/tc201-opis-bateria.webp',
    alt: 'Zebra TC201 z wymiennym akumulatorem BTRY-TC2L 3800 / 5200 mAh',
  },
  {
    tytul: 'Odporność IP65 / IP68 na kurz, wilgoć i mróz',
    opis: 'Uszczelniona obudowa spełnia normy IP65 i IP68 oraz pracuje w szerokim zakresie temperatur od −20°C do +50°C. Terminal bez problemu radzi sobie w zapylonych halach, na rampach rozładunkowych i w deszczu na placu — zaprojektowany do wieloletniej pracy zmianowej, a nie delikatnego traktowania jak konsumencki smartfon.',
    obraz: '/sklep_photo/urzadzenia/tc201-opis-odpornosc.webp',
    alt: 'Wzmocniony terminal Zebra TC201 odporny na wodę i kurz w standardzie IP65/IP68',
  },
  {
    tytul: 'Zgodność z akcesoriami TC22/TC27 i gotowość pod WMS',
    opis: 'Firmy rozbudowujące flotę po TC22 i TC27 wykorzystają 53 z 95 akcesoriów — w tym akumulatory BTRY-TC2L, uchwyt pistoletowy TRG-TC2L-SNP1-01, pasek na dłoń i kaburę. Dedykowane do TC201 są stacje dokujące serii CRD-TCVT*, osłona SG-TCVT-BOOT-01 oraz szkło ekranu. Wbudowany Zebra DataWedge przekazuje skan prosto do WMS/ERP jako wpis klawiatury lub Android Intent.',
    obraz: '/sklep_photo/urzadzenia/tc201-opis-akcesoria-v2.webp',
    alt: 'Oryginalna stacja dokująca CRD-TCVT-1D i osłona ochronna SG-TCVT-BOOT-01 do Zebra TC201',
  },
]

interface TerminalSectionsProps {
  model?: string
  product?: Pick<typeof content.product, 'specs' | 'verified' | 'verified_label'> & { intro?: string; spec_source?: string }
  features?: Array<{ tytul: string; opis: string; obraz: string; alt: string; contain?: boolean }>
}

export default function TerminalSections({ model = 'TC201', product = content.product, features = ZALETY }: TerminalSectionsProps = {}) {

  return (
    <>
      <section id="opis" aria-labelledby="opis-heading" className={box}>
        <h2 id="opis-heading" className="mb-5 text-lg font-bold tracking-tight text-gray-900 sm:text-xl">
          Najważniejsze funkcje i zalety Zebra {model}
        </h2>

        {/* Naprzemienny układ wizualny (tekst ↔ zdjęcie), spokojny rytm bez ścian tekstu i tabelek */}
        <div className="space-y-4 sm:space-y-5">
          {features.map((z, i) => {
            const obrazPoLewej = i % 2 === 1
            return (
              <div
                key={z.tytul}
                className="grid items-stretch gap-4 sm:gap-5 md:grid-cols-12"
              >
                <div
                  className={`flex flex-col justify-center rounded-2xl bg-gray-50 p-6 sm:p-8 md:col-span-7 ${
                    obrazPoLewej ? 'md:order-2' : 'md:order-1'
                  }`}
                >
                  <h3 className="text-base font-bold leading-snug text-gray-900 sm:text-lg">
                    {z.tytul}
                  </h3>
                  <p className="mt-2.5 text-justify text-sm leading-relaxed text-gray-600">
                    {z.opis}
                  </p>
                </div>

                <div
                  className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-gray-900 md:col-span-5 md:aspect-auto md:min-h-[240px] ${
                    obrazPoLewej ? 'md:order-1' : 'md:order-2'
                  }`}
                >
                  <Image
                    src={z.obraz}
                    alt={z.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 420px"
                    className={z.contain ? 'object-contain bg-white p-5' : 'object-cover'}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section id="specyfikacja" aria-labelledby="specyfikacja-heading" className={box}>
        <h2 id="specyfikacja-heading" className="mb-4 text-lg font-bold text-gray-900 sm:text-xl">
          Specyfikacja techniczna Zebra {model}
        </h2>
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Specyfikacja techniczna Zebra {model}</caption>
          <tbody>
            {product.specs.map((spec) => (
              <tr key={spec.name} className="border-b border-gray-100 last:border-0 even:bg-gray-50">
                <th
                  scope="row"
                  className="w-[38%] break-words px-3 py-2.5 align-top font-medium text-gray-600 sm:w-1/3"
                >
                  {spec.name}
                </th>
                <td className="break-words px-3 py-2.5 text-gray-900">{spec.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 border-t border-gray-100 pt-3 text-xs leading-relaxed text-gray-500">
          Dane techniczne zweryfikowano{' '}
          <time dateTime={product.verified}>{product.verified_label}</time> przez TAKMA —
          autoryzowanego partnera serwisowego Zebra Technologies (Premier Partner, Repair
          Specialist) na podstawie{' '}
          <a
            className="underline hover:text-gray-800"
            href={product.spec_source || "https://www.zebra.com/us/en/products/spec-sheets/mobile-computers/handheld/tc201.html"}
          >
            specyfikacji producenta Zebra {model}
          </a>
          . Funkcje zależą od wybranego PN. Praca w chłodni wymaga dodatkowej oceny zmian
          temperatury, kondensacji i obsługi w rękawicach.
        </p>
      </section>
    </>
  )
}

const CROSS_LINK_CATALOG: Record<string, { href: string; label: string }> = {
  TC201: { href: '/sklep/terminale-mobilne/zebra-tc201', label: 'Porównaj: Zebra TC201 (Wi-Fi 7 / 5G, hot swap)' },
  TC22: { href: '/sklep/terminale-mobilne/zebra-tc22', label: 'Porównaj: Zebra TC22 (wersja Wi-Fi 6/6E)' },
  TC27: { href: '/sklep/terminale-mobilne/zebra-tc27', label: 'Porównaj: Zebra TC27 (wersja 5G / LTE + GNSS)' },
  TC501: { href: '/sklep/terminale-mobilne/zebra-tc501', label: 'Porównaj: Zebra TC501 (AMOLED, AI, wbudowany UHF RFID)' },
  TC701: { href: '/sklep/terminale-mobilne/zebra-tc701', label: 'Porównaj: Zebra TC701 (ultra-rugged, UHF RFID, 5G)' },
  TC53e: { href: '/sklep/terminale-mobilne/zebra-tc53e', label: 'Porównaj: Zebra TC53e (klasa enterprise Wi-Fi 6E)' },
  TC58e: { href: '/sklep/terminale-mobilne/zebra-tc58e', label: 'Porównaj: Zebra TC58e (klasa enterprise 5G / LTE + GNSS)' },
  MC3400: { href: '/sklep/terminale-mobilne/zebra-mc3400', label: 'Porównaj: Zebra MC3400 (magazynowy z klawiaturą Wi-Fi 6E)' },
  MC3450: { href: '/sklep/terminale-mobilne/zebra-mc3450', label: 'Porównaj: Zebra MC3450 (klawiatura + 5G / LTE + GNSS)' },
}

const RELATED_BY_MODEL: Record<string, string[]> = {
  TC201: ['TC22', 'TC27', 'TC501'],
  TC22: ['TC27', 'TC201', 'TC53e'],
  TC27: ['TC22', 'TC201', 'TC58e'],
  TC501: ['TC701', 'TC53e', 'TC201'],
  TC701: ['TC501', 'TC58e', 'MC3450'],
  TC53e: ['TC58e', 'TC501', 'TC22'],
  TC58e: ['TC53e', 'TC701', 'TC27'],
  MC3400: ['MC3450', 'TC53e', 'TC501'],
  MC3450: ['MC3400', 'TC58e', 'TC701'],
}

export function TerminalDocumentation({ model = 'TC201', manufacturerUrl = 'https://www.zebra.com/us/en/products/mobile-computers/handheld/tc2x-series/tc201.html' }: { model?: string; manufacturerUrl?: string } = {}) {
  const relatedCodes = RELATED_BY_MODEL[model] || ['TC201', 'TC22', 'TC501']
  const pokrewne = relatedCodes
    .filter((kod) => kod !== model && CROSS_LINK_CATALOG[kod])
    .map((kod) => ({ kod, ...CROSS_LINK_CATALOG[kod] }))

  return (
    <section id="dokumentacja" aria-labelledby="dokumentacja-heading" className={box}>
      <h2 id="dokumentacja-heading" className="mb-3.5 text-lg font-bold text-gray-900 sm:text-xl">
        Dokumentacja, wsparcie i serwis Zebra {model}
      </h2>
      <ul className="grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
        {pokrewne.map((m) => (
          <li key={m.kod}>
            <Link
              href={m.href}
              className="flex min-h-[44px] items-center justify-between gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
            >
              <span className="flex items-center gap-2.5">
                <Layers className="h-4 w-4 shrink-0 text-gray-400" />
                <span>{m.label}</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
            </Link>
          </li>
        ))}
        <li>
          <Link
            href={`/instrukcje/zebra-${model.toLowerCase()}`}
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <FileText className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Instrukcja obsługi Zebra {model}</span>
          </Link>
        </li>
        <li>
          <Link
            href="/serwis-terminali-zebra"
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <Wrench className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Serwis terminali mobilnych Zebra (kurier 24h)</span>
          </Link>
        </li>
        <li>
          <Link
            href="/sklep/terminale-mobilne"
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <Layers className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Kategoria: Terminale mobilne Zebra</span>
          </Link>
        </li>
        <li>
          <Link
            href="/sklep/drukarki-etykiet/mobilne"
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <Printer className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Mobilne drukarki etykiet Zebra (seria ZQ)</span>
          </Link>
        </li>
        <li>
          <a
            href={manufacturerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Oficjalna strona Zebra Technologies — {model}</span>
          </a>
        </li>
        <li>
          <a
            href="https://techdocs.zebra.com/datawedge/latest/guide/programmers-guides/how-do-i/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Dokumentacja Zebra DataWedge (WMS / ERP)</span>
          </a>
        </li>
        <li className="sm:col-span-2">
          <Link
            href="/kontakt"
            className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 text-sm font-medium text-gray-900 transition hover:border-gray-400"
          >
            <span className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-gray-500" />
              <span>Dobór konfiguracji PN, testy zgodności z WMS i wycena floty — skontaktuj się z TAKMA</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </section>
  )
}

export function TerminalFaq({
  items = content.product.faq,
  model = 'TC201',
}: {
  model?: string
  items?: Array<{ question: string; answer: string }>
}) {
  return (
    <section id="faq" aria-labelledby="faq-heading" className={box}>
      <h2 id="faq-heading" className="mb-3 text-lg font-bold text-gray-900 sm:text-xl">
        FAQ — najczęstsze pytania o Zebra {model}
      </h2>
      {/* Natywne <details> = 100% odpowiedzi w SSR HTML dla Google i crawlerów AI,
          a jednocześnie zwarta, czytelna lista pytań bez ściany tekstu */}
      <div className="divide-y divide-gray-100">
        {items.map((item, i) => (
          <details key={item.question} open={i === 0} className="group py-3 first:pt-1 last:pb-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
              <h3 className="text-sm font-semibold text-gray-900">{item.question}</h3>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-700">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
