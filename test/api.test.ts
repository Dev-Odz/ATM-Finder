import { describe, it } from 'mocha'
import assert from 'node:assert'
import { z } from 'zod'

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(1).max(50000).default(2000),
  bank: z.string().optional(),
  network: z.string().optional(),
  is24h: z.enum(['true', 'false']).optional(),
  status: z.enum(['HAS_CASH', 'OUT_OF_CASH', 'OFFLINE']).optional(),
})

describe('GET /api/atms query validation', () => {
  it('accepts valid lat/lng/radius', () => {
    const parsed = querySchema.safeParse({ lat: '51.5074', lng: '-0.1278', radius: '2000' })
    assert.ok(parsed.success)
    if (parsed.success) {
      assert.strictEqual(parsed.data.lat, 51.5074)
      assert.strictEqual(parsed.data.lng, -0.1278)
      assert.strictEqual(parsed.data.radius, 2000)
    }
  })

  it('rejects out-of-range lat', () => {
    const parsed = querySchema.safeParse({ lat: '91', lng: '0' })
    assert.ok(!parsed.success)
  })

  it('rejects out-of-range lng', () => {
    const parsed = querySchema.safeParse({ lat: '0', lng: '181' })
    assert.ok(!parsed.success)
  })

  it('defaults radius to 2000', () => {
    const parsed = querySchema.safeParse({ lat: '0', lng: '0' })
    assert.ok(parsed.success)
    if (parsed.success) assert.strictEqual(parsed.data.radius, 2000)
  })

  it('rejects invalid status', () => {
    const parsed = querySchema.safeParse({ lat: '0', lng: '0', status: 'UNKNOWN' })
    assert.ok(!parsed.success)
  })
})

describe('POST /api/atms/:id/reports body validation', () => {
  const bodySchema = z.object({
    status: z.enum(['HAS_CASH', 'OUT_OF_CASH', 'OFFLINE']),
    note: z.string().max(500).nullable().default(null),
    reporterHash: z.string().min(1),
  })

  it('accepts valid report body', () => {
    const parsed = bodySchema.safeParse({ status: 'HAS_CASH', note: 'has cash', reporterHash: 'abc' })
    assert.ok(parsed.success)
  })

  it('rejects missing reporterHash', () => {
    const parsed = bodySchema.safeParse({ status: 'HAS_CASH' })
    assert.ok(!parsed.success)
  })

  it('rejects invalid status', () => {
    const parsed = bodySchema.safeParse({ status: 'UNKNOWN', reporterHash: 'abc' })
    assert.ok(!parsed.success)
  })
})
