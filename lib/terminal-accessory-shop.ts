import 'server-only'
import { cache } from 'react'
import catalog from './terminal-accessories.json'
import models from './terminal-accessory-models.json'
import { createPureServiceClient } from './supabase/server'
import { pobierzStany, stanDlaPN } from './stock-server'

export const terminalAccessories = cache(async (model = 'TC201') => {
  const modelCatalog = ((models as Record<string, string[]>)[model] || []).flatMap(sku => catalog.find(item => item.sku === sku) || [])
  const query = createPureServiceClient().from('products')
    .select('id,sku,slug,price,price_brutto,stock,is_active')
    .in('sku', modelCatalog.map(item => item.sku))
  const { data, error } = await (process.env.TERMINAL_PREVIEW === '1' ? query : query.eq('is_active', true))
  if (error) throw new Error('Nie można odczytać akcesoriów terminala')
  const stock = await pobierzStany(modelCatalog.map(item => item.sku))
  return modelCatalog.flatMap(item => {
    const row = data?.find(product => product.sku === item.sku)
    if (!row) return []
    const current = stanDlaPN(stock, item.sku)
    // Brak potwierdzonej oferty nie staje się ceną 0 zł ani stanem magazynowym.
    return [{ ...item, id: row.id, netto: current?.netto || 0, brutto: current?.brutto || 0,
      stockPL: current?.stockPL || 0, stockEU: current?.stockEU || 0, inDelivery: current?.inDelivery || 0 }]
  })
})

export const terminalAccessory = cache(async (slug: string) => {
  const item = catalog.find(product => product.slug === slug)
  if (!item) return null
  const query = createPureServiceClient().from('products').select('id,is_active').eq('sku', item.sku)
  const { data, error } = await (process.env.TERMINAL_PREVIEW === '1' ? query : query.eq('is_active', true)).maybeSingle()
  if (error) throw new Error('Nie można odczytać akcesorium')
  if (!data) return null
  const current = stanDlaPN(await pobierzStany([item.sku]), item.sku)
  return { ...item, models: Object.entries(models).filter(([, skus]) => skus.includes(item.sku)).map(([model]) => model), id: data.id, netto: current?.netto || 0, brutto: current?.brutto || 0,
    stockPL: current?.stockPL || 0, stockEU: current?.stockEU || 0, inDelivery: current?.inDelivery || 0 }
})
