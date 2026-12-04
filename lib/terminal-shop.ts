import 'server-only'
import { cache } from 'react'
import catalog from './terminals.json'
import { createPureServiceClient } from './supabase/server'

/** Wspólny katalog karty, kategorii i wariantów. Podgląd nieaktywnego produktu
 * jest wyłącznie lokalny — bez publicznego parametru omijającego publikację. */
export const terminalProducts = cache(async () => {
  const db = createPureServiceClient()
  const query = db.from('products')
    .select('id,name,slug,sku,price,price_brutto,description,meta_title,meta_description,image_urls,attributes')
    .in('slug', catalog.map(model => model.slug))
  const { data, error } = await (process.env.TERMINAL_PREVIEW === '1' ? query : query.eq('is_active', true))
  if (error) throw new Error('Nie można odczytać oferty terminali')
  return catalog.flatMap(model => {
    const product = data?.find(row => row.slug === model.slug)
    return product ? [{ ...model, ...product, images: model.images, variants: model.variants }] : []
  })
})

export const getTerminal = cache(async (slug: string) =>
  (await terminalProducts()).find(product => product.slug === slug) || null
)
