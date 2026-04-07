// app/api/summarize/route.ts — POST: summarize via Hugging Face
import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import { summarizeText } from '@/lib/hf'
import { checkRateLimit } from '@/lib/rateLimit'
import { randomUUID } from 'crypto'

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!checkRateLimit(user.id, 5)) {
    return NextResponse.json({ error: 'Rate limit exceeded — try again in a minute' }, { status: 429 })
  }

  const { uploadId, text, maxLength = 300 } = await req.json()

  let inputText = text as string | undefined

  if (uploadId && !inputText) {
    // Fetch stored text_content from DB
    const { data: upload } = await supabaseAdmin
      .from('uploads')
      .select('text_content')
      .eq('id', uploadId)
      .eq('user_id', user.id)
      .single()

    inputText = upload?.text_content ?? undefined
    if (!inputText) {
      return NextResponse.json(
        { error: 'No text content available for this upload. Please paste text directly.' },
        { status: 422 }
      )
    }
  }

  if (!inputText) {
    return NextResponse.json({ error: 'Provide uploadId or text' }, { status: 400 })
  }

  try {
    const summary = await summarizeText({ text: inputText, maxLength })

    const summaryId = randomUUID()
    await supabaseAdmin.from('summaries').insert({
      id: summaryId,
      user_id: user.id,
      upload_id: uploadId ?? null,
      summary,
      model_used: process.env.HF_SUMMARIZATION_MODEL ?? 'facebook/bart-large-cnn',
    })

    return NextResponse.json({ summaryId, summary, uploadId: uploadId ?? null })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Summarization failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
