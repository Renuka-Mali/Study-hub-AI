// hooks/useFlashcards.ts
import useSWR from 'swr'
import useSWRMutation from 'swr/mutation'
import { FlashcardSet } from '@/types'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export function useFlashcardSets() {
  const { data, error, isLoading, mutate } = useSWR<{ sets: FlashcardSet[] }>(
    '/api/flashcards',
    fetcher
  )
  return { sets: data?.sets ?? [], isLoading, error, refresh: mutate }
}

async function generateCards(
  url: string,
  { arg }: { arg: { uploadId?: string; text?: string; count?: number } }
) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(arg),
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.error ?? 'Flashcard generation failed')
  }
  return res.json()
}

export function useGenerateFlashcards() {
  return useSWRMutation('/api/flashcards', generateCards)
}
