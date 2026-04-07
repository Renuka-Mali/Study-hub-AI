import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'
import Link from 'next/link'

export const metadata = { title: 'Summaries — Student AI Hub' }

export default async function SummariesPage() {
  const userId = verifyToken('') as string

  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()
  const { data: summaries } = await supabaseAdmin
    .from('summaries')
    .select('id, summary, model_used, created_at, upload_id, uploads(filename)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1>📝 Summaries</h1>
            <p>AI-generated summaries of your study materials</p>
          </div>
          <Link href="/upload" className="btn btn-primary">+ New Summary</Link>
        </div>

        {!summaries || summaries.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon">📝</div>
            <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>No summaries yet</p>
            <p style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>Upload a PDF or visit a file to generate a summary</p>
            <Link href="/upload" className="btn btn-primary">Upload Notes</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {summaries.map((s: any) => (
              <div key={s.id} className="card animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
                  <div>
                    <p style={{ fontWeight: 600 }}>
                      {s.uploads?.filename ? `📄 ${s.uploads.filename}` : '📝 Manual text'}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(s.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      {' · '}{s.model_used ?? 'AI Model'}
                    </p>
                  </div>
                  {s.upload_id && (
                    <Link href={`/summaries/${s.upload_id}`} className="btn btn-secondary btn-sm">
                      View full
                    </Link>
                  )}
                </div>
                <p style={{ fontSize: '0.9rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                  {s.summary.length > 300 ? s.summary.slice(0, 300) + '…' : s.summary}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
