import ReactMarkdown, { defaultUrlTransform } from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Renderowany na serwerze opis: tabele i odpowiedzi dostępne także bez JS. */
export default function ShopMarkdown({ text }: { text: string }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={url => /^tel:\+?[0-9 ()-]+$/i.test(url) ? url : defaultUrlTransform(url)} components={{
    h2: ({ children }) => <h2 id={String(children).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')} className="mb-3 mt-8 scroll-mt-24 text-lg font-semibold text-gray-900 first:mt-0">{children}</h2>,
    h3: ({ children }) => <h3 className="mb-2 mt-5 text-base font-semibold text-gray-900">{children}</h3>,
    p: ({ children }) => <p className="mb-3 text-sm leading-relaxed text-gray-700">{children}</p>,
    a: ({ href, children }) => <a href={href} className="font-medium text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900">{children}</a>,
    ul: ({ children }) => <ul className="mb-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">{children}</ul>,
    ol: ({ children }) => <ol className="mb-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-700">{children}</ol>,
    table: ({ children }) => <div className="my-4 max-w-full overflow-x-auto rounded-lg border border-gray-200"><table className="w-full text-left text-xs sm:text-sm">{children}</table></div>,
    th: ({ children }) => <th className="bg-gray-50 px-3 py-3 font-semibold text-gray-900">{children}</th>,
    td: ({ children }) => <td className="border-t border-gray-100 px-3 py-3 align-top text-gray-700">{children}</td>,
  }}>{text}</ReactMarkdown>
}
