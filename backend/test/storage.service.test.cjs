const assert = require('node:assert/strict')
const { test } = require('node:test')
const { mkdtemp, readFile, readdir, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { StorageService } = require('../dist/shared/storage/storage.service.js')

const avatars = { folder: 'avatars', extension: 'webp' }
const documents = { folder: 'documents', extension: 'pdf' }

async function setup(t) {
  const root = await mkdtemp(join(tmpdir(), 'storage-unit-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const storage = new StorageService({ get: key => key === 'STORAGE_ROOT_DIR' ? root : undefined })
  return { root, storage }
}

test('storage separates files by folder, generates unique names and allows repeated removal', async t => {
  const { storage, root } = await setup(t)
  const first = await storage.write(avatars, Buffer.from('first'))
  const second = await storage.write(avatars, Buffer.from('second'))
  const document = await storage.write(documents, Buffer.from('document'))
  assert.notEqual(first, second)
  assert.match(first, /^[a-f0-9-]{36}\.webp$/)
  assert.match(document, /^[a-f0-9-]{36}\.pdf$/)
  assert.deepEqual(await readFile(join(root, 'avatars', first)), Buffer.from('first'))
  assert.deepEqual(await readFile(join(root, 'documents', document)), Buffer.from('document'))
  await assert.rejects(storage.read({ ...avatars, folder: 'other' }, first), { code: 'ENOENT' })
  await storage.remove(avatars, first)
  await storage.remove(avatars, first)
  await assert.rejects(storage.read(avatars, first), { code: 'ENOENT' })
  assert.deepEqual(await storage.read(avatars, second), Buffer.from('second'))
  assert.deepEqual(await storage.read(documents, document), Buffer.from('document'))
})

test('invalid folders, extensions and file names cannot access other paths', async t => {
  const { storage, root } = await setup(t)
  for (const folder of ['..', '../outside', 'a/b', 'a\\b', 'D:\\files', '/files']) {
    await assert.rejects(storage.write({ ...avatars, folder }, Buffer.from('x')), /Invalid storage target/)
  }
  for (const extension of ['../pdf', 'x.webp', '', 'x\\pdf']) {
    await assert.rejects(storage.write({ ...avatars, extension }, Buffer.from('x')), /Invalid storage target/)
  }
  assert.deepEqual(await readdir(root), [])
  const document = await storage.write(documents, Buffer.from('private'))
  for (const name of ['../documents/' + document, '..\\documents\\' + document, document, 'avatar.webp']) {
    assert.throws(() => storage.read(avatars, name), /Invalid stored file name/)
    await assert.rejects(storage.remove(avatars, name), /Invalid stored file name/)
  }
  assert.deepEqual(await storage.read(documents, document), Buffer.from('private'))
})
