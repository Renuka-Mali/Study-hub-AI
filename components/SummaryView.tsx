'use client'
import { useState } from 'react'

interface SummaryViewProps {
  uploadId?: string
  initialSummary?: string
  initialSummaryId?: string
}

export default function SummaryView({ uploadId, initialSummary, initialSummaryId }: SummaryViewProps) {
  const [summary, setSummary] = useState(initialSummary ?? '')
  const [summaryId, setSummaryId] = useState(initialSummaryId ?? '')
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleGenerate() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId, text: text || undefined, maxLength: 300 }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSummary(data.summary)
      setSummaryId(data.summaryId)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Summarization failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(summary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {!uploadId && (
        <div className="form-group">
          <label className="form-label" htmlFor="summary-text">Paste text to summarize</label>
          <textarea
            id="summary-text"
            className="input textarea"
            placeholder="Paste your study material here (min ~100 words for best results)…"
            value={text}
            onChange={e => setText(e.target.value)}
            rows={6}
          />
        </div>
      )}

      <button
        onClick={handleGenerate}
        disabled={loading || (!uploadId && text.trim().length < 20)}
        className="btn btn-primary"
      >
        {loading ? (
          <><div className="spinner" style={{ width: 18, height: 18 }} /> Generating summary…</>
        ) : (
          '✨ Generate Summary'
        )}
      </button>

      {loading && (
        <div className="alert alert-info" style={{ fontSize: '0.85rem' }}>
          ⏳ Hugging Face model may take 20–30s to warm up on the free tier. Please wait…
        </div>
      )}

      {error && <div className="alert alert-error">⚠️ {error}</div>}

      {summary && (
        <div className="card animate-fade-in" style={{ position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              📝 Summary
            </h3>
            <button onClick={handleCopy} className="btn btn-secondary btn-sm">
              {copied ? '✅ Copied!' : '📋 Copy'}
            </button>
          </div>
          <p style={{ lineHeight: 1.8, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
            {summary}
          </p>
          {summaryId && (
            <p style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              ID: {summaryId} · Model: facebook/bart-large-cnn
            </p>
          )}
        </div>
      )}
    </div>
  )
}
