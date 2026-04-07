// app/api/uploads/[id]/route.ts — GET single upload; DELETE upload
import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { supabaseAdmin, getSignedUrl } from '@/lib/supabase/server'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { data: upload, error } = await supabaseAdmin
    .from('uploads')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error || !upload) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const signedUrl = await getSignedUrl(upload.storage_path)
  return NextResponse.json({ ...upload, signedUrl })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { data: upload } = await supabaseAdmin
    .from('uploads')
    .select('storage_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!upload) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Remove from storage
  await supabaseAdmin.storage.from('notes').remove([upload.storage_path])

  // Remove from DB (cascades to summaries, flashcard_sets)
  const { error } = await supabaseAdmin
    .from('uploads')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ deleted: true })
}
