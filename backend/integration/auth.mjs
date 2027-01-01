import assert from 'node:assert/strict'
import { randomInt, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import axios from 'axios'
import { DataSource } from 'typeorm'
import { createServer } from 'vite'
import { AccountsService } from '../dist/features/accounts/accounts.service.js'
import { Account } from '../dist/features/accounts/entities/account.entity.js'
import { LoginSession } from '../dist/features/auth/entities/login-session.entity.js'
import { PasswordReset } from '../dist/features/auth/entities/password-reset.entity.js'
import { Otp } from '../dist/features/auth/entities/otp.entity.js'
import { LoginRateLimiter, OtpRateLimiter } from '../dist/features/auth/login-rate-limiter.js'
import { MailerSendProvider } from '../dist/features/mail/mailersend.provider.js'
import { Department } from '../dist/features/departments/entities/department.entity.js'
import { InternshipProgram } from '../dist/features/internship-programs/entities/internship-program.entity.js'
import { origin, startAuthApp } from './auth-app.cjs'

const root = resolve(import.meta.dirname, '../../frontend')
const originalAdapter = axios.defaults.adapter
const http = axios.getAdapter('http')
const calls = []
const emails = []

function otpRequest(challenge, recipient = credentials.email) {
  const { requestId, purpose } = challenge
  const { email, content } = emails.at(-1)
  assert.equal(email, recipient)
  const code = content.text.match(/^\d{6}$/m)?.[0]
  assert.ok(code && content.html.includes(code))
  return { email, purpose, requestId, code }
}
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
  const provider = app.get(MailerSendProvider)
  provider.ensureConfigured = () => {}
  provider.send = async (email, subject, content) => emails.push({ email, subject, content })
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
  // Give each case a fresh IP window, just as it would have in a separate app.
  Object.assign(app.get(LoginRateLimiter), new LoginRateLimiter())
  Object.assign(app.get(OtpRateLimiter), new OtpRateLimiter())
  emails.length = 0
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
  const challenge = await api.registerApi(registration)
  assert.equal(challenge.purpose, 'register')
  assert.equal(await db.getRepository(Account).countBy({ email: credentials.email }), 0)
  const pending = await db.getRepository(Otp).findOneByOrFail({ requestId: challenge.requestId })
  assert.equal(pending.registration.password, undefined)
  assert.match(pending.codeHash, /^[0-9a-f]{64}$/)
  const result = await api.verifyOtpApi(otpRequest(challenge))
  assert.match(emails.at(-1).subject, /Đăng ký thành công/)
  assert.deepEqual(result, { message: 'Đăng ký thành công.' })
  calls.length = 0
})

afterEach(async () => {
  if (!credentials) return
  // Only remove this case's account. Its login sessions cascade on delete.
  await db.transaction(async manager => {
    await manager.delete(Otp, { email: credentials.email })
    const account = await manager.findOneBy(Account, { email: credentials.email })
    if (!account) return
    await manager.delete(PasswordReset, { accountId: account.id })
    await manager.delete(Account, { id: account.id })
  })
})

async function login(rememberMe = true) {
  const previousCookie = refreshCookie
  const sent = emails.length
  const result = await api.loginApi({ ...credentials, rememberMe })
  assert.equal(emails.length, sent)
  assert.deepEqual(Object.keys(result).sort(), ['accessToken', 'user'])
  assert.ok(refreshCookie)
  assert.notEqual(refreshCookie, previousCookie)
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
  assert.equal(refreshCookie, '')
  const { accessToken, user } = await login()
  assert.equal(await db.getRepository(Otp).countBy({ email: credentials.email }), 0)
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

async function signInStaff({ email, password }) {
  const { accessToken, user } = await api.loginApi({ email, password })
  auth().setAccessToken(accessToken, false)
  auth().setUser(user)
}

async function createStaff(t, roleName) {
  const accounts = app.get(AccountsService)
  const staff = { email: `staff-${randomUUID()}@example.test`, password: randomUUID() }
  const role = await accounts.findRoleByName(roleName)
  const account = await accounts.create({ ...staff, fullName: 'Staff Test', roleId: role.id })
  t.after(async () => { await db.getRepository(Account).delete(account.id) })
  await signInStaff(staff)
}

test('Admin creates a mentor via the web client and the list masks personal data', async t => {
  const { listAccounts, createAccount, createAccountSchema } = await vite.ssrLoadModule(
    '/src/features/admin-accounts/api.ts'
  )
  const { getMyProfile } = await vite.ssrLoadModule('/src/features/profile/api.ts')
  await createStaff(t, 'QUAN_TRI')
  const mentor = createAccountSchema.parse({
    email: `mentor-${randomUUID()}@example.test`, password: randomUUID(),
    fullName: 'Mentor Test', role: 'MENTOR',
  })
  t.after(async () => {
    await db.getRepository(Account).delete({ email: mentor.email })
  })
  await createAccount(mentor)
  await assert.rejects(createAccount(mentor), { status: 409 })
  const page = { page: 1, pageSize: 10 }
  const result = await listAccounts({ ...page, q: mentor.email, roles: ['MENTOR'] })
  assert.equal(result.total, 1)
  assert.equal(result.roleCounts.MENTOR, 1)
  const [created] = result.items
  assert.equal(created.email, mentor.email)
  assert.deepEqual(Object.keys(created).sort(), [
    'createdAt', 'email', 'fullName', 'id', 'identityNumber', 'role', 'status',
  ])
  assert.equal(created.role, 'MENTOR')
  assert.equal(created.status, 'HOAT_DONG')
  assert.equal(created.identityNumber, null)
  const { items: [intern] } = await listAccounts({ ...page, q: registration.email })
  const number = registration.identityNumber
  assert.equal(intern.identityNumber, `${number.slice(0, 4)}****${number.slice(-4)}`)
  await db.getRepository(Account).update(intern.id, { status: 'KHOA' })
  const locked = await listAccounts({ ...page, q: registration.email, statuses: ['KHOA'] })
  assert.equal(locked.total, 1)
  assert.equal(locked.statusCounts.KHOA, 1)
  assert.equal(locked.items[0].status, 'KHOA')
  await signInStaff(mentor)
  const profile = await getMyProfile()
  assert.equal(profile.accountNo, String(created.id))
  assert.equal(profile.fullName, created.fullName)
  assert.deepEqual(profile.role, [created.role])
  await assert.rejects(listAccounts(page), { status: 403 })
})

test('HR program filters reflect department renames and exclude cancelled programs from the dashboard', async t => {
  const departments = await vite.ssrLoadModule('/src/features/departments/api.ts')
  const programs = await vite.ssrLoadModule('/src/features/hr-programs/api.ts')
  await createStaff(t, 'HR')
  const code = randomUUID().slice(0, 16)
  const department = await departments.saveDepartment({ code, name: code, description: null })
  t.after(async () => {
    await db.getRepository(InternshipProgram).delete({ departmentId: department.id })
    await db.getRepository(Department).delete(department.id)
  })
  const created = await programs.createInternshipProgram({
    code, name: code, departmentId: department.id, studentCapacity: 10,
    startDate: '2099-01-01', endDate: '2099-03-31', status: 'TIEP_NHAN',
  })
  await departments.saveDepartment({ code, name: code + '-edit', description: null }, department.id)
  const options = await departments.listDepartmentOptions()
  assert.equal(options.find(row => row.id === department.id).name, code + '-edit')
  const filter = { departmentIds: [department.id], page: 1, pageSize: 3 }
  const open = () => programs.listInternshipPrograms({ ...filter, statuses: ['TIEP_NHAN', 'BAT_DAU'] })
  const { items } = await open()
  assert.equal(items[0].id, created.id)
  assert.equal(items[0].departmentName, code + '-edit')
  assert.equal(items[0].pendingCount, 0)
  assert.equal(items[0].enrolledCount, 0)
  await programs.updateInternshipProgram(created.id, { status: 'HUY' })
  assert.equal((await open()).total, 0)
  const cancelled = await programs.listInternshipPrograms({ ...filter, statuses: ['HUY'] })
  assert.equal(cancelled.items[0].status, 'HUY')
  await assert.rejects(programs.deleteInternshipProgram(created.id), { status: 409 })
})

test('Duplicate identity blocks mail and a conflict during verification allows immediate correction', async t => {
  const email = `signup-${randomUUID()}@example.test`
  const otps = db.getRepository(Otp)
  const accounts = db.getRepository(Account)
  t.after(async () => {
    await otps.delete({ email })
    await accounts.delete({ email })
  })
  const sent = emails.length
  await assert.rejects(api.registerApi({ ...registration, email }), { status: 409 })
  assert.equal(emails.length, sent)
  assert.equal(await otps.countBy({ email }), 0)

  const identityNumber = String(randomInt(1e12)).padStart(12, '0')
  const pending = await api.registerApi({ ...registration, email, identityNumber })
  const request = otpRequest(pending, email)
  // The existing test account claims the number while registration is pending.
  await accounts.update({ email: credentials.email }, { identityNumber })
  await assert.rejects(api.verifyOtpApi(request), { status: 409 })
  assert.equal(await otps.countBy({ email }), 0)
  assert.equal(await accounts.countBy({ email }), 0)
  assert.equal(emails.length, sent + 1)
  await assert.rejects(api.verifyOtpApi(request), { status: 400 })

  const corrected = await api.registerApi({ ...registration, email })
  await api.verifyOtpApi(otpRequest(corrected, email))
  assert.equal(await accounts.countBy({ email, identityNumber: registration.identityNumber }), 1)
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

test('Concurrent recovery OTP claims create just one reset token and no session', async () => {
  const challenge = await api.forgotPasswordApi({ email: credentials.email })
  const request = otpRequest(challenge)
  const { id: accountId } = await db.getRepository(Account).findOneByOrFail({ email: credentials.email })
  const results = await Promise.allSettled([api.verifyOtpApi(request), api.verifyOtpApi(request)])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(results.find(result => result.status === 'rejected').reason.status, 400)
  assert.equal(await db.getRepository(PasswordReset).countBy({ accountId }), 1)
  assert.equal(await db.getRepository(LoginSession).countBy({ accountId }), 0)
  assert.equal(refreshCookie, '')
})

test('Resends rotate the code and concurrent wrong attempts share the same MySQL limit', async () => {
  const challenge = await api.forgotPasswordApi({ email: credentials.email })
  const first = otpRequest(challenge)
  const { code, ...request } = first
  await assert.rejects(api.sendOtpApi(request), { status: 429 })
  const otps = db.getRepository(Otp)
  await otps.update({ requestId: request.requestId }, { sentAt: new Date(Date.now() - 61_000) })
  await api.sendOtpApi(request)
  const latest = otpRequest(challenge)
  assert.ok(latest.code !== code)
  const results = await Promise.allSettled(Array.from({ length: 6 }, () => api.verifyOtpApi(first)))
  assert.deepEqual(results.map(r => r.reason.status).sort(), [400, 400, 400, 400, 429, 429])
  await assert.rejects(api.verifyOtpApi(latest), { status: 429 })
  assert.equal((await otps.findOneByOrFail({ requestId: request.requestId })).attempts, 5)
  assert.equal(refreshCookie, '')
})

test('Profile password change keeps this session, revokes others and cancels pending recovery', async () => {
  const other = await login()
  const otherCookie = refreshCookie
  const current = await login()
  const currentCookie = refreshCookie
  const recovery = await api.forgotPasswordApi({ email: credentials.email })
  const { token } = await api.verifyOtpApi(otpRequest(recovery))
  const pending = otpRequest(await api.forgotPasswordApi({ email: credentials.email }))
  const newPassword = randomUUID()
  await assert.rejects(api.changePasswordApi({ currentPassword: randomUUID(), newPassword }), { status: 400 })
  assert.equal(auth().accessToken, current.accessToken)
  assert.equal((await me(other.accessToken)).status, 200)
  const result = await api.changePasswordApi({ currentPassword: credentials.password, newPassword })
  assert.deepEqual(result, { message: 'Đổi mật khẩu thành công.' })
  assert.match(emails.at(-1).subject, /Đổi mật khẩu thành công/)
  assert.equal(refreshCookie, currentCookie)
  assert.equal(auth().accessToken, current.accessToken)
  assert.deepEqual((await api.apiClient.get('/auth/me')).data, current.user)
  assert.equal((await refresh(currentCookie)).status, 200)
  assert.deepEqual(redirects, [])
  assert.equal((await me(other.accessToken)).status, 401)
  assert.equal((await refresh(otherCookie)).status, 401)
  await assert.rejects(api.verifyOtpApi(pending), { status: 400 })
  await assert.rejects(api.resetPasswordApi({ token, newPassword: randomUUID() }), { status: 400 })
  await assert.rejects(api.loginApi({ ...credentials, rememberMe: false }), { status: 401 })
  credentials.password = newPassword
  await login()
})

test('Changing the password in the older tab keeps that session after reload', async () => {
  await login(false)
  const original = auth()
  const sessions = db.getRepository(LoginSession)
  const before = await sessions.findOneByOrFail({ id: original.sessionId })
  const other = await login(true)
  const sharedCookie = refreshCookie
  // The second login replaced both cookies, but the first tab kept its in-memory state.
  store.setState({ auth: original })
  const input = { currentPassword: credentials.password, newPassword: randomUUID() }
  await assert.rejects(api.changePasswordApi({ ...input, currentPassword: randomUUID() }), { status: 400 })
  assert.equal(refreshCookie, sharedCookie)
  assert.equal((await me(other.accessToken)).status, 200)
  await api.changePasswordApi(input)
  assert.equal(auth().accessToken, original.accessToken)
  assert.deepEqual(auth().user, original.user)
  assert.equal((await me(original.accessToken)).status, 200)
  assert.equal((await me(other.accessToken)).status, 401)
  assert.equal((await refresh(sharedCookie)).status, 401)
  await loadFrontend()
  assert.equal(await api.restoreSession(), true)
  assert.equal(auth().sessionId, original.sessionId)
  assert.equal(auth().user?.accountNo, original.user.accountNo)
  assert.equal(auth().rememberMe, true)
  assert.equal((await api.apiClient.get('/profile/me')).data.email, credentials.email)
  const after = await sessions.findOneByOrFail({ id: original.sessionId })
  assert.deepEqual(after.expiresAt, before.expiresAt)
  assert.deepEqual(redirects, [])
})

test('A stale tab cannot replace the browser session of a different account', async t => {
  await login()
  const original = auth()
  await createStaff(t, 'HR')
  const staff = auth()
  const staffCookie = refreshCookie
  store.setState({ auth: original })
  await assert.rejects(api.changePasswordApi({
    currentPassword: credentials.password, newPassword: randomUUID(),
  }), { status: 409 })
  assert.equal(refreshCookie, staffCookie)
  assert.equal((await me(original.accessToken)).status, 200)
  await loadFrontend()
  assert.equal(await api.restoreSession(), true)
  assert.equal(auth().sessionId, staff.sessionId)
  assert.equal(auth().user.accountNo, staff.user.accountNo)
  await login()
})

test('A delayed intern login cannot create a session after a password change', async t => {
  await login()
  const accounts = app.get(AccountsService)
  const find = accounts.findForLogin.bind(accounts)
  const waiting = Promise.withResolvers()
  const resume = Promise.withResolvers()
  const delayed = t.mock.method(accounts, 'findForLogin', async email => {
    const candidate = await find(email)
    waiting.resolve()
    await resume.promise
    return candidate
  })
  const oldLogin = api.loginApi({ ...credentials, rememberMe: false })
  const newPassword = randomUUID()
  try {
    await waiting.promise
    await api.changePasswordApi({ currentPassword: credentials.password, newPassword })
  } finally {
    delayed.mock.restore()
    resume.resolve()
  }
  const mailCount = emails.length
  await assert.rejects(oldLogin, { status: 401 })
  assert.equal(emails.length, mailCount)
  assert.equal(await db.getRepository(LoginSession).countBy({ accountId: Number(auth().user.accountNo) }), 1)
  credentials.password = newPassword
  await login()
})

test('Concurrent profile changes cannot both replace the same password', async () => {
  const { accessToken } = await login()
  const candidates = [randomUUID(), randomUUID()]
  const results = await Promise.allSettled(candidates.map(newPassword =>
    api.changePasswordApi({ currentPassword: credentials.password, newPassword })
  ))
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  const rejected = results.find(r => r.status === 'rejected')
  assert.ok([400, 409].includes(rejected.reason.status))
  assert.equal((await me(accessToken)).status, 200)
  credentials.password = candidates[results.findIndex(r => r.status === 'fulfilled')]
  await login()
})

test('Password reset verifies OTP once, revokes sessions and cancels pending recovery', async () => {
  const first = await login()
  const firstCookie = refreshCookie
  const second = await login()
  const challenge = await api.forgotPasswordApi({ email: credentials.email })
  assert.equal(challenge.purpose, 'forgot-password')
  const recovery = otpRequest(challenge)
  const { token } = await api.verifyOtpApi(recovery)
  await assert.rejects(api.verifyOtpApi(recovery), { status: 400 })
  assert.match(token, /^[a-f0-9]{64}$/)
  const pending = otpRequest(await api.forgotPasswordApi({ email: credentials.email }))
  const payload = { token, newPassword: randomUUID() }
  const attempts = await Promise.allSettled([api.resetPasswordApi(payload), api.resetPasswordApi(payload)])
  assert.equal(attempts.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(attempts.find(result => result.status === 'rejected').reason.status, 400)
  assert.equal(typeof attempts.find(result => result.status === 'fulfilled').value.message, 'string')
  assert.match(emails.at(-1).subject, /Đặt lại mật khẩu thành công/)
  await assert.rejects(api.verifyOtpApi(pending), { status: 400 })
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
