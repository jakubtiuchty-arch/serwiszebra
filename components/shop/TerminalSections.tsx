import Link from 'next/link'
import { FileText, Wrench, ExternalLink, Layers, Printer, Phone } from 'lucide-react'
import ShopMarkdown from './ShopMarkdown'
import content from '@/lib/terminal-content.json'

const box = 'mb-6 scroll-mt-24 rounded-xl border border-gray-200 bg-white p-5 sm:p-7'

export default function TerminalSections() {
  const { product } = content

  return (
    <>
      <section id="opis" aria-labelledby="opis-heading" className={box}>
        <h2 id="opis-heading" className="mb-4 text-xl font-bold text-gray-900">
          Terminal mobilny Zebra TC201 — opis i dobór konfiguracji
        </h2>

        {/* Atomowe fakty „W skrócie” — każdy punkt broni się samodzielnie przy cytowaniu przez AI */}
        <div className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-gray-900">W skrócie — kluczowe fakty o Zebra TC201</h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
            {product.highlights.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>

        <div className="max-w-3xl">
          <ShopMarkdown text={product.intro} />
        </div>

        {/* Matryca scenariusz -> konkretny PN */}
        <div className="mt-6 border-t border-gray-100 pt-5">
          <h3 className="mb-3 text-base font-semibold text-gray-900">
            Którą konfigurację Zebra TC201 wybrać?
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {product.scenarios.map((sc) => (
              <div
                key={sc.pn}
                className="flex flex-col rounded-xl border border-gray-200 p-4"
              >
                <p className="text-sm font-semibold text-gray-900">{sc.title}</p>
                <p className="mt-1 font-mono text-xs font-medium text-blue-700">
                  <Link
                    href={`${product.path}?pn=${encodeURIComponent(sc.pn)}#warianty`}
                    className="underline decoration-blue-200 underline-offset-2 hover:text-blue-900"
                  >
                    {sc.pn}
                  </Link>
                  <span className="font-sans font-normal text-gray-500"> · {sc.label}</span>
                </p>
                <p className="mt-2 text-xs leading-relaxed text-gray-700 sm:text-sm">{sc.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {product.description_sections.map((section) => (
            <div key={section.title} className="min-w-0 border-t border-gray-100 pt-5">
              <h3 className="mb-3 text-base font-semibold text-gray-900">{section.title}</h3>
              <ShopMarkdown text={section.text} />
            </div>
          ))}
        </div>

        {/* Porównanie z poprzednikiem TC22 / TC27 oraz zgodność akcesoriów */}
        <div className="mt-6 border-t border-gray-100 pt-5">
          <h3 className="mb-2 text-base font-semibold text-gray-900">
            {product.tc22_comparison.heading}
          </h3>
          <p className="mb-4 max-w-3xl text-sm leading-relaxed text-gray-700">
            {product.tc22_comparison.intro}
          </p>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="sr-only">
                Zgodność akcesoriów między Zebra TC22 / TC27 a Zebra TC201
              </caption>
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-3 py-2.5 font-semibold text-gray-900">Grupa akcesoriów</th>
                  <th className="px-3 py-2.5 font-semibold text-gray-900">Zgodność</th>
                  <th className="px-3 py-2.5 font-semibold text-gray-900">Konkretne serie i numery PN</th>
                </tr>
              </thead>
              <tbody>
                {product.tc22_comparison.rows.map((row) => (
                  <tr key={row.area} className="border-t border-gray-100">
                    <th scope="row" className="px-3 py-2.5 align-top font-medium text-gray-900">
                      {row.area}
                    </th>
                    <td className="px-3 py-2.5 align-top font-medium text-gray-800">
                      {row.compatibility}
                    </td>
                    <td className="px-3 py-2.5 align-top text-gray-700">{row.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="specyfikacja" aria-labelledby="specyfikacja-heading" className={box}>
        <h2 id="specyfikacja-heading" className="mb-4 text-xl font-bold text-gray-900">
          Specyfikacja techniczna Zebra TC201
        </h2>
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Specyfikacja techniczna Zebra TC201</caption>
          <tbody>
            {product.specs.map((spec) => (
              <tr key={spec.name} className="border-b border-gray-100 last:border-0 even:bg-gray-50">
                <th
                  scope="row"
                  className="w-[38%] break-words px-3 py-3 align-top font-medium text-gray-600 sm:w-1/3"
                >
                  {spec.name}
                </th>
                <td className="break-words px-3 py-3 text-gray-900">{spec.value}</td>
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
            href="https://www.zebra.com/us/en/products/spec-sheets/mobile-computers/handheld/tc201.html"
          >
            specyfikacji producenta Zebra TC201
          </a>
          . Funkcje zależą od wybranego PN. Praca w chłodni wymaga dodatkowej oceny zmian
          temperatury, kondensacji i obsługi w rękawicach.
        </p>
      </section>
    </>
  )
}

export function TerminalDocumentation() {
  return (
    <section id="dokumentacja" aria-labelledby="dokumentacja-heading" className={box}>
      <h2 id="dokumentacja-heading" className="mb-2 text-xl font-bold text-gray-900">
        Dokumentacja, wsparcie i serwis Zebra TC201
      </h2>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-gray-600">
        Skorzystaj z instrukcji obsługi, dokumentacji DataWedge i wsparcia technicznego
        autoryzowanego serwisu TAKMA przed wdrożeniem floty lub doborem drukarek.
      </p>
      <ul className="grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
        <li>
          <Link
            href="/instrukcje/zebra-tc201"
            className="flex min-h-[52px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <FileText className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Instrukcja obsługi Zebra TC201</span>
          </Link>
        </li>
        <li>
          <Link
            href="/serwis-terminali-zebra"
            className="flex min-h-[52px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <Wrench className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Serwis terminali mobilnych Zebra (kurier 24h)</span>
          </Link>
        </li>
        <li>
          <Link
            href="/sklep/terminale-mobilne"
            className="flex min-h-[52px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <Layers className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Kategoria: Terminale mobilne Zebra</span>
          </Link>
        </li>
        <li>
          <Link
            href="/sklep/drukarki-etykiet/mobilne"
            className="flex min-h-[52px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <Printer className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Mobilne drukarki etykiet Zebra (seria ZQ)</span>
          </Link>
        </li>
        <li>
          <a
            href="https://www.zebra.com/us/en/products/mobile-computers/handheld/tc2x-series/tc201.html"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[52px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Oficjalna strona Zebra Technologies — TC201</span>
          </a>
        </li>
        <li>
          <a
            href="https://techdocs.zebra.com/datawedge/latest/guide/programmers-guides/how-do-i/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[52px] items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400 hover:bg-gray-50"
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-gray-400" />
            <span>Dokumentacja Zebra DataWedge (WMS / ERP)</span>
          </a>
        </li>
        <li className="sm:col-span-2">
          <Link
            href="/kontakt"
            className="flex min-h-[52px] items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-900 transition hover:border-gray-400"
          >
            <span className="flex items-center gap-3">
              <Phone className="h-4 w-4 shrink-0 text-gray-500" />
              <span>Dobór konfiguracji PN, testy zgodności z WMS i wycena floty — skontaktuj się z TAKMA</span>
            </span>
            <span aria-hidden="true" className="text-gray-400">
              →
            </span>
          </Link>
        </li>
      </ul>
    </section>
  )
}

export function TerminalFaq({
  items = content.product.faq,
}: {
  items?: Array<{ question: string; answer: string }>
}) {
  return (
    <section id="faq" aria-labelledby="faq-heading" className={box}>
      <h2 id="faq-heading" className="mb-4 text-xl font-bold text-gray-900">
        FAQ — najczęstsze pytania o Zebra TC201
      </h2>
      <div className="divide-y divide-gray-100">
        {items.map((item) => (
          <div key={item.question} className="py-4 first:pt-0 last:pb-0">
            <h3 className="text-sm font-semibold text-gray-900">{item.question}</h3>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-gray-700">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
