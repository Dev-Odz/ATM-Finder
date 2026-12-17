import { Sequelize } from 'sequelize'

let _sequelize: Sequelize | null = null

export function getSequelize(): Sequelize {
  if (!_sequelize) {
    _sequelize = new Sequelize(
      process.env.DB_NAME ?? 'atm_finder',
      process.env.DB_USER ?? 'atm',
      process.env.DB_PASSWORD ?? 'atm',
      {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        dialect: 'postgres',
        logging: false,
      },
    )
  }
  return _sequelize
}

export async function connectDb() {
  await getSequelize().authenticate()
}

export async function closeDb() {
  await _sequelize?.close()
  _sequelize = null
}
