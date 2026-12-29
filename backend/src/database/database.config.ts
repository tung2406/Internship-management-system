import { config } from 'dotenv'
import { resolve } from 'node:path'
import type { MysqlConnectionOptions } from 'typeorm/driver/mysql/MysqlConnectionOptions'

config({ path: resolve(__dirname, '../../../.env') })

export const databaseOptions: MysqlConnectionOptions = {
  type: 'mysql',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || '3306'),
  database: process.env.DB_NAME || 'intern_management',
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  charset: 'utf8mb4',
  entities: [resolve(__dirname, '../**/*.entity.{js,ts}')],
  migrations: [resolve(__dirname, 'migrations/*.{js,ts}')],
  migrationsTransactionMode: 'each',
  synchronize: false,
  connectTimeout: 3000,
  extra: {
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  },
}
