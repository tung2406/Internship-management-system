import assert from 'node:assert/strict'
import { randomInt, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import axios from 'axios'
import { DataSource } from 'typeorm'
import { createServer } from 'vite'
import { Account } from '../dist/features/accounts/entities/account.entity.js'
import { LoginSession } from '../dist/features/auth/entities/login-session.entity.js'
import { PasswordReset } from '../dist/features/auth/entities/password-reset.entity.js'
import { PasswordResetMailer } from '../dist/features/auth/password-reset-mailer.js'
import { origin, startAuthApp } from './auth-app.cjs'

const root = resolve(import.meta.dirname, '../../frontend')
const originalAdapter = axios.defaults.adapter
const http = axios.getAdapter('http')
const calls = []
const redirects = []
let app, db, baseURL, vite, api, store, refreshCookie, credentials, registration, getServerErrorMessage
const auth = () => store.getState().auth

// Node doesn't manage browser cookies. Keep the HttpOnly cookie separate from document.cookie.
async function send(config) {
  assert.equal(config.baseURL, baseURL)
  calls.push(config.url)
  config.headers.Origin = origin
  if (config.withCredentials && refreshCookie) config.headers.Cookie = refreshCookie
  const response = await http(config)
  const cookie = response.headers['set-cookie']?.[0]
  if (cookie && config.withCredentials) {
    assert.match(cookie, /^refreshToken=.*; Path=\/api\/auth; HttpOnly; SameSite=Lax/)
    refreshCookie = cookie.includes('Max-Age=0') ? '' : cookie.split(';')[0]
  }
  return response
}

async function loadFrontend() {
  // Recreate the modules and Zustand store on reload, preserving only the two cookies.
  await vite?.close()
  vite = await createServer({
    root,
    configFile: false,
    resolve: { alias: { '@': resolve(root, 'src') } },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  api = await vite.ssrLoadModule('/src/lib/api-client.ts')
  store = (await vite.ssrLoadModule('/src/stores/auth-store.ts')).useAuthStore
  const errors = await vite.ssrLoadModule('/src/lib/handle-server-error.ts')
  getServerErrorMessage = errors.getServerErrorMessage
}

before(async () => {
  app = await startAuthApp()
  db = app.get(DataSource)
  baseURL = (await app.getUrl()) + '/api'
  process.env.VITE_API_URL = baseURL
  axios.defaults.adapter = send
  await loadFrontend()
  globalThis.document = { cookie: '' }
  globalThis.window = { location: { replace: path => redirects.push(path) } }
})

after(async () => {
  axios.defaults.adapter = originalAdapter
  delete globalThis.document
  delete globalThis.window
  await vite?.close()
  await app?.close()
})

beforeEach(async () => {
  auth().reset()
  refreshCookie = ''
  redirects.length = 0
  credentials = { email: `auth-${randomUUID()}@example.test`, password: randomUUID() }
  registration = {
    ...credentials,
    fullName: 'Nguyễn Văn An',
    phoneNumber: '0901234567',
    dateOfBirth: '2004-02-29',
    gender: 'NU',
    identityNumber: String(randomInt(1e12)).padStart(12, '0'),
  }
  const result = await api.registerApi(registration)
  assert.deepEqual(result, { message: 'Đăng ký thành công.' })
  calls.length = 0
})

afterEach(async () => {
  if (!credentials) return
  // Only remove this case's account. Its login sessions cascade on delete.
  await db.transaction(async manager => {
    const account = await manager.findOneBy(Account, { email: credentials.email })
    if (!account) return
    await manager.delete(PasswordReset, { accountId: account.id })
    await manager.delete(Account, { id: account.id })
  })
})

async function login(rememberMe = true) {
  const result = await api.loginApi({ ...credentials, rememberMe })
  assert.deepEqual(Object.keys(result).sort(), ['accessToken', 'user'])
  assert.ok(refreshCookie)
  auth().setAccessToken(result.accessToken, rememberMe)
  auth().setUser(result.user)
  calls.length = 0
  return result
}

function expireAccessToken(t) {
  const expiresAt = auth().user.exp * 1000
  t.mock.method(Date, 'now', () => expiresAt)
}

function me(token) {
  return fetch(baseURL + '/auth/me', { headers: { Authorization: 'Bearer ' + token } })
}

function refresh(cookie) {
  return fetch(baseURL + '/auth/refresh-token', {
    method: 'POST',
    headers: { Origin: origin, Cookie: cookie },
  })
}

test('Registration, login, CORS and protected routes match the frontend contract', async () => {
  const { accessToken, user } = await login()
  const account = await db.getRepository(Account).findOneByOrFail({ email: credentials.email })
  assert.deepEqual(user, {
    accountNo: String(account.id),
    email: credentials.email,
    role: ['THUC_TAP_SINH'],
    exp: user.exp,
  })
  assert.ok(Number.isInteger(user.exp) && user.exp > Date.now() / 1000)
  const response = await api.apiClient.get('/auth/me')
  assert.deepEqual(response.data, user)
  assert.equal(response.headers['access-control-allow-origin'], origin)
  assert.equal(response.headers['access-control-allow-credentials'], 'true')
  assert.equal(response.headers['cache-control'], 'no-store')
  assert.equal((await api.apiClient.get('/departments')).status, 200)
  await assert.rejects(api.apiClient.post('/departments', {}), { status: 403 })
  assert.equal(auth().accessToken, accessToken)
  assert.ok(!calls.includes('/auth/refresh-token'))
})

test('Validation, duplicate registration, wrong credentials and throttling never refresh', async () => {
  await assert.rejects(api.registerApi({ ...registration, fullName: '' }), error => {
    assert.equal(error.response.status, 400)
    assert.deepEqual(error.response.data.message, ['Vui lòng nhập họ tên.'])
    assert.equal(getServerErrorMessage(error), error.response.data.message[0])
    return true
  })
  await assert.rejects(api.registerApi(registration), { status: 409 })
  const wrong = () => api.loginApi({ ...credentials, password: 'incorrect', rememberMe: false })
  for (let i = 0; i < 5; i++) {
    await assert.rejects(wrong(), { status: 401 })
  }
  await assert.rejects(wrong(), error => {
    assert.equal(error.response.status, 429)
    assert.ok(Number(error.response.headers['retry-after']) > 0)
    assert.match(error.response.headers['access-control-expose-headers'], /Retry-After/i)
    return true
  })
  assert.ok(!calls.includes('/auth/refresh-token'))
})

test('The form and API agree on registration errors in Vietnamese', async () => {
  const { signUpSchema } = await vite.ssrLoadModule('/src/features/auth/sign-up/data/schema.ts')
  for (const [field, value, formField] of [
    ['email', 'a'.repeat(65) + '@example.test', 'email'],
    ['password', ' '.repeat(15), 'password'],
    ['password', 'a'.repeat(14), 'password'],
    ['password', 'á'.repeat(37), 'password'],
    ['fullName', '   ', 'hoTen'],
    ['dateOfBirth', '2099-01-01', 'ngaySinh'],
    ['dateOfBirth', '2003-02-29', 'ngaySinh'],
    ['phoneNumber', '123', 'soDienThoai'],
    ['identityNumber', '', 'soCanCuoc'],
    ['gender', undefined, 'gioiTinh'],
  ]) {
    const input = { ...registration, [field]: value }
    const parsed = signUpSchema.safeParse({
      email: input.email, password: input.password, confirmPassword: input.password,
      hoTen: input.fullName, ngaySinh: input.dateOfBirth, soDienThoai: input.phoneNumber,
      soCanCuoc: input.identityNumber, gioiTinh: input.gender,
    })
    assert.equal(parsed.success, false, field)
    const issue = parsed.error.issues.find(issue => issue.path[0] === formField)
    assert.ok(issue, field)
    await assert.rejects(api.registerApi(input), error => {
      assert.equal(error.status, 400)
      assert.deepEqual(error.response.data.message, [issue.message])
      return true
    })
  }
})

test('Concurrent expired requests share one refresh, rotate the cookie and retry once', async t => {
  const { accessToken, user } = await login(false)
  const previousCookie = refreshCookie
  const sessions = db.getRepository(LoginSession)
  const session = await sessions.findOneByOrFail({ accountId: Number(user.accountNo) })
  expireAccessToken(t)
  const expired = await me(accessToken)
  assert.equal(expired.status, 410)
  assert.equal((await expired.json()).code, 'ACCESS_TOKEN_EXPIRED')

  const paths = ['/auth/me', '/departments', '/auth/me', '/departments', '/auth/me']
  const responses = await Promise.all(paths.map(path => api.apiClient.get(path)))
  assert.ok(responses.every(response => response.status === 200))
  assert.equal(calls.filter(url => url === '/auth/refresh-token').length, 1)
  assert.equal(calls.length, paths.length * 2 + 1)
  assert.notEqual(auth().accessToken, accessToken)
  assert.notEqual(refreshCookie, previousCookie)
  assert.equal(auth().rememberMe, false)
  assert.deepEqual(responses[0].data, auth().user)
  const renewed = await sessions.findOneByOrFail({ id: session.id })
  assert.notEqual(renewed.refreshTokenId, session.refreshTokenId)
  assert.deepEqual(renewed.expiresAt, session.expiresAt)
  assert.equal((await me(auth().accessToken)).status, 200)
})

test('A later expiry uses the rotated cookie and starts a new refresh', async t => {
  await login()
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  for (let i = 0; i < 2; i++) {
    const cookie = refreshCookie
    const { user } = auth()
    now = user.exp * 1000
    const { data } = await api.apiClient.get('/auth/me')
    assert.equal(data.accountNo, user.accountNo)
    assert.ok(data.exp > user.exp)
    assert.notEqual(refreshCookie, cookie)
    assert.deepEqual(calls, ['/auth/me', '/auth/refresh-token', '/auth/me'])
    calls.length = 0
  }
})

test('Reload restores the session with the HttpOnly cookie without persisting a JWT', async t => {
  const { user, accessToken } = await login()
  assert.ok(!document.cookie.includes(accessToken))
  assert.match(document.cookie, /SameSite=Lax/)
  const originalCookie = refreshCookie
  await loadFrontend()
  assert.equal(auth().user, null)
  assert.equal(auth().accessToken, '')
  assert.equal(await api.restoreSession(), true)
  assert.equal(auth().user.accountNo, user.accountNo)
  assert.notEqual(refreshCookie, originalCookie)
  assert.deepEqual(calls, ['/auth/refresh-token'])

  expireAccessToken(t)
  await loadFrontend()
  assert.equal(await api.restoreSession(), true)
  assert.deepEqual(calls, ['/auth/refresh-token', '/auth/refresh-token'])
  assert.notEqual(auth().accessToken, accessToken)
  assert.equal(auth().user.email, user.email)
  assert.equal(auth().rememberMe, true)
})

test('Upgrading replaces the old JS-readable token with a hint and verifies the session', async () => {
  const { accessToken, user } = await login(false)
  const old = encodeURIComponent(JSON.stringify({ accessToken, rememberMe: false }))
  document.cookie = `thisisjustarandomstring=${old}`
  await loadFrontend()
  assert.match(document.cookie, /^ims_session=/)
  assert.ok(!document.cookie.includes(accessToken))
  assert.doesNotMatch(document.cookie, /max-age=/)
  assert.equal(auth().accessToken, '')
  assert.equal(auth().user, null)
  assert.equal(await api.restoreSession(), true)
  assert.deepEqual(calls, ['/auth/refresh-token'])
  assert.notEqual(auth().accessToken, accessToken)
  assert.equal(auth().user.accountNo, user.accountNo)
  assert.equal(auth().rememberMe, false)
})

test('Logout clears cookies and revokes the MySQL session, including after reload', async () => {
  const { user, accessToken } = await login()
  const cookie = refreshCookie
  await api.logoutApi()
  assert.equal(refreshCookie, '')
  assert.equal(auth().accessToken, '')
  const session = await db.getRepository(LoginSession).findOneByOrFail({
    accountId: Number(user.accountNo),
  })
  assert.ok(session.revokedAt)
  assert.equal((await me(accessToken)).status, 401)
  assert.equal((await refresh(cookie)).status, 401)
  await loadFrontend()
  assert.equal(await api.restoreSession(), true)
  assert.equal(auth().user, null)
  assert.deepEqual(calls, ['/auth/logout'])
})

test('A revoked session on reload leaves the public reset link intact', async () => {
  await login(false)
  await db.getRepository(LoginSession).update({ id: auth().sessionId }, { revokedAt: new Date() })
  await loadFrontend()
  window.location.pathname = '/reset-password'
  try {
    assert.equal(await api.restoreSession(), true)
    assert.equal(auth().sessionId, '')
    assert.deepEqual(redirects, [])
    assert.deepEqual(calls, ['/auth/refresh-token'])
  } finally {
    delete window.location.pathname
  }
})

test('MySQL permits one rotation and revokes the session on concurrent cookie reuse', async () => {
  await login()
  const responses = await Promise.all([refresh(refreshCookie), refresh(refreshCookie)])
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 401])
  const denied = await responses.find(response => response.status === 401).json()
  assert.equal(denied.code, 'REFRESH_TOKEN_REUSED')
  const rotated = responses.find(response => response.status === 200)
  const { accessToken } = await rotated.json()
  const cookie = rotated.headers.get('set-cookie').split(';')[0]
  assert.equal((await me(accessToken)).status, 401)
  assert.equal((await refresh(cookie)).status, 401)
})

test('Expired access and refresh tokens lead to one failed refresh and one redirect', async t => {
  const { user } = await login()
  const session = await db.getRepository(LoginSession).findOneByOrFail({
    accountId: Number(user.accountNo),
  })
  t.mock.method(Date, 'now', () => session.expiresAt.getTime())
  const results = await Promise.allSettled([
    api.apiClient.get('/auth/me'),
    api.apiClient.get('/departments'),
  ])
  assert.ok(results.every(result => result.status === 'rejected'))
  assert.ok(results.some(result => result.reason.status === 401))
  assert.equal(calls.filter(url => url === '/auth/refresh-token').length, 1)
  assert.equal(calls.length, 3)
  assert.deepEqual(redirects, ['/sign-in'])
  assert.equal(auth().accessToken, '')
})

test('A rejected refresh on cookie reuse stops without a loop', async t => {
  await login()
  assert.equal((await refresh(refreshCookie)).status, 200)
  expireAccessToken(t)
  await assert.rejects(api.apiClient.get('/auth/me'), error => {
    assert.equal(error.response.status, 401)
    assert.equal(error.response.data.code, 'REFRESH_TOKEN_REUSED')
    return true
  })
  assert.deepEqual(calls, ['/auth/me', '/auth/refresh-token'])
  assert.deepEqual(redirects, ['/sign-in'])
  assert.equal(auth().accessToken, '')
  assert.equal(await api.restoreSession(), true)
  assert.equal(calls.length, 2)
})

test('Password reset uses the emailed link once and revokes all sessions', async t => {
  const first = await login()
  const firstCookie = refreshCookie
  const second = await login()
  const mail = Promise.withResolvers()
  const transport = app.get(PasswordResetMailer).ensureConfigured()
  t.mock.method(transport, 'sendMail', async message => mail.resolve(message))
  const result = await api.forgotPasswordApi({ email: credentials.email })
  assert.deepEqual(Object.keys(result), ['message'])
  const message = await mail.promise
  assert.equal(message.to.address, credentials.email)
  const link = new URL(message.text.split('\n\n')[1])
  assert.equal(link.origin + link.pathname, origin + '/reset-password')
  const token = new URLSearchParams(link.hash.slice(1)).get('token')
  assert.match(token, /^[a-f0-9]{64}$/)
  const payload = { token, newPassword: randomUUID() }
  const reset = await api.resetPasswordApi(payload)
  assert.equal(typeof reset.message, 'string')
  await assert.rejects(api.resetPasswordApi(payload), { status: 400 })
  assert.equal((await me(first.accessToken)).status, 401)
  assert.equal((await me(second.accessToken)).status, 401)
  assert.equal((await refresh(firstCookie)).status, 401)
  assert.equal((await refresh(refreshCookie)).status, 401)
  await assert.rejects(api.loginApi({ ...credentials, rememberMe: false }), { status: 401 })
  credentials.password = payload.newPassword
  await login()
  assert.equal((await api.apiClient.get('/auth/me')).data.email, credentials.email)
})
