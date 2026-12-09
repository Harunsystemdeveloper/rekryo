import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { extractText } from 'unpdf'
import { rateLimit } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // PDF-tolkning av filer upp till 10 MB är CPU-tung, så antalet anrop begränsas.
  if (!(await rateLimit(`extract-cv-text:${user.id}`, 10))) {
    return NextResponse.json({ error: 'För många förfrågningar. Försök igen om en timme.' }, { status: 429 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'Ingen fil skickad' }, { status: 400 })

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Filen är för stor (max 10 MB)' }, { status: 400 })
    }

    const ext = file.name.split('.').pop()?.toLowerCase()

    if (ext === 'txt') {
      const text = await file.text()
      return NextResponse.json({ text })
    }

    if (ext === 'pdf') {
      const bytes = new Uint8Array(await file.arrayBuffer())
      // Kontrollera att filen faktiskt är en PDF innan den tolkas, så att godtyckliga filer
      // med ändelsen .pdf inte når parsern. Standarden tillåter att "%PDF-" ligger var som
      // helst inom de första 1024 byten.
      const isPdf = new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-')
      if (!isPdf) return NextResponse.json({ error: 'Filen är inte en giltig PDF' }, { status: 400 })
      const { text } = await extractText(bytes, { mergePages: true })
      return NextResponse.json({ text })
    }

    return NextResponse.json({ error: 'Filformat stöds inte. Använd PDF eller TXT.' }, { status: 400 })
  } catch (error) {
    console.error('CV text extraction error:', error)
    return NextResponse.json({ error: 'Kunde inte läsa filen' }, { status: 500 })
  }
}
