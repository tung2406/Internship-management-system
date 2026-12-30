const assert = require('node:assert/strict')
const { before, after, test } = require('node:test')
const { NestFactory } = require('@nestjs/core')
const { Module } = require('@nestjs/common')
const { DatabaseService } = require('../dist/database/database.service.js')
const { HealthController } = require('../dist/health/health.controller.js')

class TestModule {}
Module({
  controllers: [HealthController],
  providers: [{ provide: DatabaseService, useValue: { checkConnection: async () => {} } }],
})(TestModule)

let app
let baseUrl

before(async () => {
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

after(async () => {
  await app?.close()
})

test('GET /api/health reports that the API is running', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('GET /api/health/db reports a successful MySQL connection', async (context) => {
  context.mock.method(app.get(DatabaseService), 'checkConnection', async () => {})

  const response = await fetch(`${baseUrl}/api/health/db`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('GET /api/health/db returns 503 when MySQL is unavailable', async (context) => {
  context.mock.method(app.get(DatabaseService), 'checkConnection', async () => {
    throw new Error('MySQL connection failed')
  })

  const response = await fetch(`${baseUrl}/api/health/db`)
  assert.equal(response.status, 503)
  assert.equal((await response.json()).message, 'MySQL is unavailable')
})
