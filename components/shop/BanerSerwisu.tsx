import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

/** Rodzaj sprzętu, dla którego wyświetlamy baner autoryzowanego partnera i serwisu Zebry. */
export type RodzajSerwisu = 'karty' | 'etykiety' | 'terminale'

/** Status serwisowy / partnerski Zebry i plakietka — te same co na stronach serwisu i w „O nas” */
const SERWIS: Record<RodzajSerwisu, {
  tytul: string
  opis: string
  href: string
  plakietka: { src: string; width: number; height: number; alt: string }
}> = {
  karty: {
    tytul: 'Autoryzowany serwis drukarek kart Zebra',
    opis: 'Oficjalna dystrybucja, gwarancja i naprawy u nas',
    href: '/serwis-drukarek-kart-zebra',
    plakietka: {
      src: '/zebra-repair-specialist-card-printer.png',
      width: 1891,
      height: 540,
      alt: 'Zebra Premier Solution Partner – Printer Repair Specialist – Card Printer',
    },
  },
  etykiety: {
    tytul: 'Autoryzowany serwis drukarek Zebra',
    opis: 'Oficjalna dystrybucja, gwarancja i naprawy u nas',
    href: '/serwis-drukarek-zebra',
    plakietka: {
      src: '/zebra-premier-repair-specialist.jpeg',
      width: 1823,
      height: 540,
      alt: 'Zebra Premier Solution Partner – Printer Repair Specialist',
    },
  },
  terminale: {
    tytul: 'Autoryzowany partner Zebra w Polsce',
    opis: 'Oficjalna dystrybucja, wsparcie techniczne i serwis',
    href: '/serwis-terminali-zebra',
    plakietka: {
      src: '/zebra-premier-repair-specialist.jpeg',
      width: 1823,
      height: 540,
      alt: 'Zebra Premier Solution Partner – Printer Repair Specialist',
    },
  },
}

/**
 * Wąski pasek w panelu zakupu, w miejscu dawnego dopisku „Sprzęt pochodzi z oficjalnej
 * dystrybucji Zebry…”. Ma być mały — pierwsza wersja z punktami i dużą plakietką
 * zajmowała 179 px wysokości, ten pasek ok. 50 px. Cały pasek prowadzi do strony serwisu.
 * Ten sam język wizualny co baner programu głowic: ciemne tło, limonkowy akcent,
 * oficjalna plakietka Zebry na białym polu.
 */
export default function BanerSerwisu({
  rodzaj,
  className = 'mt-4',
}: {
  rodzaj: RodzajSerwisu
  model?: string | null
  className?: string
}) {
  const s = SERWIS[rodzaj]
  return (
    <Link
      href={s.href}
      className={`group flex items-center gap-3 rounded-lg border border-gray-900 bg-white px-3 py-2.5 transition hover:bg-gray-50 sm:gap-3.5 ${className}`}
    >
      <span className="shrink-0">
        <Image
          src={s.plakietka.src}
          alt={s.plakietka.alt}
          width={s.plakietka.width}
          height={s.plakietka.height}
          sizes="144px"
          className="h-auto w-[116px] sm:w-[144px]"
        />
      </span>
      <span className="min-w-0 flex-1 border-l border-gray-200 pl-3 sm:pl-3.5">
        <span className="block text-xs font-bold leading-snug text-gray-900">{s.tytul}</span>
        {/* „Oficjalna dystrybucja” zostaje z dawnego dopisku: część sprzedawców sprowadza
            Zebry od brokerów, bez wsparcia gwarancyjnego producenta w Polsce */}
        <span className="mt-0.5 block text-[11px] leading-snug text-gray-600">
          {s.opis}
        </span>
      </span>
      <ArrowRight
        aria-hidden
        className="h-4 w-4 shrink-0 text-gray-900 transition group-hover:translate-x-0.5"
      />
    </Link>
  )
}
