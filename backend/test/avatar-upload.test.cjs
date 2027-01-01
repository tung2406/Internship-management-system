const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Readable } = require('node:stream')
const { of } = require('rxjs')
const { INTERCEPTORS_METADATA } = require('@nestjs/common/constants')
const { ProfileController } = require('../dist/features/profile/profile.controller.js')

// Exercise the real multipart interceptor using streams, without an HTTP server.
async function upload(parts) {
  const boundary = 'avatar-unit-boundary'
  const body = Buffer.from(parts.map(({ field, filename, data }) =>
    '--' + boundary + '\r\nContent-Disposition: form-data; name="' + field + '"' +
    (filename ? '; filename="' + filename + '"\r\nContent-Type: image/png' : '') +
    '\r\n\r\n' + data + '\r\n').join('') + '--' + boundary + '--\r\n')
  const request = Readable.from([body])
  request.headers = { 'content-type': 'multipart/form-data; boundary=' + boundary, 'content-length': String(body.length) }
  const Interceptor = Reflect.getMetadata(INTERCEPTORS_METADATA, ProfileController.prototype.replaceAvatar)[0]
  await new Interceptor().intercept({
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => ({}) }),
  }, { handle: () => of(true) })
  return request
}

test('multipart accepts exactly one avatar file and rejects foreign fields and extra files', async () => {
  const valid = { field: 'avatar', filename: 'a.png', data: 'file-content' }
  const request = await upload([valid])
  assert.equal(request.file.buffer.toString(), 'file-content')
  assert.equal(request.file.originalname, 'a.png')
  for (const parts of [
    [{ ...valid, field: 'other' }], [valid, valid],
    [valid, { field: 'accountId', data: '99' }],
  ]) {
    await assert.rejects(upload(parts), e => e.getStatus() === 400)
  }
})

test('multipart accepts size boundary and rejects one byte over the limit', async () => {
  const valid = { field: 'avatar', filename: 'a.png', data: 'a'.repeat(2 * 1024 * 1024) }
  assert.equal((await upload([valid])).file.size, 2 * 1024 * 1024)
  await assert.rejects(upload([{ ...valid, data: valid.data + 'a' }]), e => e.getStatus() === 413)
})
