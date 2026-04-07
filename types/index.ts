// types/index.ts — Shared TypeScript types for Student-AI-Hub

export interface User {
  id: string
  username: string
  created_at: string
}

export interface Upload {
  id: string
  user_id: string
  filename: string
  storage_path: string
  size_bytes: number
  mime_type: string
  text_content?: string | null
  created_at: string
}

export interface Summary {
  id: string
  user_id: string
  upload_id: string | null
  summary: string
  model_used: string | null
  created_at: string
}

export interface FlashcardSet {
  id: string
  user_id: string
  upload_id: string | null
  title: string | null
  model_used: string | null
  created_at: string
}

export interface Flashcard {
  id: string
  set_id: string
  front: string
  back: string
  sort_order: number
}

export interface PlacementRecord {
  id: number
  gender: string | null
  ssc_percentage: number | null
  ssc_board: string | null
  hsc_percentage: number | null
  hsc_board: string | null
  hsc_subject: string | null
  degree_percentage: number | null
  undergrad_degree: string | null
  work_experience: boolean | null
  emp_test_percentage: number | null
  specialization: string | null
  mba_percentage: number | null
  status: string | null
  salary: number | null
}

export interface ConversationLog {
  id: string
  user_id: string
  conversation_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  created_at: string
}

export interface ApiError {
  error: string
}
