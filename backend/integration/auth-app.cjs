const { randomBytes } = require('node:crypto')
const { resolve } = require('node:path')
const { config } = require('dotenv')
const mysql = require('mysql2/promise')
const { DataSource } = require('typeorm')

const database = 'intern_management_auth_test'
const origin = 'http://127.0.0.1:5174'

async function startAuthApp(port = 0) {
  config({ path: resolve(__dirname, '../../.env') })
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('MAILERSEND_TEMPLATE_')) process.env[key] = ''
  }
  const host = process.env.DB_HOST || '127.0.0.1'
  if (
    !['localhost', '127.0.0.1', '::1'].includes(host) ||
    process.env.DB_NAME?.toLowerCase() === database
  ) {
    throw new Error('Auth tests require local MySQL and a separate development database.')
  }

  // Set these before loading AppModule. Never seed the development admin or send real email.
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DB_NAME: database,
    ADMIN_EMAIL: '',
    ADMIN_PASSWORD: '',
    FRONTEND_ORIGIN: origin,
    JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
    JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
    JWT_ACCESS_EXPIRES_IN: '15',
    JWT_REFRESH_EXPIRES_IN: '3600',
    OTP_SECRET: randomBytes(32).toString('hex'),
    MAILERSEND_API_KEY: '',
    MAILERSEND_FROM_EMAIL: 'auth@example.test',
    MAILERSEND_FROM_NAME: 'Edunera',
  })

  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  })
  try {
    await connection.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [database])
  } finally {
    await connection.end()
  }

  const { createApp } = require('../dist/main.js')
  const app = await createApp({ logger: false, abortOnError: false })
  try {
    const db = app.get(DataSource)
    if (db.options.database !== database) throw new Error('Unexpected Auth test database.')
    await db.runMigrations()
    await app.listen(port, '127.0.0.1')
    return app
  } catch (error) {
    await app.close()
    throw error
  }
}

if (require.main === module) {
  startAuthApp(3100).then(async app => {
    // The manual test server only sends to the local test inbox.
    const { createTransport } = require('nodemailer')
    const { MailerSendProvider } = require('../dist/features/mail/mailersend.provider.js')
    const transport = createTransport({ host: '127.0.0.1', port: 1025, secure: false })
    const provider = app.get(MailerSendProvider)
    provider.ensureConfigured = () => {}
    provider.send = async (email, subject, content) => {
      await transport.sendMail({
        from: 'auth@example.test', to: { address: email, name: '' }, subject, ...content,
      })
    }
    app.enableShutdownHooks()
    console.log(`Auth test API: ${await app.getUrl()}/api (${database})`)
  })
}

module.exports = { startAuthApp, origin }
