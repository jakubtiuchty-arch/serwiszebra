import cards from './card-printers.json'
import terminals from './terminals.json'

export const isTerminalSlug = (slug: string) => terminals.some(model => model.slug === slug)

/** Adres karty urządzenia używany w koszyku, wyszukiwaniu i powiadomieniach. */
export function deviceUrl(slug: string) {
  const category = isTerminalSlug(slug) ? 'terminale-mobilne' : cards.some(card => card.slug === slug) ? 'drukarki-kart-zebra' : 'drukarki-etykiet'
  return `/sklep/${category}/${slug}`
}
