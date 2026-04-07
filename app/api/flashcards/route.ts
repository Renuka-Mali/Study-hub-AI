// app/api/flashcards/route.ts — POST: generate flashcards via Hugging Face
import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import { generateFlashcards } from '@/lib/hf'
import { checkRateLimit } from '@/lib/rateLimit'
import { randomUUID } from 'crypto'

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!checkRateLimit(user.id, 5)) {
    return NextResponse.json({ error: 'Rate limit exceeded — try again in a minute' }, { status: 429 })
  }

  const { uploadId, text, count = 5 } = await req.json()

  let inputText = text as string | undefined

  if (uploadId && !inputText) {
    const { data: upload } = await supabaseAdmin
      .from('uploads')
      .select('text_content')
      .eq('id', uploadId)
      .eq('user_id', user.id)
      .single()

    inputText = upload?.text_content ?? undefined
    if (!inputText) {
      return NextResponse.json(
        { error: 'No text content for this upload. Paste text directly.' },
        { status: 422 }
      )
    }
  }

  if (!inputText) {
    return NextResponse.json({ error: 'Provide uploadId or text' }, { status: 400 })
  }

  try {
    const cards = await generateFlashcards(inputText, Math.min(count, 20))

    const setId = randomUUID()
    await supabaseAdmin.from('flashcard_sets').insert({
      id: setId,
      user_id: user.id,
      upload_id: uploadId ?? null,
      title: `Flashcards — ${new Date().toLocaleDateString()}`,
      model_used: process.env.HF_FLASHCARD_MODEL ?? 'google/flan-t5-large',
    })

    const flashcardRows = cards.map((card, i) => ({
      id: randomUUID(),
      set_id: setId,
      front: card.front,
      back: card.back,
      sort_order: i,
    }))

    await supabaseAdmin.from('flashcards').insert(flashcardRows)

    return NextResponse.json({
      setId,
      flashcards: flashcardRows.map(({ id, front, back }) => ({ id, front, back })),
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Flashcard generation failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: sets } = await supabaseAdmin
    .from('flashcard_sets')
    .select('id, title, upload_id, model_used, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return NextResponse.json({ sets: sets ?? [] })
}
