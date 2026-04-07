import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/server'
import { verifyToken } from '@/lib/auth'
import Navbar from '@/components/Navbar'
import Link from 'next/link'

async function getStats(userId: string) {
  const [{ count: uploads }, { count: summaries }, { count: flashcardSets }] = await Promise.all([
    supabaseAdmin.from('uploads').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabaseAdmin.from('summaries').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabaseAdmin.from('flashcard_sets').select('*', { count: 'exact', head: true }).eq('user_id', userId),
  ])
  return { uploads: uploads ?? 0, summaries: summaries ?? 0, flashcardSets: flashcardSets ?? 0 }
}

async function getRecentUploads(userId: string) {
  const { data } = await supabaseAdmin
    .from('uploads')
    .select('id, filename, size_bytes, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(5)
  return data ?? []
}

export default async function DashboardPage() {
  const userId = verifyToken('') as string

  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()
  const stats = await getStats(userId)
  const recent = await getRecentUploads(userId)

  const quickActions = [
    { href: '/upload', icon: '📤', label: 'Upload PDF', desc: 'Add study materials to your notes', color: 'var(--accent-purple)' },
    { href: '/chat', icon: '🤖', label: 'AI Chat', desc: 'Chat with your study assistant', color: 'var(--accent-blue)' },
    { href: '/placements', icon: '📊', label: 'Placement Data', desc: 'Explore career placement insights', color: 'var(--accent-cyan)' },
    { href: '/flashcards', icon: '🃏', label: 'Flashcards', desc: 'Review your study cards', color: 'var(--accent-pink)' },
  ]

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        {/* Hero */}
        <div style={{ marginBottom: '2rem' }}>
          <h1>
            Welcome back, <span className="gradient-text">{user?.username ?? 'Student'}</span> 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Here&apos;s your study hub overview
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {[
            { icon: '📄', label: 'Notes Uploaded', value: stats.uploads },
            { icon: '📝', label: 'Summaries', value: stats.summaries },
            { icon: '🃏', label: 'Flashcard Sets', value: stats.flashcardSets },
            { icon: '🔥', label: 'AI Models', value: '2 Free', raw: true },
          ].map(s => (
            <div key={s.label} className="stat-card animate-fade-in">
              <span style={{ fontSize: '1.5rem' }}>{s.icon}</span>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid-2" style={{ gap: '1.5rem', alignItems: 'start' }}>
          {/* Quick Actions */}
          <div>
            <h2 style={{ marginBottom: '1rem' }}>⚡ Quick Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {quickActions.map(action => (
                <Link
                  key={action.href}
                  href={action.href}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    padding: '1rem 1.25rem',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 14,
                    textDecoration: 'none',
                    transition: 'all 0.25s ease',
                  }}
                  className="card"
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: `${action.color}22`,
                    border: `1px solid ${action.color}44`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.3rem', flexShrink: 0,
                  }}>
                    {action.icon}
                  </div>
                  <div>
                    <p style={{ fontWeight: 600 }}>{action.label}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{action.desc}</p>
                  </div>
                  <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>→</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent Uploads */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2>📂 Recent Notes</h2>
              <Link href="/upload" className="btn btn-secondary btn-sm">Upload new</Link>
            </div>
            {recent.length === 0 ? (
              <div className="card empty-state" style={{ padding: '2rem' }}>
                <div className="empty-state-icon">📭</div>
                <p>No files uploaded yet</p>
                <Link href="/upload" className="btn btn-primary btn-sm" style={{ marginTop: '0.75rem' }}>Upload your first PDF</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {recent.map(f => (
                  <div key={f.id} className="card animate-fade-in" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem' }}>
                    <span style={{ fontSize: '1.25rem' }}>📄</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 500, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.filename}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(f.created_at).toLocaleDateString()}</p>
                    </div>
                    <Link href={`/summaries/${f.id}`} className="btn btn-secondary btn-sm">Summarize</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
