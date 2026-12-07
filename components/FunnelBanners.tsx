import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { TAKMA_PRODUCT_BY_MODEL } from '@/lib/takma-product-links'

/**
 * Most lejka (TOFU → MOFU) wstawiany w treść instrukcji (po sekcji „Rozwiązywanie problemów")
 * oraz na końcu wybranych wpisów blogowych.
 * Modele dostępne w naszym sklepie (TC201, TC22, TC27 i ich poprzednicy EOL TC21/TC26)
 * linkują wewnętrznie do kart na serwis-zebry.pl; pozostałe modele do takma.com.pl.
 */

interface ModelFunnel {
  internalHref?: string
  takmaSlug?: string
  inProduction?: boolean
  successorName?: string
  successorTakmaSlug?: string
}

// Jawne nadpisania — modele z naszego sklepu linkują wewnętrznie, pozostałe do takma.com.pl.
const MODELS: Record<string, ModelFunnel> = {
  TC201: { internalHref: '/sklep/terminale-mobilne/zebra-tc201', inProduction: true },
  TC22: { internalHref: '/sklep/terminale-mobilne/zebra-tc22', inProduction: true },
  TC27: { internalHref: '/sklep/terminale-mobilne/zebra-tc27', inProduction: true },
  TC501: { internalHref: '/sklep/terminale-mobilne/zebra-tc501', inProduction: true },
  TC701: { internalHref: '/sklep/terminale-mobilne/zebra-tc701', inProduction: true },
  TC53E: { internalHref: '/sklep/terminale-mobilne/zebra-tc53e', inProduction: true },
  'TC53E-RFID': { internalHref: '/sklep/terminale-mobilne/zebra-tc53e', inProduction: true },
  TC58E: { internalHref: '/sklep/terminale-mobilne/zebra-tc58e', inProduction: true },
  MC3400: { internalHref: '/sklep/terminale-mobilne/zebra-mc3400', inProduction: true },
  MC3450: { internalHref: '/sklep/terminale-mobilne/zebra-mc3450', inProduction: true },
  // Poprzednicy EOL i modele z bezpośrednim następcą w naszym sklepie
  TC21: { inProduction: false, successorName: 'Zebra TC22', internalHref: '/sklep/terminale-mobilne/zebra-tc22' },
  TC26: { inProduction: false, successorName: 'Zebra TC27', internalHref: '/sklep/terminale-mobilne/zebra-tc27' },
  TC52: { inProduction: false, successorName: 'Zebra TC53e / TC501', internalHref: '/sklep/terminale-mobilne/zebra-tc53e' },
  TC52X: { inProduction: false, successorName: 'Zebra TC53e / TC501', internalHref: '/sklep/terminale-mobilne/zebra-tc53e' },
  TC53: { internalHref: '/sklep/terminale-mobilne/zebra-tc53e', inProduction: true },
  TC57: { inProduction: false, successorName: 'Zebra TC58e / TC501', internalHref: '/sklep/terminale-mobilne/zebra-tc58e' },
  TC57X: { inProduction: false, successorName: 'Zebra TC58e / TC501', internalHref: '/sklep/terminale-mobilne/zebra-tc58e' },
  TC58: { internalHref: '/sklep/terminale-mobilne/zebra-tc58e', inProduction: true },
  TC72: { inProduction: false, successorName: 'Zebra TC701', internalHref: '/sklep/terminale-mobilne/zebra-tc701' },
  TC73: { internalHref: '/sklep/terminale-mobilne/zebra-tc701', inProduction: true },
  TC77: { inProduction: false, successorName: 'Zebra TC701', internalHref: '/sklep/terminale-mobilne/zebra-tc701' },
  TC78: { internalHref: '/sklep/terminale-mobilne/zebra-tc701', inProduction: true },
  MC3300: { inProduction: false, successorName: 'Zebra MC3400', internalHref: '/sklep/terminale-mobilne/zebra-mc3400' },
  MC3300X: { inProduction: false, successorName: 'Zebra MC3400', internalHref: '/sklep/terminale-mobilne/zebra-mc3400' },
  MC3300AX: { inProduction: false, successorName: 'Zebra MC3400', internalHref: '/sklep/terminale-mobilne/zebra-mc3400' },
  ET401: { takmaSlug: 'zebra-et401', inProduction: true },
}

// Typ urządzenia po prefiksie modelu — terminale linkują do naszego sklepu, pozostałe do takma.com.pl.
const CATEGORY_BY_PREFIX: Array<[RegExp, string]> = [
  [/^(zc|zxp)/i, 'drukarki-kart'],
  [/^(zd|zt|zq|zsb|ze|zr|zm|gk|gx|gc|gt|105|110|140|170|220)/i, 'drukarki-etykiet-zebra'],
  [/^(ds|li|ls|cs|rfd|dx|sp27)/i, 'skanery-kodow-kreskowych-zebra'],
  [/^(et|l10|xslate|xpad|xbook)/i, 'tablety-przemyslowe-zebra'],
  [/^(tc|mc|wt|ec|ps2|vc|hc|cc|pl|wap|mt20)/i, '/sklep/terminale-mobilne'],
]

const BASE = 'https://www.takma.com.pl'

function withUtm(path: string, campaign: string): string {
  if (path.startsWith('/sklep/')) return path
  return `${BASE}${path}?utm_source=serwis-zebry&utm_medium=instrukcja&utm_campaign=${campaign.toLowerCase()}`
}

function categoryPath(model: string): string {
  const hit = CATEGORY_BY_PREFIX.find(([re]) => re.test(model))
  if (!hit) return '/zebra'
  return hit[1].startsWith('/') ? hit[1] : `/${hit[1]}`
}

export default function FunnelBanners({
  model,
  headline,
  sub,
  ctaLabel,
  href,
}: {
  model: string
  /** Nadpisania treści (np. baner produktowy we wpisie blogowym) — gdy puste, używana jest domyślna treść instrukcji. */
  headline?: string
  sub?: string
  ctaLabel?: string
  /** Nadpisanie celu linku (np. przewodnik na takma) — gdy puste, link liczony z modelu. */
  href?: string
}) {
  if (!model) return null
  const cfg: ModelFunnel = MODELS[model.toUpperCase()] || {}
  const inProd = cfg.inProduction !== false

  // Wybór celu linku: jawne href → link wewnętrzny sklepu → jawny produkt takma → następca (EOL) → kategoria/marka.
  let buyHref: string
  let isProductLink = false
  if (href) {
    buyHref = href
    isProductLink = true
  } else if (cfg.internalHref) {
    buyHref = cfg.internalHref
    isProductLink = true
  } else if (inProd && cfg.takmaSlug) {
    buyHref = withUtm(`/produkt/${cfg.takmaSlug}`, model)
    isProductLink = true
  } else if (!inProd && cfg.successorTakmaSlug) {
    buyHref = withUtm(`/produkt/${cfg.successorTakmaSlug}`, model)
    isProductLink = true
  } else if (inProd && TAKMA_PRODUCT_BY_MODEL[model.toUpperCase()]) {
    buyHref = withUtm(`/produkt/${TAKMA_PRODUCT_BY_MODEL[model.toUpperCase()]}`, model)
    isProductLink = true
  } else {
    buyHref = withUtm(categoryPath(model), model)
  }
  const isInternal = buyHref.startsWith('/')
  const ctaClassName =
    'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#A8F000] text-slate-950 text-sm font-bold hover:bg-[#bcff33] transition-colors shadow-lg shadow-[#A8F000]/30'
  const ctaText =
    ctaLabel ??
    (!inProd
      ? `Dobierz następcę${cfg.successorName ? ` — ${cfg.successorName}` : ''}`
      : isProductLink
        ? `Sprawdź cenę i dostępność Zebra ${model}`
        : `Zobacz ${model} w ofercie TAKMA`)

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-xl ring-1 ring-white/10 min-h-[200px]">
      <Image
        src="/sklep_photo/banners/funnel-buy.jpeg"
        alt={`Nowy ${model} Zebra w sklepie TAKMA`}
        fill
        sizes="(max-width: 1024px) 100vw, 1024px"
        className="object-cover object-right"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/10" />
      {/* Animowana aurora — dryfujące limonkowo-fioletowe światło po prawej (CSS, addytywne; wygasza się przy reduced-motion) */}
      <div className="absolute inset-y-0 right-0 w-2/3 overflow-hidden pointer-events-none mix-blend-screen" aria-hidden="true">
        <div className="aurora-blob-a absolute top-[-40%] right-[2%] w-[55%] aspect-square rounded-full bg-[#A8F000]/60 blur-3xl" />
        <div className="aurora-blob-b absolute bottom-[-45%] right-[30%] w-[60%] aspect-square rounded-full bg-fuchsia-500/40 blur-3xl" />
      </div>
      <div className="relative p-6 sm:p-7 flex items-start gap-4">
        <Image
          src="/sklep_photo/banners/icon-buy.jpeg"
          alt=""
          width={56}
          height={56}
          className="flex-shrink-0 w-14 h-14 rounded-2xl shadow-lg shadow-[#A8F000]/30 ring-1 ring-[#A8F000]/20"
        />
        <div className="flex-1 max-w-2xl">
          <p className="text-lg sm:text-xl font-bold text-white drop-shadow-sm">
            {headline ?? (inProd
              ? `Potrzebujesz nowego ${model} albo powiększasz flotę?`
              : `Model ${model} nie jest już produkowany?`)}
          </p>
          <p className="text-sm text-slate-200 mt-1.5 drop-shadow-sm max-w-lg text-pretty">
            {sub ?? (inProd
              ? `W karcie produktu zobaczysz aktualną cenę i stan magazynowy. Naprawy gwarancyjne robimy u siebie, bez odsyłania sprzętu do producenta.`
              : `Dobierzemy model o równoważnych funkcjach${cfg.successorName ? ` — zwykle ${cfg.successorName}` : ''} i sprawdzimy, które akcesoria i materiały zostają w użyciu.`)}
          </p>
          <div className="flex flex-wrap gap-2.5 mt-4">
            {isInternal ? (
              <Link href={buyHref} className={ctaClassName}>
                {ctaText}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <a
                href={buyHref}
                target="_blank"
                rel="noopener"
                className={ctaClassName}
              >
                {ctaText}
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
