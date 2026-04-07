import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'
import SummaryView from '@/components/SummaryView'
import Link from 'next/link'

export default async function SummaryDetailPage({ params }: { params: Promise<{ uploadId: string }> }) {
  const userId = verifyToken('') as string

  const { uploadId } = await params
  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()
  const { data: upload } = await supabaseAdmin
    .from('uploads')
    .select('id, filename, size_bytes, created_at')
    .eq('id', uploadId)
    .eq('user_id', userId)
    .single()

  if (!upload) redirect('/summaries')

  const { data: existingSummary } = await supabaseAdmin
    .from('summaries')
    .select('id, summary')
    .eq('upload_id', uploadId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        <div style={{ marginBottom: '1.5rem' }}>
          <Link href="/summaries" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.85rem' }}>
            ← Back to Summaries
          </Link>
        </div>

        <div className="page-header">
          <h1>📄 {upload.filename}</h1>
          <p>
            {(upload.size_bytes / 1024 / 1024).toFixed(2)} MB ·{' '}
            Uploaded {new Date(upload.created_at).toLocaleDateString()}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <Link href={`/flashcards?uploadId=${uploadId}`} className="btn btn-secondary">
            🃏 Generate Flashcards
          </Link>
        </div>

        <div className="card">
          <SummaryView
            uploadId={uploadId}
            initialSummary={existingSummary?.summary}
            initialSummaryId={existingSummary?.id}
          />
        </div>
      </main>
    </div>
  )
}
