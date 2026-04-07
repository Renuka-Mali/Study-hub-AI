// lib/auth.ts — Simplified local access bypass
import { NextRequest } from 'next/server'
import { supabaseAdmin } from './supabase/server'

// A constant UUID for the local user replacing the entire auth system
export const DEFAULT_USER_ID = '00000000-0000-0000-0000-000000000000'

let defaultUserCreated = false

export async function ensureDefaultUser() {
  if (defaultUserCreated) return
  
  // Check if they exist, to avoid redundant inserts and potential foreign key breaks
  const { data } = await supabaseAdmin.from('users').select('id').eq('id', DEFAULT_USER_ID).maybeSingle()
  if (!data) {
    await supabaseAdmin.from('users').insert({
      id: DEFAULT_USER_ID,
      username: 'Local User',
      password_hash: 'no-password-needed' // Unused
    })
  }
  defaultUserCreated = true
}

export function verifyToken(token: string): string | null {
  // Always return the default user, bypassing token checks anywhere they are left behind
  return DEFAULT_USER_ID
}

export async function getSessionUser(req?: NextRequest) {
  // Ensure the local user exists in the DB so foreign keys don't fail when making db request
  await ensureDefaultUser()
  return { id: DEFAULT_USER_ID, username: 'Local User' }
}
