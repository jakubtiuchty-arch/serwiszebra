import { splitIntoChunks, MAX_MANUAL_BYTES, MAX_MANUAL_CHARS, isValidManualName } from '@/lib/manual-ingestion/chunks'
import { requireAdmin } from '@/lib/admin-auth'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

// Lazy init — żeby `next build` nie crashował gdy OPENAI_API_KEY brak w build env
let _openai: OpenAI | null = null
function getOpenAI(): OpenAI {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  return _openai
}

// Funkcja do tworzenia embeddings z OpenAI
async function createEmbedding(text: string): Promise<number[]> {
  const response = await getOpenAI().embeddings.create({
    model: 'text-embedding-3-small', // Tańszy i szybszy model
    input: text,
  })
  return response.data[0].embedding
}

export async function POST(req: NextRequest) {
  try {
    const denied = await requireAdmin()
    if (denied) return denied
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const formData = await req.formData()
    const file = formData.get('file') as File
    const manualName = formData.get('manualName') as string

    if (!(file instanceof File) || !isValidManualName(manualName)) {
      return NextResponse.json(
        { error: 'Brak pliku lub nazwy manuala' },
        { status: 400 }
      )
    }

    if (file.size > MAX_MANUAL_BYTES) {
      return NextResponse.json({ error: 'Plik jest za duży (maks. 2 MB)' }, { status: 413 })
    }

    // Sprawdź czy to PDF
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Tylko pliki PDF są akceptowane' },
        { status: 400 }
      )
    }

    console.log(`📄 Przetwarzanie manuala: ${manualName}`)

    // Konwertuj File do Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: new Uint8Array(buffer) })
    let fullText: string
    let totalPages: number
    try {
      const pdf = await parser.getText()
      fullText = pdf.text
      totalPages = pdf.total
    } finally {
      await parser.destroy()
    }
    if (!fullText.trim() || fullText.length > MAX_MANUAL_CHARS) {
      return NextResponse.json({ error: 'Pusty dokument lub zbyt dużo tekstu' }, { status: 400 })
    }

    // Podziel na chunki
    const chunks = splitIntoChunks(fullText, 1000, 200)
    console.log(`✂️ Podzielono na ${chunks.length} chunków`)

    // Usuń stare wpisy dla tego manuala
    await supabase
      .from('manuals_documents')
      .delete()
      .eq('manual_name', manualName)

    // Przetwórz chunki i zapisz do bazy
    let processedCount = 0
    const batchSize = 5 // Przetwarzaj po 5 chunków na raz
    // Ten sam akapit potrafi wystąpić w dokumencie kilka razy (nagłówki, strony przejściowe),
    // a w bazie jest unikalny indeks na (manual_name, znormalizowana treść).
    const widzianeChunki = new Set<string>()
    const normalizuj = (t: string) => (t || '').replace(/\s+/g, ' ').trim()

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, Math.min(i + batchSize, chunks.length))

      // Utwórz embeddingi dla batcha
      const embeddingPromises = batch.map(chunk => createEmbedding(chunk))
      const embeddings = await Promise.all(embeddingPromises)

      // Przygotuj dane do zapisu, bez powtórzonej treści
      const documents = batch
        .map((chunk, idx) => ({ chunk, idx }))
        .filter(({ chunk }) => {
          const n = normalizuj(chunk)
          if (widzianeChunki.has(n)) return false
          widzianeChunki.add(n)
          return true
        })
        .map(({ chunk, idx }) => ({
          manual_name: manualName,
          content: chunk,
          page_number: null, // Never invent a PDF page from a chunk position.
          embedding: embeddings[idx],
          metadata: {
            chunk_index: i + idx,
            total_chunks: chunks.length,
            source_file: file.name,
          },
        }))

      // Zapisz do Supabase
      if (documents.length > 0) {
        const { error } = await supabase
          .from('manuals_documents')
          .insert(documents)

        if (error) {
          console.error('Błąd zapisu do Supabase:', error)
          throw error
        }
      }

      processedCount += batch.length
      console.log(`✅ Przetworzono ${processedCount}/${chunks.length} chunków`)
    }

    return NextResponse.json({
      success: true,
      message: `Manual ${manualName} został pomyślnie przetworzony`,
      stats: {
        totalPages,
        totalChunks: chunks.length,
        manualName,
      },
    })
  } catch (error: any) {
    console.error('Błąd przetwarzania manuala:', error)
    return NextResponse.json(
      { error: error.message || 'Błąd przetwarzania pliku' },
      { status: 500 }
    )
  }
}
