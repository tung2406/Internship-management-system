const assert = require('node:assert/strict')
const { createHash, createHmac, randomBytes, randomUUID } = require('node:crypto')
const { before, beforeEach, afterEach, test } = require('node:test')
const { Controller, Get, Module, ServiceUnavailableException, UseGuards } = require('@nestjs/common')
const { ApiValidationPipe } = require('../dist/shared/api-validation.pipe.js')
const { ConfigService } = require('@nestjs/config')
const { NestFactory } = require('@nestjs/core')
const { JwtModule, JwtService } = require('@nestjs/jwt')
const { getRepositoryToken } = require('@nestjs/typeorm')
const { QueryFailedError } = require('typeorm')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { Account } = require('../dist/features/accounts/entities/account.entity.js')
const { Role } = require('../dist/features/accounts/entities/role.entity.js')
const { JwtAuthGuard, JwtStrategy, Roles, RolesGuard } = require('../dist/features/auth/index.js')
const { AuthController } = require('../dist/features/auth/auth.controller.js')
const { AuthService } = require('../dist/features/auth/auth.service.js')
const { LoginSession } = require('../dist/features/auth/entities/login-session.entity.js')
const { PasswordReset } = require('../dist/features/auth/entities/password-reset.entity.js')
const { Otp } = require('../dist/features/auth/entities/otp.entity.js')
const { OtpService } = require('../dist/features/auth/otp.service.js')
const { MailService } = require('../dist/features/mail/mail.service.js')
const { JwtConfig } = require('../dist/features/auth/jwt.config.js')
const { LoginRateLimiter, OtpRateLimiter, PasswordChangeRateLimiter, PasswordRecoveryRateLimiter, RegistrationRateLimiter } = require('../dist/features/auth/login-rate-limiter.js')
const { InternshipProgramsController } = require('../dist/features/internship-programs/internship-programs.controller.js')
const { InternshipProgramsService } = require('../dist/features/internship-programs/internship-programs.service.js')
const { hashPassword, verifyPassword } = require('../dist/shared/password.js')

const email = 'mentor@example.test'
const password = 'test-password-for-login'
const origin = 'http://localhost:5173'
const account = { id: 7, email, status: 'HOAT_DONG', role: { name: 'MENTOR' } }
const internRole = { id: 12, name: 'THUC_TAP_SINH' }
const profile = {
  phoneNumber: '0901234567', dateOfBirth: '2004-02-29', gender: 'NU', identityNumber: '012345678901',
}
const registration = { email: 'intern@example.test', password, fullName: 'Nguyễn Văn An', ...profile }
const loginAccounts = [
  { id: 5, email: 'admin@example.test', role: 'QUAN_TRI' },
  { id: 6, email: 'hr@example.test', role: 'HR' },
  { id: account.id, email, role: 'MENTOR' },
  { id: 8, email: registration.email, role: 'THUC_TAP_SINH' },
]
let currentAccount
let reset
let nextResetId
const emails = []
const mailer = {
  ensureConfigured() {},
  async send(to, template, data) {
    emails.push({ to, template, ...data })
  },
  notify(to, template, fullName) {
    emails.push({ to, template, fullName })
  },
}
const otps = new Map()
function findOtp(where) {
  return [...otps.values()].find(otp => Object.entries(where).every(([key, value]) =>
    key === 'expiresAt' ? otp.expiresAt <= value.value : otp[key] === value,
  ))
}
const accountRepository = {
  existsBy: async ({ identityNumber }) => currentAccount?.identityNumber === identityNumber,
  findOneBy: async ({ email }) => {
    return email.toLowerCase() === currentAccount?.email.toLowerCase() ? currentAccount : null
  },
  findOne: async ({ where }) => {
    if (where.id) return where.id === currentAccount?.id ? currentAccount : null
    if (where.status && where.status !== currentAccount?.status) return null
    return accountRepository.findOneBy(where)
  },
  update: async (where, changes) => {
    if (Object.keys(where).some(key => currentAccount[key] !== where[key])) return { affected: 0 }
    Object.assign(currentAccount, changes)
    return { affected: 1 }
  },
  save: async input => {
    const role = input.roleId === internRole.id ? internRole : null
    currentAccount = { ...input, id: 8, status: 'HOAT_DONG', role }
    return currentAccount
  },
}
const roles = { findOneBy: async ({ name }) => name === internRole.name ? internRole : null }
const accounts = new AccountsService(accountRepository, roles, { get: () => undefined })
const sessions = new Map()
const sessionRepository = {
  manager: {
    async transaction(isolationOrWork, work = isolationOrWork) {
      const before = structuredClone({ sessions, currentAccount, reset, otps })
      try {
        return await work({
          getRepository(entity) {
            if (entity === Account) return accountRepository
            if (entity === Role) return roles
            if (entity === Otp) return otpRepository
            if (entity === PasswordReset) return resetRepository
            assert.equal(entity, LoginSession)
            return sessionRepository
          },
        })
      } catch (error) {
        currentAccount = before.currentAccount
        reset = before.reset
        otps.clear()
        for (const [id, otp] of before.otps) otps.set(id, otp)
        sessions.clear()
        for (const [id, session] of before.sessions) sessions.set(id, session)
        throw error
      }
    },
  },
  insert: async session => sessions.set(session.id, session),
  findOne: async ({ where }) => {
    const session = sessions.get(where.id)
    if (!session || session.accountId !== where.accountId) return null
    return { ...session, account: currentAccount }
  },
  update: async (where, changes) => {
    if (!where.id || where.id.type === 'not') {
      for (const session of sessions.values()) {
        if (where.id && session.id === where.id.value) continue
        if (session.accountId === where.accountId && !session.revokedAt) Object.assign(session, changes)
      }
      return
    }
    const session = sessions.get(where.id)
    if (!session || session.accountId !== where.accountId || session.revokedAt) return { affected: 0 }
    if (where.refreshTokenId && session.refreshTokenId !== where.refreshTokenId) return { affected: 0 }
    Object.assign(session, changes)
    return { affected: 1 }
  },
}
const otpRepository = {
  manager: sessionRepository.manager,
  create: data => data,
  findOne: async ({ where }) => structuredClone(findOtp(where)),
  insert: async otp => otps.set(otp.requestId, structuredClone(otp)),
  save: async otp => otps.set(otp.requestId, structuredClone(otp)),
  async update(where, fields) {
    const otp = findOtp(where)
    if (otp) Object.assign(otp, fields)
  },
  async delete(where) {
    const otp = findOtp(where)
    if (otp) otps.delete(otp.requestId)
  },
}

function matchesReset(where) {
  if (!reset) return false
  if (where.id && where.id !== reset.id) return false
  if (where.accountId && where.accountId !== reset.accountId) return false
  if (where.tokenHash && where.tokenHash !== reset.tokenHash) return false
  if (where.usedAt?.type === 'isNull' && reset.usedAt) return false
  if (where.expiresAt?.type === 'moreThan' && reset.expiresAt <= where.expiresAt.value) return false
  return true
}

const resetRepository = {
  manager: sessionRepository.manager,
  async insert(input) {
    reset = { id: String(nextResetId++), usedAt: null, ...input }
  },
  async delete(where) {
    if (matchesReset(where)) reset = null
  },
  async findOne({ where }) {
    if (!matchesReset(where)) return null
    return { ...reset, account: { ...currentAccount } }
  },
  async update(where, changes) {
    if (!matchesReset(where)) return { affected: 0 }
    Object.assign(reset, changes)
    return { affected: 1 }
  },
}

// Test the shared guards without loading a business module.
class GuardTestController {
  admin() {}
  hr() {}
  mentor() {}
  intern() {}
  shared() {}
}
Controller('test-roles')(GuardTestController)
UseGuards(JwtAuthGuard, RolesGuard)(GuardTestController)
Roles('QUAN_TRI')(GuardTestController)

function guardRoute(name, ...roles) {
  const controller = GuardTestController.prototype
  const method = Object.getOwnPropertyDescriptor(controller, name)
  Get(name)(controller, name, method)
  if (roles.length) Roles(...roles)(controller, name, method)
}

guardRoute('admin')
guardRoute('hr', 'HR')
guardRoute('mentor', 'MENTOR')
guardRoute('intern', 'THUC_TAP_SINH')
guardRoute('shared', 'HR', 'MENTOR')

const secret = randomBytes(32).toString('hex')
const refreshSecret = randomBytes(32).toString('hex')
const settings = {
  FRONTEND_ORIGIN: origin,
  OTP_SECRET: randomBytes(32).toString('hex'),
  JWT_ACCESS_SECRET: secret,
  JWT_ACCESS_EXPIRES_IN: '600',
  JWT_REFRESH_SECRET: refreshSecret,
  JWT_REFRESH_EXPIRES_IN: '1209600',
}
class TestModule {}
Module({
  imports: [JwtModule.register({ secret })],
  controllers: [AuthController, GuardTestController, InternshipProgramsController],
  providers: [
    AuthService,
    LoginRateLimiter,
    RegistrationRateLimiter,
    PasswordChangeRateLimiter,
    { provide: InternshipProgramsService, useValue: { create: async input => input } },
    PasswordRecoveryRateLimiter,
    OtpService,
    OtpRateLimiter,
    { provide: MailService, useValue: mailer },
    { provide: getRepositoryToken(Otp), useValue: otpRepository },
    { provide: getRepositoryToken(PasswordReset), useValue: resetRepository },
    JwtStrategy,
    JwtConfig,
    { provide: ConfigService, useValue: new ConfigService(settings) },
    { provide: AccountsService, useValue: accounts },
    { provide: getRepositoryToken(LoginSession), useValue: sessionRepository },
  ],
})(TestModule)

let app
let baseUrl

before(async () => {
  account.passwordHash = await hashPassword(password)
})

beforeEach(async () => {
  currentAccount = { ...account }
  reset = null
  nextResetId = 1
  emails.length = 0
  otps.clear()
  sessions.clear()
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ApiValidationPipe())
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

afterEach(async () => {
  await app?.close()
})

function postAuth(path, body, accessToken) {
  const headers = { 'Content-Type': 'application/json', Origin: origin }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(`${baseUrl}/api/auth/${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

const startRegister = body => postAuth('register', body)
const register = async body => finishOtp(await startRegister(body))
const forgotPassword = email => postAuth('forgot-password', { email })
const resetPassword = (token, newPassword) => postAuth('reset-password', { token, newPassword })

async function assertAuthError(response, statusCode, message) {
  assert.equal(response.status, statusCode)
  assert.equal(response.headers.get('set-cookie'), null)
  assert.deepEqual(await response.json(), { statusCode, error: response.statusText, message })
}

async function finishOtp(response) {
  if (!response.ok) return response
  const result = await response.clone().json()
  if (!result.otpRequired) return response
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal(result.accessToken, undefined)
  const { to: email, code } = emails.at(-1)
  return postAuth('otp/verify', { email, purpose: result.purpose, requestId: result.requestId, code })
}

async function recoveryToken(address) {
  const response = await finishOtp(await forgotPassword(address))
  assert.equal(response.status, 200)
  return response.json()
}

async function login(body) {
  return finishOtp(await startLogin(body))
}

function startLogin(body) {
  return fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  })
}

function request(path, token) {
  return fetch(`${baseUrl}/api/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

function assertRefreshCookie(response) {
  const cookie = response.headers.get('set-cookie')
  assert.match(cookie, /^refreshToken=/)
  const [value, ...attributes] = cookie.split('; ')
  for (const flag of ['Path=/api/auth', 'HttpOnly', 'SameSite=Lax']) {
    assert.ok(attributes.includes(flag), flag)
  }
  assert.doesNotMatch(cookie, /; Domain=/i)
  return { value, attributes }
}

function readRefreshToken(response) {
  const { value } = assertRefreshCookie(response)
  assert.match(value, /^refreshToken=.+$/)
  return value.slice('refreshToken='.length)
}

function postSession(path, refreshToken, accessToken) {
  const headers = { Origin: origin }
  if (refreshToken) headers.Cookie = `other=test; refreshToken=${refreshToken}`
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(`${baseUrl}/api/auth/${path}`, {
    method: 'POST',
    headers,
  })
}

const refresh = token => postSession('refresh-token', token)
const logout = (token, access) => postSession('logout', token, access)

test('JWT configuration rejects missing, short or shared keys and invalid lifetimes', () => {
  for (const invalid of [
    { JWT_ACCESS_SECRET: '' }, { JWT_REFRESH_SECRET: 'short' },
    { JWT_REFRESH_SECRET: secret }, { JWT_ACCESS_EXPIRES_IN: '0' },
    { JWT_REFRESH_EXPIRES_IN: 'abc' },
  ]) {
    assert.throws(() => new JwtConfig(new ConfigService({ ...settings, ...invalid })), /JWT_/)
  }
})

test('OTP rejects a missing, short or reused secret without blocking staff login', async t => {
  const config = app.get(ConfigService)
  const get = config.get.bind(config)
  let key
  t.mock.method(config, 'get', name => name === 'OTP_SECRET' ? key : get(name))
  for (key of [undefined, 'short', secret, refreshSecret]) {
    const response = await forgotPassword(`user-${randomUUID()}@example.test`)
    assert.equal(response.status, 503)
    assert.equal((await response.json()).code, 'OTP_UNAVAILABLE')
  }
  assert.equal(otps.size, 0)
  assert.equal(emails.length, 0)
  assert.equal((await startLogin({ email, password })).status, 200)
})

test('POST /api/auth/refresh-token rotates the cookie after 410 with the current role and original session', async (context) => {
  const jwt = app.get(JwtService)
  const signedIn = await login({ email, password })
  const refreshToken = readRefreshToken(signedIn)
  const { accessToken } = await signedIn.json()
  const original = jwt.verify(accessToken)
  const now = original.exp * 1000
  context.mock.method(Date, 'now', () => now)
  const expired = await request('auth/me', accessToken)
  assert.equal(expired.status, 410)
  assert.equal((await expired.json()).code, 'ACCESS_TOKEN_EXPIRED')
  currentAccount.role = { name: 'HR' }
  const response = await refresh(refreshToken)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const result = await response.json()
  const renewed = jwt.verify(result.accessToken)
  const nextToken = readRefreshToken(response)
  const previous = jwt.verify(refreshToken, { secret: refreshSecret })
  const next = jwt.verify(nextToken, { secret: refreshSecret })
  assert.notEqual(next.jti, previous.jti)
  assert.equal(next.jti, sessions.get(original.sid).refreshTokenId)
  assert.equal(next.exp, previous.exp)
  assert.equal(next.sid, original.sid)
  assert.notEqual(renewed.jti, original.jti)
  assert.equal(renewed.sid, original.sid)
  assert.equal(renewed.sub, original.sub)
  assert.equal(renewed.exp, original.exp + 600)
  assert.deepEqual(renewed.role, ['HR'])
  assert.deepEqual(result.user.role, ['HR'])
  assert.equal(result.refreshToken, undefined)
  assert.equal(sessions.size, 1)
  const me = await request('auth/me', result.accessToken)
  assert.equal(me.status, 200)
  assert.deepEqual(await me.json(), result.user)
  assert.equal((await refresh(nextToken)).status, 200)
})

test('Changing a signed payload cannot grant a role, rotate the cookie or log out the session', async context => {
  const signedIn = await login({ email, password })
  const { accessToken } = await signedIn.json()
  const refreshToken = readRefreshToken(signedIn)
  const jwt = app.get(JwtService)
  const lookup = context.mock.method(sessionRepository, 'findOne')

  function changePayload(token, changes) {
    const [header, , signature] = token.split('.')
    const payload = { ...jwt.decode(token), ...changes }
    return `${header}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${signature}`
  }

  const changedAccess = changePayload(accessToken, { role: ['QUAN_TRI'] })
  const changedRefresh = changePayload(refreshToken, { exp: jwt.decode(refreshToken).exp + 600 })
  const message = 'Token không hợp lệ hoặc đã hết hạn.'
  await assertAuthError(await request('auth/me', changedAccess), 401, message)
  await assertAuthError(await logout(refreshToken, changedAccess), 401, message)
  await assertAuthError(await refresh(changedRefresh), 401, message)
  assert.equal(lookup.mock.callCount(), 0)
  assert.equal((await request('auth/me', accessToken)).status, 200)
  assert.equal((await refresh(refreshToken)).status, 200)
})

test('Refresh checks signature, type, expiry, session ownership and account status', async () => {
  const signedIn = await login({ email, password })
  const refreshToken = readRefreshToken(signedIn)
  const { accessToken } = await signedIn.json()
  const jwt = app.get(JwtService)
  const { sub, sid } = jwt.verify(accessToken)
  const claims = { sub, sid, type: 'refresh', jti: sessions.get(sid).refreshTokenId }
  const options = { secret: refreshSecret, expiresIn: 600 }
  const me = await request('auth/me', refreshToken)
  await assertAuthError(me, 401, 'Token không hợp lệ hoặc đã hết hạn.')
  const bearerOnly = await postSession('refresh-token', undefined, refreshToken)
  await assertAuthError(bearerOnly, 401, 'Thiếu Refresh Token.')
  for (const token of [
    undefined, 'bad', accessToken, jwt.sign(claims, { expiresIn: 600 }),
    jwt.sign({ ...claims, type: 'access' }, options),
    jwt.sign(claims, { ...options, expiresIn: -1 }),
    jwt.sign(claims, { secret: refreshSecret }),
    jwt.sign({ ...claims, jti: undefined }, options),
    jwt.sign({ ...claims, jti: 'abc' }, options),
    jwt.sign({ ...claims, sub: '8' }, options),
    jwt.sign({ ...claims, sid: randomUUID() }, options),
  ]) {
    const response = await refresh(token)
    assert.equal(response.status, 401)
    assert.equal(response.headers.get('set-cookie'), null)
  }
  assert.equal((await fetch(`${baseUrl}/api/auth/refresh-token`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })).status, 401)
  currentAccount.status = 'KHOA'
  assert.equal((await refresh(refreshToken)).status, 403)
  currentAccount.status = 'HOAT_DONG'
  currentAccount.role = null
  assert.equal((await refresh(refreshToken)).status, 403)
  assert.equal(sessions.get(sid).refreshTokenId, claims.jti)
  currentAccount.role = account.role
  sessions.get(sid).expiresAt = new Date(0)
  assert.equal((await refresh(refreshToken)).status, 401)
})

test('Reusing a rotated token revokes just that session, including its latest tokens', async () => {
  const first = await login({ email, password })
  const other = await login({ email, password })
  const token = readRefreshToken(first)
  const rotated = await refresh(token)
  const { accessToken } = await rotated.json()
  const replay = await refresh(token)
  assert.equal(replay.status, 401)
  assert.equal((await replay.json()).code, 'REFRESH_TOKEN_REUSED')
  assert.equal(replay.headers.get('set-cookie'), null)
  assert.equal((await refresh(readRefreshToken(rotated))).status, 401)
  assert.equal((await request('auth/me', accessToken)).status, 401)
  assert.equal((await refresh(readRefreshToken(other))).status, 200)
})

test('Concurrent refreshes rotate once and revoke the new tokens on reuse', async () => {
  const token = readRefreshToken(await login({ email, password }))
  const responses = await Promise.all([refresh(token), refresh(token), refresh(token)])
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 401, 401])
  const rejected = responses.filter(r => !r.ok)
  for (const response of rejected) assert.equal(response.headers.get('set-cookie'), null)
  const errors = await Promise.all(rejected.map(r => r.json()))
  assert.ok(errors.some(error => error.code === 'REFRESH_TOKEN_REUSED'))
  const rotated = responses.find(r => r.ok)
  const { accessToken } = await rotated.json()
  assert.equal((await request('auth/me', accessToken)).status, 401)
  assert.equal((await refresh(readRefreshToken(rotated))).status, 401)
})

test('Cookie endpoints reject missing, null or untrusted origins before changing sessions', async () => {
  const token = readRefreshToken(await login({ email, password }))
  for (const path of ['login', 'otp/verify', 'refresh-token', 'logout']) {
    for (const value of [undefined, 'null', 'https://example.test', 'http://localhost:51730']) {
      const headers = { Cookie: `refreshToken=${token}`, 'Content-Type': 'application/json' }
      if (value) headers.Origin = value
      const response = await fetch(`${baseUrl}/api/auth/${path}`, {
        method: 'POST', headers, body: JSON.stringify({ email, password }),
      })
      await assertAuthError(response, 403, 'Origin không hợp lệ.')
    }
  }
  assert.equal(sessions.size, 1)
  assert.equal((await refresh(token)).status, 200)
})

test('POST /api/auth/logout revokes only the cookie session, including renewed access', async () => {
  const first = await login({ email, password })
  const second = await login({ email, password })
  const { accessToken } = await first.json()
  const rotated = await refresh(readRefreshToken(first))
  const renewed = await rotated.json()
  assert.notEqual(renewed.accessToken, accessToken)
  assert.equal((await logout(accessToken)).status, 401)
  assert.equal((await request('auth/me', accessToken)).status, 200)
  const token = readRefreshToken(rotated)
  const response = await logout(token)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('set-cookie'), /^refreshToken=; .*Max-Age=0/)
  assert.deepEqual(await response.json(), { message: 'Đăng xuất thành công.' })
  assert.equal((await logout(token)).status, 200)
  assert.equal((await logout()).status, 200)
  assert.equal((await request('auth/me', accessToken)).status, 401)
  assert.equal((await request('auth/me', renewed.accessToken)).status, 401)
  assert.equal((await refresh(token)).status, 401)
  const other = await refresh(readRefreshToken(second))
  assert.equal(other.status, 200)
  assert.equal((await logout(undefined, (await second.json()).accessToken)).status, 200)
  assert.equal((await refresh(readRefreshToken(other))).status, 401)
})

test('Logout from an older tab leaves the newer browser session and cookie intact', async () => {
  const first = await (await login({ email, password, rememberMe: true })).json()
  const latest = await login({ email, password, rememberMe: true })
  const token = readRefreshToken(latest)
  const second = await latest.json()
  const response = await logout(token, first.accessToken)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal((await request('auth/me', first.accessToken)).status, 401)
  assert.equal((await request('auth/me', second.accessToken)).status, 200)
  assert.equal((await refresh(token)).status, 200)
})

test('An expired Bearer can only use its own browser cookie for logout', async (context) => {
  const first = await login({ email, password })
  const second = await login({ email, password })
  const { accessToken } = await first.json()
  const now = Date.now() + 601000
  context.mock.method(Date, 'now', () => now)
  assert.equal((await logout(undefined, accessToken)).status, 401)
  const otherTab = await logout(readRefreshToken(second), accessToken)
  assert.equal(otherTab.status, 401)
  assert.equal(otherTab.headers.get('set-cookie'), null)
  assert.equal((await refresh(readRefreshToken(second))).status, 200)
  const sameTab = await logout(readRefreshToken(first), accessToken)
  assert.equal(sameTab.status, 200)
  assert.match(sameTab.headers.get('set-cookie'), /Max-Age=0/)
  assert.equal((await refresh(readRefreshToken(first))).status, 401)
})

test('Login and rotation preserve rememberMe and never return the cookie token in JSON', async (context) => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  for (const rememberMe of [true, false, undefined]) {
    const response = await login({ email, password, rememberMe })
    now += 601000
    const renewed = await refresh(readRefreshToken(response))
    for (const result of [response, renewed]) {
      assert.equal(result.status, 200)
      const cookie = result.headers.get('set-cookie')
      if (rememberMe) assert.match(cookie, /; Max-Age=604800(?:;|$)/)
      else assert.doesNotMatch(cookie, /Max-Age=|Expires=/i)
      assert.deepEqual(Object.keys(await result.json()).sort(), ['accessToken', 'user'])
    }
    assert.notEqual(readRefreshToken(response), readRefreshToken(renewed))
    const signedOut = await logout(readRefreshToken(renewed))
    assert.equal(signedOut.status, 200)
    assert.match(signedOut.headers.get('set-cookie'), /^refreshToken=; .*Max-Age=0/)
  }
})

test('Production sets a Secure HttpOnly cookie and clears it on logout with the matching Bearer', async context => {
  const previous = process.env.NODE_ENV
  context.after(() => {
    if (previous === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previous
  })
  process.env.NODE_ENV = 'production'

  const signedIn = await login({ email, password, rememberMe: true })
  const renewed = await refresh(readRefreshToken(signedIn))
  const { accessToken } = await renewed.json()
  const refreshToken = readRefreshToken(renewed)
  const signedOut = await logout(refreshToken, accessToken)
  for (const response of [signedIn, renewed, signedOut]) {
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const { attributes } = assertRefreshCookie(response)
    assert.ok(attributes.includes('Secure'))
  }
  const cleared = assertRefreshCookie(signedOut)
  assert.equal(cleared.value, 'refreshToken=')
  assert.ok(cleared.attributes.includes('Max-Age=0'))
  assert.equal((await request('auth/me', accessToken)).status, 401)
  assert.equal((await refresh(refreshToken)).status, 401)
})

test('Rotation near session expiry limits the cookie lifetime and cannot extend the session', async context => {
  const signedIn = await login({ email, password, rememberMe: true })
  const token = readRefreshToken(signedIn)
  const { exp } = app.get(JwtService).verify(token, { secret: refreshSecret })
  let now = (exp - 60) * 1000
  context.mock.method(Date, 'now', () => now)

  const renewed = await refresh(token)
  assert.equal(renewed.status, 200)
  assert.match(renewed.headers.get('set-cookie'), /; Max-Age=60(?:;|$)/)
  const { accessToken } = await renewed.json()
  assert.equal((await request('auth/me', accessToken)).status, 200)

  now = exp * 1000
  const expired = await refresh(readRefreshToken(renewed))
  await assertAuthError(expired, 401, 'Token không hợp lệ hoặc đã hết hạn.')
  const me = await request('auth/me', accessToken)
  await assertAuthError(me, 401, 'Phiên đăng nhập không còn hiệu lực.')
})

test('POST /api/auth/register creates an intern who can sign in without exposing credentials', async () => {
  const password = '  test password  '
  const response = await register({
    ...registration, password, email: ` ${registration.email} `, fullName: ` ${registration.fullName} `,
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { message: 'Đăng ký thành công.' })
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal(sessions.size, 0)
  assert.equal(currentAccount.email, registration.email)
  assert.equal(currentAccount.fullName, registration.fullName)
  assert.equal(currentAccount.roleId, internRole.id)
  assert.equal(currentAccount.password, undefined)
  assert.notEqual(currentAccount.passwordHash, password)
  assert.ok(await verifyPassword(password, currentAccount.passwordHash))
  for (const [key, value] of Object.entries(profile)) assert.equal(currentAccount[key], value)

  const signedIn = await login({ email: registration.email, password })
  assert.equal(signedIn.status, 200)
  assert.deepEqual((await signedIn.json()).user.role, ['THUC_TAP_SINH'])
})

test('Registration stores only the password hash and a purpose-bound OTP HMAC until verification', async () => {
  const response = await startRegister(registration)
  assert.equal(response.status, 200)
  const { requestId, purpose, expiresIn, resendAfter } = await response.json()
  const { to: email, code } = emails[0]
  const pending = otps.get(requestId)
  assert.equal(purpose, 'register')
  assert.equal(expiresIn, 300)
  assert.equal(resendAfter, 60)
  assert.equal(currentAccount.id, account.id)
  assert.equal(pending.registration.password, undefined)
  assert.ok(await verifyPassword(registration.password, pending.registration.passwordHash))
  assert.equal(pending.code, undefined)
  assert.equal(pending.codeHash, createHmac('sha256', settings.OTP_SECRET)
    .update(JSON.stringify([requestId, email, purpose, null, 0, code])).digest('hex'))
  const request = { email, requestId, purpose, code }
  for (const changes of [
    { email: account.email }, { requestId: randomUUID() }, { purpose: 'login' },
    { purpose: 'forgot-password' }, { code: 123456 }, { code: '12345' },
    { roleId: 1 }, { rememberMe: true }, { requestId: undefined },
  ]) {
    assert.equal((await postAuth('otp/verify', { ...request, ...changes })).status, 400)
  }
  assert.equal(currentAccount.id, account.id)
  assert.equal((await postAuth('otp/verify', request)).status, 200)
  assert.equal(otps.size, 0)
  assert.equal(currentAccount.role.name, 'THUC_TAP_SINH')
  assert.equal(emails.at(-1).template, 'register-success')
  assert.equal((await postAuth('otp/verify', request)).status, 400)
  assert.equal(emails.length, 2)
})

test('Only the intern login needs OTP and does not sign JWTs before a valid, unexpired code', async t => {
  currentAccount.role = internRole
  const sign = t.mock.method(app.get(JwtService), 'signAsync')
  const response = await startLogin({ email, password, rememberMe: true })
  assert.equal(response.headers.get('set-cookie'), null)
  const challenge = await response.json()
  assert.equal(challenge.otpRequired, true)
  assert.equal(challenge.accessToken, undefined)
  assert.equal(challenge.refreshToken, undefined)
  assert.equal(challenge.user, undefined)
  const { requestId, purpose } = challenge
  const request = { email, requestId, purpose, code: emails[0].code }
  otps.get(requestId).expiresAt = new Date(Date.now())
  const expired = await postAuth('otp/verify', request)
  assert.equal(expired.status, 400)
  assert.equal((await expired.json()).code, 'OTP_INVALID')
  assert.equal(sign.mock.callCount(), 0)
  assert.equal(sessions.size, 0)
})

test('An intern OTP cannot create a session after a password, role or account change', async () => {
  currentAccount.role = internRole
  const { requestId, purpose } = await (await startLogin({ email, password })).json()
  for (const change of [
    { passwordHash: await hashPassword('new-password-example') },
    { role: { name: 'HR' } }, { status: 'KHOA' }, { id: 15 }, { email: registration.email },
  ]) {
    currentAccount = { ...account, role: internRole, ...change }
    const response = await postAuth('otp/verify', { email, purpose, requestId, code: emails[0].code })
    assert.equal(response.status, 401)
    assert.equal(response.headers.get('set-cookie'), null)
  }
  assert.equal(sessions.size, 0)
})

test('The new password can replace an old login OTP immediately, but its own cooldown still applies', async () => {
  currentAccount.role = internRole
  const previous = await (await startLogin({ email, password })).json()
  const newPassword = 'new-intern-password'
  currentAccount.passwordHash = await hashPassword(newPassword)
  const fresh = await startLogin({ email, password: newPassword })
  assert.equal(fresh.status, 200)
  assert.equal(otps.has(previous.requestId), false)
  const blocked = await startLogin({ email, password: newPassword })
  assert.equal(blocked.status, 429)
  assert.equal((await blocked.json()).code, 'OTP_COOLDOWN')
  assert.equal(emails.length, 2)
  assert.equal((await finishOtp(fresh)).status, 200)
})

test('OTP cooldown applies to restarts, resending rotates the code and keeps the attempt count', async t => {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const { requestId, purpose } = await (await forgotPassword(email)).json()
  const request = { email, purpose, requestId }
  for (const response of [await forgotPassword(email), await postAuth('otp/send', request)]) {
    assert.equal(response.status, 429)
    assert.equal((await response.json()).code, 'OTP_COOLDOWN')
  }
  for (let i = 0; i < 3; i++) {
    now += 60_000
    const previous = emails.at(-1).code
    assert.equal((await postAuth('otp/send', request)).status, 200)
    const rejected = await postAuth('otp/verify', { ...request, code: previous })
    assert.equal(rejected.status, 400)
    assert.equal(otps.get(requestId).attempts, i + 1)
  }
  now += 60_000
  const blocked = await postAuth('otp/send', request)
  assert.equal(blocked.status, 429)
  assert.equal((await blocked.json()).code, 'OTP_RESEND_LIMIT')
  assert.equal(emails.length, 4)
  const next = await (await forgotPassword(email)).json()
  assert.notEqual(next.requestId, requestId)
  assert.equal((await postAuth('otp/verify', { ...request, code: emails[3].code })).status, 400)
  assert.equal((await postAuth('otp/verify', { ...request, requestId: next.requestId, code: emails[4].code })).status, 200)
})

test('Registration and mandatory login fail safely when the mail provider rejects sending', async t => {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const send = t.mock.method(mailer, 'send', async () => {
    now += 2_000
    throw new ServiceUnavailableException('Không thể gửi email.')
  })
  currentAccount.role = internRole
  for (const start of [() => startRegister(registration), () => startLogin({ email, password })]) {
    const response = await start()
    assert.equal(response.status, 503)
    assert.equal(response.headers.get('set-cookie'), null)
    const failure = await response.json()
    assert.equal(failure.code, 'MAIL_UNAVAILABLE')
    assert.equal(failure.retryAfter, 58)
    assert.match(failure.message, /58 giây/)
    const retry = await start()
    assert.equal(retry.status, 429)
    assert.equal((await retry.json()).retryAfter, failure.retryAfter)
  }
  assert.equal(send.mock.callCount(), 2)
  for (const otp of otps.values()) assert.equal(otp.codeHash, null)
  assert.equal(sessions.size, 0)
  assert.equal(currentAccount.id, account.id)
  send.mock.restore()
  now += 58_000
  assert.equal((await startLogin({ email, password })).status, 200)
})

test('POST /api/auth/register rejects missing or invalid fields before creating an account', async context => {
  const create = context.mock.method(accounts, 'create')
  for (const field of Object.keys(registration)) {
    for (const value of [undefined, null, '', '      ']) {
      const response = await register({ ...registration, [field]: value })
      assert.equal(response.status, 400, `${field} = ${JSON.stringify(value)}`)
    }
  }
  for (const changes of [
    { password: ' \t\n\u00a0  ' }, { password: 123456 },
    { email: 'invalid' }, { password: 'short' }, { password: 'á'.repeat(37) },
    { email: `${'a\uFE0F'.repeat(15)}@${'a'.repeat(55)}.${'b'.repeat(55)}.example.test` },
    { fullName: 'a'.repeat(151) },
    { fullName: 'a\uFE0F'.repeat(76) },
    { phoneNumber: '090A234567' }, { gender: 'INVALID' }, { identityNumber: '123' },
    { dateOfBirth: '2003-02-29' }, { dateOfBirth: '9999-01-01' },
    { rememberMe: true },
  ]) {
    assert.equal((await register({ ...registration, ...changes })).status, 400)
  }
  assert.equal(create.mock.callCount(), 0)
})

test('Registration limits are independent of login and expire after one minute', async context => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  const duplicate = { ...registration, email }
  for (let i = 0; i < 5; i++) assert.equal((await register(duplicate)).status, 409)
  const blocked = await register({ ...duplicate, email: ` ${email.toUpperCase()} ` })
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get('retry-after'), '60')
  assert.equal((await login({ email, password })).status, 200)
  const limiter = app.get(RegistrationRateLimiter)
  for (let i = 0; i < 30; i++) assert.equal(limiter.consume('192.0.2.1', `test${i}@example.test`), 0)
  assert.equal(limiter.consume('192.0.2.1', 'other@example.test'), 60)
  now += 60000
  assert.equal((await register(duplicate)).status, 409)
})

test('Only HR can create internship programs, using the current role', async () => {
  const create = token => fetch(`${baseUrl}/api/internship-programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({
      name: 'Thực tập', code: 'TT', departmentId: 1, studentCapacity: 5,
      startDate: '2099-03-01', endDate: '2099-06-01', status: 'NHAP',
    }),
  })
  assert.equal((await create()).status, 401)
  const { accessToken } = await (await login({ email, password })).json()
  for (const name of ['MENTOR', 'HR', 'THUC_TAP_SINH', 'QUAN_TRI']) {
    currentAccount.role = { name }
    assert.equal((await create(accessToken)).status, name === 'HR' ? 201 : 403)
  }
})

test('POST /api/auth/register rejects client-supplied roles and account status', async context => {
  const create = context.mock.method(accounts, 'create')
  for (const changes of [
    { role: 'QUAN_TRI' }, { role: 'HR' }, { role: 'MENTOR' },
    { roleId: 1 }, { role: { name: 'QUAN_TRI' } }, { status: 'HOAT_DONG' },
  ]) {
    const response = await register({ ...registration, ...changes })
    assert.equal(response.status, 400)
    assert.deepEqual((await response.json()).message, ['Dữ liệu chứa trường không được phép.'])
    assert.equal(response.headers.get('set-cookie'), null)
  }
  assert.equal(create.mock.callCount(), 0)
  assert.equal(sessions.size, 0)
})

test('Duplicate email or identity rejects registration before OTP and allows an immediate correction', async () => {
  currentAccount.identityNumber = registration.identityNumber
  const duplicate = await register({ ...registration, email: ` ${email.toUpperCase()} ` })
  await assertAuthError(duplicate, 409, 'Email đã được sử dụng.')
  await assertAuthError(await startRegister(registration), 409, 'Email hoặc số căn cước đã được sử dụng.')
  assert.equal(emails.length, 0)
  assert.equal(otps.size, 0)
  const corrected = await startRegister({ ...registration, identityNumber: '012345678902' })
  assert.equal(corrected.status, 200)
  assert.equal(emails.length, 1)
  assert.equal(otps.size, 1)
})

test('A concurrent registration conflict consumes the OTP without sending a success email', async context => {
  context.mock.method(accountRepository, 'save', async () => {
    throw new QueryFailedError('INSERT', [], Object.assign(new Error('duplicate'), { code: 'ER_DUP_ENTRY' }))
  })
  const conflict = await register(registration)
  await assertAuthError(conflict, 409, 'Email hoặc số căn cước đã được sử dụng.')
  assert.equal(otps.size, 0)
  assert.deepEqual(emails.map(mail => mail.template), ['register'])
  assert.equal((await startRegister({ ...registration, identityNumber: '012345678902' })).status, 200)
})

test('Registration cannot fall back to another role if the intern role is missing', async context => {
  context.mock.method(accounts, 'findRoleByName', async () => null)
  const create = context.mock.method(accounts, 'create')
  assert.equal((await register(registration)).status, 503)
  assert.equal(create.mock.callCount(), 0)
})

test('Forgot password issues identical challenges without disclosing account existence or status', async context => {
  const response = await forgotPassword(` ${email.toUpperCase()} `)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('set-cookie'), null)
  const { requestId, ...result } = await response.json()
  assert.equal(result.purpose, 'forgot-password')
  assert.equal(result.token, undefined)
  assert.equal(reset, null)
  assert.equal(emails[0].to, email)
  assert.equal(emails[0].template, 'forgot-password')
  assert.match(emails[0].code, /^[0-9]{6}$/)

  const unknown = await forgotPassword('unknown@example.test')
  currentAccount = { ...account, status: 'KHOA', email: 'locked@example.test' }
  const locked = await forgotPassword(currentAccount.email)
  context.mock.method(accountRepository, 'findOne', async () => account)
  const accented = await forgotPassword('méntor@example.test')
  for (const other of [unknown, locked, accented]) {
    assert.equal(other.status, response.status)
    assert.equal(other.headers.get('set-cookie'), null)
    const { requestId: otherId, ...body } = await other.json()
    assert.notEqual(otherId, requestId)
    assert.deepEqual(body, result)
    const otp = otps.get(otherId)
    assert.equal(otp.accountId, null)
    const denied = await postAuth('otp/verify', {
      email: otp.email, requestId: otherId, purpose: otp.purpose, code: emails[0].code,
    })
    assert.equal(denied.status, 400)
  }
  assert.equal(emails.length, 1)
})

test('Only a verified recovery code issues a short-lived, hashed reset token', async () => {
  const { token, expiresIn } = await recoveryToken(email)
  assert.match(token, /^[0-9a-f]{64}$/)
  assert.equal(reset.accountId, account.id)
  assert.equal(reset.tokenHash, createHash('sha256').update(token).digest('hex'))
  assert.equal(reset.expiresAt - reset.createdAt, expiresIn * 1000)
  assert.equal(expiresIn, 900)
  assert.ok(!JSON.stringify([reset, emails]).includes(token))
})

test('A failed delivery invalidates its code without revealing the account', async context => {
  context.mock.method(mailer, 'send', async () => { throw new Error('Delivery failed') })
  const { requestId, ...known } = await (await forgotPassword(email)).json()
  const { requestId: unknownId, ...unknown } = await (await forgotPassword('unknown@example.test')).json()
  assert.notEqual(requestId, unknownId)
  assert.deepEqual(known, unknown)
  assert.equal(otps.get(requestId).codeHash, null)
  assert.equal(reset, null)
})

test('A delayed delivery failure cannot invalidate a newer OTP', async context => {
  const pending = Promise.withResolvers()
  context.mock.method(mailer, 'send').mock.mockImplementationOnce(() => pending.promise)
  const { requestId, purpose } = await (await forgotPassword(email)).json()
  otps.get(requestId).sentAt = new Date(Date.now() - 61_000)
  const response = await postAuth('otp/send', { email, requestId, purpose })
  pending.reject(new Error('timeout'))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal((await finishOtp(response)).status, 200)
  assert.ok(reset)
})

test('Profile password change requires a session and never takes account or session IDs from the body', async () => {
  const input = { currentPassword: password, newPassword: 'new-password-example' }
  assert.equal((await postAuth('change-password', input)).status, 401)
  const { accessToken } = await (await login({ email, password })).json()
  for (const changes of [
    { accountId: 8 }, { sessionId: randomUUID() }, { currentPassword: undefined },
    { newPassword: 'short' }, { newPassword: 'á'.repeat(37) }, { newPassword: ' '.repeat(15) },
  ]) {
    const response = await postAuth('change-password', { ...input, ...changes }, accessToken)
    assert.equal(response.status, 400)
  }
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.equal((await request('auth/me', accessToken)).status, 200)
})

test('Wrong or reused passwords leave the session intact and repeated attempts are limited', async () => {
  const { accessToken } = await (await login({ email, password })).json()
  const change = (currentPassword, newPassword) =>
    postAuth('change-password', { currentPassword, newPassword }, accessToken)
  const same = await change(password, password)
  assert.equal(same.status, 400)
  assert.equal((await same.json()).code, 'PASSWORD_UNCHANGED')
  for (let i = 0; i < 4; i++) {
    const wrong = await change('wrong-password', 'new-password-example')
    assert.equal(wrong.status, 400)
    assert.equal((await wrong.json()).code, 'CURRENT_PASSWORD_INVALID')
  }
  const limited = await change(password, 'new-password-example')
  assert.equal(limited.status, 429)
  assert.ok(Number(limited.headers.get('retry-after')) > 0)
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.equal((await request('auth/me', accessToken)).status, 200)
  assert.equal((await login({ email, password })).status, 200)
})

test('Profile change preserves the requesting session and only revokes other sessions of that account', async () => {
  const first = await login({ email, password, rememberMe: true })
  const { accessToken } = await first.json()
  const other = await login({ email, password })
  sessions.set('unrelated', { accountId: 8 })
  const { token } = await recoveryToken(email)
  const newPassword = 'new-password-example'
  // A Bearer-only API client has no browser cookie or Origin to rebind.
  const response = await fetch(baseUrl + '/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + accessToken },
    body: JSON.stringify({ currentPassword: password, newPassword }),
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('set-cookie'), null)
  assert.deepEqual(await response.json(), { message: 'Đổi mật khẩu thành công.' })
  assert.equal(emails.at(-1).template, 'change-password-success')
  assert.ok(await verifyPassword(newPassword, currentAccount.passwordHash))
  assert.equal((await resetPassword(token, 'another-password-example')).status, 400)
  assert.equal((await request('auth/me', accessToken)).status, 200)
  assert.equal((await refresh(readRefreshToken(first))).status, 200)
  assert.equal((await request('auth/me', (await other.json()).accessToken)).status, 401)
  assert.equal((await refresh(readRefreshToken(other))).status, 401)
  assert.ok(!sessions.get('unrelated').revokedAt)
})

test('A profile change rolls back if the current session ends during verification', async t => {
  const { accessToken } = await (await login({ email, password })).json()
  const { token } = await recoveryToken(email)
  const find = sessionRepository.findOne
  t.mock.method(sessionRepository, 'findOne', async options => {
    const session = await find(options)
    if (options.lock) session.revokedAt = new Date()
    return session
  })
  const input = { currentPassword: password, newPassword: 'new-password-example' }
  assert.equal((await postAuth('change-password', input, accessToken)).status, 401)
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.equal(emails.at(-1).template, 'forgot-password')
  assert.equal((await resetPassword(token, input.newPassword)).status, 200)
})

test('An invalid origin or replaced refresh cookie cannot rebind a password change to an old tab', async () => {
  const { accessToken } = await (await login({ email, password })).json()
  const latest = await login({ email, password })
  const cookie = readRefreshToken(latest)
  const change = site => fetch(baseUrl + '/api/auth/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', Origin: site,
      Authorization: 'Bearer ' + accessToken, Cookie: 'refreshToken=' + cookie,
    },
    body: JSON.stringify({ currentPassword: password, newPassword: 'new-password-example' }),
  })
  await assertAuthError(await change('https://example.test'), 403, 'Origin không hợp lệ.')
  const rotated = await refresh(cookie)
  const response = await change(origin)
  assert.equal(response.status, 409)
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.equal((await request('auth/me', accessToken)).status, 200)
  assert.equal((await refresh(readRefreshToken(rotated))).status, 200)
})

test('Recovery DTOs reject malformed tokens, invalid credentials and extra fields', async () => {
  for (const body of [{}, { email: 'invalid' }, { email, role: 'HR' }, { email: 'a\ud800@example.test' }]) {
    assert.equal((await postAuth('forgot-password', body)).status, 400)
  }
  assert.equal(emails.length, 0)
  const { token } = await recoveryToken(email)
  for (const changes of [
    { token: 'bad' }, { token: null }, { newPassword: 123456 }, { newPassword: 'short' },
    { newPassword: 'á'.repeat(37) }, { newPassword: 'password\ud800' }, { accountId: 9 },
  ]) {
    const body = { token, newPassword: 'new-password-example', ...changes }
    assert.equal((await postAuth('reset-password', body)).status, 400)
  }
  assert.equal(currentAccount.passwordHash, account.passwordHash)
})

test('A newly registered intern can reset the password once and sign in only with the new password', async () => {
  const { email, password } = registration
  assert.equal((await register(registration)).status, 200)
  const { token } = await recoveryToken(email)
  assert.equal(emails.at(-1).to, email)
  assert.equal(reset.accountId, currentAccount.id)
  const newPassword = 'new-intern-password'
  const response = await resetPassword(token, newPassword)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('set-cookie'), null)
  assert.deepEqual(await response.json(), { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' })
  assert.ok(reset.usedAt instanceof Date)
  assert.ok(await verifyPassword(newPassword, currentAccount.passwordHash))
  assert.equal(currentAccount.password, undefined)
  assert.equal(sessions.size, 0)

  const reused = await resetPassword(token, 'another-password-example')
  assert.equal(reused.status, 400)
  assert.equal(reused.headers.get('set-cookie'), null)
  assert.equal((await reused.json()).code, 'RESET_TOKEN_INVALID')
  assert.equal((await login({ email, password })).status, 401)
  const signedIn = await login({ email, password: newPassword })
  assert.equal(signedIn.status, 200)
  const { user } = await signedIn.json()
  assert.equal(user.email, email)
  assert.deepEqual(user.role, ['THUC_TAP_SINH'])
})

test('Reset requires the latest link, an active account and a different password', async () => {
  const first = await recoveryToken(email)
  const last = await recoveryToken(email)
  assert.notEqual(first.token, last.token)
  assert.equal((await resetPassword(first.token, 'new-password-example')).status, 400)
  assert.equal((await resetPassword(last.token, '      ')).status, 400)
  const unchanged = await resetPassword(last.token, password)
  assert.equal(unchanged.status, 400)
  assert.equal((await unchanged.json()).code, 'PASSWORD_UNCHANGED')
  currentAccount.status = 'KHOA'
  assert.equal((await resetPassword(last.token, 'new-password-example')).status, 400)
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.equal(reset.usedAt, null)
})

test('POST /api/auth/reset-password rejects an expired token without changing the password or session', async () => {
  const signedIn = await login({ email, password })
  const { accessToken } = await signedIn.json()
  const { token } = await recoveryToken(email)
  const now = Date.now()
  reset.createdAt = new Date(now - 16 * 60_000)
  reset.expiresAt = new Date(now - 60_000)

  const expired = await resetPassword(token, 'new-password-example')
  assert.equal(expired.status, 400)
  assert.equal(expired.headers.get('set-cookie'), null)
  assert.equal((await expired.json()).code, 'RESET_TOKEN_INVALID')
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.equal(reset.usedAt, null)
  assert.equal((await request('auth/me', accessToken)).status, 200)
})

test('Only one concurrent reset succeeds and revokes all old access and refresh tokens for that account', async () => {
  const first = await login({ email, password })
  const second = await login({ email, password, rememberMe: true })
  const renewed = await refresh(readRefreshToken(second))
  assert.equal(renewed.status, 200)
  sessions.set('other', { accountId: 8 })
  const { token } = await recoveryToken(email)
  const results = await Promise.all([resetPassword(token, 'new-password-example'), resetPassword(token, 'new-password-example')])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400])
  assert.ok(reset.usedAt instanceof Date)
  assert.notEqual(currentAccount.passwordHash, 'new-password-example')
  assert.equal((await resetPassword(token, 'another-password-example')).status, 400)
  for (const signedIn of [first, renewed, second]) {
    assert.equal((await request('auth/me', (await signedIn.json()).accessToken)).status, 401)
    assert.equal((await refresh(readRefreshToken(signedIn))).status, 401)
  }
  assert.ok(!sessions.get('other').revokedAt)
  assert.equal((await login({ email, password })).status, 401)
  assert.equal((await login({ email, password: 'new-password-example' })).status, 200)
})

test('A reset rolls back the password and token if revoking sessions fails', async context => {
  const { token } = await recoveryToken(email)
  context.mock.method(sessionRepository, 'update', async () => { throw new Error('database error') })
  assert.equal((await resetPassword(token, 'new-password-example')).status, 500)
  assert.equal(currentAccount.passwordHash, account.passwordHash)
  assert.ok(!reset.usedAt)
})

test('Login cannot open a session if the password changed during verification', async context => {
  const stale = { ...currentAccount }
  currentAccount.passwordHash = await hashPassword('new-password-example')
  context.mock.method(accounts, 'findForLogin', async () => stale)
  assert.equal((await login({ email, password })).status, 401)
  assert.equal(sessions.size, 0)
})

test('Recovery limits apply to unknown emails and IPs separately from login', async context => {
  let now = Date.now()
  context.mock.method(Date, 'now', () => now)
  const unknown = 'unknown@example.test'
  for (let i = 0; i < 3; i++) {
    assert.equal((await forgotPassword(unknown)).status, 200)
    now += 60_000
  }
  const blocked = await forgotPassword(` ${unknown.toUpperCase()} `)
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get('retry-after'), '720')
  assert.equal((await login({ email: unknown, password })).status, 401)
  now += 900_000
  assert.equal((await forgotPassword(unknown)).status, 200)
  const limiter = app.get(PasswordRecoveryRateLimiter)
  for (let i = 0; i < 30; i++) {
    assert.equal(limiter.consume('192.0.2.1', `user${i}@example.test`), 0)
    assert.equal(limiter.consume('192.0.2.1'), 0)
  }
  assert.equal(limiter.consume('192.0.2.1', email), 60)
  assert.equal(limiter.consume('192.0.2.1'), 60)
})

for (const { id, email, role } of loginAccounts) {
  test(`POST /api/auth/login returns a signed token and public user fields for ${role}`, async context => {
    const jwt = app.get(JwtService)
    const lookup = context.mock.method(accounts, 'findForLogin')
    currentAccount = { ...account, id, email, role: { name: role }, identityNumber: '012345678901' }
    const response = await login({ email: ` ${email} `, password })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(lookup.mock.calls[0].arguments, [email])

    assert.equal(emails.length, role === 'THUC_TAP_SINH' ? 1 : 0)
    const result = await response.json()
    const token = jwt.verify(result.accessToken)
    const refreshToken = readRefreshToken(response)
    const refresh = jwt.verify(refreshToken, { secret: refreshSecret })
    assert.deepEqual(Object.keys(token).sort(), ['exp', 'iat', 'jti', 'role', 'sid', 'sub', 'type'])
    assert.deepEqual(Object.keys(refresh).sort(), ['exp', 'iat', 'jti', 'rememberMe', 'sid', 'sub', 'type'])
    assert.throws(() => jwt.verify(refreshToken), /invalid signature/)
    assert.throws(() => jwt.verify(result.accessToken, { secret: refreshSecret }), /invalid signature/)
    assert.equal(refresh.type, 'refresh')
    assert.equal(refresh.sub, token.sub)
    assert.equal(refresh.sid, token.sid)
    assert.equal(sessions.get(token.sid).refreshTokenId, refresh.jti)
    assert.equal(refresh.exp - refresh.iat, 1209600)
    assert.equal(token.sub, String(id))
    assert.equal(token.type, 'access')
    assert.equal(sessions.get(token.sid).accountId, id)
    assert.equal(sessions.get(token.sid).expiresAt.getTime(), refresh.exp * 1000)
    assert.deepEqual(token.role, [role])
    assert.equal(token.exp - token.iat, 600)
    assert.throws(() => jwt.verify(result.accessToken, { clockTimestamp: token.exp }), /jwt expired/)
    assert.deepEqual(result, {
      accessToken: result.accessToken,
      user: { accountNo: String(id), email, role: [role], exp: token.exp },
    })
  })
}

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
  for (const response of [unknown, incorrect]) {
    await assertAuthError(response, 401, 'Email hoặc mật khẩu không chính xác.')
  }
  assert.equal(sessions.size, 0)
})

test('POST /api/auth/login distinguishes accents even with an accent-insensitive database', async (context) => {
  context.mock.method(accounts, 'findForLogin', async () => account)
  assert.equal((await login({ email: 'méntor@example.test', password })).status, 401)
  const response = await login({ email: email.toUpperCase(), password })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).user.email, email)
})

test('POST /api/auth/login returns 403 for a locked account after verifying the password', async () => {
  currentAccount.status = 'KHOA'
  const incorrect = await login({ email, password: 'wrong-password' })
  await assertAuthError(incorrect, 401, 'Email hoặc mật khẩu không chính xác.')
  await assertAuthError(await login({ email, password }), 403, 'Tài khoản đã bị khóa.')
  assert.equal(sessions.size, 0)
})

test('POST /api/auth/login does not issue a token without a supported role', async () => {
  for (const role of [null, { name: '  ' }, { name: 'OTHER' }]) {
    currentAccount.role = role
    const response = await login({ email, password })
    await assertAuthError(response, 403, 'Tài khoản chưa được cấp vai trò hợp lệ.')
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
  assert.equal(blocked.headers.get('set-cookie'), null)
  assert.equal(sessions.size, 0)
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

test('GET /api/auth/me returns only the current user and rechecks the account on each request', async context => {
  const { accessToken, user } = await (await login({ email, password })).json()
  const lookup = context.mock.method(accounts, 'findSessionWithAccount')
  currentAccount.identityNumber = '012345678901'
  const response = await request('auth/me?accountNo=8', accessToken)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.get('set-cookie'), null)
  assert.equal(lookup.mock.calls[0].arguments[0], account.id)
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
  const valid = jwt.sign(claims, { expiresIn: 600 })
  for (const headers of [
    {},
    { Cookie: `accessToken=${valid}` },
    { Authorization: `Basic ${valid}` },
    { Authorization: 'Bearer' },
    { Authorization: `Bearer ${valid} extra` },
  ]) {
    for (const path of ['auth/me', 'test-roles/mentor']) {
      const response = await fetch(`${baseUrl}/api/${path}`, { headers })
      await assertAuthError(response, 401, 'Vui lòng gửi Access Token theo dạng Bearer.')
    }
  }
  for (const token of [
    'invalid',
    jwt.sign(claims, { secret: randomBytes(32), expiresIn: 600 }),
    jwt.sign(claims, { algorithm: 'HS512', expiresIn: 600 }),
    jwt.sign({ ...claims, type: 'refresh' }, { expiresIn: 600 }),
    jwt.sign({ ...claims, type: 'refresh' }, { expiresIn: -1 }),
    jwt.sign({ ...claims, type: undefined }, { expiresIn: 600 }),
    jwt.sign({ ...claims, sid: undefined }, { expiresIn: 600 }),
    jwt.sign({ ...claims, sub: '7abc' }, { expiresIn: 600 }),
    jwt.sign(claims),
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

test('RolesGuard requires a user even when no roles are specified', () => {
  const guard = app.get(RolesGuard)
  const request = {}
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getClass: () => AuthController,
    getHandler: () => AuthController.prototype.me,
  }
  assert.throws(() => guard.canActivate(context), error => error.getStatus() === 401)
  request.user = { role: ['MENTOR'] }
  assert.equal(guard.canActivate(context), true)
})

for (const { id, email, role } of loginAccounts) {
  test(`JwtAuthGuard and RolesGuard enforce route permissions for ${role}`, async () => {
    currentAccount = { ...account, id, email, role: { name: role } }
    const { accessToken, user } = await (await login({ email, password })).json()
    const me = await request('auth/me', accessToken)
    assert.equal(me.status, 200)
    assert.deepEqual(await me.json(), user)

    for (const [path, allowed] of [
      ['admin', role === 'QUAN_TRI'],
      ['hr', role === 'HR'],
      ['mentor', role === 'MENTOR'],
      ['intern', role === 'THUC_TAP_SINH'],
      ['shared', role === 'HR' || role === 'MENTOR'],
    ]) {
      const response = await request(`test-roles/${path}`, accessToken)
      if (allowed) assert.equal(response.status, 200, path)
      else await assertAuthError(response, 403, 'Bạn không có quyền truy cập chức năng này.')
    }
  })
}

test('RolesGuard uses the current role even before the access token is renewed', async () => {
  currentAccount.role = { name: 'QUAN_TRI' }
  const { accessToken } = await (await login({ email, password })).json()
  assert.equal((await request('test-roles/admin', accessToken)).status, 200)
  currentAccount.role = { name: 'MENTOR' }
  assert.equal((await request('test-roles/admin', accessToken)).status, 403)
  assert.equal((await request('test-roles/mentor', accessToken)).status, 200)
})
