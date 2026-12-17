import { DataTypes, Model, Optional, Sequelize } from 'sequelize'

export interface AtmAttributes {
  id: number
  name: string | null
  bank: string | null
  network: string | null
  address: string | null
  is24h: boolean
  osmId: number | null
  location: any
  createdAt?: Date
  updatedAt?: Date
}

export type AtmCreationAttributes = Optional<AtmAttributes, 'id'>

export function createAtmModel(sequelize: Sequelize) {
  class Atm extends Model<AtmAttributes, AtmCreationAttributes>
    implements AtmAttributes {
    public id!: number
    public name!: string | null
    public bank!: string | null
    public network!: string | null
    public address!: string | null
    public is24h!: boolean
    public osmId!: number | null
    public location!: any
    public readonly createdAt!: Date
    public readonly updatedAt!: Date
  }

  Atm.init(
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      name: DataTypes.TEXT,
      bank: DataTypes.TEXT,
      network: DataTypes.TEXT,
      address: DataTypes.TEXT,
      is24h: { type: DataTypes.BOOLEAN, defaultValue: false },
      osmId: { type: DataTypes.INTEGER, unique: true },
      location: DataTypes.GEOMETRY('POINT', 4326),
    },
    { sequelize, modelName: 'atm', timestamps: true },
  )

  return Atm
}
