const assert = require('node:assert/strict')
const { test } = require('node:test')
const { plainToInstance } = require('class-transformer')
const { validate } = require('class-validator')
const { Reflector } = require('@nestjs/core')
const { GUARDS_METADATA } = require('@nestjs/common/constants')
const { CreateInternshipProgramDto } = require('../dist/features/internship-programs/dto/create-internship-program.dto.js')
const { InternshipProgramsController } = require('../dist/features/internship-programs/internship-programs.controller.js')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')
const { RolesGuard } = require('../dist/features/auth/guards/roles.guard.js')
const { ROLES_KEY } = require('../dist/features/auth/decorators/roles.decorator.js')
const { vietnamToday } = require('../dist/features/internship-programs/validators/program-dates.validator.js')
const { RequireProgramDatesAndStatuses1798632000000: Migration } = require('../dist/database/migrations/1798632000000-RequireProgramDatesAndStatuses.js')

const body = {
  code: 'WEB', departmentId: 1, name: 'Web', studentCapacity: 30,
  startDate: '2027-01-01', endDate: '2027-02-01', status: 'TIEP_NHAN',
}
const options = { whitelist: true, forbidNonWhitelisted: true }
const validateBody = input => validate(plainToInstance(CreateInternshipProgramDto, input), options)
function freeze(context, instant = '2026-12-31T17:00:00Z') {
  context.mock.method(Date, 'now', () => Date.parse(instant))
}

test('today is based on Vietnam calendar across the UTC midnight boundary', () => {
  assert.equal(vietnamToday(Date.parse('2026-12-31T16:59:59Z')), '2026-12-31')
  assert.equal(vietnamToday(Date.parse('2026-12-31T17:00:00Z')), '2027-01-01')
})

test('create accepts today, future dates and both initial statuses', async context => {
  freeze(context)
  for (const status of ['NHAP', 'TIEP_NHAN']) {
    assert.deepEqual(await validateBody({ ...body, status }), [])
    assert.deepEqual(await validateBody({ ...body, status, startDate: '2027-01-10' }), [])
  }
  assert.deepEqual(await validateBody({ ...body, startDate: '2028-02-29', endDate: '2028-03-01' }), [])
})

test('dates are required even for drafts and must be real dates without a time component', async context => {
  freeze(context)
  for (const status of ['NHAP', 'TIEP_NHAN']) {
    for (const field of ['startDate', 'endDate']) {
      for (const value of [undefined, null, '', ' ', 20270101, '2027-02-30', '2027-02-29', '2027-13-01',
        '2027-00-01', '2027-01-00', '2027-1-01', '2027-01-01T00:00:00Z', '01/01/2027', '2027-01-01 ', []]) {
        const errors = await validateBody({ ...body, status, [field]: value })
        assert.ok(errors.some(error => error.property === field), `${status} ${field} ${JSON.stringify(value)}`)
      }
    }
  }
})

test('create rejects past starts, equal dates and reversed dates', async context => {
  freeze(context)
  for (const status of ['NHAP', 'TIEP_NHAN']) {
    for (const dates of [
      { startDate: '2026-12-31' },
      { endDate: body.startDate },
      { startDate: '2027-02-01', endDate: '2027-01-01' },
    ]) assert.ok((await validateBody({ ...body, status, ...dates })).length > 0)
  }
})

test('create rejects started, ended, cancelled, old, missing and unknown statuses', async context => {
  freeze(context)
  for (const status of ['BAT_DAU', 'DA_KET_THUC', 'HUY', 'DANG_MO', '', 'hr', undefined, null, 1, ['NHAP']]) {
    assert.ok((await validateBody({ ...body, status })).some(error => error.property === 'status'))
  }
})

test('program endpoint uses existing JWT and role guards and allows only HR', async context => {
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, InternshipProgramsController), [JwtAuthGuard, RolesGuard])
  assert.deepEqual(Reflect.getMetadata(ROLES_KEY, InternshipProgramsController), ['HR'])
  const request = { headers: {} }
  const execution = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => InternshipProgramsController.prototype.create,
    getClass: () => InternshipProgramsController,
  }
  const strategy = { validate: context.mock.fn(async () => ({ role: ['HR'] })) }
  const authentication = new JwtAuthGuard(strategy)
  await assert.rejects(authentication.canActivate(execution), error => error.getStatus() === 401)
  assert.equal(strategy.validate.mock.callCount(), 0)
  request.headers.authorization = 'Bearer token'
  await authentication.canActivate(execution)
  const authorization = new RolesGuard(new Reflector())
  assert.equal(authorization.canActivate(execution), true)
  for (const role of ['QUAN_TRI', 'MENTOR', 'THUC_TAP_SINH']) {
    request.user = { role: [role] }
    assert.throws(() => authorization.canActivate(execution), error => error.getStatus() === 403)
  }
  strategy.validate.mock.mockImplementation(async () => { throw new Error('Invalid token') })
  await assert.rejects(authentication.canActivate(execution), /Invalid token/)
})

function runner(context, rows = [], checks = [{ name: 'original_status_check', expression: "trang_thai IN ('NHAP','DANG_MO','DA_KET_THUC')" }]) {
  return {
    query: context.mock.fn(async sql => sql.includes('INFORMATION_SCHEMA') ? checks : rows),
  }
}

test('date/status migration refuses unresolved data before changing schema', async context => {
  const queryRunner = runner(context, [{ id: 3 }])
  await assert.rejects(new Migration().up(queryRunner), /explicit status mapping/)
  assert.equal(queryRunner.query.mock.callCount(), 1)
})

test('date/status migration discovers the old check and atomically adds NOT NULL and four statuses', async context => {
  const queryRunner = runner(context)
  await new Migration().up(queryRunner)
  const sql = queryRunner.query.mock.calls[2].arguments[0]
  assert.match(sql, /DROP CHECK `original_status_check`/)
  assert.match(sql, /'NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC'/)
  assert.match(sql, /ngay_bat_dau DATE NOT NULL/)
  assert.match(sql, /ngay_ket_thuc DATE NOT NULL/)
  assert.doesNotMatch(sql, /DELETE|UPDATE|DANG_MO/)
})

test('date/status migration refuses ambiguous or absent status constraints', async context => {
  for (const checks of [[], [
    { name: 'one', expression: 'trang_thai IS NOT NULL' },
    { name: 'two', expression: "trang_thai <> ''" },
  ]]) {
    const queryRunner = runner(context, [], checks)
    await assert.rejects(new Migration().up(queryRunner), /exactly one/)
    assert.equal(queryRunner.query.mock.callCount(), 2)
  }
})

test('rollback refuses new states instead of losing their meaning', async context => {
  const queryRunner = runner(context, [{ id: 1 }])
  await assert.rejects(new Migration().down(queryRunner), /Explicitly map/)
  assert.equal(queryRunner.query.mock.callCount(), 1)
})

test('rollback restores the previous dates and status check when data is compatible', async context => {
  const queryRunner = runner(context)
  await new Migration().down(queryRunner)
  const sql = queryRunner.query.mock.calls[2].arguments[0]
  assert.match(sql, /'NHAP', 'DANG_MO', 'DA_KET_THUC'/)
  assert.match(sql, /ngay_bat_dau DATE NULL/)
  assert.match(sql, /ngay_ket_thuc DATE NULL/)
})
