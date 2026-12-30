// Kiểm thử AccountsService: khởi tạo admin và tạo tài khoản theo vai trò.
const assert = require('node:assert/strict')
const { test } = require('node:test')
const { ConfigService } = require('@nestjs/config')
const { QueryFailedError } = require('typeorm')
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

test('createForRole creates an account with the selected non-admin role and hashes its password', async context => {
  let saved
  const accounts = {
    findOneBy: context.mock.fn(async () => null),
    save: context.mock.fn(async input => {
      saved = input
      return { id: 8 }
    }),
    findOne: context.mock.fn(async () => ({ id: 8, ...saved })),
  }
  const roles = {
    findOneBy: context.mock.fn(async ({ name }) => ({ id: 4, name })),
  }
  const service = new AccountsService(accounts, roles, config)

  assert.deepEqual(await service.createForRole({
    email: 'hr@example.test',
    password: 'test-password-for-role',
    fullName: 'HR Example',
  }, 'HR'), { message: 'Tạo tài khoản thành công.' })
  assert.equal(saved.roleId, 4)
  assert.equal(saved.password, undefined)
  assert.ok(await verifyPassword('test-password-for-role', saved.passwordHash))
})

test('createForRole rejects duplicate emails before looking up or creating the role account', async context => {
  const accounts = {
    findOneBy: context.mock.fn(async () => ({ id: 3 })),
    save: context.mock.fn(),
  }
  const roles = { findOneBy: context.mock.fn() }
  const service = new AccountsService(accounts, roles, config)

  await assert.rejects(service.createForRole({
    email: 'used@example.test',
    password: 'test-password-for-role',
    fullName: 'Used Account',
  }, 'MENTOR'), error => error.getStatus() === 409)
  assert.equal(roles.findOneBy.mock.callCount(), 0)
  assert.equal(accounts.save.mock.callCount(), 0)
})

test('createForRole translates concurrent unique-key conflicts without hiding other database errors', async context => {
  const accounts = {
    findOneBy: context.mock.fn(async () => null),
    save: context.mock.fn(async () => {
      throw new QueryFailedError('INSERT', [], Object.assign(new Error('duplicate'), {
        code: 'ER_DUP_ENTRY',
      }))
    }),
  }
  const roles = { findOneBy: async ({ name }) => ({ id: 4, name }) }
  const service = new AccountsService(accounts, roles, config)

  await assert.rejects(service.createForRole({
    email: 'new@example.test',
    password: 'test-password-for-role',
    fullName: 'New Account',
  }, 'THUC_TAP_SINH'), error => error.getStatus() === 409)

  const failure = new Error('Connection lost')
  accounts.save.mock.mockImplementation(async () => { throw failure })
  await assert.rejects(service.createForRole({
    email: 'other@example.test',
    password: 'test-password-for-role',
    fullName: 'Other Account',
  }, 'HR'), error => error === failure)
})
