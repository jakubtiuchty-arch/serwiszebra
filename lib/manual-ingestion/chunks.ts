/** Bounded, terminating windows shared by both legacy manual import endpoints. */
export function splitIntoChunks(text: string, chunkSize = 1000, overlap = 200): string[] {
  if (!Number.isInteger(chunkSize) || chunkSize < 1 || !Number.isInteger(overlap) || overlap < 0 || overlap >= chunkSize) {
    throw new RangeError('Invalid chunk size or overlap')
  }
  const chunks: string[] = []
  for (let start = 0; start < text.length; start += chunkSize - overlap) {
    chunks.push(text.slice(start, start + chunkSize))
    if (start + chunkSize >= text.length) break
  }
  return chunks
}

export const MAX_MANUAL_BYTES = 2 * 1024 * 1024
export const MAX_MANUAL_CHARS = 200_000
export const isValidManualName = (name: unknown): name is string =>
  typeof name === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(name)
