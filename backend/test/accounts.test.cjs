const assert = require('node:assert/strict')
const { test } = require('node:test')
const { ConfigService } = require('@nestjs/config')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { verifyPassword } = require('../dist/shared/password.js')

const config = new ConfigService({
  ADMIN_EMAIL: 'admin@example.test',
  ADMIN_PASSWORD: 'test-password-for-admin',
})

test('Initial admin uses the existing QUAN_TRI role and is created only once', async () => {
  const records = []
  const roles = {
    findOneBy: async ({ name }) => name === 'QUAN_TRI' ? { id: 5 } : null,
  }
  const accounts = {
    existsBy: async ({ roleId }) => records.some(row => row.roleId === roleId),
    findOneBy: async () => null,
    save: async data => {
      records.push(data)
      return { id: 1 }
    },
    findOne: async () => ({ id: 1 }),
  }
  const service = new AccountsService(accounts, roles, config)
  await service.onModuleInit()
  await service.onModuleInit()

  assert.equal(records.length, 1)
  const admin = records[0]
  assert.equal(admin.email, config.get('ADMIN_EMAIL'))
  assert.equal(admin.roleId, 5)
  assert.equal(admin.password, undefined)
  assert.ok(await verifyPassword(config.get('ADMIN_PASSWORD'), admin.passwordHash))
})

test('Initial admin never replaces an account that already uses ADMIN_EMAIL', async () => {
  const roles = { findOneBy: async () => ({ id: 5 }) }
  const accounts = {
    existsBy: async () => false,
    findOneBy: async () => ({ id: 9, roleId: 2 }),
  }
  const service = new AccountsService(accounts, roles, config)
  await assert.rejects(service.onModuleInit(), /ADMIN_EMAIL is already used/)
})

test('Initial admin rejects blank, short and oversized passwords before creating an account', async () => {
  const roles = { findOneBy: async () => ({ id: 5 }) }
  const accounts = { existsBy: async () => false }
  for (const password of [' '.repeat(15), 'a'.repeat(14), 'á'.repeat(37)]) {
    const settings = new ConfigService({ ADMIN_EMAIL: 'admin@example.test', ADMIN_PASSWORD: password })
    await assert.rejects(new AccountsService(accounts, roles, settings).onModuleInit(), /ADMIN_PASSWORD/)
  }
})
