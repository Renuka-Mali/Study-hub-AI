'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import Link from 'next/link'
import Navbar from '@/components/Navbar'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function FlashcardsPage() {
  const [text, setText] = useState('')
  const [count, setCount] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const { data: setsData, mutate } = useSWR('/api/flashcards', fetcher)

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      const res = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, count }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSuccess(`✅ Created ${data.flashcards.length} flashcards!`)
      setText('')
      mutate()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  const sets = setsData?.sets ?? []

  return (
    <div className="page-layout">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <h1>🃏 Flashcards</h1>
          <p>Generate and review AI-powered study cards</p>
        </div>

        <div className="grid-2" style={{ alignItems: 'start', gap: '2rem' }}>
          {/* Generator */}
          <div className="card">
            <h2 style={{ marginBottom: '1.25rem' }}>✨ Generate New Set</h2>
            <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="fc-text">Study Text</label>
                <textarea
                  id="fc-text"
                  className="input textarea"
                  placeholder="Paste your study material here (100+ words recommended)…"
                  value={text}
                  onChange={e => setText(e.target.value)}
                  rows={7}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="fc-count">Number of Cards</label>
                <select
                  id="fc-count"
                  className="input"
                  value={count}
                  onChange={e => setCount(Number(e.target.value))}
                >
                  {[3, 5, 8, 10, 15, 20].map(n => (
                    <option key={n} value={n}>{n} cards</option>
                  ))}
                </select>
              </div>
              {error && <div className="alert alert-error">⚠️ {error}</div>}
              {success && <div className="alert alert-success">{success}</div>}
              {loading && (
                <div className="alert alert-info" style={{ fontSize: '0.85rem' }}>
                  ⏳ AI is generating your flashcards — may take 20–30s on free tier…
                </div>
              )}
              <button type="submit" disabled={loading || text.trim().length < 20} className="btn btn-primary btn-lg">
                {loading ? <><div className="spinner" style={{ width: 18, height: 18 }} /> Generating…</> : '🃏 Generate Flashcards'}
              </button>
            </form>
          </div>

          {/* Sets List */}
          <div>
            <h2 style={{ marginBottom: '1rem' }}>📚 Your Sets ({sets.length})</h2>
            {sets.length === 0 ? (
              <div className="card empty-state">
                <div className="empty-state-icon">🃏</div>
                <p>No flashcard sets yet. Generate your first set!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {sets.map((s: any) => (
                  <Link
                    key={s.id}
                    href={`/flashcards/${s.id}`}
                    className="card animate-fade-in"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}
                  >
                    <span style={{ fontSize: '1.5rem' }}>🃏</span>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{s.title}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(s.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span style={{ color: 'var(--text-muted)' }}>→</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
