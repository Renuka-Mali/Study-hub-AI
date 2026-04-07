// app/api/placements/route.ts — GET: paginated + filtered placement records
import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200)
  const offset = parseInt(searchParams.get('offset') ?? '0')

  let query = supabaseAdmin
    .from('placements')
    .select('*', { count: 'exact' })
    .range(offset, offset + limit - 1)

  if (search) {
    query = query.or(
      `specialization.ilike.%${search}%,undergrad_degree.ilike.%${search}%,status.ilike.%${search}%`
    )
  }

  const { data: records, count, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ total: count ?? 0, records: records ?? [] })
}
