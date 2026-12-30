const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { before, beforeEach, afterEach, test } = require('node:test')
const { Module, ValidationPipe } = require('@nestjs/common')
const { NestFactory } = require('@nestjs/core')
const { JwtModule, JwtService } = require('@nestjs/jwt')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { AuthController } = require('../dist/features/auth/auth.controller.js')
const { AuthService } = require('../dist/features/auth/auth.service.js')
const { LoginRateLimiter } = require('../dist/features/auth/login-rate-limiter.js')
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
  providers: [AuthService, LoginRateLimiter, { provide: AccountsService, useValue: accounts }],
})(TestModule)

let app
let baseUrl

before(async () => {
  account.passwordHash = await hashPassword(password)
})

beforeEach(async () => {
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
  )
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

afterEach(async () => {
  await app?.close()
})

function login(body) {
  return fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('POST /api/auth/login returns a signed token and the frontend user fields for each role', async (context) => {
  const jwt = app.get(JwtService)
  const lookup = context.mock.method(accounts, 'findForLogin')
  for (const name of ['QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH']) {
    lookup.mock.mockImplementationOnce(async () => ({ ...account, role: { name } }))
    const response = await login({ email: ` ${email} `, password })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(lookup.mock.calls.at(-1).arguments, [email])

    const result = await response.json()
    const token = jwt.verify(result.accessToken)
    assert.equal(token.sub, '7')
    assert.deepEqual(token.role, [name])
    assert.equal(token.exp - token.iat, 600)
    assert.throws(() => jwt.verify(result.accessToken, { clockTimestamp: token.exp }), /jwt expired/)
    assert.deepEqual(result, {
      accessToken: result.accessToken,
      user: { accountNo: '7', email, role: [name], exp: token.exp },
    })
  }
})

test('POST /api/auth/login rejects malformed input before querying accounts', async (context) => {
  const lookup = context.mock.method(accounts, 'findForLogin')
  for (const body of [
    {},
    { email: 'invalid', password },
    { email: `user@${'domain.'.repeat(21)}test`, password },
    { email: 'a\ud800@example.test', password },
    { email, password: 123456 },
    { email, password: 'short' },
    { email, password: 'á'.repeat(37) },
    { email, password: 'password\ud800' },
    { email, password, role: 'QUAN_TRI' },
  ]) {
    assert.equal((await login(body)).status, 400)
  }
  assert.equal(lookup.mock.callCount(), 0)
})

test('POST /api/auth/login returns 401 for an unknown email or wrong password', async () => {
  const unknown = await login({ email: 'unknown@example.test', password })
  const incorrect = await login({ email, password: 'wrong-password' })
  assert.equal(unknown.status, 401)
  assert.equal(incorrect.status, 401)
  assert.deepEqual(await unknown.json(), await incorrect.json())
})

test('POST /api/auth/login distinguishes accents even with an accent-insensitive database', async (context) => {
  context.mock.method(accounts, 'findForLogin', async () => account)
  assert.equal((await login({ email: 'méntor@example.test', password })).status, 401)
  const response = await login({ email: email.toUpperCase(), password })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).user.email, email)
})

test('POST /api/auth/login returns 403 for a locked account after verifying the password', async (context) => {
  context.mock.method(accounts, 'findForLogin', async () => ({ ...account, status: 'KHOA' }))
  assert.equal((await login({ email, password: 'wrong-password' })).status, 401)
  assert.equal((await login({ email, password })).status, 403)
})

test('POST /api/auth/login does not issue a token without a role', async (context) => {
  const lookup = context.mock.method(accounts, 'findForLogin')
  for (const role of [null, { name: '  ' }]) {
    lookup.mock.mockImplementationOnce(async () => ({ ...account, role }))
    const response = await login({ email, password })
    assert.equal(response.status, 403)
    assert.equal((await response.json()).accessToken, undefined)
  }
})

test('POST /api/auth/login throttles concurrent attempts and allows login after the window', async (context) => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  const lookup = context.mock.method(accounts, 'findForLogin')
  const results = await Promise.all(
    Array.from({ length: 6 }, () => login({ email, password: 'wrong-password' })),
  )
  assert.deepEqual(results.map(r => r.status).sort(), [401, 401, 401, 401, 401, 429])
  assert.equal(lookup.mock.callCount(), 5)

  now += 42_500
  const blocked = await login({ email: ` ${email.toUpperCase()} `, password })
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get('retry-after'), '18')
  assert.match((await blocked.json()).message, /18 giây/)
  assert.equal(lookup.mock.callCount(), 5)

  now += 17_500
  assert.equal((await login({ email, password })).status, 200)
})

test('POST /api/auth/login resets the email counter after success', async () => {
  for (let i = 0; i < 4; i++) {
    assert.equal((await login({ email, password: 'wrong-password' })).status, 401)
  }
  assert.equal((await login({ email, password })).status, 200)
  assert.equal((await login({ email, password })).status, 200)
})

test('Login limits apply across IPs for one email and across emails for one IP', () => {
  const limiter = app.get(LoginRateLimiter)
  for (let i = 1; i <= 5; i++) {
    assert.equal(limiter.consume(`192.0.2.${i}`, email), 0)
  }
  assert.ok(limiter.consume('192.0.2.6', email) > 0)

  for (let i = 1; i <= 30; i++) {
    assert.equal(limiter.consume('192.0.2.7', `user${i}@example.test`), 0)
  }
  assert.ok(limiter.consume('192.0.2.7', 'other@example.test') > 0)
  assert.equal(limiter.consume('192.0.2.8', 'other@example.test'), 0)
})
