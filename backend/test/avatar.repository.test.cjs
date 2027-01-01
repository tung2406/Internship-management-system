const assert = require('node:assert/strict')
const { test } = require('node:test')
const { AccountsRepository } = require('../dist/features/accounts/accounts.repository.js')

test('swap avatar locks and updates only the filename in the same transaction', async () => {
  const calls = []
  const rows = {
    findOne: async query => {
      calls.push('read')
      assert.deepEqual(query.lock, { mode: 'pessimistic_write' })
      assert.deepEqual(query.where, { id: 12 })
      return { id: 12, avatarFileName: 'old.webp' }
    },
    update: async (id, patch) => { calls.push('update'); assert.equal(id, 12); assert.deepEqual(patch, { avatarFileName: 'new.webp' }) },
  }
  const repository = new AccountsRepository({ manager: { transaction: async run => {
    calls.push('begin')
    const result = await run({ getRepository: () => rows })
    calls.push('commit')
    return result
  } } })
  assert.equal(await repository.swapAvatarFileName(12, 'new.webp'), 'old.webp')
  assert.deepEqual(calls, ['begin', 'read', 'update', 'commit'])
})

test('swap rejects nonexistent account without writing', async () => {
  const repository = new AccountsRepository({ manager: { transaction: run => run({
    getRepository: () => ({ findOne: async () => null, update: () => assert.fail('unexpected write') }),
  }) } })
  await assert.rejects(repository.swapAvatarFileName(999, 'new.webp'), e => e.getStatus() === 404)
})

test('avatar confirmation reads under a lock before permitting cleanup', async () => {
  const repository = new AccountsRepository({ manager: { transaction: run => run({
    getRepository: () => ({ findOne: async query => {
      assert.deepEqual(query.where, { avatarFileName: 'new.webp' })
      assert.equal(query.lock.mode, 'pessimistic_write')
      return { id: 12 }
    } }),
  }) } })
  assert.equal(await repository.isAvatarReferenced('new.webp'), true)
})
