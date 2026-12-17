import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { Op } from 'sequelize'
import { getModels } from '@/models'

const COOLDOWN_MINUTES = 10

const bodySchema = z.object({
  status: z.enum(['HAS_CASH', 'OUT_OF_CASH', 'OFFLINE']),
  note: z.string().max(500).nullable().default(null),
  reporterHash: z.string().min(1),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: { atmId: string } },
) {
  const { Atm } = getModels()
  const atm = await Atm.findByPk(Number(params.atmId))
  if (!atm) {
    return NextResponse.json({ error: 'ATM not found' }, { status: 404 })
  }

  const { Report } = getModels()
  const reports = await Report.findAll({
    where: { atmId: Number(params.atmId) },
    order: [['created_at', 'DESC']],
    limit: 50,
  })

  return NextResponse.json(reports)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { atmId: string } },
) {
  const { Atm } = getModels()
  const atm = await Atm.findByPk(Number(params.atmId))
  if (!atm) {
    return NextResponse.json({ error: 'ATM not found' }, { status: 404 })
  }

  const parsed = bodySchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid body' }, { status: 400 })
  }
  const { status, note, reporterHash } = parsed.data

  const { Report } = getModels()
  const recent = await Report.findOne({
    where: {
      atmId: Number(params.atmId),
      reporterHash,
      createdAt: { [Op.gt]: new Date(Date.now() - COOLDOWN_MINUTES * 60 * 1000) },
    },
  })
  if (recent) {
    return NextResponse.json(
      { error: `cooldown: one report per ATM per ${COOLDOWN_MINUTES} minutes` },
      { status: 409 },
    )
  }

  const report = await Report.create({
    atmId: Number(params.atmId),
    status,
    note,
    reporterHash,
  })

  return NextResponse.json(report, { status: 201 })
}
