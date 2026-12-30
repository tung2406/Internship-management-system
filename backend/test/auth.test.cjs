const assert = require('node:assert/strict')
const { randomBytes, randomUUID } = require('node:crypto')
const { before, beforeEach, afterEach, test } = require('node:test')
const { Module, ValidationPipe } = require('@nestjs/common')
const { ConfigService } = require('@nestjs/config')
const { NestFactory } = require('@nestjs/core')
const { JwtModule, JwtService } = require('@nestjs/jwt')
const { getRepositoryToken } = require('@nestjs/typeorm')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { JwtStrategy } = require('../dist/features/auth/index.js')
const { AuthController } = require('../dist/features/auth/auth.controller.js')
const { AuthService } = require('../dist/features/auth/auth.service.js')
const { LoginSession } = require('../dist/features/auth/entities/login-session.entity.js')
const { JwtConfig } = require('../dist/features/auth/jwt.config.js')
const { LoginRateLimiter } = require('../dist/features/auth/login-rate-limiter.js')
const { DepartmentsController } = require('../dist/features/departments/departments.controller.js')
const { DepartmentsService } = require('../dist/features/departments/departments.service.js')
const { hashPassword } = require('../dist/shared/password.js')

const email = 'mentor@example.test'
const password = 'test-password'
const account = { id: 7, email, status: 'HOAT_DONG', role: { name: 'MENTOR' } }
let currentAccount
const accounts = {
  findForLogin: async value => value === email ? currentAccount : null,
}
const sessions = new Map()
const sessionRepository = {
  insert: async session => sessions.set(session.id, session),
  findOne: async ({ where }) => {
    const session = sessions.get(where.id)
    if (!session || session.accountId !== where.accountId) return null
    return { ...session, account: currentAccount }
  },
  update: async (where, changes) => {
    const session = sessions.get(where.id)
    if (session && session.accountId === where.accountId && !session.revokedAt) {
      Object.assign(session, changes)
    }
  },
}
const departments = {
  findAll: async () => [],
  create: async input => input,
  update: async (id, input) => ({ id, ...input }),
  remove: async () => {},
}

const secret = randomBytes(32).toString('hex')
const refreshSecret = randomBytes(32).toString('hex')
const settings = {
  JWT_ACCESS_SECRET: secret,
  JWT_ACCESS_EXPIRES_IN: '600',
  JWT_REFRESH_SECRET: refreshSecret,
  JWT_REFRESH_EXPIRES_IN: '1209600',
}
class TestModule {}
Module({
  imports: [JwtModule.register({ secret, signOptions: { expiresIn: 600 } })],
  controllers: [AuthController, DepartmentsController],
  providers: [
    AuthService,
    LoginRateLimiter,
    JwtStrategy,
    JwtConfig,
    { provide: ConfigService, useValue: new ConfigService(settings) },
    { provide: AccountsService, useValue: accounts },
    { provide: getRepositoryToken(LoginSession), useValue: sessionRepository },
    { provide: DepartmentsService, useValue: departments },
  ],
})(TestModule)

let app
let baseUrl

before(async () => {
  account.passwordHash = await hashPassword(password)
})

beforeEach(async () => {
  currentAccount = { ...account }
  sessions.clear()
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

function request(path, token, method = 'GET', body) {
  return fetch(`${baseUrl}/api/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function refresh(refreshToken) {
  return fetch(`${baseUrl}/api/auth/refresh_token`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
}

test('JWT configuration rejects missing, short or shared keys and invalid lifetimes', () => {
  for (const invalid of [
    { JWT_ACCESS_SECRET: '' }, { JWT_REFRESH_SECRET: 'short' },
    { JWT_REFRESH_SECRET: secret }, { JWT_ACCESS_EXPIRES_IN: '0' },
    { JWT_REFRESH_EXPIRES_IN: 'abc' },
  ]) {
    assert.throws(() => new JwtConfig(new ConfigService({ ...settings, ...invalid })), /JWT_/)
  }
})

test('PUT /api/auth/refresh_token renews access after 410 with the current role and original session', async (context) => {
  const jwt = app.get(JwtService)
  const { accessToken, refreshToken } = await (await login({ email, password })).json()
  const original = jwt.verify(accessToken)
  const now = original.exp * 1000
  context.mock.method(Date, 'now', () => now)
  assert.equal((await request('auth/me', accessToken)).status, 410)
  currentAccount.role = { name: 'HR' }
  const response = await refresh(refreshToken)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const result = await response.json()
  const renewed = jwt.verify(result.accessToken)
  assert.equal(renewed.sid, original.sid)
  assert.equal(renewed.exp, original.exp + 600)
  assert.deepEqual(renewed.role, ['HR'])
  assert.deepEqual(result.user.role, ['HR'])
  assert.equal(result.refreshToken, undefined)
  assert.equal(sessions.size, 1)
  assert.equal((await request('auth/me', result.accessToken)).status, 200)
  assert.equal((await refresh(refreshToken)).status, 200)
})

test('Refresh checks signature, type, expiry, session ownership and account status', async () => {
  const { accessToken, refreshToken } = await (await login({ email, password })).json()
  const jwt = app.get(JwtService)
  const { sub, sid } = jwt.verify(accessToken)
  const claims = { sub, sid, type: 'refresh' }
  assert.equal((await request('auth/me', refreshToken)).status, 401)
  for (const token of [
    undefined, 'bad', accessToken, jwt.sign(claims),
    jwt.sign({ ...claims, type: 'access' }, { secret: refreshSecret }),
    jwt.sign(claims, { secret: refreshSecret, expiresIn: -1 }),
    jwt.sign({ ...claims, sub: '8' }, { secret: refreshSecret }),
    jwt.sign({ ...claims, sid: randomUUID() }, { secret: refreshSecret }),
  ]) {
    assert.equal((await refresh(token)).status, 401)
  }
  assert.equal((await refresh(123)).status, 400)
  currentAccount.status = 'KHOA'
  assert.equal((await refresh(refreshToken)).status, 403)
  currentAccount.status = 'HOAT_DONG'
  currentAccount.role = null
  assert.equal((await refresh(refreshToken)).status, 403)
  currentAccount.role = account.role
  sessions.get(sid).expiresAt = new Date(0)
  assert.equal((await refresh(refreshToken)).status, 401)
})

test('DELETE /api/auth/logout revokes only the specified session, including renewed access', async () => {
  const first = await (await login({ email, password })).json()
  const second = await (await login({ email, password })).json()
  const renewed = await (await refresh(first.refreshToken)).json()
  assert.notEqual(renewed.accessToken, first.accessToken)
  const logout = token => request('auth/logout', first.accessToken, 'DELETE', { refreshToken: token })
  assert.equal((await logout(first.accessToken)).status, 401)
  assert.equal((await request('auth/me', first.accessToken)).status, 200)
  assert.equal((await logout(first.refreshToken)).status, 200)
  assert.equal((await logout(first.refreshToken)).status, 200)
  assert.equal((await request('auth/me', first.accessToken)).status, 401)
  assert.equal((await request('auth/me', renewed.accessToken)).status, 401)
  assert.equal((await refresh(first.refreshToken)).status, 401)
  assert.equal((await refresh(second.refreshToken)).status, 200)
  assert.equal((await request('auth/logout', second.accessToken, 'DELETE')).status, 200)
  assert.equal((await refresh(second.refreshToken)).status, 401)
})

test('Logout from an older tab leaves the newer browser session and cookie intact', async () => {
  const first = await (await login({ email, password, rememberMe: true })).json()
  const latest = await login({ email, password, rememberMe: true })
  const cookie = latest.headers.get('set-cookie').split(';')[0]
  const second = await latest.json()
  const response = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${first.accessToken}`, Cookie: cookie },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal((await request('auth/me', first.accessToken)).status, 401)
  assert.equal((await request('auth/me', second.accessToken)).status, 200)
  const renewed = await fetch(`${baseUrl}/api/auth/refresh_token`, {
    method: 'PUT', headers: { Cookie: cookie },
  })
  assert.equal(renewed.status, 200)
})

test('An expired Bearer can only use its own browser cookie for logout', async (context) => {
  const first = await (await login({ email, password })).json()
  const second = await (await login({ email, password })).json()
  const now = Date.now() + 601000
  context.mock.method(Date, 'now', () => now)
  const logout = token => fetch(`${baseUrl}/api/auth/logout`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${first.accessToken}`, Cookie: `refreshToken=${token}` },
  })
  const otherTab = await logout(second.refreshToken)
  assert.equal(otherTab.status, 410)
  assert.equal(otherTab.headers.get('set-cookie'), null)
  assert.equal((await refresh(second.refreshToken)).status, 200)
  const sameTab = await logout(first.refreshToken)
  assert.equal(sameTab.status, 200)
  assert.match(sameTab.headers.get('set-cookie'), /Max-Age=0/)
  assert.equal((await refresh(first.refreshToken)).status, 401)
})

test('Browser login, refresh and logout use an HttpOnly cookie, even after access expires', async (context) => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  for (const rememberMe of [true, false]) {
    const response = await login({ email, password, rememberMe })
    const cookie = response.headers.get('set-cookie')
    assert.match(cookie, /^refreshToken=.+; Path=\/api\/auth; HttpOnly; SameSite=Lax/)
    assert.equal(cookie.includes('Max-Age=604800'), rememberMe)
    const result = await response.json()
    assert.equal(result.refreshToken, undefined)
    now += 601000
    const headers = { Cookie: 'other=test; ' + cookie.split(';')[0] }
    const renew = () => fetch(`${baseUrl}/api/auth/refresh_token`, { method: 'PUT', headers })
    const renewed = await renew()
    assert.equal(renewed.status, 200)
    const { accessToken } = await renewed.json()
    const logout = await fetch(`${baseUrl}/api/auth/logout`, { method: 'DELETE', headers })
    assert.equal(logout.status, 200)
    assert.match(logout.headers.get('set-cookie'), /^refreshToken=; .*Max-Age=0/)
    assert.equal((await renew()).status, 401)
    assert.equal((await request('auth/me', accessToken)).status, 401)
  }
})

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
    const refresh = jwt.verify(result.refreshToken, { secret: refreshSecret })
    assert.throws(() => jwt.verify(result.refreshToken), /invalid signature/)
    assert.throws(() => jwt.verify(result.accessToken, { secret: refreshSecret }), /invalid signature/)
    assert.equal(refresh.type, 'refresh')
    assert.equal(refresh.sub, token.sub)
    assert.equal(refresh.sid, token.sid)
    assert.equal(refresh.exp - refresh.iat, 1209600)
    assert.equal(token.sub, '7')
    assert.equal(token.type, 'access')
    assert.equal(sessions.get(token.sid).accountId, 7)
    assert.equal(sessions.get(token.sid).expiresAt.getTime(), refresh.exp * 1000)
    assert.deepEqual(token.role, [name])
    assert.equal(token.exp - token.iat, 600)
    assert.throws(() => jwt.verify(result.accessToken, { clockTimestamp: token.exp }), /jwt expired/)
    assert.deepEqual(result, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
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
    { email, password, rememberMe: 'false' },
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

test('POST /api/auth/login does not issue a token without a supported role', async (context) => {
  const lookup = context.mock.method(accounts, 'findForLogin')
  for (const role of [null, { name: '  ' }, { name: 'OTHER' }]) {
    lookup.mock.mockImplementationOnce(async () => ({ ...account, role }))
    const response = await login({ email, password })
    assert.equal(response.status, 403)
    assert.equal((await response.json()).accessToken, undefined)
  }
  assert.equal(sessions.size, 0)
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

test('GET /api/auth/me returns only the current user and rechecks the account on each request', async () => {
  const { accessToken, user } = await (await login({ email, password })).json()
  const response = await request('auth/me', accessToken)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), user)

  currentAccount.email = 'updated@example.test'
  currentAccount.role = { name: 'HR' }
  assert.deepEqual(await (await request('auth/me', accessToken)).json(), {
    ...user, email: currentAccount.email, role: ['HR'],
  })
  currentAccount.status = 'KHOA'
  assert.equal((await request('auth/me', accessToken)).status, 403)
  currentAccount.status = 'HOAT_DONG'
  for (const role of [null, { name: 'OTHER' }]) {
    currentAccount.role = role
    assert.equal((await request('auth/me', accessToken)).status, 403)
  }
  currentAccount = null
  assert.equal((await request('auth/me', accessToken)).status, 401)
})

test('Protected routes reject invalid headers and tokens before querying sessions', async (context) => {
  const lookup = context.mock.method(sessionRepository, 'findOne')
  const jwt = app.get(JwtService)
  const claims = { sub: '7', role: ['MENTOR'], sid: randomUUID(), type: 'access' }
  const valid = jwt.sign(claims)
  for (const headers of [
    {},
    { Cookie: `accessToken=${valid}` },
    { Authorization: `Basic ${valid}` },
    { Authorization: 'Bearer' },
    { Authorization: `Bearer ${valid} extra` },
  ]) {
    assert.equal((await fetch(`${baseUrl}/api/departments`, { headers })).status, 401)
  }
  for (const token of [
    'invalid',
    jwt.sign(claims, { secret: randomBytes(32) }),
    jwt.sign(claims, { algorithm: 'HS512' }),
    jwt.sign({ ...claims, type: 'refresh' }),
    jwt.sign({ ...claims, type: 'refresh' }, { expiresIn: -1 }),
    jwt.sign({ ...claims, type: undefined }),
    jwt.sign({ ...claims, sid: undefined }),
    jwt.sign({ ...claims, sub: '7abc' }),
    new JwtService({ secret }).sign(claims),
  ]) {
    assert.equal((await request('auth/me', token)).status, 401)
  }
  assert.equal(lookup.mock.callCount(), 0)
})

test('Only a signed expired access token returns 410 and ACCESS_TOKEN_EXPIRED', async (context) => {
  const lookup = context.mock.method(sessionRepository, 'findOne')
  const jwt = app.get(JwtService)
  const claims = { sub: '7', role: ['MENTOR'], sid: randomUUID(), type: 'access' }
  const expired = jwt.sign(claims, { expiresIn: -1 })
  const response = await request('auth/me', expired)
  assert.equal(response.status, 410)
  assert.equal((await response.json()).code, 'ACCESS_TOKEN_EXPIRED')
  const invalid = jwt.sign(claims, { expiresIn: -1, secret: randomBytes(32) })
  assert.equal((await request('auth/me', invalid)).status, 401)
  assert.equal(lookup.mock.callCount(), 0)
})

test('A session must belong to the account, exist, be unexpired and not be revoked', async () => {
  const { accessToken } = await (await login({ email, password })).json()
  const { sid } = app.get(JwtService).verify(accessToken)
  const session = sessions.get(sid)
  for (const change of [{ accountId: 8 }, { expiresAt: new Date(0) }, { revokedAt: new Date() }]) {
    sessions.set(sid, { ...session, ...change })
    assert.equal((await request('auth/me', accessToken)).status, 401)
  }
  sessions.delete(sid)
  assert.equal((await request('auth/me', accessToken)).status, 401)
})

test('All four roles can list departments but only a current QUAN_TRI can change them', async () => {
  currentAccount.role = { name: 'QUAN_TRI' }
  const { accessToken } = await (await login({ email, password })).json()
  const input = { code: 'IT', name: 'IT' }
  for (const name of ['QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH']) {
    currentAccount.role = { name }
    const admin = name === 'QUAN_TRI'
    assert.equal((await request('departments', accessToken)).status, 200)
    assert.equal((await request('departments', accessToken, 'POST', input)).status, admin ? 201 : 403)
    assert.equal((await request('departments/1', accessToken, 'PATCH', input)).status, admin ? 200 : 403)
    assert.equal((await request('departments/1', accessToken, 'DELETE')).status, admin ? 204 : 403)
  }
})
