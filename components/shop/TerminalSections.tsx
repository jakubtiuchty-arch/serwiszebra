import ShopMarkdown from './ShopMarkdown'
import content from '@/lib/terminal-content.json'

const box = 'mb-6 scroll-mt-24 rounded-xl border border-gray-200 bg-white p-5 sm:p-7'

export default function TerminalSections() {
  return <>
    <section id="opis" aria-labelledby="opis-heading" className={box}>
      <h2 id="opis-heading" className="mb-4 text-xl font-bold text-gray-900">Zebra TC201</h2>
      <div className="max-w-3xl"><ShopMarkdown text={content.product.intro} /></div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {content.product.description_sections.map(section => <div key={section.title} className="min-w-0 border-t border-gray-100 pt-5">
          <h3 className="mb-3 text-base font-semibold text-gray-900">{section.title}</h3>
          <ShopMarkdown text={section.text} />
        </div>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-xs text-gray-600">
        <a className="underline" href="https://www.zebra.com/us/en/products/mobile-computers/handheld/tc2x-series/tc201.html">Informacje producenta</a>
        <a className="underline" href="https://techdocs.zebra.com/datawedge/latest/guide/programmers-guides/how-do-i/">Dokumentacja DataWedge</a>
        <a className="underline" href="/instrukcje/zebra-tc201">Instrukcja TC201</a>
        <a className="underline" href="/blog/zebra-tc201-premiera-niezawodnosc-serwis">Przewodnik po TC201</a>
      </div>
    </section>
    <section id="specyfikacja" aria-labelledby="specyfikacja-heading" className={box}>
      <h2 id="specyfikacja-heading" className="mb-4 text-xl font-bold text-gray-900">Specyfikacja techniczna</h2>
      <table className="w-full table-fixed text-left text-sm"><caption className="sr-only">Specyfikacja Zebra TC201</caption><tbody>
        {content.product.specs.map(spec => <tr key={spec.name} className="border-b border-gray-100 last:border-0 even:bg-gray-50"><th scope="row" className="w-[35%] break-words px-3 py-3 align-top font-medium text-gray-600 sm:w-1/3">{spec.name}</th><td className="break-words px-3 py-3 text-gray-900">{spec.value}</td></tr>)}
      </tbody></table>
      <p className="mt-4 text-xs leading-relaxed text-gray-500">Dane sprawdzono 4 grudnia 2026 na podstawie <a className="underline" href="https://www.zebra.com/us/en/products/spec-sheets/mobile-computers/handheld/tc201.html">specyfikacji producenta TC201</a>. Funkcje zależą od konfiguracji. Praca w chłodni wymaga dodatkowej oceny zmian temperatury, kondensacji i obsługi w rękawicach.</p>
    </section>
  </>
}

export function TerminalFaq() {
  return <section id="faq" aria-labelledby="faq-heading" className={box}>
      <h2 id="faq-heading" className="mb-4 text-xl font-bold text-gray-900">FAQ — pytania o Zebra TC201</h2>
      <div className="divide-y divide-gray-100">{content.product.faq.map(item => <details key={item.question} className="group py-4 first:pt-0">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-sm font-semibold text-gray-900 [&::-webkit-details-marker]:hidden"><h3>{item.question}</h3><span aria-hidden="true" className="shrink-0 text-lg leading-5 text-gray-400 group-open:rotate-45">+</span></summary>
        <div className="mt-3 max-w-3xl"><ShopMarkdown text={item.answer} /></div>
      </details>)}</div>
    </section>
}
