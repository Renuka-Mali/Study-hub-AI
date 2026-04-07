import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Student AI Hub — AI-Powered Study Platform',
  description:
    'Upload PDFs, generate summaries and flashcards, explore placement insights, and chat with an AI assistant powered by Hugging Face and Groq.',
  keywords: ['AI study', 'flashcards', 'PDF summarizer', 'student tools', 'placement insights'],
  openGraph: {
    title: 'Student AI Hub',
    description: 'Your AI-powered study companion',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  )
}
