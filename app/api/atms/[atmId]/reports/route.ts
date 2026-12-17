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
  let atm
  try {
    atm = await Atm.findByPk(Number(params.atmId))
  } catch (err) {
    return NextResponse.json({ error: 'database error' }, { status: 500 })
  }
  if (!atm) {
    return NextResponse.json({ error: 'ATM not found' }, { status: 404 })
  }

  const { Report } = getModels()
  let reports
  try {
    reports = await Report.findAll({
      where: { atmId: Number(params.atmId) },
      order: [['created_at', 'DESC']],
      limit: 50,
    })
  } catch (err) {
    return NextResponse.json({ error: 'database error' }, { status: 500 })
  }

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
  let recent
  try {
    recent = await Report.findOne({
      where: {
        atmId: Number(params.atmId),
        reporterHash,
        createdAt: { [Op.gt]: new Date(Date.now() - COOLDOWN_MINUTES * 60 * 1000) },
      },
    })
  } catch (err) {
    return NextResponse.json({ error: 'database error' }, { status: 500 })
  }
  if (recent) {
    return NextResponse.json(
      { error: `cooldown: one report per ATM per ${COOLDOWN_MINUTES} minutes` },
      { status: 409 },
    )
  }

  let report
  try {
    report = await Report.create({
      atmId: Number(params.atmId),
      status,
      note,
      reporterHash,
    })
  } catch (err) {
    return NextResponse.json({ error: 'database error' }, { status: 500 })
  }

  return NextResponse.json(report, { status: 201 })
}
