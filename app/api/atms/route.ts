import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { QueryTypes } from 'sequelize'
import { getModels } from '@/models'

const STATUS_WINDOW_HOURS = 6
const POINT_SRID = 4326

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(1).max(50000).default(2000),
  bank: z.string().optional(),
  network: z.string().optional(),
  is24h: z.enum(['true', 'false']).optional(),
  status: z.enum(['HAS_CASH', 'OUT_OF_CASH', 'OFFLINE']).optional(),
})

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const parsed = querySchema.safeParse(Object.fromEntries(searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid query' }, { status: 400 })
  }
  const { lat, lng, radius, bank, network, is24h, status } = parsed.data
  const { sequelize } = getModels()

  const point = `ST_SetSRID(ST_MakePoint(${lng}, ${lat}), ${POINT_SRID})::geography`

  let sql = `
    SELECT a.id, a.name, a.bank, a.network, a.address, a.is24h,
           ST_Y(a.location::geometry) AS lat, ST_X(a.location::geometry) AS lng,
           a."osmId" AS osmId,
           ST_Distance(a.location::geography, ${point}) AS distance_m,
           lr.status
    FROM atms a
    LEFT JOIN LATERAL (
      SELECT r.status
      FROM reports r
      WHERE r.atm_id = a.id
        AND r.created_at > NOW() - INTERVAL '${STATUS_WINDOW_HOURS} hours'
      ORDER BY r.created_at DESC
      LIMIT 1
    ) lr ON true
    WHERE ST_DWithin(a.location::geography, ${point}, :radius)
  `

  const replacements: Record<string, unknown> = { radius }

  if (bank) {
    sql += ` AND a.bank ILIKE :bank`
    replacements.bank = `%${bank}%`
  }
  if (network) {
    sql += ` AND a.network ILIKE :network`
    replacements.network = `%${network}%`
  }
  if (is24h !== undefined) {
    sql += ` AND a.is24h = :is24h`
    replacements.is24h = is24h === 'true'
  }
  if (status) {
    sql += ` AND lr.status = :status`
    replacements.status = status
  }

  sql += ` ORDER BY distance_m ASC LIMIT 100`

  let rows
  try {
    rows = await sequelize.query(sql, {
      replacements,
      type: QueryTypes.SELECT,
    })
  } catch (err) {
    return NextResponse.json({ error: 'database error' }, { status: 500 })
  }

  const results = rows.map((row: any) => ({
    id: row.id,
    name: row.name,
    bank: row.bank,
    network: row.network,
    address: row.address,
    is24h: row.is24h,
    osmId: row.osmId,
    location: { lat: Number(row.lat), lng: Number(row.lng) },
    status: row.status ?? 'unknown',
    distanceM: Math.round(Number(row.distance_m)),
  }))

  return NextResponse.json(results)
}
