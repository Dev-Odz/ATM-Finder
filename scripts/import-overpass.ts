import { getSequelize, connectDb, closeDb } from '../lib/db'
import { createAtmModel } from '../models/Atm'

const OVERPASS_URL = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter'
// Default bbox: London, UK (south, west, north, east)
const BBOX = process.env.BBOX ?? '51.37,-0.45,51.62,0.33'

async function main() {
  const sequelize = getSequelize()
  const Atm = createAtmModel(sequelize)
  await connectDb()

  const [south, west, north, east] = BBOX.split(',').map(Number)

  const query = `
[out:json][timeout:60];
node["amenity"="atm"](${south},${west},${north},${east});
out body;
>
;
out skel qt;
`

  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: query }),
  })
  if (!res.ok) throw new Error(`Overpass failed: ${res.status}`)
  const data = await res.json()

  const elements: any[] = data.elements ?? []
  let inserted = 0

  for (const el of elements) {
    if (el.type !== 'node' || el.lat == null || el.lon == null) continue
    const tags = el.tags ?? {}
    const is24h = /24\/7/.test(tags.opening_hours ?? '')

    const existing = await Atm.findOne({ where: { osmId: el.id } })
    if (existing) continue

    await Atm.create({
      osmId: el.id,
      name: tags.name ?? null,
      bank: tags.operator ?? tags.brand ?? null,
      network: tags.network ?? null,
      address:
        tags['addr:full'] ??
        [tags['addr:housenumber'], tags['addr:street'], tags['addr:postcode']]
          .filter(Boolean)
          .join(' ') ?? null,
      is24h,
      location: sequelize.literal(
        `ST_SetSRID(ST_MakePoint(${el.lon}, ${el.lat}), 4326)::geography`,
      ),
    })
    inserted++
  }

  console.log(`Imported ${inserted} new ATMs (${elements.length} elements).`)
  await closeDb()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
