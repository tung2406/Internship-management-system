const assert = require('node:assert/strict')
const { test } = require('node:test')
const sharp = require('sharp')
const { AvatarService } = require('../dist/features/accounts/avatar/avatar.service.js')
const { StorageService } = require('../dist/shared/storage/storage.service.js')
const { mkdtemp, readdir, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { randomUUID } = require('node:crypto')

async function file() {
  return { buffer: await sharp({ create: { width: 128, height: 128, channels: 3, background: 'red' } }).png().toBuffer(),
    originalname: 'a.png', mimetype: 'image/png' }
}

test('avatar replaces DB reference before deleting the previous file', async () => {
  const calls = []
  const service = new AvatarService({
    swapAvatarFileName: async (id, name) => { calls.push(['swap', id, name]); return 'old.webp' },
  }, {
    write: async (target, buffer) => {
      calls.push(['write', target.folder, (await sharp(buffer).metadata()).format])
      return 'new.webp'
    },
    remove: async (target, name) => calls.push(['remove', target.folder, name]),
  })
  assert.deepEqual(await service.replaceMine(12, await file()), { hasAvatar: true })
  assert.deepEqual(calls, [['write', 'avatars', 'webp'], ['swap', 12, 'new.webp'], ['remove', 'avatars', 'old.webp']])
})

test('failed DB update only removes the new file after verifying references', async () => {
  for (const referenced of [true, false]) {
    const removed = []
    const service = new AvatarService({
      swapAvatarFileName: async () => { throw Error('DB failure') },
      isAvatarReferenced: async () => referenced,
    }, { write: async () => 'new.webp', remove: async (_, name) => removed.push(name) })
    await assert.rejects(service.replaceMine(12, await file()), e => e.getStatus() === 500)
    assert.deepEqual(removed, referenced ? [] : ['new.webp'])
  }
})

test('read retries when an old file disappears during replacement and returns WebP', async () => {
  let count = 0
  const service = new AvatarService({
    findAvatarFileName: async () => ++count === 1 ? 'old.webp' : 'new.webp',
  }, { read: async (_, name) => {
    if (name === 'old.webp') throw Object.assign(Error(), { code: 'ENOENT' })
    return Buffer.from('webp')
  } })
  const result = await service.readForAccount(12)
  assert.equal(result.getHeaders().type, 'image/webp')
  assert.equal(count, 2)
})

test('avatar reads and replaces an existing WebP file in the legacy directory', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'avatar-existing-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const config = { STORAGE_ROOT_DIR: join(dir, 'other'), AVATAR_STORAGE_DIR: dir }
  const storage = new StorageService({ get: key => config[key] })
  let current = randomUUID() + '.webp'
  const previous = current
  const oldBuffer = await sharp((await file()).buffer).webp().toBuffer()
  await writeFile(join(dir, current), oldBuffer)
  const service = new AvatarService({
    findAvatarFileName: async () => current,
    swapAvatarFileName: async (_, name) => { current = name; return previous },
  }, storage)
  const oldAvatar = await service.readForAccount(12)
  assert.equal(oldAvatar.getHeaders().length, oldBuffer.length)
  await service.replaceMine(12, await file())
  assert.notEqual(current, previous)
  assert.match(current, /^[a-f0-9-]{36}\.webp$/)
  assert.deepEqual(await readdir(dir), [current])
  assert.equal((await service.readForAccount(12)).getHeaders().type, 'image/webp')
})

test('read returns 404 without avatar and hides storage errors', async () => {
  await assert.rejects(new AvatarService({ findAvatarFileName: async () => null }, {}).readForAccount(1), e => e.getStatus() === 404)
  await assert.rejects(new AvatarService({ findAvatarFileName: async () => 'a' }, {
    read: async () => { throw Error('private path') },
  }).readForAccount(1), e => e.getStatus() === 500 && !e.message.includes('private path'))
})
