import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'
import Chatbot from '@/components/Chatbot'

export const metadata = { title: 'AI Chat — Student AI Hub' }

export default async function ChatPage() {
  const userId = verifyToken('') as string

  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        <div className="page-header">
          <h1>🤖 AI Study Assistant</h1>
          <p>Chat with Groq&apos;s Llama 3 — it knows your uploaded notes and placement trends</p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <span className="badge badge-purple">🦙 llama3-8b-8192</span>
          <span className="badge badge-green">Free tier · 14,400 req/day</span>
          <span className="badge badge-blue">Context-aware</span>
        </div>

        <Chatbot />
      </main>
    </div>
  )
}
