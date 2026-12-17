'use client'

import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import type { Atm, Status } from '@/types/atm'

const Map = dynamic<{
  atms: Atm[]
  onSelect: (atm: Atm) => void
  center: [number, number]
}>(() => import('../components/Map'), { ssr: false })

const STATUS_COLOR: Record<Status, string> = {
  HAS_CASH: '#22c55e',
  OUT_OF_CASH: '#ef4444',
  OFFLINE: '#6b7280',
  unknown: '#9ca3af',
}

export default function Home() {
  const [atms, setAtms] = useState<Atm[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    lat: '',
    lng: '',
    radius: '2000',
    bank: '',
    network: '',
    is24h: '',
    status: '',
  })
  const [center, setCenter] = useState<[number, number]>([51.5074, -0.1278])
  const [reportAtm, setReportAtm] = useState<Atm | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportStatus, setReportStatus] = useState<Status>('HAS_CASH')
  const [reportNote, setReportNote] = useState('')
  const [reportSending, setReportSending] = useState(false)
  const [reportResult, setReportResult] = useState<{ ok: boolean; msg: string } | null>(null)

  const setField = (k: string, v: string) =>
    setFilters((f) => ({ ...f, [k]: v }))

  const fetchAtms = useCallback(async () => {
    if (!filters.lat || !filters.lng) return
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        lat: filters.lat,
        lng: filters.lng,
        radius: filters.radius,
      })
      if (filters.bank) params.set('bank', filters.bank)
      if (filters.network) params.set('network', filters.network)
      if (filters.is24h) params.set('is24h', filters.is24h)
      if (filters.status) params.set('status', filters.status)
      const res = await fetch(`/api/atms?${params}`)
      if (!res.ok) throw new Error('failed to load ATMs')
      const data: Atm[] = await res.json()
      setAtms(data)
      if (data[0]) setCenter([data[0].location.lat, data[0].location.lng])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unknown error')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFilters((f) => ({
          ...f,
          lat: String(pos.coords.latitude),
          lng: String(pos.coords.longitude),
        }))
        setCenter([pos.coords.latitude, pos.coords.longitude])
      },
      () => {},
      { enableHighAccuracy: true },
    )
  }, [])

  useEffect(() => {
    fetchAtms()
  }, [filters, fetchAtms])

  const latestStatus = (atm: Atm): Status => (atm.status as Status) ?? 'unknown'

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportAtm) return
    setReportSending(true)
    setReportResult(null)
    try {
      const res = await fetch(`/api/atms/${reportAtm.id}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: reportStatus,
          note: reportNote || undefined,
          reporterHash: 'demo-reporter',
        }),
      })
      if (res.status === 409) {
        setReportResult({ ok: false, msg: 'Cooldown: wait 10 minutes before reporting this ATM again.' })
      } else if (!res.ok) {
        setReportResult({ ok: false, msg: 'Failed to submit report.' })
      } else {
        setReportResult({ ok: true, msg: 'Report submitted.' })
        setReportOpen(false)
        setReportNote('')
        await fetchAtms()
      }
    } catch {
      setReportResult({ ok: false, msg: 'Failed to submit report.' })
    } finally {
      setReportSending(false)
    }
  }

  return (
    <main style={{ display: 'flex', flexDirection: 'column', height: '100vh', margin: 0, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ padding: '10px 16px', borderBottom: '1px solid #e5e7eb', background: '#fff' }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>ATM Finder</h1>
        {error && (
          <p style={{ color: '#dc2626', fontSize: '0.875rem', margin: '4px 0 0' }}>{error}</p>
        )}
      </header>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <aside style={{ width: '340px', borderRight: '1px solid #e5e7eb', overflowY: 'auto', background: '#f9fafb' }}>
          <section style={{ padding: '16px' }}>
            <h2 style={{ margin: '0 0 10px', fontSize: '0.95rem' }}>Filters</h2>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input
                type="number" step="any" placeholder="lat"
                value={filters.lat}
                onChange={(e) => setField('lat', e.target.value)}
                style={{ flex: 1, padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
              <input
                type="number" step="any" placeholder="lng"
                value={filters.lng}
                onChange={(e) => setField('lng', e.target.value)}
                style={{ flex: 1, padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginBottom: '4px' }}>Radius (m)</label>
              <input
                type="number" value={filters.radius}
                onChange={(e) => setField('radius', e.target.value)}
                style={{ width: '100%', padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginBottom: '4px' }}>Bank</label>
              <input
                value={filters.bank}
                onChange={(e) => setField('bank', e.target.value)}
                style={{ width: '100%', padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginBottom: '4px' }}>Network</label>
              <input
                value={filters.network}
                onChange={(e) => setField('network', e.target.value)}
                style={{ width: '100%', padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#6b7280' }}>
                <input
                  type="checkbox"
                  checked={filters.is24h === 'true'}
                  onChange={(e) => setField('is24h', e.target.checked ? 'true' : '')}
                />
                24/7
              </label>
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginBottom: '4px' }}>Status</label>
              <select
                value={filters.status}
                onChange={(e) => setField('status', e.target.value)}
                style={{ width: '100%', padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
              >
                <option value="">Any</option>
                <option value="HAS_CASH">Has cash</option>
                <option value="OUT_OF_CASH">Out of cash</option>
                <option value="OFFLINE">Offline</option>
              </select>
            </div>
            <div style={{ color: '#6b7280', fontSize: '0.8rem' }}>
              Status = latest report in the last 6 hours.
            </div>
          </section>

          <section style={{ padding: '16px' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '0.95rem' }}>Results ({atms.length})</h2>
            {loading && <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>Loading…</div>}
            {error && !loading && (
              <div style={{ padding: '12px', borderRadius: '6px', background: '#fee2e2', color: '#991b1b', fontSize: '0.85rem', marginBottom: '10px' }}>
                {error}
                <button
                  onClick={() => { setError(null); fetchAtms() }}
                  style={{ marginLeft: '10px', background: '#dc2626', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                >
                  Retry
                </button>
              </div>
            )}
            {atms.map((atm) => (
              <div
                key={atm.id}
                style={{
                  borderBottom: '1px solid #e5e7eb',
                  padding: '10px 0',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
                onClick={() => { setReportAtm(atm); setReportOpen(true) }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{atm.name || 'ATM'}</div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    {atm.bank || ''}{atm.address ? ' · ' + atm.address : ''}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.85rem' }}>
                  <div>{atm.distanceM} m</div>
                  <div style={{ color: STATUS_COLOR[latestStatus(atm)], fontWeight: 600, marginTop: '2px' }}>
                    {latestStatus(atm)}
                  </div>
                </div>
              </div>
            ))}
            {atms.length === 0 && !loading && !error && (
              <div style={{ fontSize: '0.85rem', color: '#6b7280', padding: '12px', borderRadius: '6px', background: '#f3f4f6' }}>
                No ATMs found in this radius. Try widening the radius or changing filters.
              </div>
            )}
          </section>
        </aside>

        <div style={{ flex: 1, position: 'relative' }}>
          {filters.lat && filters.lng && (
            <Map
              atms={atms}
              center={[Number(filters.lat), Number(filters.lng)]}
              onSelect={(atm) => { setReportAtm(atm); setReportOpen(true) }}
            />
          )}
        </div>
      </div>

      {reportAtm && reportOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setReportOpen(false) }}
        >
          <div
            style={{
              background: '#fff', padding: '20px', borderRadius: '8px', minWidth: '300px',
              maxWidth: '90vw', maxHeight: '90vh', overflowY: 'auto',
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>Report {reportAtm.name || 'ATM'}</h2>
            {reportResult && (
              <div style={{ padding: '8px 10px', borderRadius: '6px', marginBottom: '12px',
                background: reportResult.ok ? '#dcfce7' : '#fee2e2', color: reportResult.ok ? '#166534' : '#991b1b', fontSize: '0.85rem' }}>
                {reportResult.msg}
              </div>
            )}
            <form onSubmit={handleReport}>
              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginBottom: '4px' }}>Status</label>
                <select
                  value={reportStatus}
                  onChange={(e) => setReportStatus(e.target.value as Status)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
                >
                  <option value="HAS_CASH">Has cash</option>
                  <option value="OUT_OF_CASH">Out of cash</option>
                  <option value="OFFLINE">Offline</option>
                </select>
              </div>
              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginBottom: '4px' }}>Note</label>
                <textarea
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  style={{ padding: '6px 12px', fontSize: '0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', background: '#fff', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSending}
                  style={{ padding: '6px 12px', fontSize: '0.85rem', border: 'none', borderRadius: '6px', background: '#2563eb', color: '#fff', cursor: reportSending ? 'not-allowed' : 'pointer' }}
                >
                  {reportSending ? 'Sending…' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
