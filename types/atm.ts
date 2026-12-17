export type Status = 'HAS_CASH' | 'OUT_OF_CASH' | 'OFFLINE' | 'unknown'

export type Atm = {
  id: number
  name: string | null
  bank: string | null
  network: string | null
  address: string | null
  is24h: boolean
  osmId: number | null
  location: { lat: number; lng: number }
  status: string
  distanceM: number
}
