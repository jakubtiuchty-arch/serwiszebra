import content from './terminal-content.json'
import tc22 from './terminal-tc22-content.json'

export const terminalContent = (slug: string) => slug === 'zebra-tc22' ? tc22 : content.product
