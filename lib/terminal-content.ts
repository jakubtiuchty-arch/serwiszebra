import content from './terminal-content.json'
import tc22 from './terminal-tc22-content.json'
import tc27 from './terminal-tc27-content.json'

const products: Record<string, typeof tc22> = { 'zebra-tc22': tc22, 'zebra-tc27': tc27 }

export const terminalContent = (slug: string) => products[slug] || content.product
