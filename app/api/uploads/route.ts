// app/api/uploads/route.ts — GET: list uploads; POST: upload to Supabase 'notes' bucket
import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import { randomUUID } from 'crypto'

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('file') as File | null

  if (!file || file.type !== 'application/pdf') {
    return NextResponse.json({ error: 'Invalid file — only PDFs accepted' }, { status: 400 })
  }
  if (file.size > 20 * 1024 * 1024) {
    return NextResponse.json({ error: 'File too large (max 20 MB)' }, { status: 413 })
  }

  const uploadId = randomUUID()
  const storagePath = `${user.id}/${uploadId}.pdf`
  const arrayBuffer = await file.arrayBuffer()

  // Upload to Supabase Storage — bucket: 'notes'
  const { error: storageError } = await supabaseAdmin.storage
    .from('notes')
    .upload(storagePath, new Uint8Array(arrayBuffer), {
      contentType: 'application/pdf',
      upsert: false,
    })

  if (storageError) {
    console.error('[upload storage]', storageError)
    return NextResponse.json({ error: storageError.message }, { status: 500 })
  }

  // Save metadata to DB
  const { data: upload, error: dbError } = await supabaseAdmin
    .from('uploads')
    .insert({
      id: uploadId,
      user_id: user.id,
      filename: file.name,
      storage_path: storagePath,
      size_bytes: file.size,
    })
    .select()
    .single()

  if (dbError) {
    console.error('[upload db]', dbError)
    return NextResponse.json({ error: dbError.message }, { status: 500 })
  }

  return NextResponse.json(
    { uploadId: upload.id, storagePath, filename: file.name },
    { status: 201 }
  )
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabaseAdmin
    .from('uploads')
    .select('id, filename, storage_path, size_bytes, mime_type, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ uploads: data })
}
