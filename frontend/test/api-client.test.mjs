import { createElement } from 'react'
import {
  MutationObserver,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRouter,
  RouterContextProvider,
} from '@tanstack/react-router'
import axios, { AxiosError } from 'axios'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..')
const originalAdapter = axios.defaults.adapter
let vite, api, store, respond

before(async () => {
  // Load the same TypeScript and path aliases as the web app, without a listening server.
  vite = await createServer({
    root,
    configFile: false,
    resolve: { alias: { '@': resolve(root, 'src') } },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  axios.defaults.adapter = config => respond(config)
  api = await vite.ssrLoadModule('/src/lib/api-client.ts')
  store = (await vite.ssrLoadModule('/src/stores/auth-store.ts')).useAuthStore
})

after(async () => {
  axios.defaults.adapter = originalAdapter
  await vite?.close()
})

function token(sid, exp) {
  const payload = JSON.stringify({ sub: '7', sid, exp, role: ['HR'] })
  return `header.${Buffer.from(payload).toString('base64url')}.signature`
}

const expired = token('first', 1)
const renewed = token('first', 2000000000)
const user = { accountNo: '7', role: ['HR'], exp: 2000000000 }
const auth = () => store.getState().auth

beforeEach(() => auth().setAccessToken(expired, false))

test('Private routes restore the target after login and enforce the sidebar roles', async () => {
  const routes = [
    ['dashboard/route', '/dashboard', []],
    ['profile', '/profile', []],
    ['departments', '/departments', ['QUAN_TRI', 'HR']],
    ['admin/route', '/admin/accounts', ['QUAN_TRI']],
    ['hr/route', '/hr/programs', ['HR']],
    ['intern/route', '/intern/tasks', ['THUC_TAP_SINH']],
  ]
  for (const [file, href, roles] of routes) {
    const { Route } = await vite.ssrLoadModule(`/src/routes/${file}.tsx`)
    const visit = () => Route.options.beforeLoad({ location: { href } })
    auth().reset()
    assert.throws(
      visit,
      error =>
        error.options?.to === '/sign-in' &&
        error.options.search.redirect === href
    )
    auth().setAccessToken(renewed)
    for (const role of ['QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH']) {
      auth().setUser({ ...user, role: [role] })
      if (!roles.length || roles.includes(role)) assert.doesNotThrow(visit)
      else assert.throws(visit, error => error.options?.to === '/dashboard')
    }
  }
})

test('Landing page shows the account menu only while signed in', async t => {
  const { routeTree } = await vite.ssrLoadModule('/src/routeTree.gen.ts')
  const { LandingPage } = await vite.ssrLoadModule(
    '/src/features/landing/index.tsx'
  )
  const { profileQueryKey } = await vite.ssrLoadModule(
    '/src/features/profile/api.ts'
  )
  const client = new QueryClient()
  client.setQueryData([...profileQueryKey, user.accountNo], {
    fullName: 'Nguyễn Minh An',
    email: 'an@example.test',
  })
  const router = createRouter({ routeTree, history: createMemoryHistory() })
  // Server rendering reads the initial Zustand snapshot instead of the live one.
  const initial = store.getInitialState()
  const originalAuth = initial.auth
  t.after(() => {
    initial.auth = originalAuth
  })
  const renderHeader = () => {
    initial.auth = auth()
    const html = renderToStaticMarkup(
      createElement(
        RouterContextProvider,
        { router },
        createElement(
          QueryClientProvider,
          { client },
          createElement(LandingPage)
        )
      )
    )
    return html.match(/<header.*?<\/header>/s)[0]
  }

  auth().setAccessToken(renewed)
  auth().setUser(user)
  const signedIn = renderHeader()
  assert.match(signedIn, /aria-haspopup="menu"/)
  assert.match(signedIn, />MA<\/span>/)
  assert.match(signedIn, />Nguyễn Minh An<\/span>/)
  assert.match(signedIn, /an@example\.test/)
  assert.doesNotMatch(signedIn, /href="\/(sign-in|sign-up|dashboard)"/)

  auth().reset()
  const guest = renderHeader()
  assert.match(guest, /href="\/sign-in"/)
  assert.match(guest, /href="\/sign-up"/)
  assert.doesNotMatch(
    guest,
    /aria-haspopup="menu"|Nguyễn Minh An|an@example\.test/
  )
})

test('Sidebar links match registered pages for each role', async () => {
  const { routeTree } = await vite.ssrLoadModule('/src/routeTree.gen.ts')
  const { ROLE_NAV_ITEMS } = await vite.ssrLoadModule(
    '/src/components/layout/data/sidebar-data.ts'
  )
  const router = createRouter({ routeTree, history: createMemoryHistory() })
  assert.deepEqual(ROLE_NAV_ITEMS.intern.map(item => item.to).sort(), [
    '/dashboard',
    '/intern/attendance',
    '/intern/benefits',
    '/intern/contracts',
    '/intern/reports',
    '/intern/schedule',
    '/intern/tasks',
  ])
  for (const [role, items] of Object.entries(ROLE_NAV_ITEMS)) {
    for (const { to } of items) {
      if (!to) continue
      const match = router.matchRoutes(to).at(-1)
      assert.equal(match.pathname.replace(/\/$/, ''), to, `${role}: ${to}`)
      assert.ok(router.routesById[match.routeId].options.component, to)
    }
  }
})

function reject(config, status) {
  const data = status === 410 ? { code: 'ACCESS_TOKEN_EXPIRED' } : {}
  throw new AxiosError('Request failed', undefined, config, null, {
    status,
    data,
  })
}

test('Registration requires every field and checks confirmation before step two', async () => {
  const { signUpSchema } = await vite.ssrLoadModule(
    '/src/features/auth/sign-up/data/schema.ts'
  )
  const form = {
    email: 'intern@example.test',
    password: '  Test password 1!  ',
    confirmPassword: '  Test password 1!  ',
    hoTen: 'Nguyễn Văn An',
    soDienThoai: '0901234567',
    ngaySinh: '2004-02-29',
    gioiTinh: 'NU',
    soCanCuoc: '012345678901',
  }
  assert.deepEqual(signUpSchema.parse(form), form)
  for (const field of Object.keys(form)) {
    for (const value of [undefined, '']) {
      const result = signUpSchema.safeParse({ ...form, [field]: value })
      assert.ok(
        result.error?.issues.some(i => i.path[0] === field),
        field
      )
    }
  }
  const mismatch = signUpSchema.safeParse({
    email: form.email,
    password: form.password,
    confirmPassword: 'different',
  })
  assert.ok(mismatch.error?.issues.some(i => i.path[0] === 'confirmPassword'))
})

test('Registration, admin creation, reset and the password checklist follow the shared rules', async () => {
  const { signUpSchema } = await vite.ssrLoadModule('/src/features/auth/sign-up/data/schema.ts')
  const { resetPasswordSchema } = await vite.ssrLoadModule('/src/features/auth/reset-password/data/schema.ts')
  const { createAccountSchema } = await vite.ssrLoadModule('/src/features/admin-accounts/api.ts')
  const { PASSWORD_REQUIREMENTS } = await vite.ssrLoadModule('/src/features/auth/password-requirements.ts')
  const email = 'test@example.test'
  const fullName = 'Nguyễn Văn An'
  for (const [password, valid] of [
    ['a'.repeat(14), false],
    ['a'.repeat(15), true],
    [' '.repeat(15), false],
    ['á'.repeat(36), true],
    ['á'.repeat(37), false],
    ['  test password  ', true],
  ]) {
    const registration = signUpSchema.safeParse({
      email, password, confirmPassword: password, hoTen: fullName,
      soDienThoai: '0901234567', ngaySinh: '2004-02-29', gioiTinh: 'NU', soCanCuoc: '012345678901',
    })
    assert.equal(registration.success, valid)
    const reset = resetPasswordSchema.safeParse({ newPassword: password, confirmPassword: password })
    assert.equal(reset.success, valid)
    const created = createAccountSchema.safeParse({ email, password, fullName, role: 'HR' })
    assert.equal(created.success, valid)
    assert.equal(PASSWORD_REQUIREMENTS.every(rule => rule.test(password)), valid)
    if (valid) assert.equal(created.data.password, password)
  }
})

test('Admin account form only accepts supported roles and validates optional personal information', async () => {
  const { createAccountSchema } = await vite.ssrLoadModule('/src/features/admin-accounts/api.ts')
  const input = { email: 'hr@example.test', fullName: 'Test User', password: 'test password long' }
  for (const role of ['HR', 'MENTOR', 'THUC_TAP_SINH']) {
    assert.deepEqual(createAccountSchema.parse({ ...input, role }), { ...input, role })
  }
  for (const invalid of [
    { role: 'QUAN_TRI' }, { role: undefined }, { gender: 'other' },
    { dateOfBirth: '2001-02-29' }, { identityNumber: '123' }, { phoneNumber: '123' },
  ]) {
    assert.equal(createAccountSchema.safeParse({ ...input, role: 'HR', ...invalid }).success, false)
  }
})

test('The locked account filter uses the server status and preserves pagination', async () => {
  const { listAccounts, MANAGED_STATUS_LABELS } = await vite.ssrLoadModule('/src/features/admin-accounts/api.ts')
  const [locked] = Object.keys(MANAGED_STATUS_LABELS).filter(key => MANAGED_STATUS_LABELS[key] === 'Đã khóa')
  assert.equal(locked, 'KHOA')
  respond = async config => {
    const url = new URL(config.url, 'https://example.test')
    assert.equal(url.pathname, '/accounts')
    assert.deepEqual(url.searchParams.getAll('statuses'), ['KHOA'])
    assert.equal(url.searchParams.get('page'), '2')
    assert.equal(url.searchParams.get('pageSize'), '10')
    return { data: { items: [], total: 0, page: 2, pageSize: 10 } }
  }
  await listAccounts({ statuses: [locked], page: 2, pageSize: 10 })
})

test('HR program options include departments beyond the first 100', async () => {
  const { listDepartmentOptions } = await vite.ssrLoadModule('/src/features/departments/api.ts')
  const items = Array.from({ length: 101 }, (_, i) => ({ id: i + 1 }))
  const pages = []
  respond = async config => {
    assert.equal(config.url, '/departments')
    const { page, pageSize } = config.params
    pages.push(page)
    return { data: { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize } }
  }
  assert.deepEqual(await listDepartmentOptions(), items)
  assert.deepEqual(pages, [1, 2])
})

test('Registration and password reset reject whitespace-only passwords', async () => {
  const { signUpSchema } = await vite.ssrLoadModule(
    '/src/features/auth/sign-up/data/schema.ts'
  )
  const { resetPasswordSchema } = await vite.ssrLoadModule(
    '/src/features/auth/reset-password/data/schema.ts'
  )
  for (const password of [' '.repeat(15), ' \t\n\u00a0  '.repeat(3)]) {
    const result = signUpSchema.safeParse({
      email: 'intern@example.test',
      password,
      confirmPassword: password,
    })
    assert.ok(result.error?.issues.some(i => i.path[0] === 'password'))
    const reset = resetPasswordSchema.safeParse({
      newPassword: password,
      confirmPassword: password,
    })
    assert.ok(reset.error?.issues.some(i => i.path[0] === 'newPassword'))
  }
})

test('Profile accepts legacy passwords, requires a different confirmed password and renders the change form', async () => {
  const { changePasswordSchema } = await vite.ssrLoadModule(
    '/src/features/profile/change-password-schema.ts'
  )
  const newPassword = 'new-password-example'
  const values = { currentPassword: 'old123', newPassword, confirmPassword: newPassword }
  assert.deepEqual(changePasswordSchema.parse(values), values)
  for (const [changes, field] of [
    [{ currentPassword: '' }, 'currentPassword'],
    [{ newPassword: 'too short' }, 'newPassword'],
    [{ currentPassword: newPassword }, 'newPassword'],
    [{ confirmPassword: 'other-password' }, 'confirmPassword'],
  ]) {
    const result = changePasswordSchema.safeParse({ ...values, ...changes })
    assert.ok(result.error?.issues.some(issue => issue.path[0] === field))
  }

  const { ChangePasswordSection } = await vite.ssrLoadModule(
    '/src/features/profile/components/change-password-section.tsx'
  )
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client: new QueryClient() }, createElement(ChangePasswordSection))
  )
  assert.equal(html.match(/type="password"/g)?.length, 3)
  assert.match(html, /autoComplete="current-password"/i)
  assert.equal(html.match(/autoComplete="new-password"/gi)?.length, 2)
  assert.doesNotMatch(html, /Đăng xuất và đặt lại mật khẩu|forgot-password/)
})

test('Profile sends the two passwords with the access token and keeps the session on a wrong password', async () => {
  auth().setAccessToken(renewed)
  const body = { currentPassword: 'old123', newPassword: 'new-password-example' }
  respond = config => {
    assert.equal(config.url, '/auth/change-password')
    assert.equal(config.withCredentials, true)
    assert.equal(config.method, 'post')
    assert.equal(config.headers.Authorization, 'Bearer ' + renewed)
    assert.deepEqual(JSON.parse(config.data), body)
    return reject(config, 400)
  }
  await assert.rejects(api.changePasswordApi(body), { status: 400 })
  assert.equal(auth().accessToken, renewed)
})

test('A late password response cannot restore a signed-out tab or overwrite a newer login', async t => {
  globalThis.document = { cookie: '' }
  t.after(() => { delete globalThis.document })
  const next = token('next-session', 2000000000)
  for (const replacement of ['', next]) {
    auth().setAccessToken(renewed, true)
    let cookie
    respond = async () => {
      auth().reset()
      if (replacement) auth().setAccessToken(replacement, false)
      cookie = document.cookie
      return { data: { message: 'OK', rememberMe: true } }
    }
    await api.changePasswordApi({ currentPassword: 'old123', newPassword: 'new-password-example' })
    assert.equal(auth().accessToken, replacement)
    assert.equal(document.cookie, cookie)
  }
})

test('Offline profile changes fail immediately and never replay after leaving the form', async t => {
  const { changePasswordMutation } = await vite.ssrLoadModule('/src/features/profile/api.ts')
  const client = new QueryClient()
  client.mount()
  const observer = new MutationObserver(client, changePasswordMutation)
  const unsubscribe = observer.subscribe(() => {})
  t.after(() => {
    unsubscribe()
    client.clear()
    client.unmount()
    onlineManager.setOnline(true)
  })
  let sent = 0
  respond = async () => {
    sent++
    return { data: { message: 'OK' } }
  }
  const input = { currentPassword: 'old123', newPassword: 'new-password-example' }
  onlineManager.setOnline(false)
  const attempt = observer.mutate(input).catch(error => error.code)
  await new Promise(resolve => setImmediate(resolve))
  const paused = observer.getCurrentResult().isPaused
  unsubscribe()
  onlineManager.setOnline(true)
  await client.resumePausedMutations()
  assert.equal(await attempt, AxiosError.ERR_NETWORK)
  assert.equal(paused, false)
  assert.equal(sent, 0)
  assert.equal(client.isMutating(), 0)
  await observer.mutate(input)
  assert.equal(sent, 1)
})

test('New passwords use the same character and byte limits, including Unicode', async () => {
  const { authFields, todayInVietnam } = await vite.ssrLoadModule(
    '/src/features/auth/validation.ts'
  )
  assert.equal(authFields.loginPassword.safeParse('old123').success, true)
  assert.equal(authFields.newPassword.safeParse('a'.repeat(14)).success, false)
  assert.equal(authFields.newPassword.safeParse('a'.repeat(15)).success, true)
  assert.equal(authFields.newPassword.safeParse('á'.repeat(36)).success, true)
  assert.equal(authFields.newPassword.safeParse('á'.repeat(37)).success, false)
  assert.equal(authFields.dateOfBirth.safeParse(todayInVietnam()).success, true)
  assert.equal(authFields.dateOfBirth.safeParse('2099-12-31').success, false)
  assert.equal(authFields.email.parse(' tên@example.test '), 'tên@example.test')
  assert.equal(
    authFields.email.safeParse('a'.repeat(65) + '@example.test').success,
    false
  )
})

test('The browser stores only a session hint and respects remember me', t => {
  globalThis.document = { cookie: '' }
  t.after(() => {
    delete globalThis.document
  })
  for (const remember of [true, false]) {
    auth().setAccessToken(renewed, remember)
    assert.match(document.cookie, /^ims_session=/)
    assert.match(document.cookie, /SameSite=Lax/)
    assert.equal(document.cookie.includes('max-age='), remember)
    assert.equal(document.cookie.includes(renewed), false)
    assert.deepEqual(
      JSON.parse(
        decodeURIComponent(document.cookie.split(';')[0].split('=')[1])
      ),
      {
        sessionId: 'first',
        rememberMe: remember,
      }
    )
  }
})

test('Rejecting a saved session does not discard a password reset link', async t => {
  const redirects = []
  globalThis.window = {
    location: {
      pathname: '/reset-password',
      hash: '#token=example',
      replace: url => redirects.push(url),
    },
  }
  t.after(() => {
    delete globalThis.window
  })
  respond = async config => reject(config, 401)
  for (const token of [renewed, expired]) {
    auth().setAccessToken(token)
    assert.equal(await api.restoreSession(), true)
    assert.equal(auth().accessToken, '')
    assert.deepEqual(redirects, [])
  }
})

test('Registration posts to the public endpoint without changing the session', async () => {
  const payload = {
    email: 'intern@example.test',
    password: 'test-password-for-registration',
    fullName: 'Nguyễn Văn An',
    phoneNumber: '0901234567',
    dateOfBirth: '2004-02-29',
    gender: 'NU',
    identityNumber: '012345678901',
  }
  const result = { otpRequired: true, purpose: 'register', requestId: 'request' }
  respond = async config => {
    assert.equal(config.url, '/auth/register')
    assert.equal(config.method, 'post')
    assert.equal(config.headers.Authorization, undefined)
    assert.deepEqual(JSON.parse(config.data), payload)
    return { data: result }
  }
  assert.deepEqual(await api.registerApi(payload), result)
  assert.equal(auth().accessToken, expired)
})

test('OTP page redirects old login requests and only renders registration and recovery', async () => {
  const { routeTree } = await vite.ssrLoadModule('/src/routeTree.gen.ts')
  const { otpPage } = await vite.ssrLoadModule('/src/features/auth/utils.ts')
  const { VerifyOtp } = await vite.ssrLoadModule('/src/features/auth/verify-otp/index.tsx')
  const { Route } = await vite.ssrLoadModule('/src/routes/(auth)/verify-otp.tsx')
  const router = createRouter({ routeTree, history: createMemoryHistory() })
  const client = new QueryClient()
  auth().reset()
  assert.throws(
    () => Route.options.beforeLoad({ search: {}, location: { state: {} } }),
    error => error.options?.to === '/sign-in'
  )
  const search = { redirect: '/dashboard' }
  assert.throws(
    () => Route.options.beforeLoad({ search, location: { state: { otp: { purpose: 'login' } } } }),
    error => error.options?.to === '/sign-in' && error.options.search.redirect === search.redirect
  )
  for (const purpose of ['register', 'forgot-password']) {
    const challenge = { requestId: 'test-request', purpose, resendAfter: 60, expiresIn: 300 }
    const page = otpPage(challenge, 'tên@example.test', '/dashboard')
    const location = router.buildLocation(page)
    assert.equal(location.href, '/verify-otp?redirect=%2Fdashboard')
    const { otp } = Route.options.beforeLoad({ search: page.search, location })
    assert.equal(otp.requestId, challenge.requestId)
    assert.equal(otp.purpose, purpose)
    assert.ok(!('rememberMe' in otp))
    const html = renderToStaticMarkup(createElement(
      RouterContextProvider, { router },
      createElement(QueryClientProvider, { client }, createElement(VerifyOtp, otp))
    ))
    assert.match(html, /tên@example.test/)
    assert.match(html, /one-time-code/)
    assert.match(html, /Gửi lại mã sau/)
  }
})

test('Resend and retry deadlines survive reload without losing the registration redirect', async t => {
  const { routeTree } = await vite.ssrLoadModule('/src/routeTree.gen.ts')
  const { otpPage } = await vite.ssrLoadModule('/src/features/auth/utils.ts')
  const { VerifyOtp } = await vite.ssrLoadModule('/src/features/auth/verify-otp/index.tsx')
  const { Route } = await vite.ssrLoadModule('/src/routes/(auth)/verify-otp.tsx')
  const router = createRouter({ routeTree, history: createMemoryHistory() })
  const client = new QueryClient()
  auth().reset()
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const challenge = { requestId: 'request', purpose: 'register', expiresIn: 300 }
  for (const resendAfter of [60, 23]) {
    const page = otpPage({ ...challenge, resendAfter }, 'intern@example.test', '/dashboard')
    assert.equal(page.replace, true)
    const location = router.buildLocation(page)
    now += 4100
    const { otp } = Route.options.beforeLoad({ search: page.search, location })
    assert.equal(otp.purpose, 'register')
    assert.equal(otp.requestId, challenge.requestId)
    assert.equal(location.search.redirect, '/dashboard')
    const html = renderToStaticMarkup(createElement(
      RouterContextProvider, { router },
      createElement(QueryClientProvider, { client }, createElement(VerifyOtp, otp))
    ))
    assert.ok(html.includes(`Gửi lại mã sau ${resendAfter - 4}s`))
    assert.ok(!html.includes('Gửi lại mã OTP'))
    now += 60_000
  }
})

test('Reloading a verified recovery has no OTP to restore and explains how to restart', async () => {
  const { routeTree } = await vite.ssrLoadModule('/src/routeTree.gen.ts')
  const { Route } = await vite.ssrLoadModule('/src/routes/(auth)/verify-otp.tsx')
  const { ForgotPassword } = await vite.ssrLoadModule('/src/features/auth/forgot-password/index.tsx')
  auth().reset()
  const history = createMemoryHistory()
  const state = { resetVerified: true }
  history.replace('/verify-otp', state)
  const { otp } = Route.options.beforeLoad({ search: {}, location: history.location })
  assert.equal(otp, undefined)
  history.replace('/forgot-password', state)
  const router = createRouter({ routeTree, history })
  const html = renderToStaticMarkup(createElement(
    RouterContextProvider, { router },
    createElement(QueryClientProvider, { client: new QueryClient() }, createElement(ForgotPassword))
  ))
  assert.match(html, /Mã OTP trước đã được sử dụng/)
  assert.match(html, /Gửi mã OTP/)
  assert.doesNotMatch(html, /one-time-code/)
})

test('Password recovery posts only the expected fields without a Bearer token', async () => {
  const requests = []
  respond = async config => {
    assert.equal(config.method, 'post')
    assert.equal(config.headers.Authorization, undefined)
    requests.push([config.url, JSON.parse(config.data)])
    return { data: { message: 'OK' } }
  }
  const email = 'intern@example.test'
  const token = 'a'.repeat(64)
  const newPassword = 'new-password-example'
  const request = { email, purpose: 'forgot-password', requestId: 'test-request' }
  await api.forgotPasswordApi({ email })
  await api.sendOtpApi(request)
  await api.verifyOtpApi({ ...request, code: '001234' })
  await api.resetPasswordApi({ token, newPassword })
  assert.deepEqual(requests, [
    ['/auth/forgot-password', { email }],
    ['/auth/otp/send', request],
    ['/auth/otp/verify', { ...request, code: '001234' }],
    ['/auth/reset-password', { token, newPassword }],
  ])
})

test('Profile avatar accepts matching image types and inclusive file and pixel limits', async () => {
  const { avatarFileSchema, validAvatarDimensions } = await vite.ssrLoadModule(
    '/src/features/profile/avatar-validation.ts'
  )
  const limit = 2 * 1024 * 1024
  const valid = (name, type, size = 1) =>
    avatarFileSchema.safeParse(new File([new Uint8Array(size)], name, { type })).success
  assert.ok(valid('photo.JPG', 'image/jpeg', limit))
  assert.ok(valid('photo.jpeg', 'image/jpeg'))
  assert.ok(valid('photo.png', 'image/png'))
  assert.ok(valid('photo.webp', 'image/webp'))
  assert.ok(!valid('photo.jpg', 'image/png'))
  assert.ok(!valid('photo.gif', 'image/gif'))
  assert.ok(!valid('photo.png', 'image/png', 0))
  assert.ok(!valid('photo.png', 'image/png', limit + 1))
  assert.ok(validAvatarDimensions(128, 2048))
  assert.ok(validAvatarDimensions(2048, 128))
  for (const edge of [127, 2049]) {
    assert.ok(!validAvatarDimensions(256, edge))
    assert.ok(!validAvatarDimensions(edge, 256))
  }
})

test('Avatar upload sends only the avatar file with the session token', async () => {
  const { uploadMyAvatar } = await vite.ssrLoadModule('/src/features/profile/api.ts')
  const file = new File(['test'], 'me.png', { type: 'image/png' })
  auth().setAccessToken(renewed)
  respond = async config => {
    assert.equal(config.url, '/profile/me/avatar')
    assert.equal(config.method, 'post')
    assert.equal(config.headers.Authorization, `Bearer ${renewed}`)
    assert.ok(config.data instanceof FormData)
    assert.deepEqual([...config.data.keys()], ['avatar'])
    assert.equal(config.data.get('avatar').name, file.name)
    return { data: { hasAvatar: true } }
  }
  assert.deepEqual(await uploadMyAvatar(file), { hasAvatar: true })
})

test('Binary avatar requests can renew an expired session on a JSON response', async () => {
  const { getMyAvatar } = await vite.ssrLoadModule('/src/features/profile/api.ts')
  const bytes = new Uint8Array([1, 2, 3])
  respond = async config => {
    if (config.url === '/auth/refresh-token')
      return { data: { accessToken: renewed, user } }
    assert.equal(config.url, '/profile/me/avatar')
    assert.equal(config.method, 'get')
    assert.equal(config.responseType, 'arraybuffer')
    if (config.headers.Authorization === `Bearer ${expired}`) {
      throw new AxiosError('Expired', undefined, config, null, {
        status: 410,
        headers: { 'content-type': 'application/json; charset=utf-8' },
        data: new TextEncoder().encode('{"code":"ACCESS_TOKEN_EXPIRED"}').buffer,
      })
    }
    assert.equal(config.headers.Authorization, `Bearer ${renewed}`)
    return { data: bytes.buffer, headers: { 'content-type': 'image/webp' } }
  }
  const avatar = await getMyAvatar()
  assert.equal(avatar.type, 'image/webp')
  assert.deepEqual(new Uint8Array(await avatar.arrayBuffer()), bytes)
})

test('Concurrent 410 responses share one refresh and retry with the new token', async () => {
  let refreshes = 0
  respond = async config => {
    if (config.url === '/auth/refresh-token') {
      assert.equal(config.method, 'post')
      assert.equal(config.headers.Authorization, undefined)
      assert.equal(config.data, undefined)
      assert.equal(config.withCredentials, true)
      refreshes++
      return { data: { accessToken: renewed, user } }
    }
    if (config.headers.Authorization === `Bearer ${expired}`)
      reject(config, 410)
    assert.equal(config.headers.Authorization, `Bearer ${renewed}`)
    return { data: user }
  }
  await Promise.all([
    api.apiClient.get('/auth/me'),
    api.apiClient.get('/departments'),
  ])
  assert.equal(refreshes, 1)
  assert.equal(auth().rememberMe, false)
  assert.deepEqual(auth().user, user)
})

test(
  'Refresh waits for another tab to finish rotating the cookie',
  {
    skip: !navigator.locks,
  },
  async () => {
    let sent = false
    let restoring
    respond = async () => {
      sent = true
      return { data: { accessToken: renewed, user } }
    }
    await navigator.locks.request('auth-refresh', async () => {
      restoring = api.restoreSession()
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(sent, false)
    })
    await restoring
    assert.equal(sent, true)
    assert.equal(auth().accessToken, renewed)
  }
)

test('A second 410 stops after one retry and an ordinary 403 never triggers refresh', async () => {
  let refreshes = 0
  respond = async config => {
    if (config.url === '/auth/refresh-token') {
      refreshes++
      return { data: { accessToken: renewed, user } }
    }
    reject(config, config.url === '/auth/me' ? 410 : 403)
  }
  await assert.rejects(
    api.apiClient.get('/auth/me'),
    e => e.response.status === 410
  )
  await assert.rejects(
    api.apiClient.get('/departments'),
    e => e.response.status === 403
  )
  assert.equal(refreshes, 1)
  assert.equal(auth().accessToken, renewed)
})

test('A 410 without ACCESS_TOKEN_EXPIRED does not trigger refresh', async () => {
  const calls = []
  respond = async config => {
    calls.push(config.url)
    throw new AxiosError('Gone', undefined, config, null, {
      status: 410,
      data: { message: 'Gone' },
    })
  }
  await assert.rejects(api.apiClient.get('/departments'), { status: 410 })
  assert.deepEqual(calls, ['/departments'])
  assert.equal(auth().accessToken, expired)
})

test('Logout during startup refresh prevents a late response from restoring the session', async () => {
  let finish
  const pending = new Promise(resolve => {
    finish = resolve
  })
  respond = async config => {
    if (config.url === '/auth/refresh-token') return pending
    assert.equal(config.url, '/auth/logout')
    assert.equal(config.method, 'post')
    assert.equal(config.withCredentials, true)
    return { data: {} }
  }
  const restoring = api.restoreSession()
  await api.logoutApi()
  finish({ data: { accessToken: renewed, user } })
  await restoring
  assert.equal(auth().user, null)
  assert.equal(auth().accessToken, '')
})

test('A stale tab never sends logout or removes another session on 401 or refresh mismatch', async t => {
  const other = token('second', 2000000000)
  const redirects = []
  globalThis.document = { cookie: '' }
  globalThis.window = { location: { replace: path => redirects.push(path) } }
  t.after(() => {
    delete globalThis.document
    delete globalThis.window
  })
  auth().setAccessToken(other)
  const cookie = document.cookie
  for (const status of [401, 410]) {
    auth().setAccessToken(expired)
    document.cookie = cookie
    const calls = []
    respond = async config => {
      calls.push(config.url)
      if (config.url === '/auth/refresh-token')
        return { data: { accessToken: other, user } }
      reject(config, status)
    }
    await assert.rejects(api.apiClient.get('/departments'))
    assert.deepEqual(
      calls,
      status === 401
        ? ['/departments']
        : ['/departments', '/auth/refresh-token']
    )
    assert.equal(auth().accessToken, '')
    assert.equal(document.cookie, cookie)
  }
  assert.deepEqual(redirects, ['/sign-in', '/sign-in'])
})

test('Startup restores the current email and role from /auth/me with the saved token', async () => {
  auth().setAccessToken(renewed, false)
  const current = { ...user, email: 'mentor@example.test', role: ['MENTOR'] }
  respond = async config => {
    assert.equal(config.method, 'get')
    assert.equal(config.url, '/auth/me')
    assert.equal(config.headers.Authorization, `Bearer ${renewed}`)
    return { data: current }
  }
  assert.equal(await api.restoreSession(), true)
  assert.deepEqual(auth().user, current)
  assert.equal(auth().accessToken, renewed)
  assert.equal(auth().rememberMe, false)
})

test('Startup discards a rejected session and keeps it on a temporary /auth/me failure', async t => {
  globalThis.window = { location: { replace: () => {} } }
  t.after(() => {
    delete globalThis.window
  })
  for (const status of [401, 403, 503]) {
    auth().setAccessToken(renewed)
    respond = async config => {
      assert.equal(config.url, '/auth/me')
      reject(config, status)
    }
    assert.equal(await api.restoreSession(), status !== 503)
    assert.equal(auth().accessToken, status === 503 ? renewed : '')
    assert.equal(auth().user, null)
  }
})

test('A late /auth/me response cannot restore a signed-out user', async () => {
  auth().setAccessToken(renewed)
  respond = async () => {
    auth().reset()
    return { data: user }
  }
  assert.equal(await api.restoreSession(), true)
  assert.equal(auth().user, null)
  assert.equal(auth().accessToken, '')
})

test('Startup keeps the saved session on network and server failures and can retry', async () => {
  auth().setAccessToken(expired, true)
  for (const status of [undefined, 503]) {
    respond = async config => {
      if (status) reject(config, status)
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config)
    }
    assert.equal(await api.restoreSession(), false)
    assert.equal(auth().accessToken, expired)
    assert.equal(auth().rememberMe, true)
    assert.equal(auth().user, null)
  }
  respond = async () => ({ data: { accessToken: renewed, user } })
  assert.equal(await api.restoreSession(), true)
  assert.equal(auth().accessToken, renewed)
  assert.deepEqual(auth().user, user)
})

test('Startup clears the session when refresh is denied', async () => {
  for (const status of [401, 403]) {
    auth().setAccessToken(expired)
    respond = async config => reject(config, status)
    assert.equal(await api.restoreSession(), true)
    assert.equal(auth().accessToken, '')
    assert.equal(auth().user, null)
  }
})

test('Logout can use the shared cookie without an access token', async () => {
  auth().reset()
  respond = async config => {
    assert.equal(config.url, '/auth/logout')
    assert.equal(config.method, 'post')
    assert.equal(config.withCredentials, true)
    assert.equal(config.headers.Authorization, undefined)
    assert.equal(config.data, undefined)
    return { data: {} }
  }
  await api.logoutApi()
})

test('Offline logout clears local credentials before the server responds', async t => {
  globalThis.document = { cookie: '' }
  t.after(() => {
    delete globalThis.document
  })
  auth().setAccessToken(renewed)
  auth().setUser(user)
  respond = async config => {
    assert.equal(config.headers.Authorization, `Bearer ${renewed}`)
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config)
  }
  const logout = api.logoutApi()
  assert.equal(auth().user, null)
  assert.equal(auth().accessToken, '')
  assert.match(document.cookie, /max-age=0/)
  await assert.rejects(logout, { code: AxiosError.ERR_NETWORK })
})
