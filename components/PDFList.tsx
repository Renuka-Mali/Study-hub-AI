'use client'
import useSWR, { mutate } from 'swr'
import { Upload } from '@/types'
import { useState } from 'react'

const fetcher = (url: string) => fetch(url).then(r => r.json())

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export default function PDFList() {
  const { data, isLoading } = useSWR<{ uploads: Upload[] }>('/api/uploads', fetcher)
  const [deleting, setDeleting] = useState<string | null>(null)

  async function handleDelete(id: string, filename: string) {
    if (!confirm(`Delete "${filename}"? This also removes its summaries and flashcards.`)) return
    setDeleting(id)
    try {
      const res = await fetch(`/api/uploads/${id}`, { method: 'DELETE' })
      if (res.ok) mutate('/api/uploads')
    } catch {/* ignore */} finally {
      setDeleting(null)
    }
  }

  if (isLoading) {
    return (
      <div className="grid-cards">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 120 }} />
        ))}
      </div>
    )
  }

  const uploads = data?.uploads ?? []

  if (uploads.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>No files yet</p>
        <p style={{ fontSize: '0.85rem' }}>Upload a PDF to get started</p>
      </div>
    )
  }

  return (
    <div className="grid-cards">
      {uploads.map(upload => (
        <div key={upload.id} className="card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <span style={{ fontSize: '2rem' }}>📄</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 600, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {upload.filename}
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {formatBytes(upload.size_bytes)} · {formatDate(upload.created_at)}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <a
              href={`/summaries/${upload.id}`}
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
            >
              📝 Summarize
            </a>
            <a
              href={`/flashcards?uploadId=${upload.id}`}
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
            >
              🃏 Flashcards
            </a>
            <button
              onClick={() => handleDelete(upload.id, upload.filename)}
              disabled={deleting === upload.id}
              className="btn btn-danger btn-sm"
            >
              {deleting === upload.id ? '…' : '🗑️'}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
