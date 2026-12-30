const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { before, after, test } = require('node:test')
const { Module, ValidationPipe } = require('@nestjs/common')
const { NestFactory } = require('@nestjs/core')
const { JwtModule, JwtService } = require('@nestjs/jwt')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { AuthController } = require('../dist/features/auth/auth.controller.js')
const { AuthService } = require('../dist/features/auth/auth.service.js')
const { hashPassword } = require('../dist/shared/password.js')

const email = 'mentor@example.test'
const password = 'test-password'
const account = { id: 7, email, status: 'HOAT_DONG', role: { name: 'MENTOR' } }
const accounts = {
  findForLogin: async value => value === email ? account : null,
}

class TestModule {}
Module({
  imports: [JwtModule.register({ secret: randomBytes(32), signOptions: { expiresIn: 600 } })],
  controllers: [AuthController],
  providers: [AuthService, { provide: AccountsService, useValue: accounts }],
})(TestModule)

let app
let baseUrl

before(async () => {
  account.passwordHash = await hashPassword(password)
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
  )
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

after(async () => {
  await app?.close()
})

function login(body) {
  return fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('POST /api/auth/login returns a signed token and the frontend user fields', async () => {
  const response = await login({ email: ` ${email} `, password })
  assert.equal(response.status, 200)

  const result = await response.json()
  const token = app.get(JwtService).verify(result.accessToken)
  assert.equal(token.sub, '7')
  assert.deepEqual(token.role, ['MENTOR'])
  assert.equal(token.exp - token.iat, 600)
  assert.deepEqual(result, {
    accessToken: result.accessToken,
    user: { accountNo: '7', email, role: ['MENTOR'], exp: token.exp },
  })
})

test('POST /api/auth/login returns 400 for invalid credentials or extra fields', async () => {
  assert.equal((await login({ email: 'invalid', password })).status, 400)
  assert.equal((await login({ email, password: 'short' })).status, 400)
  assert.equal((await login({ email, password: 'á'.repeat(37) })).status, 400)
  assert.equal((await login({ email, password, role: 'QUAN_TRI' })).status, 400)
})

test('POST /api/auth/login returns 401 for an unknown email or wrong password', async () => {
  const unknown = await login({ email: 'unknown@example.test', password })
  const incorrect = await login({ email, password: 'wrong-password' })
  assert.equal(unknown.status, 401)
  assert.equal(incorrect.status, 401)
  assert.deepEqual(await unknown.json(), await incorrect.json())
})

test('POST /api/auth/login returns 403 for a locked account after verifying the password', async (context) => {
  context.mock.method(accounts, 'findForLogin', async () => ({ ...account, status: 'KHOA' }))
  assert.equal((await login({ email, password: 'wrong-password' })).status, 401)
  assert.equal((await login({ email, password })).status, 403)
})
