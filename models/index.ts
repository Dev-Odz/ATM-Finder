import { Sequelize } from 'sequelize'
import { getSequelize, connectDb, closeDb } from '../lib/db'
import { createReportModel } from './Report'
import type { AtmAttributes } from './Atm'
import type { ReportAttributes } from './Report'

let cached: { sequelize: Sequelize; Atm: any; Report: any } | null = null

export function getModels() {
  if (!cached) {
    const sequelize = getSequelize()
    const { Atm, Report } = createReportModel(sequelize)
    cached = { sequelize, Atm, Report }
  }
  return cached
}

export { connectDb, closeDb }
export type { AtmAttributes, ReportAttributes }
