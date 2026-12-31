const assert = require('node:assert/strict')
const { test } = require('node:test')
const { plainToInstance } = require('class-transformer')
const { validate } = require('class-validator')
const { Reflector } = require('@nestjs/core')
const { GUARDS_METADATA, METHOD_METADATA } = require('@nestjs/common/constants')
const { RequestMethod } = require('@nestjs/common')
const { InternshipProgramsController } = require('../dist/features/internship-programs/internship-programs.controller.js')
const { ListInternshipProgramsDto } = require('../dist/features/internship-programs/dto/list-internship-programs.dto.js')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')
const { RolesGuard } = require('../dist/features/auth/guards/roles.guard.js')
const { ApiValidationPipe } = require('../dist/shared/api-validation.pipe.js')

const defaults = () => new ListInternshipProgramsDto()

const options = { whitelist: true, forbidNonWhitelisted: true }
test('list DTO defaults, trims and normalizes repeated or single filters without duplicate values', async () => {
  const dto = plainToInstance(ListInternshipProgramsDto, {
    q: ' Web ', statuses: ['NHAP', 'TIEP_NHAN', 'NHAP'], departmentIds: ['2', '3', '2'], page: '2', pageSize: '100',
  })
  assert.deepEqual(await validate(dto, options), [])
  assert.equal(dto.q, 'Web')
  assert.deepEqual(dto.statuses, ['NHAP', 'TIEP_NHAN'])
  assert.deepEqual(dto.departmentIds, [2, 3])
  assert.equal(dto.page, 2)
  assert.equal(dto.pageSize, 100)
  for (const status of ['NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC', 'HUY']) {
    const single = plainToInstance(ListInternshipProgramsDto, { statuses: status, departmentIds: '2147483647' })
    assert.deepEqual(await validate(single, options), [])
    assert.deepEqual(single.statuses, [status])
    assert.deepEqual(single.departmentIds, [2147483647])
    assert.equal(single.page, 1)
    assert.equal(single.pageSize, 10)
  }
  assert.deepEqual(await validate(defaults(), options), [])
})

test('list DTO rejects unknown fields, invalid filters and unsafe pagination with 400', async () => {
  const pipe = new ApiValidationPipe()
  for (const input of [
    { q: 'x'.repeat(151) }, { q: ['a', 'b'] }, { unknown: 'x' },
    ...['', 'DANG_MO', 'NHAP,TIEP_NHAN', ['NHAP', 'wrong'], [], {}].map(statuses => ({ statuses })),
    ...['', 'abc', '0', '-1', '1.2', '2147483648', ['1', 'bad'], [], {}, true].map(departmentIds => ({ departmentIds })),
    ...['0', '-1', '1.5', 'Infinity', 'NaN', String(Number.MAX_SAFE_INTEGER)].map(page => ({ page })),
    ...['0', '-1', '1.5', '101', 'Infinity', 'bad'].map(pageSize => ({ pageSize })),
  ]) {
    await assert.rejects(pipe.transform(input, { type: 'query', metatype: ListInternshipProgramsDto }),
      error => error.getStatus() === 400, JSON.stringify(input))
  }
})

test('list controller delegates queries and enforces existing JWT and HR role guards', async context => {
  const response = { items: [], total: 0, page: 1, pageSize: 10 }
  const findAll = context.mock.fn(async () => response)
  const controller = new InternshipProgramsController({ findAll })
  const query = defaults()
  assert.equal(await controller.findAll(query), response)
  assert.deepEqual(findAll.mock.calls[0].arguments, [query])
  const handler = InternshipProgramsController.prototype.findAll
  assert.equal(Reflect.getMetadata(METHOD_METADATA, handler), RequestMethod.GET)
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, InternshipProgramsController), [JwtAuthGuard, RolesGuard])
  const request = { headers: {} }
  const execution = {
    getHandler: () => handler, getClass: () => InternshipProgramsController,
    switchToHttp: () => ({ getRequest: () => request }),
  }
  const strategy = { validate: context.mock.fn(async () => ({ role: ['HR'] })) }
  const authentication = new JwtAuthGuard(strategy)
  await assert.rejects(authentication.canActivate(execution), error => error.getStatus() === 401)
  request.headers.authorization = 'Bearer token'
  await authentication.canActivate(execution)
  const authorization = new RolesGuard(new Reflector())
  assert.equal(authorization.canActivate(execution), true)
  for (const role of ['QUAN_TRI', 'MENTOR', 'THUC_TAP_SINH']) {
    request.user = { role: [role] }
    assert.throws(() => authorization.canActivate(execution), error => error.getStatus() === 403)
  }
})
