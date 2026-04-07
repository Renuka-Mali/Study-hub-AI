import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'
import FlashcardViewer from '@/components/FlashcardViewer'
import Link from 'next/link'

export default async function FlashcardSetPage({ params }: { params: Promise<{ setId: string }> }) {
  const userId = verifyToken('') as string

  const { setId } = await params
  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()
  const { data: set } = await supabaseAdmin
    .from('flashcard_sets')
    .select('id, title, model_used')
    .eq('id', setId)
    .eq('user_id', userId)
    .single()

  if (!set) redirect('/flashcards')

  const { data: cards } = await supabaseAdmin
    .from('flashcards')
    .select('id, set_id, front, back, sort_order')
    .eq('set_id', setId)
    .order('sort_order', { ascending: true })

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        <div style={{ marginBottom: '1.5rem' }}>
          <Link href="/flashcards" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.85rem' }}>
            ← Back to Flashcards
          </Link>
        </div>

        <FlashcardViewer
          flashcards={cards ?? []}
          title={set.title ?? 'Flashcard Set'}
        />
      </main>
    </div>
  )
}
