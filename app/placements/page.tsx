import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyToken } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/server'
import Navbar from '@/components/Navbar'
import PlacementInsights from '@/components/PlacementInsights'

export const metadata = { title: 'Placement Insights — Student AI Hub' }

export default async function PlacementsPage() {
  const userId = verifyToken('') as string

  const { data: user } = await supabaseAdmin.from('users').select('username').eq('id', userId).single()

  return (
    <div className="page-layout">
      <Navbar username={user?.username} />
      <main className="main-content">
        <div className="page-header">
          <h1>📊 Placement Insights</h1>
          <p>Explore student career placement data powered by Kaggle datasets</p>
        </div>
        <PlacementInsights />
      </main>
    </div>
  )
}
