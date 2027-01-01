const assert = require('node:assert/strict')
const { test } = require('node:test')
const { RequestMethod } = require('@nestjs/common')
const { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } = require('@nestjs/common/constants')
const { ProfileController } = require('../dist/features/profile/profile.controller.js')
const { AccountsController } = require('../dist/features/accounts/accounts.controller.js')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')

test('profile avatar always derives target from user and refuses body fields', async () => {
  const calls = []
  const avatars = {
    replaceMine: async (...args) => calls.push(args),
    readForAccount: async id => calls.push(id),
  }
  const controller = new ProfileController({}, avatars)
  const file = { originalname: 'photo.png' }
  for (const [index, role] of ['QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH'].entries()) {
    const id = index + 10
    const user = { accountNo: String(id), role: [role] }
    await controller.replaceAvatar(user, file, {})
    await controller.readAvatar(user)
    assert.deepEqual(calls.splice(0), [[id, file], id])
  }
  assert.throws(() => controller.replaceAvatar({ accountNo: '12' }, file, { id: 99 }), e => e.getStatus() === 400)
  assert.equal(calls.length, 0)
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, ProfileController), [JwtAuthGuard])
})

test('only GET and POST /profile/me/avatar are registered for avatar access', () => {
  const routes = []
  for (const controller of [ProfileController, AccountsController]) {
    const prefix = Reflect.getMetadata(PATH_METADATA, controller)
    for (const name of Object.getOwnPropertyNames(controller.prototype)) {
      const handler = controller.prototype[name]
      const path = Reflect.getMetadata(PATH_METADATA, handler)
      if (path?.includes('avatar')) {
        const method = Reflect.getMetadata(METHOD_METADATA, handler)
        routes.push(`${RequestMethod[method]} /${prefix}/${path}`)
      }
    }
  }
  assert.deepEqual(routes.sort(), ['GET /profile/me/avatar', 'POST /profile/me/avatar'])
})
