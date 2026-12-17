import { Sequelize } from 'sequelize'

export const sequelize = new Sequelize(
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

export async function connectDb() {
  await sequelize.authenticate()
}

export async function closeDb() {
  await sequelize.close()
}
