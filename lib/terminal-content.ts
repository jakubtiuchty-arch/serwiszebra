import content from './terminal-content.json'
import tc22 from './terminal-tc22-content.json'
import tc27 from './terminal-tc27-content.json'

import tc501 from './terminal-tc501-content.json'
import tc701 from './terminal-tc701-content.json'
import tc53e from './terminal-tc53e-content.json'
import tc58e from './terminal-tc58e-content.json'
import mc3400 from './terminal-mc3400-content.json'
import mc3450 from './terminal-mc3450-content.json'

const products: Record<string, typeof tc22> = { 'zebra-tc22': tc22, 'zebra-tc27': tc27, 'zebra-tc501': tc501, 'zebra-tc701': tc701, 'zebra-tc53e': tc53e, 'zebra-tc58e': tc58e, 'zebra-mc3400': mc3400, 'zebra-mc3450': mc3450 }

export const terminalContent = (slug: string) => products[slug] || content.product
