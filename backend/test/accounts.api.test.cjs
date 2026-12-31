// Kiểm thử HTTP /api/accounts: xác thực, phân quyền và validation.
const assert = require('node:assert/strict')
const { afterEach, beforeEach, test } = require('node:test')
const { Module, UnauthorizedException } = require('@nestjs/common')
const { NestFactory } = require('@nestjs/core')
const { AccountsController } = require('../dist/features/accounts/accounts.controller.js')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { JwtStrategy } = require('../dist/features/auth/jwt.strategy.js')
const { ApiValidationPipe } = require('../dist/shared/api-validation.pipe.js')

const validPassword = 'test-password-for-role'
const created = []
const accounts = {
  async list() {
    return { items: [{ id: 2, role: 'HR' }], total: 1, page: 1, pageSize: 10 }
  },
  async createForRole(input, role) {
    created.push({ input, role })
    return { message: 'Tạo tài khoản thành công.' }
  },
}
const strategy = {
  async validate(token) {
    if (token === 'invalid') throw new UnauthorizedException()
    return {
      accountNo: token === 'admin' ? '1' : '2',
      email: `${token}@example.test`,
      role: [token === 'admin' ? 'QUAN_TRI' : 'HR'],
      exp: 2_000_000_000,
    }
  },
}

class AccountsApiTestModule {}
Module({
  controllers: [AccountsController],
  providers: [
    { provide: AccountsService, useValue: accounts },
    { provide: JwtStrategy, useValue: strategy },
  ],
})(AccountsApiTestModule)

let app
let baseUrl

beforeEach(async () => {
  created.length = 0
  app = await NestFactory.create(AccountsApiTestModule, { logger: false })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ApiValidationPipe())
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

afterEach(async () => {
  await app?.close()
})

function createAccount(token, body) {
  return fetch(`${baseUrl}/api/accounts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
}

test('GET /api/accounts only returns account data to admins and disables caching', async () => {
  const list = token => fetch(`${baseUrl}/api/accounts`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  assert.equal((await list()).status, 401)
  assert.equal((await list('hr')).status, 403)
  const response = await list('admin')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), await accounts.list())
})

test('POST /api/accounts allows an authenticated admin to create each supported role', async () => {
  for (const role of ['THUC_TAP_SINH', 'HR', 'MENTOR']) {
    const response = await createAccount('admin', {
      email: `${role.toLowerCase()}@example.test`,
      password: validPassword,
      fullName: 'Account Example',
      role,
    })
    assert.equal(response.status, 201)
    assert.deepEqual(await response.json(), { message: 'Tạo tài khoản thành công.' })
  }
  assert.deepEqual(created.map(entry => entry.role), ['THUC_TAP_SINH', 'HR', 'MENTOR'])
})

test('POST /api/accounts applies registration rules to new passwords and supplied profile fields', async () => {
  const body = {
    email: 'mentor@example.test',
    password: validPassword,
    fullName: 'Mentor Example',
    role: 'MENTOR',
    phoneNumber: '0901234567',
    dateOfBirth: '2000-02-29',
    gender: 'NU',
    identityNumber: '001234567890',
  }
  for (const fields of [
    { password: ' '.repeat(15) }, { password: 'a'.repeat(14) }, { password: 'á'.repeat(37) },
    { email: 'invalid' }, { fullName: '   ' }, { phoneNumber: '123' },
    { dateOfBirth: '2001-02-29' }, { dateOfBirth: '9999-01-01' },
    { gender: 'INVALID' }, { identityNumber: '123' }, { role: undefined },
  ]) {
    const response = await createAccount('admin', { ...body, ...fields })
    assert.equal(response.status, 400, JSON.stringify(fields))
  }
  assert.equal(created.length, 0)
  const { role, ...input } = body
  const response = await createAccount('admin', { ...body, fullName: ` ${body.fullName} ` })
  assert.equal(response.status, 201)
  assert.deepEqual(created, [{ role, input }])
})

test('POST /api/accounts rejects unauthenticated and non-admin callers', async () => {
  const body = {
    email: 'hr@example.test',
    password: validPassword,
    fullName: 'HR Example',
    role: 'HR',
  }
  assert.equal((await createAccount(null, body)).status, 401)
  assert.equal((await createAccount('hr', body)).status, 403)
  assert.equal(created.length, 0)
})

test('POST /api/accounts rejects admin-role assignment and unknown fields', async () => {
  const body = {
    email: 'admin@example.test',
    password: validPassword,
    fullName: 'Account Example',
    role: 'QUAN_TRI',
  }
  assert.equal((await createAccount('admin', body)).status, 400)
  assert.equal((await createAccount('admin', { ...body, role: 'HR', roleId: 1 })).status, 400)
  assert.equal(created.length, 0)
})
