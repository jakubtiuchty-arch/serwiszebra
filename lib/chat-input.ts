import { z } from 'zod'
import { createHash } from 'node:crypto'

const MAX_BODY_BYTES = 4 * 1024 * 1024
const chatBody = z.object({
  // Extra widget metadata is discarded; only these two fields reach the model.
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(8000) })).min(1).max(60),
  sessionId: z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/).optional(),
  attachments: z.array(z.object({
    type: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
    data: z.string().max(3 * 1024 * 1024).regex(/^[a-zA-Z0-9+/]*={0,2}$/),
    name: z.string().max(200),
  })).max(3).optional(),
}).strict().superRefine((data, ctx) => {
  const last = data.messages[data.messages.length - 1]
  if (!last || last.role !== 'user' || (!last.content.trim() && !data.attachments?.length)) ctx.addIssue({ code: 'custom', message: 'A final user message is required' })
  if (data.messages.reduce((n, m) => n + m.content.length, 0) > 40000) ctx.addIssue({ code: 'custom', message: 'Conversation is too long' })
})

export class ChatInputError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function readChatInput(request: Request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) throw new ChatInputError(415, 'Wyślij pytanie w formacie JSON')
  const declared = Number(request.headers.get('content-length'))
  if (declared > MAX_BODY_BYTES) throw new ChatInputError(413, 'Wiadomość lub zdjęcia są za duże')
  const reader = request.body?.getReader()
  if (!reader) throw new ChatInputError(400, 'Brak wiadomości')
  const chunks: Uint8Array[] = []
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.byteLength
      if (length > MAX_BODY_BYTES) {
        void reader.cancel()
        throw new ChatInputError(413, 'Wiadomość lub zdjęcia są za duże')
      }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  let parsed: unknown
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new ChatInputError(400, 'Nieprawidłowa wiadomość') }
  const result = chatBody.safeParse(parsed)
  if (!result.success) throw new ChatInputError(400, 'Nieprawidłowa lub zbyt długa rozmowa. Wyślij krótszy opis i zdjęcie JPEG, PNG, GIF lub WebP.')
  return result.data
}

// A per-instance safety net, not a distributed spending quota. Configure WAF limits before launch.
const windows = new Map<string, { started: number; count: number }>()
export function allowChatRequest(ip: string, now = Date.now()): boolean {
  for (const [key, value] of windows) if (now - value.started >= 60000) windows.delete(key)
  const key = createHash('sha256').update(ip).digest('hex')
  const value = windows.get(key) || { started: now, count: 0 }
  value.count++
  windows.set(key, value)
  if (windows.size > 4096) windows.delete(windows.keys().next().value!)
  return value.count <= 20
}
