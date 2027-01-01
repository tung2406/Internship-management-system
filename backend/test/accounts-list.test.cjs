const assert = require('node:assert/strict')
const { test } = require('node:test')
const { RequestMethod } = require('@nestjs/common')
const { GUARDS_METADATA, HEADERS_METADATA, METHOD_METADATA } = require('@nestjs/common/constants')
const { Reflector } = require('@nestjs/core')
const { AccountsController } = require('../dist/features/accounts/accounts.controller.js')
const { AccountsService } = require('../dist/features/accounts/accounts.service.js')
const { ListAccountsDto } = require('../dist/features/accounts/dto/list-accounts.dto.js')
const { JwtAuthGuard, RolesGuard } = require('../dist/features/auth/index.js')
const { ApiValidationPipe } = require('../dist/shared/api-validation.pipe.js')

const pipe = new ApiValidationPipe()
const parse = input => pipe.transform(input, { type: 'query', metatype: ListAccountsDto })

test('account list defaults, trims search and normalizes single and repeated filters', async () => {
  const defaults = await parse({})
  assert.equal(defaults.page, 1)
  assert.equal(defaults.pageSize, 10)
  assert.equal(defaults.sortBy, 'createdAt')
  assert.equal(defaults.sortOrder, 'desc')
  const query = await parse({
    q: '  an@example.test ', roles: ['HR', ' MENTOR ', 'HR'], statuses: ' KHOA ',
    page: '2', pageSize: '100', sortBy: 'fullName', sortOrder: 'asc',
  })
  assert.equal(query.q, 'an@example.test')
  assert.deepEqual(query.roles, ['HR', 'MENTOR'])
  assert.deepEqual(query.statuses, ['KHOA'])
  assert.equal(query.page, 2)
  assert.equal(query.pageSize, 100)
  assert.equal(query.sortBy, 'fullName')
  assert.equal(query.sortOrder, 'asc')
  const allStates = await parse({ roles: 'THUC_TAP_SINH', statuses: ['HOAT_DONG', 'KHOA', 'KHOA'] })
  assert.deepEqual(allStates.roles, ['THUC_TAP_SINH'])
  assert.deepEqual(allStates.statuses, ['HOAT_DONG', 'KHOA'])
})

test('account list rejects invalid filters, sorting, search and pagination with 400', async () => {
  for (const input of [
    { roles: 'QUAN_TRI' }, { roles: ['HR', 'QUAN_TRI'] }, { roles: '' }, { roles: [] },
    { statuses: 'pending' }, { statuses: ['KHOA', ''] }, { statuses: [] },
    { sortBy: 'identityNumber' }, { sortBy: 'id' }, { sortOrder: 'unknown' },
    { q: 'x'.repeat(151) }, { q: ['a', 'b'] }, { identityNumber: '123' },
    { page: '0' }, { page: '1.5' }, { page: String(Number.MAX_SAFE_INTEGER) },
    { pageSize: '101' }, { pageSize: '-1' }, { pageSize: 'x' },
  ]) {
    await assert.rejects(parse(input), error => error.getStatus() === 400, JSON.stringify(input))
  }
})

test('account list delegates GET to the service with no-store and admin-only JWT guards', async context => {
  const query = await parse({ roles: 'HR' })
  const response = { items: [] }
  const list = context.mock.fn(async () => response)
  assert.equal(await new AccountsController({ list }).list(query), response)
  assert.deepEqual(list.mock.calls[0].arguments, [query])
  const handler = AccountsController.prototype.list
  assert.equal(Reflect.getMetadata(METHOD_METADATA, handler), RequestMethod.GET)
  assert.deepEqual(Reflect.getMetadata(HEADERS_METADATA, handler), [{ name: 'Cache-Control', value: 'no-store' }])
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, AccountsController), [JwtAuthGuard, RolesGuard])
  const request = { headers: {} }
  const execution = {
    getHandler: () => handler, getClass: () => AccountsController,
    switchToHttp: () => ({ getRequest: () => request }),
  }
  const jwt = new JwtAuthGuard({ validate: async () => ({ role: ['QUAN_TRI'] }) })
  await assert.rejects(jwt.canActivate(execution), error => error.getStatus() === 401)
  request.headers.authorization = 'Bearer token'
  await jwt.canActivate(execution)
  const guard = new RolesGuard(new Reflector())
  assert.equal(guard.canActivate(execution), true)
  for (const role of ['HR', 'MENTOR', 'THUC_TAP_SINH']) {
    request.user = { role: [role] }
    assert.throws(() => guard.canActivate(execution), error => error.getStatus() === 403)
  }
})

const row = {
  id: 1, fullName: 'An', email: 'an@example.test', identityNumber: '012345676789',
  role: 'HR', status: 'KHOA', createdAt: new Date('2026-12-30T08:00:00Z'),
}

function service(items, counts) {
  return new AccountsService(null, null, null, { findPage: async () => ({ items, counts }) })
}

test('account list returns only public fields and masks long, short and absent identity numbers', async () => {
  const rows = [row.identityNumber, '12345678', null].map((identityNumber, id) => ({
    ...row, id: id + 1, identityNumber, passwordHash: 'hidden', phoneNumber: 'hidden',
    avatarFileName: 'private.webp', hasAvatar: true, avt_url: 'private.webp',
  }))
  const result = await service(rows, [{ role: 'HR', status: 'KHOA', count: '3' }]).list(await parse({}))
  assert.deepEqual(result, {
    items: [
      { ...row, identityNumber: '0123****6789' },
      { ...row, id: 2, identityNumber: '********' },
      { ...row, id: 3, identityNumber: null },
    ],
    total: 3, page: 1, pageSize: 10,
    roleCounts: { HR: 3, MENTOR: 0, THUC_TAP_SINH: 0 },
    statusCounts: { HOAT_DONG: 0, KHOA: 3 },
  })
})

test('account counts ignore their own filter and remain stable across pages, including out-of-range pages', async () => {
  const counts = [
    { role: 'HR', status: 'KHOA', count: '5' },
    { role: 'MENTOR', status: 'KHOA', count: 7 },
    { role: 'THUC_TAP_SINH', status: 'KHOA', count: '20' },
    { role: 'MENTOR', status: 'HOAT_DONG', count: '18' },
    { role: 'THUC_TAP_SINH', status: 'HOAT_DONG', count: '8' },
  ]
  for (const [page, size] of [[1, 10], [2, 2], [3, 0]]) {
    const query = await parse({ roles: ['HR', 'MENTOR'], statuses: 'KHOA', page })
    const result = await service(Array(size).fill(row), counts).list(query)
    assert.equal(result.items.length, size)
    assert.equal(result.page, page)
    assert.equal(result.total, 12)
    assert.deepEqual(result.roleCounts, { HR: 5, MENTOR: 7, THUC_TAP_SINH: 20 })
    assert.deepEqual(result.statusCounts, { HOAT_DONG: 18, KHOA: 12 })
  }
})

test('empty account search keeps all filter options with zero counts', async () => {
  const result = await service([], []).list(await parse({ q: 'missing' }))
  assert.deepEqual(result, {
    items: [], page: 1, pageSize: 10, total: 0,
    roleCounts: { HR: 0, MENTOR: 0, THUC_TAP_SINH: 0 },
    statusCounts: { HOAT_DONG: 0, KHOA: 0 },
  })
})
