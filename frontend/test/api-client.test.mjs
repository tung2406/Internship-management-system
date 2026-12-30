import axios, { AxiosError } from 'axios'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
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
    server: { middlewareMode: true, hmr: false, watch: null },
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

function reject(config, status) {
  const data = status === 410 ? { code: 'ACCESS_TOKEN_EXPIRED' } : {}
  throw new AxiosError('Request failed', undefined, config, null, {
    status,
    data,
  })
}

test('Concurrent 410 responses share one refresh and retry with the new token', async () => {
  let refreshes = 0
  respond = async config => {
    if (config.url === '/auth/refresh_token') {
      assert.equal(config.method, 'put')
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

test('A second 410 stops after one retry and an ordinary 403 never triggers refresh', async () => {
  let refreshes = 0
  respond = async config => {
    if (config.url === '/auth/refresh_token') {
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

test('Logout during startup refresh prevents a late response from restoring the session', async () => {
  let finish
  const pending = new Promise(resolve => {
    finish = resolve
  })
  respond = async config => {
    if (config.url === '/auth/refresh_token') return pending
    assert.equal(config.url, '/auth/logout')
    assert.equal(config.method, 'delete')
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
