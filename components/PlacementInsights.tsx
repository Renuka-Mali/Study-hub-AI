'use client'
import useSWR from 'swr'
import { PlacementRecord } from '@/types'
import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer, Legend,
} from 'recharts'

const fetcher = (url: string) => fetch(url).then(r => r.json())

const COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#ec4899', '#f59e0b']

export default function PlacementInsights() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  const { data, isLoading } = useSWR<{ total: number; records: PlacementRecord[] }>(
    `/api/placements?search=${query}&limit=200`,
    fetcher,
    { revalidateOnFocus: false }
  )

  const records = data?.records ?? []

  // Stats computation
  const placed = records.filter(r => r.status === 'Placed')
  const notPlaced = records.filter(r => r.status !== 'Placed')
  const avgSalary = placed.reduce((s, r) => s + (r.salary ?? 0), 0) / (placed.length || 1)
  const avgMBA = records.reduce((s, r) => s + (r.mba_percentage ?? 0), 0) / (records.length || 1)

  // Placement rate pie
  const pieData = [
    { name: 'Placed', value: placed.length },
    { name: 'Not Placed', value: notPlaced.length },
  ]

  // Specialization bar chart
  const specMap: Record<string, { placed: number; total: number }> = {}
  records.forEach(r => {
    const s = r.specialization ?? 'Unknown'
    if (!specMap[s]) specMap[s] = { placed: 0, total: 0 }
    specMap[s].total++
    if (r.status === 'Placed') specMap[s].placed++
  })
  const specData = Object.entries(specMap)
    .map(([name, v]) => ({ name, placed: v.placed, total: v.total, rate: Math.round((v.placed / v.total) * 100) }))
    .sort((a, b) => b.rate - a.rate)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Search */}
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <input
          className="input"
          placeholder="Search by specialization or degree…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') setQuery(search) }}
          style={{ flex: 1 }}
        />
        <button onClick={() => setQuery(search)} className="btn btn-primary">🔍 Search</button>
        {query && <button onClick={() => { setQuery(''); setSearch('') }} className="btn btn-secondary">✕ Clear</button>}
      </div>

      {isLoading && (
        <div style={{ display: 'flex', gap: '1rem' }}>
          {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 80, flex: 1, borderRadius: 12 }} />)}
        </div>
      )}

      {!isLoading && records.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <p>No placement data found. Run the Kaggle seed script to import data.</p>
        </div>
      )}

      {records.length > 0 && (
        <>
          {/* Stats Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Total Records', value: records.length, icon: '👥' },
              { label: 'Placed', value: placed.length, icon: '✅' },
              { label: 'Avg Salary', value: `₹${(avgSalary / 1000).toFixed(0)}K`, icon: '💰' },
              { label: 'Avg MBA %', value: `${avgMBA.toFixed(1)}%`, icon: '🎓' },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <span style={{ fontSize: '1.5rem' }}>{s.icon}</span>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid-2">
            {/* Placement Rate Pie */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>📊 Placement Rate</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={(props) => `${props.name ?? ''}: ${(((props.percent as number) ?? 0) * 100).toFixed(0)}%`}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Specialization Bar */}
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>🎯 Placement by Specialization</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={specData} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                  <Bar dataKey="placed" name="Placed" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="total" name="Total" fill={COLORS[1]} radius={[4, 4, 0, 0]} opacity={0.5} />
                  <Legend />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div className="card" style={{ overflow: 'auto' }}>
            <h3 style={{ marginBottom: '1rem' }}>📋 Records ({records.length})</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Specialization', 'MBA %', 'Degree %', 'Status', 'Salary'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.slice(0, 50).map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-card-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td style={{ padding: '0.5rem 0.75rem' }}>{r.specialization ?? '—'}</td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>{r.mba_percentage ?? '—'}%</td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>{r.degree_percentage ?? '—'}%</td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>
                      <span className={`badge ${r.status === 'Placed' ? 'badge-green' : 'badge-red'}`}>{r.status}</span>
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>{r.salary ? `₹${r.salary.toLocaleString()}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {records.length > 50 && <p style={{ textAlign: 'center', marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Showing first 50 of {records.length} records</p>}
          </div>
        </>
      )}
    </div>
  )
}
