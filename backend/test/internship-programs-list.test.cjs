const assert = require('node:assert/strict')
const { before, test } = require('node:test')
const { DataSource, SelectQueryBuilder } = require('typeorm')
const { plainToInstance } = require('class-transformer')
const { validate } = require('class-validator')
const { Reflector } = require('@nestjs/core')
const { GUARDS_METADATA, METHOD_METADATA } = require('@nestjs/common/constants')
const { RequestMethod } = require('@nestjs/common')
const { Department } = require('../dist/features/departments/entities/department.entity.js')
const { InternshipProgram } = require('../dist/features/internship-programs/entities/internship-program.entity.js')
const { InternshipProgramsService } = require('../dist/features/internship-programs/internship-programs.service.js')
const { InternshipProgramsController } = require('../dist/features/internship-programs/internship-programs.controller.js')
const { ListInternshipProgramsDto } = require('../dist/features/internship-programs/dto/list-internship-programs.dto.js')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')
const { RolesGuard } = require('../dist/features/auth/guards/roles.guard.js')
const { ApiValidationPipe } = require('../dist/shared/api-validation.pipe.js')

// Build MySQL query metadata only. No connection is initialized and no SQL is executed.
const source = new DataSource({ type: 'mysql', database: 'unit_test', entities: [InternshipProgram, Department] })
before(async () => { await source.buildMetadatas() })
const row = {
  id: '12', code: 'WEB01', name: 'Web', description: null,
  departmentId: '2', departmentName: 'IT', studentCapacity: '30',
  startDate: '2027-01-01', endDate: '2027-03-01', status: 'TIEP_NHAN',
}
const defaults = () => new ListInternshipProgramsDto()

function setup(context, rows = [row], counts = [], total = 1) {
  const calls = []
  context.mock.method(SelectQueryBuilder.prototype, 'getCount', async function () {
    calls.push({ kind: 'count', sql: this.getSql(), parameters: this.getParameters() })
    return total
  })
  context.mock.method(SelectQueryBuilder.prototype, 'getRawMany', async function () {
    const kind = this.expressionMap.mainAlias.name === 'application' ? 'counts' : 'page'
    const [sql, values] = this.getQueryAndParameters()
    calls.push({ kind, sql, values, parameters: this.getParameters() })
    return kind === 'counts' ? counts : rows
  })
  return {
    calls,
    service: new InternshipProgramsService(source.getRepository(InternshipProgram), source.getRepository(Department)),
  }
}

test('list maps program fields and numeric counts with fixed query count and stable pagination', async context => {
  const second = { ...row, id: 11, status: 'NHAP' }
  const { service, calls } = setup(context, [row, second], [
    { programId: '12', enrolledCount: '2', pendingCount: '3' },
  ], 28)
  const result = await service.findAll({ ...defaults(), page: 2 })
  assert.deepEqual(result, {
    items: [
      { ...row, id: 12, departmentId: 2, studentCapacity: 30, enrolledCount: 2, pendingCount: 3 },
      { ...second, id: 11, departmentId: 2, studentCapacity: 30, enrolledCount: 0, pendingCount: 0 },
    ], total: 28, page: 2, pageSize: 10,
  })
  assert.deepEqual(calls.map(call => call.kind), ['count', 'page', 'counts'])
  const count = calls.find(call => call.kind === 'count')
  const page = calls.find(call => call.kind === 'page')
  assert.doesNotMatch(count.sql, /LIMIT|OFFSET|ho_so/)
  assert.match(page.sql, /INNER JOIN `phong_ban`/)
  assert.match(page.sql, /ORDER BY `program`.`id` DESC LIMIT 10 OFFSET 10/)
  assert.match(page.sql, /DATE_FORMAT\(`program`.`ngay_bat_dau`, '%Y-%m-%d'\)/)
  assert.match(page.sql, /DATE_FORMAT\(`program`.`ngay_ket_thuc`, '%Y-%m-%d'\)/)
  assert.doesNotMatch(page.sql, /ho_so/)
})

test('list applies the same parameterized search and multi-value filters before count and pagination', async context => {
  const { service, calls } = setup(context)
  const q = "50%_=' OR 1=1 --"
  await service.findAll({ ...defaults(), q, statuses: ['NHAP', 'TIEP_NHAN'], departmentIds: [2, 3] })
  for (const call of calls.filter(call => call.kind !== 'counts')) {
    assert.deepEqual(call.parameters, {
      search: `%${q.replace(/[=%_]/g, '=$&')}%`,
      statuses: ['NHAP', 'TIEP_NHAN'], departmentIds: [2, 3],
    })
    assert.match(call.sql, /\(`program`.`ma_chuong_trinh` LIKE .* OR `program`.`ten_chuong_trinh` LIKE .* OR `department`.`ten_phong_ban` LIKE .*\) AND `program`.`trang_thai` IN .* AND `program`.`id_phong_ban` IN/)
    assert.doesNotMatch(call.sql, /OR 1=1/)
    assert.match(call.sql, /ESCAPE '='/)
  }
})

test('list aggregates distinct approved students and pending applications for just the current page', async context => {
  const { service, calls } = setup(context)
  await service.findAll(defaults())
  const aggregate = calls.find(call => call.kind === 'counts')
  assert.match(aggregate.sql, /COUNT\(DISTINCT CASE WHEN application.trang_thai = \? THEN application.id_thuc_tap_sinh END\)/)
  assert.match(aggregate.sql, /COUNT\(CASE WHEN application.trang_thai = \? THEN application.id END\)/)
  assert.match(aggregate.sql, /FROM `ho_so` `application` WHERE application.id_chuong_trinh IN \(\?\) GROUP BY application.id_chuong_trinh/)
  assert.deepEqual(aggregate.parameters, { programIds: [12], approved: 'DA_DUYET', pending: 'CHO_DUYET' })
  assert.deepEqual(aggregate.values, ['DA_DUYET', 'CHO_DUYET', 12])
  assert.doesNotMatch(aggregate.sql, /JOIN|LIMIT/)
})

test('list without filters includes all states and does not add search conditions', async context => {
  const { service, calls } = setup(context)
  await service.findAll({ ...defaults(), q: '' })
  for (const call of calls.filter(call => call.kind !== 'counts')) {
    assert.deepEqual(call.parameters, {})
    assert.doesNotMatch(call.sql, /WHERE/)
  }
})

test('empty and out-of-range pages preserve the total and skip application aggregation', async context => {
  for (const total of [0, 27]) {
    const { service, calls } = setup(context, [], [], total)
    assert.deepEqual(await service.findAll({ ...defaults(), page: 99 }), {
      items: [], total, page: 99, pageSize: 10,
    })
    assert.deepEqual(calls.map(call => call.kind), ['count', 'page'])
    context.mock.restoreAll()
  }
})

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
  for (const status of ['NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC']) {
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
