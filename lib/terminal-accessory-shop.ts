import 'server-only'
import { cache } from 'react'
import catalog from './terminal-accessories.json'
import { createPureServiceClient } from './supabase/server'
import { pobierzStany, stanDlaPN } from './stock-server'

export const terminalAccessories = cache(async () => {
  const query = createPureServiceClient().from('products')
    .select('id,sku,slug,price,price_brutto,stock,is_active')
    .in('sku', catalog.map(item => item.sku))
  const { data, error } = await (process.env.TERMINAL_PREVIEW === '1' ? query : query.eq('is_active', true))
  if (error) throw new Error('Nie można odczytać akcesoriów terminala')
  const stock = await pobierzStany(catalog.map(item => item.sku))
  return catalog.flatMap(item => {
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
  return { ...item, id: data.id, netto: current?.netto || 0, brutto: current?.brutto || 0,
    stockPL: current?.stockPL || 0, stockEU: current?.stockEU || 0, inDelivery: current?.inDelivery || 0 }
})
