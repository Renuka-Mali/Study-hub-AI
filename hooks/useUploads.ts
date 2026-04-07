// hooks/useUploads.ts
import useSWR from 'swr'
import { Upload } from '@/types'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export function useUploads() {
  const { data, error, isLoading, mutate } = useSWR<{ uploads: Upload[] }>(
    '/api/uploads',
    fetcher
  )
  return {
    uploads: data?.uploads ?? [],
    isLoading,
    error,
    refresh: mutate,
  }
}
