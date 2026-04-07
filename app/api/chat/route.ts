// app/api/chat/route.ts — POST: Groq chatbot with context injection
import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import { chatWithGroq } from '@/lib/groq'
import { checkRateLimit } from '@/lib/rateLimit'
import { randomUUID } from 'crypto'

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!checkRateLimit(user.id, 15)) {
    return NextResponse.json({ error: 'Rate limit exceeded — try again in a minute' }, { status: 429 })
  }

  const { message, conversationId } = await req.json()
  if (!message?.trim()) {
    return NextResponse.json({ error: 'Message is required' }, { status: 400 })
  }

  const convId = conversationId ?? randomUUID()

  // 1. Fetch prior conversation messages (last 20)
  const { data: history } = await supabaseAdmin
    .from('conversation_logs')
    .select('role, content')
    .eq('conversation_id', convId)
    .order('created_at', { ascending: true })
    .limit(20)

  // 2. Build context from user's latest summaries (last 3)
  const { data: summaries } = await supabaseAdmin
    .from('summaries')
    .select('summary')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(3)

  const summaryContext = summaries?.map(s => s.summary).join('\n\n') ?? ''

  // 3. Build context from placement dataset (sample 5 rows)
  const { data: placements } = await supabaseAdmin
    .from('placements')
    .select('specialization, status, salary, mba_percentage')
    .limit(5)

  const placementContext = JSON.stringify(placements ?? [])

  // 4. Assemble system prompt
  const systemPrompt = `You are an intelligent study assistant for students.

Context from the user's uploaded documents:
${summaryContext || 'No documents uploaded yet.'}

Sample placement data (student career outcomes):
${placementContext}

Use this context when answering questions about the user's study materials or career placement trends.
Be concise, accurate, helpful, and encouraging. If you don't know something, say so.`

  // 5. Build messages array
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    ...(history ?? []).map(h => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'user' as const, content: message },
  ]

  // 6. Call Groq
  const reply = await chatWithGroq(messages)

  // 7. Save to conversation_logs
  await supabaseAdmin.from('conversation_logs').insert([
    { user_id: user.id, conversation_id: convId, role: 'user', content: message },
    { user_id: user.id, conversation_id: convId, role: 'assistant', content: reply },
  ])

  return NextResponse.json({
    conversationId: convId,
    reply,
    sources: ['summaries', 'placements'],
  })
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Return list of unique conversations
  const { data } = await supabaseAdmin
    .from('conversation_logs')
    .select('conversation_id, content, created_at')
    .eq('user_id', user.id)
    .eq('role', 'user')
    .order('created_at', { ascending: false })
    .limit(20)

  return NextResponse.json({ conversations: data ?? [] })
}
