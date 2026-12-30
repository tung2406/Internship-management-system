import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getDashboardRole, readSessionUser } from '../src/lib/auth-session.ts'

function tokenWith(claims) {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
  return `header.${payload}.signature`
}

for (const [code, expected] of [
  ['THUC_TAP_SINH', 'intern'],
  ['MENTOR', 'mentor'],
  ['HR', 'hr'],
  ['QUAN_TRI', 'admin'],
]) {
  test(`${code} selects the same dashboard at login and on reload`, () => {
    const role = [code]
    const exp = Math.floor(Date.now() / 1000) + 3600
    assert.equal(getDashboardRole(role), expected)

    const user = readSessionUser(tokenWith({ sub: '7', role, exp }))
    assert.deepEqual(user, { accountNo: '7', role, exp })
    assert.equal(getDashboardRole(user.role), expected)
  })
}

test('missing, unknown or ambiguous roles never select a dashboard', () => {
  for (const roles of [undefined, [], ['UNKNOWN'], ['HR', 'QUAN_TRI']]) {
    assert.equal(getDashboardRole(roles), null)
  }
})

test('a malformed or expired session does not restore a user', () => {
  const now = Math.floor(Date.now() / 1000)
  assert.equal(readSessionUser('invalid'), null)
  assert.equal(readSessionUser('header.%%%.signature'), null)
  assert.equal(readSessionUser(tokenWith({ sub: '7', role: ['HR'] })), null)
  assert.equal(
    readSessionUser(tokenWith({ sub: '7', role: ['HR'], exp: now })),
    null
  )
})
