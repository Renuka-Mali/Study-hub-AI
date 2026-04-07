'use client'
import { useState } from 'react'
import { Flashcard } from '@/types'

interface FlashcardViewerProps {
  flashcards: Flashcard[]
  title?: string
}

export default function FlashcardViewer({ flashcards, title }: FlashcardViewerProps) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [quizMode, setQuizMode] = useState(false)
  const [score, setScore] = useState({ correct: 0, wrong: 0 })
  const [answered, setAnswered] = useState<boolean | null>(null)

  const card = flashcards[index]
  const total = flashcards.length

  function next() {
    setFlipped(false)
    setAnswered(null)
    setIndex(i => Math.min(i + 1, total - 1))
  }
  function prev() {
    setFlipped(false)
    setAnswered(null)
    setIndex(i => Math.max(i - 1, 0))
  }
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') next()
    if (e.key === 'ArrowLeft') prev()
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(f => !f) }
  }
  function markCorrect() {
    setScore(s => ({ ...s, correct: s.correct + 1 }))
    setAnswered(true)
    setTimeout(next, 600)
  }
  function markWrong() {
    setScore(s => ({ ...s, wrong: s.wrong + 1 }))
    setAnswered(false)
    setTimeout(next, 600)
  }

  if (!card) return <div className="empty-state"><div className="empty-state-icon">🃏</div><p>No flashcards</p></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', alignItems: 'center' }}>
      {title && <h2 style={{ textAlign: 'center' }}>{title}</h2>}

      {/* Controls */}
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', width: '100%', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div className="tab-bar">
          <button className={`tab-btn ${!quizMode ? 'active' : ''}`} onClick={() => { setQuizMode(false); setFlipped(false) }}>
            📖 Study Mode
          </button>
          <button className={`tab-btn ${quizMode ? 'active' : ''}`} onClick={() => { setQuizMode(true); setFlipped(false); setScore({ correct: 0, wrong: 0 }) }}>
            🧪 Quiz Mode
          </button>
        </div>
        {quizMode && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <span className="badge badge-green">✓ {score.correct}</span>
            <span className="badge badge-red">✗ {score.wrong}</span>
          </div>
        )}
      </div>

      {/* Progress */}
      <div style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          <span>Card {index + 1} of {total}</span>
          <span>{Math.round(((index + 1) / total) * 100)}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </div>

      {/* Flip Card */}
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? `Answer: ${card.back}` : `Question: ${card.front}. Press Space to flip.`}
        onKeyDown={handleKeyDown}
        onClick={() => !quizMode && setFlipped(f => !f)}
        style={{
          width: '100%',
          maxWidth: 560,
          perspective: 1200,
          cursor: quizMode ? 'default' : 'pointer',
          outline: 'none',
        }}
      >
        <div style={{
          position: 'relative',
          width: '100%',
          paddingBottom: '60%',
          transformStyle: 'preserve-3d',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
        }}>
          {/* Front */}
          <div style={{
            position: 'absolute', inset: 0,
            backfaceVisibility: 'hidden',
            background: 'var(--bg-card)',
            backgroundImage: 'var(--gradient-card)',
            border: `1px solid ${answered === false ? 'rgba(239,68,68,0.5)' : answered === true ? 'rgba(16,185,129,0.5)' : 'var(--border)'}`,
            borderRadius: 20,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '2rem',
            boxShadow: 'var(--shadow-md)',
          }}>
            <div className="badge badge-purple" style={{ marginBottom: '1rem' }}>Question</div>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, textAlign: 'center', lineHeight: 1.6 }}>{card.front}</p>
            {!quizMode && <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Click or press Space to flip</p>}
          </div>
          {/* Back */}
          <div style={{
            position: 'absolute', inset: 0,
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(59,130,246,0.1))',
            border: '1px solid rgba(139,92,246,0.3)',
            borderRadius: 20,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '2rem',
            boxShadow: 'var(--shadow-glow)',
          }}>
            <div className="badge badge-blue" style={{ marginBottom: '1rem' }}>Answer</div>
            <p style={{ fontSize: '1.05rem', textAlign: 'center', lineHeight: 1.6 }}>{card.back}</p>
          </div>
        </div>
      </div>

      {/* Quiz Mode Buttons */}
      {quizMode && (
        <div style={{ display: 'flex', gap: '1rem', width: '100%', maxWidth: 560 }}>
          <button onClick={() => { setFlipped(true) }} disabled={flipped} className="btn btn-secondary" style={{ flex: 1 }}>
            👁️ Reveal Answer
          </button>
          {flipped && (
            <>
              <button onClick={markCorrect} className="btn btn-primary" style={{ flex: 1, background: 'var(--accent-green)' }}>
                ✓ Got it
              </button>
              <button onClick={markWrong} className="btn btn-danger" style={{ flex: 1 }}>
                ✗ Missed
              </button>
            </>
          )}
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <button onClick={prev} disabled={index === 0} className="btn btn-secondary">
          ← Prev
        </button>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', minWidth: 60, textAlign: 'center' }}>
          {index + 1} / {total}
        </span>
        <button onClick={next} disabled={index === total - 1} className="btn btn-secondary">
          Next →
        </button>
      </div>

      {index === total - 1 && quizMode && (
        <div className="card" style={{ textAlign: 'center', width: '100%', maxWidth: 560 }}>
          <p style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🎉 Complete!</p>
          <p>Score: <strong style={{ color: 'var(--accent-green)' }}>{score.correct}</strong> correct, <strong style={{ color: '#f87171' }}>{score.wrong}</strong> missed</p>
          <button onClick={() => { setIndex(0); setFlipped(false); setScore({ correct: 0, wrong: 0 }) }} className="btn btn-primary" style={{ marginTop: '1rem' }}>
            🔄 Restart Quiz
          </button>
        </div>
      )}
    </div>
  )
}
