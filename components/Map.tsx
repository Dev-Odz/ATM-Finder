'use client'

import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Icon } from 'leaflet'
import type { Atm, Status } from '@/types/atm'

const atmIcon = new Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  shadowSize: [41, 41],
})

const STATUS_COLOR: Record<Status, string> = {
  HAS_CASH: '#22c55e',
  OUT_OF_CASH: '#ef4444',
  OFFLINE: '#6b7280',
  unknown: '#9ca3af',
}

type Props = { atms: Atm[]; onSelect: (atm: Atm) => void; center: [number, number] }

export default function Map({ atms, onSelect, center }: Props) {
  const latestStatus = (atm: Atm): Status => (atm.status as Status) ?? 'unknown'

  return (
    <MapContainer
      center={center}
      zoom={13}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      zoomControl
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {atms.map((atm) => (
        <Marker
          key={atm.id}
          position={[atm.location.lat, atm.location.lng]}
          icon={atmIcon}
          eventHandlers={{ click: () => onSelect(atm) }}
        >
          <Popup>
            <div style={{ minWidth: '180px' }}>
              <div style={{ fontWeight: 600 }}>{atm.name || 'ATM'}</div>
              <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '6px' }}>
                {atm.bank || ''} · {atm.address || ''}
              </div>
              <div
                style={{
                  color: STATUS_COLOR[latestStatus(atm)],
                  fontWeight: 600,
                  marginBottom: '6px',
                }}
              >
                {latestStatus(atm)}
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); onSelect(atm) }}
                style={{
                  background: '#2563eb', color: '#fff', border: 'none', padding: '6px 10px',
                  borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer', width: '100%',
                }}
              >
                Report status
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
