import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'
import UploadForm from '@/components/UploadForm'
import PDFList from '@/components/PDFList'

export const metadata = {
  title: 'Upload Notes — Student AI Hub',
  description: 'Upload PDF study materials to your notes storage',
}

export default async function UploadPage() {
  const userId = verifyToken('') as string

  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        <div className="page-header">
          <h1>📤 Upload Notes</h1>
          <p>Upload your PDF study materials — they&apos;re saved securely in your private notes storage</p>
        </div>

        <div className="grid-2" style={{ alignItems: 'start', gap: '2rem' }}>
          {/* Upload Form */}
          <div>
            <div className="card">
              <h2 style={{ marginBottom: '1.25rem' }}>Add New File</h2>
              <UploadForm />
            </div>

            {/* Info Box */}
            <div className="card" style={{ marginTop: '1rem', background: 'rgba(59,130,246,0.05)', borderColor: 'rgba(59,130,246,0.2)' }}>
              <h3 style={{ marginBottom: '0.75rem', color: 'var(--accent-blue)' }}>ℹ️ What happens after upload?</h3>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingLeft: '1.2rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <li>File is stored in your private Supabase <strong style={{ color: 'var(--text-primary)' }}>notes</strong> bucket</li>
                <li>Use <strong style={{ color: 'var(--text-primary)' }}>Summaries</strong> to get an AI-generated summary</li>
                <li>Use <strong style={{ color: 'var(--text-primary)' }}>Flashcards</strong> to generate study cards</li>
                <li>The AI chatbot can reference your uploaded content</li>
              </ul>
            </div>
          </div>

          {/* Existing files */}
          <div>
            <h2 style={{ marginBottom: '1rem' }}>📂 Your Notes</h2>
            <PDFList />
          </div>
        </div>
      </main>
    </div>
  )
}
