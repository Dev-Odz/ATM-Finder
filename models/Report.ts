import { DataTypes, Model, Optional, Sequelize } from 'sequelize'
import { createAtmModel, type AtmAttributes } from './Atm'

export type AtmStatus = 'HAS_CASH' | 'OUT_OF_CASH' | 'OFFLINE'

export interface ReportAttributes {
  id: number
  atmId: number
  status: AtmStatus
  note: string | null
  reporterHash: string
  createdAt?: Date
}

export type ReportCreationAttributes = Optional<
  ReportAttributes,
  'id' | 'createdAt'
>

export function createReportModel(sequelize: Sequelize) {
  const Atm = createAtmModel(sequelize)

  class Report extends Model<ReportAttributes, ReportCreationAttributes>
    implements ReportAttributes {
    public id!: number
    public atmId!: number
    public status!: AtmStatus
    public note!: string | null
    public reporterHash!: string
    public readonly createdAt!: Date
  }

  Report.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      atmId: { type: DataTypes.INTEGER, allowNull: false, field: 'atm_id' },
      status: {
        type: DataTypes.ENUM('HAS_CASH', 'OUT_OF_CASH', 'OFFLINE'),
        allowNull: false,
      },
      note: DataTypes.TEXT,
      reporterHash: { type: DataTypes.TEXT, allowNull: false },
    },
    { sequelize, modelName: 'report', timestamps: true, underscored: true },
  )

  Atm.hasMany(Report, { foreignKey: 'atm_id', as: 'reports' })
  Report.belongsTo(Atm, { foreignKey: 'atm_id', as: 'atm' })

  return { Atm, Report }
}
