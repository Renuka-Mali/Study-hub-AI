'use client'
import { useState, useRef } from 'react'
import { mutate } from 'swr'

export default function UploadForm() {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFileSelect(file: File | null) {
    if (!file) return
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are accepted.')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('File must be under 20 MB.')
      return
    }
    setError(null)
    setSuccess(null)
    setSelectedFile(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedFile) { setError('Please select a PDF file.'); return }

    setUploading(true)
    setError(null)
    setProgress(0)

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', '/api/uploads')
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
        }
        xhr.onload = () => {
          if (xhr.status === 201) {
            setSuccess(`✅ "${selectedFile.name}" uploaded successfully!`)
            setSelectedFile(null)
            if (fileRef.current) fileRef.current.value = ''
            mutate('/api/uploads')
            resolve()
          } else {
            const body = JSON.parse(xhr.responseText)
            reject(new Error(body.error ?? 'Upload failed'))
          }
        }
        xhr.onerror = () => reject(new Error('Network error — check your connection'))
        xhr.send(formData)
      })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          handleFileSelect(e.dataTransfer.files?.[0] ?? null)
        }}
        onClick={() => fileRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? 'var(--accent-purple)' : selectedFile ? 'var(--accent-green)' : 'var(--border)'}`,
          borderRadius: 16,
          padding: '2.5rem',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragOver
            ? 'rgba(139,92,246,0.08)'
            : selectedFile
              ? 'rgba(16,185,129,0.05)'
              : 'var(--bg-secondary)',
          transition: 'all 0.25s ease',
          userSelect: 'none',
        }}
      >
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          style={{ display: 'none' }}
          id="pdf-input"
          onChange={e => handleFileSelect(e.target.files?.[0] ?? null)}
        />
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>
          {selectedFile ? '📄' : '📁'}
        </div>
        {selectedFile ? (
          <>
            <p style={{ fontWeight: 600, color: 'var(--accent-green)', marginBottom: '0.25rem' }}>
              {selectedFile.name}
            </p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB — click to change
            </p>
          </>
        ) : (
          <>
            <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
              Drag & drop your PDF here
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              or <span style={{ color: 'var(--accent-purple)' }}>click to browse</span> — max 20 MB
            </p>
          </>
        )}
      </div>

      {/* Progress Bar */}
      {uploading && (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
            Uploading to notes… {progress}%
          </p>
        </div>
      )}

      {error && <div className="alert alert-error">⚠️ {error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <button
        type="submit"
        disabled={uploading || !selectedFile}
        className="btn btn-primary btn-lg"
      >
        {uploading ? (
          <><div className="spinner" style={{ width: 18, height: 18 }} /> Uploading…</>
        ) : (
          '📤 Upload to Notes'
        )}
      </button>
    </form>
  )
}
