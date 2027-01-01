const assert = require('node:assert/strict')
const { test } = require('node:test')
const { plainToInstance } = require('class-transformer')
const { validate } = require('class-validator')
const { QueryFailedError } = require('typeorm')
const { InternshipProgramsService } = require('../dist/features/internship-programs/internship-programs.service.js')
const { CreateInternshipProgramDto } = require('../dist/features/internship-programs/dto/create-internship-program.dto.js')
const { AddProgramCapacity1798615000000 } = require('../dist/database/migrations/1798615000000-AddProgramCapacity.js')

const input = {
  code: 'WEB01', departmentId: 1, name: 'Thực tập Web', studentCapacity: 30,
  startDate: '2099-03-01', endDate: '2099-06-01', status: 'TIEP_NHAN',
}
const expected = { ...input, description: null }

test('findAll returns the repository page and preserves repository failures', async context => {
  const criteria = { q: 'Web', statuses: ['TIEP_NHAN'], departmentIds: [1], page: 2, pageSize: 10 }
  const page = { items: [{ id: 12, enrolledCount: 2, pendingCount: 3 }], total: 11, page: 2, pageSize: 10 }
  const queries = { findPage: context.mock.fn(async () => page) }
  const service = new InternshipProgramsService({}, {}, queries)
  assert.equal(await service.findAll(criteria), page)
  assert.deepEqual(queries.findPage.mock.calls[0].arguments, [criteria])
  const failure = new Error('Database unavailable')
  queries.findPage.mock.mockImplementation(async () => { throw failure })
  await assert.rejects(service.findAll(criteria), error => error === failure)
})

function setup(context) {
  const programs = {
    existsBy: context.mock.fn(async () => false),
    create: context.mock.fn(value => value),
    save: context.mock.fn(async value => ({ id: 1, ...value, createdAt: new Date(), updatedAt: new Date() })),
  }
  const departments = { existsBy: context.mock.fn(async () => true) }
  return { service: new InternshipProgramsService(programs, departments), programs, departments }
}

test('create saves the selected status and dates using the selected department', async context => {
  const { service, programs, departments } = setup(context)
  assert.deepEqual(await service.create(input), { id: 1, ...expected })
  assert.deepEqual(departments.existsBy.mock.calls[0].arguments, [{ id: 1 }])
  assert.deepEqual(programs.existsBy.mock.calls[0].arguments, [{ code: 'WEB01' }])
  assert.deepEqual(programs.create.mock.calls[0].arguments, [expected])
  assert.deepEqual(await service.create({ ...input, status: 'NHAP' }), {
    id: 1, ...expected, status: 'NHAP',
  })
})

test('create preserves descriptions and stores missing, empty or null descriptions as null', async context => {
  const { service } = setup(context)
  for (const description of [undefined, '', null, 'Mô tả']) {
    const result = await service.create({ ...input, description })
    assert.equal(result.description, description || null)
  }
})

test('create rejects a missing department before checking duplicates or saving', async context => {
  const { service, programs, departments } = setup(context)
  departments.existsBy.mock.mockImplementation(async () => false)
  await assert.rejects(service.create(input), error => error.getStatus() === 400)
  assert.equal(programs.existsBy.mock.callCount(), 0)
  assert.equal(programs.save.mock.callCount(), 0)
})

test('create reports a duplicate code as a field conflict without saving', async context => {
  const { service, programs } = setup(context)
  programs.existsBy.mock.mockImplementation(async () => true)
  await assert.rejects(service.create(input), error => {
    assert.equal(error.getStatus(), 409)
    assert.deepEqual(error.getResponse().errors, { code: 'Mã chương trình đã tồn tại.' })
    return true
  })
  assert.equal(programs.save.mock.callCount(), 0)
})

test('create translates concurrent duplicate and deleted-department errors without leaking SQL', async context => {
  for (const [code, status] of [['ER_DUP_ENTRY', 409], ['ER_NO_REFERENCED_ROW_2', 400]]) {
    const { service, programs } = setup(context)
    programs.save.mock.mockImplementation(async () => {
      throw new QueryFailedError('INSERT', [], Object.assign(new Error('driver details'), { code }))
    })
    await assert.rejects(service.create(input), error => {
      assert.equal(error.getStatus(), status)
      assert.doesNotMatch(JSON.stringify(error.getResponse()), /INSERT|ER_|driver details/)
      return true
    })
  }
})

test('create preserves unrecognized database errors and plain objects with matching codes', async context => {
  const malformed = new QueryFailedError('SQL', [], new Error('failure'))
  malformed.driverError = undefined
  for (const failure of [
    { driverError: { code: 'ER_DUP_ENTRY' } },
    { driverError: { code: 'ER_NO_REFERENCED_ROW_2' } },
    new QueryFailedError('SQL', [], Object.assign(new Error('Deadlock'), { code: 'ER_LOCK_DEADLOCK' })),
    malformed,
  ]) {
    const { service, programs } = setup(context)
    programs.save.mock.mockImplementation(async () => { throw failure })
    await assert.rejects(service.create(input), error => error === failure)
  }
})

test('create preserves unrelated database failures', async context => {
  const { service, programs } = setup(context)
  const failure = new Error('Connection lost')
  programs.save.mock.mockImplementation(async () => { throw failure })
  await assert.rejects(service.create(input), error => error === failure)
})

const options = { whitelist: true, forbidNonWhitelisted: true }
test('create DTO trims text and accepts optional descriptions and numeric boundaries', async () => {
  const dto = plainToInstance(CreateInternshipProgramDto, {
    ...input, code: ' WEB01 ', name: ' Thực tập Web ', description: ' Mô tả ',
  })
  assert.deepEqual(await validate(dto, options), [])
  assert.equal(dto.code, input.code)
  assert.equal(dto.name, input.name)
  assert.equal(dto.description, 'Mô tả')
  for (const extra of [
    {}, { description: null }, { description: '' },
    { code: 'a'.repeat(20), name: 'a'.repeat(200), description: 'a'.repeat(500) },
    { studentCapacity: 1 }, { studentCapacity: 4294967295 }, { departmentId: 2147483647 },
  ]) assert.deepEqual(await validate(plainToInstance(CreateInternshipProgramDto, { ...input, ...extra }), options), [])
})

test('create DTO rejects missing, invalid, oversized and server-controlled fields', async () => {
  for (const body of [
    {}, { ...input, code: ' ' }, { ...input, name: ' ' }, { ...input, code: null },
    { ...input, code: 'a'.repeat(21) }, { ...input, name: 'a'.repeat(201) },
    { ...input, description: 'a'.repeat(501) }, { ...input, description: {} },
    ...[undefined, null, 0, -1, 1.5, '30', true, 4294967296].map(studentCapacity => ({ ...input, studentCapacity })),
    ...[undefined, null, 0, -1, 1.5, '1', 2147483648].map(departmentId => ({ ...input, departmentId })),
    ...['startDate', 'endDate', 'status', 'id', 'role'].map(key => ({ ...input, [key]: 'untrusted' })),
  ]) {
    assert.ok((await validate(plainToInstance(CreateInternshipProgramDto, body), options)).length > 0,
      JSON.stringify(body))
  }
})

test('migration refuses existing programs before any schema change', async context => {
  const runner = { query: context.mock.fn(async () => [{ id: 1 }]) }
  await assert.rejects(new AddProgramCapacity1798615000000().up(runner), /capacity backfill/)
  assert.equal(runner.query.mock.callCount(), 1)
})

test('migration adds capacity and nullable dates in one ALTER TABLE', async context => {
  const runner = { query: context.mock.fn(async () => []) }
  await new AddProgramCapacity1798615000000().up(runner)
  assert.equal(runner.query.mock.callCount(), 2)
  const sql = runner.query.mock.calls[1].arguments[0]
  assert.match(sql, /so_sv_toi_da INT UNSIGNED NOT NULL/)
  assert.match(sql, /CHECK \(so_sv_toi_da > 0\)/)
  assert.match(sql, /ngay_bat_dau DATE NULL/)
  assert.match(sql, /ngay_ket_thuc DATE NULL/)
})

test('migration rollback refuses programs without dates before any schema change', async context => {
  const runner = { query: context.mock.fn(async () => [{ id: 1 }]) }
  await assert.rejects(new AddProgramCapacity1798615000000().down(runner), /Set both dates/)
  assert.equal(runner.query.mock.callCount(), 1)
})

test('migration rollback restores required dates when all programs have both dates', async context => {
  const runner = { query: context.mock.fn(async () => []) }
  await new AddProgramCapacity1798615000000().down(runner)
  assert.equal(runner.query.mock.callCount(), 2)
  assert.match(runner.query.mock.calls[1].arguments[0], /DROP COLUMN so_sv_toi_da/)
  assert.match(runner.query.mock.calls[1].arguments[0], /ngay_bat_dau DATE NOT NULL/)
})
