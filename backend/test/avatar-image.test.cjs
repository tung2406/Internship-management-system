const assert = require('node:assert/strict')
const { test } = require('node:test')
const sharp = require('sharp')
const { processAvatar, MAX_AVATAR_BYTES } = require('../dist/features/accounts/avatar/avatar-image.js')

async function file(width = 1200, height = 1600, format = 'png') {
  return {
    buffer: await sharp({ create: { width, height, channels: 4, background: '#aabbcc' } }).toFormat(format).toBuffer(),
    originalname: format === 'jpeg' ? 'photo.jpg' : 'photo.' + format,
    mimetype: 'image/' + format,
  }
}

test('avatar accepts JPEG/PNG/WebP, preserves ratio, never enlarges and removes metadata', async () => {
  for (const format of ['jpeg', 'png', 'webp']) {
    const result = await sharp(await processAvatar(await file(1200, 1600, format))).metadata()
    assert.equal(result.format, 'webp')
    assert.equal(result.width, 384)
    assert.equal(result.height, 512)
    assert.equal(result.exif, undefined)
  }
  const small = await sharp(await processAvatar(await file(128, 240))).metadata()
  assert.equal(small.width, 128)
  assert.equal(small.height, 240)
})

test('avatar enforces each dimension including boundaries and fully decodes input', async () => {
  for (const [width, height] of [[127, 128], [128, 127], [2049, 128], [128, 2049]]) {
    await assert.rejects(processAvatar(await file(width, height)), e => e.getStatus() === 400)
  }
  await processAvatar(await file(2048, 2048))
  const valid = await file()
  await assert.rejects(processAvatar({ ...valid, buffer: valid.buffer.subarray(0, 40) }), e => e.getStatus() === 400)
})

test('avatar rejects missing files, oversized files, disguised extensions and SVG', async () => {
  await assert.rejects(processAvatar(undefined), e => e.getStatus() === 400)
  const valid = await file()
  await assert.rejects(processAvatar({ ...valid, buffer: Buffer.alloc(MAX_AVATAR_BYTES + 1) }), e => e.getStatus() === 413)
  for (const changes of [{ originalname: 'photo.jpg' }, { mimetype: 'image/jpeg' }, { buffer: Buffer.from('<svg/>') }]) {
    await assert.rejects(processAvatar({ ...valid, ...changes }), e => e.getStatus() === 415)
  }
})

test('avatar rejects PNG with animation control chunk', async () => {
  const valid = await file()
  const chunk = Buffer.alloc(20)
  chunk.writeUInt32BE(8)
  chunk.write('acTL', 4)
  const buffer = Buffer.concat([valid.buffer.subarray(0, 33), chunk, valid.buffer.subarray(33)])
  await assert.rejects(processAvatar({ ...valid, buffer }), e => e.getStatus() === 400)
})
