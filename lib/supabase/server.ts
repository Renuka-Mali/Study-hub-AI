// lib/supabase/server.ts — Server-only Supabase admin client
// Uses lazy initialization to avoid crashing at build time when env vars are missing.
import { createClient, SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | null = null

function getClient(): SupabaseClient {
  if (_client) return _client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'placeholder'
  _client = createClient(url, key)
  return _client
}

// Convenience alias — call as a function, not as a module-level singleton
// so env vars are read at request time, not at module import time.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop: string | symbol) {
    return (getClient() as any)[prop]
  },
})

/**
 * Generate a 1-hour signed URL for a file in the 'notes' bucket
 */
export async function getSignedUrl(storagePath: string): Promise<string> {
  const { data, error } = await getClient()
    .storage
    .from('notes')
    .createSignedUrl(storagePath, 60 * 60)

  if (error) throw error
  return data.signedUrl
}
