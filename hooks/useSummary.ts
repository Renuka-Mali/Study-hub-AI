// hooks/useSummary.ts
import useSWRMutation from 'swr/mutation'
import { Summary } from '@/types'

async function fetchSummary(
  url: string,
  { arg }: { arg: { uploadId?: string; text?: string; maxLength?: number } }
) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...arg, maxLength: arg.maxLength ?? 300 }),
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.error ?? 'Summarization failed')
  }
  return res.json() as Promise<{ summaryId: string; summary: string; uploadId: string | null }>
}

export function useSummarize() {
  return useSWRMutation('/api/summarize', fetchSummary)
}
