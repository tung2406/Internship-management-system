const assert = require('node:assert/strict')
const { test } = require('node:test')
const { Not, QueryFailedError } = require('typeorm')
const { RequestMethod } = require('@nestjs/common')
const { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } = require('@nestjs/common/constants')
const { Reflector } = require('@nestjs/core')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')
const { RolesGuard } = require('../dist/features/auth/guards/roles.guard.js')
const { Department } = require('../dist/features/departments/entities/department.entity.js')
const { InternshipProgram } = require('../dist/features/internship-programs/entities/internship-program.entity.js')
const { UpdateInternshipProgramDto } = require('../dist/features/internship-programs/dto/update-internship-program.dto.js')
const { InternshipProgramsController } = require('../dist/features/internship-programs/internship-programs.controller.js')
const { InternshipProgramsService } = require('../dist/features/internship-programs/internship-programs.service.js')
const { ApiValidationPipe } = require('../dist/shared/api-validation.pipe.js')
const { AddCancelledProgramStatus1798704000000: Migration } = require('../dist/database/migrations/1798704000000-AddCancelledProgramStatus.js')

const pipe = new ApiValidationPipe()
const parse = body => pipe.transform(body, { type: 'body', metatype: UpdateInternshipProgramDto })
const program = {
  id: 12, code: 'WEB', name: 'Web', departmentId: 2, description: 'Old', studentCapacity: 20,
  startDate: '2027-01-01', endDate: '2027-04-01', status: 'TIEP_NHAN',
}

function setup(t, current = program, enrolled = 0) {
  const programs = {
    findOne: t.mock.fn(async () => current && { ...current }),
    existsBy: t.mock.fn(async () => false),
    update: t.mock.fn(async () => ({ affected: 1 })),
  }
  const departments = { existsBy: t.mock.fn(async () => true) }
  const manager = {
    getRepository(entity) {
      if (entity === Department) return departments
      assert.equal(entity, InternshipProgram)
      return programs
    },
  }
  const transaction = t.mock.fn(async (isolation, run) => run(manager))
  const countApprovedStudents = t.mock.fn(async () => enrolled)
  const service = new InternshipProgramsService({ manager: { transaction } }, {}, { countApprovedStudents })
  const save = async body => service.update(12, await parse(body))
  return { save, programs, departments, manager, transaction, countApprovedStudents }
}

test('updates and unchanged programs keep timestamps internal', async t => {
  const { save } = setup(t, { ...program, createdAt: new Date(), updatedAt: new Date() })
  assert.deepEqual(await save({ name: program.name }), program)
  assert.deepEqual(await save({ name: 'Web 2' }), { ...program, name: 'Web 2' })
})

test('PATCH /:id delegates only to the HR-protected program controller', async t => {
  const update = t.mock.fn(async () => program)
  const controller = new InternshipProgramsController({ update })
  const input = { name: 'Web' }
  assert.equal(await controller.update({ id: 12 }, input), program)
  assert.deepEqual(update.mock.calls[0].arguments, [12, input])
  const handler = controller.update
  assert.equal(Reflect.getMetadata(METHOD_METADATA, handler), RequestMethod.PATCH)
  assert.equal(Reflect.getMetadata(PATH_METADATA, handler), ':id')
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, InternshipProgramsController), [JwtAuthGuard, RolesGuard])
  const guard = new RolesGuard(new Reflector())
  const request = {}
  const context = {
    getClass: () => InternshipProgramsController, getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => request }),
  }
  assert.throws(() => guard.canActivate(context), error => error.getStatus() === 401)
  for (const role of ['QUAN_TRI', 'MENTOR', 'THUC_TAP_SINH']) {
    request.user = { role: [role] }
    assert.throws(() => guard.canActivate(context), error => error.getStatus() === 403)
  }
  request.user = { role: ['MENTOR', 'HR'] }
  assert.equal(guard.canActivate(context), true)
})

test('invalid PATCH bodies fail before accessing the database', async t => {
  const { save, transaction } = setup(t)
  for (const body of [
    {}, { id: 12 }, { enrolledCount: 0 }, { pendingCount: 1 }, { departmentName: 'IT' },
    { status: 'BAT_DAU', confirmEarlyTransition: true }, { status: 'DANG_MO' },
    { name: ' ' }, { name: 'x'.repeat(201) }, { code: ' ' }, { code: 'x'.repeat(21) },
    { description: 'x'.repeat(501) }, { description: 0 },
    { startDate: '2027-02-29' }, { endDate: '2027-01-01T00:00:00Z' },
    ...[0, 1.5, '10', 4294967296].map(studentCapacity => ({ studentCapacity })),
    ...[0, '1', 2147483648].map(departmentId => ({ departmentId })),
    ...['name', 'code', 'status', 'departmentId', 'studentCapacity', 'startDate', 'endDate']
      .map(field => ({ [field]: null })),
  ]) {
    await assert.rejects(save(body), error => error.getStatus() === 400, JSON.stringify(body))
  }
  assert.equal(transaction.mock.callCount(), 0)
})

test('all 25 status pairs use only the current state, with no enrollment or date prerequisite', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2026-01-01T00:00:00Z'))
  const states = ['NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC', 'HUY']
  const accepted = [
    ['NHAP', 'NHAP'], ['NHAP', 'TIEP_NHAN'],
    ['TIEP_NHAN', 'NHAP'], ['TIEP_NHAN', 'TIEP_NHAN'], ['TIEP_NHAN', 'BAT_DAU'], ['TIEP_NHAN', 'HUY'],
    ['BAT_DAU', 'BAT_DAU'], ['BAT_DAU', 'DA_KET_THUC'],
  ]
  for (const from of states) {
    for (const to of states) {
      const { save, programs, countApprovedStudents } = setup(t, { ...program, status: from }, to === 'NHAP' ? 4 : 0)
      const allowed = accepted.some(([a, b]) => a === from && b === to)
      if (allowed) {
        assert.deepEqual(await save({ status: to }), { ...program, status: to })
        if (from !== to) assert.deepEqual(programs.update.mock.calls[0].arguments, [12, { status: to }])
      } else {
        await assert.rejects(save({ status: to }), error => error.getStatus() === 409, from + ' -> ' + to)
      }
      assert.equal(programs.update.mock.callCount(), Number(allowed && from !== to))
      assert.equal(countApprovedStudents.mock.callCount(), 0)
    }
  }
})

test('a locked row determines which fields can change, including during a transition', async t => {
  const current = { ...program, status: 'BAT_DAU' }
  const { save, programs, transaction, countApprovedStudents } = setup(t, current)
  for (const [field, value] of Object.entries({
    departmentId: 3, studentCapacity: 30, startDate: '2027-02-01', endDate: '2027-05-01',
  })) {
    await assert.rejects(save({ name: 'New', status: 'DA_KET_THUC', [field]: value }),
      error => error.getStatus() === 409 && Boolean(error.getResponse().errors[field]))
  }
  assert.equal(programs.update.mock.callCount(), 0)
  assert.equal(countApprovedStudents.mock.callCount(), 0)
  const { id, ...unchanged } = current
  const saved = await save({ ...unchanged, code: ' WEB2 ', name: ' Updated ', description: '   ' })
  assert.deepEqual(saved, { ...current, code: 'WEB2', name: 'Updated', description: null })
  assert.equal(transaction.mock.calls[0].arguments[0], 'READ COMMITTED')
  assert.deepEqual(programs.findOne.mock.calls[0].arguments[0], { where: { id }, lock: { mode: 'pessimistic_write' } })
  assert.deepEqual(programs.existsBy.mock.calls[0].arguments, [{ code: 'WEB2', id: Not(id) }])
})

test('closed programs reject field-only edits and missing programs return 404', async t => {
  for (const status of ['HUY', 'DA_KET_THUC', null]) {
    const { save, programs } = setup(t, status && { ...program, status })
    await assert.rejects(save({ description: null }), error => error.getStatus() === (status ? 409 : 404))
    assert.equal(programs.update.mock.callCount(), 0)
  }
})

test('partial date edits use the stored counterpart and allow an unchanged past start', async t => {
  t.mock.method(Date, 'now', () => Date.parse('2027-02-01T17:00:00Z'))
  const { save, programs } = setup(t)
  for (const body of [
    { startDate: '2027-02-01' }, { startDate: program.endDate },
    { endDate: program.startDate }, { endDate: '2026-12-31' },
  ]) {
    await assert.rejects(save(body), error => error.getStatus() === 400)
  }
  assert.equal(programs.update.mock.callCount(), 0)
  assert.deepEqual(await save({ startDate: program.startDate, description: null }), { ...program, description: null })
  assert.equal((await save({ startDate: '2027-02-02' })).startDate, '2027-02-02')
  const dates = { startDate: '2027-05-01', endDate: '2027-06-01' }
  assert.deepEqual(await save(dates), { ...program, ...dates })
})

test('capacity and transition are saved together only when the new limit covers approved students', async t => {
  const { save, programs, manager, countApprovedStudents } = setup(t, program, 12)
  await assert.rejects(save({ studentCapacity: 11, status: 'BAT_DAU' }),
    error => error.getStatus() === 409 && Boolean(error.getResponse().errors.studentCapacity))
  assert.equal(programs.update.mock.callCount(), 0)
  assert.deepEqual(countApprovedStudents.mock.calls[0].arguments, [manager, 12])
  const changes = { studentCapacity: 12, status: 'BAT_DAU' }
  assert.deepEqual(await save(changes), { ...program, ...changes })
  assert.deepEqual(programs.update.mock.calls[0].arguments, [12, changes])
})

test('draft updates reject duplicate codes and missing departments, skipping checks for unchanged fields', async t => {
  const { save, departments, programs } = setup(t, { ...program, status: 'NHAP' })
  departments.existsBy.mock.mockImplementation(async () => false)
  programs.existsBy.mock.mockImplementation(async () => true)
  await assert.rejects(save({ code: 'TAKEN' }), error => error.getStatus() === 409 && !!error.getResponse().errors.code)
  await assert.rejects(save({ departmentId: 3 }), error => error.getStatus() === 400 && !!error.getResponse().errors.departmentId)
  assert.equal(programs.update.mock.callCount(), 0)
  await save({ departmentId: 2, code: ' WEB ', name: 'new' })
  assert.equal(programs.existsBy.mock.callCount(), 1)
  assert.equal(departments.existsBy.mock.callCount(), 1)
  departments.existsBy.mock.mockImplementation(async () => true)
  assert.equal((await save({ departmentId: 4 })).departmentId, 4)
})

test('concurrent constraint failures map to field errors and unexpected errors propagate unchanged', async t => {
  const { save, programs } = setup(t)
  for (const [code, field, status] of [['ER_DUP_ENTRY', 'code', 409], ['ER_NO_REFERENCED_ROW_2', 'departmentId', 400]]) {
    const failure = new QueryFailedError('private SQL', [], Object.assign(new Error('database'), { code }))
    programs.update.mock.mockImplementation(async () => { throw failure })
    await assert.rejects(save({ code: 'WEB2', departmentId: 4 }), error => {
      assert.equal(error.getStatus(), status)
      assert.ok(error.getResponse().errors[field])
      assert.doesNotMatch(JSON.stringify(error.getResponse()), /private SQL|database/)
      return true
    })
  }
  const failure = new Error('connection failed')
  programs.update.mock.mockImplementation(async () => { throw failure })
  await assert.rejects(save({ name: 'New' }), error => error === failure)
  programs.update.mock.mockImplementation(async () => ({ affected: 0 }))
  await assert.rejects(save({ name: 'New' }), error => error.getStatus() === 404)
})

test('migration replaces the existing CHECK and refuses rollback with cancelled programs', async t => {
  const migration = new Migration()
  const query = t.mock.fn(async () => [{ id: 12 }])
  await migration.up({ query })
  const up = query.mock.calls[0].arguments[0]
  assert.match(up, /DROP CHECK ck_chuong_trinh_trang_thai/)
  assert.match(up, /'NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC', 'HUY'/)
  await assert.rejects(migration.down({ query }), /cancelled/)
  assert.equal(query.mock.callCount(), 2)
  assert.match(query.mock.calls[1].arguments[0], /WHERE trang_thai = 'HUY'/)
  query.mock.mockImplementation(async () => [])
  await migration.down({ query })
  const down = query.mock.calls.at(-1).arguments[0]
  assert.match(down, /'NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC'/)
  assert.doesNotMatch(down, /'HUY'/)
})
