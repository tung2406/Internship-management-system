const assert = require('node:assert/strict')
const { test } = require('node:test')
const { plainToInstance } = require('class-transformer')
const { validate } = require('class-validator')
const { QueryFailedError } = require('typeorm')
const { DepartmentsService } = require('../dist/features/departments/departments.service.js')
const { CreateDepartmentDto } = require('../dist/features/departments/dto/create-department.dto.js')
const { ListDepartmentsDto } = require('../dist/features/departments/dto/list-departments.dto.js')
const { DepartmentIdDto } = require('../dist/features/departments/dto/department-id.dto.js')

const department = { id: 1, code: 'IT', name: 'Công nghệ thông tin', description: null }

function setup(context) {
  const query = {}
  for (const method of ['where', 'orderBy', 'skip', 'take']) {
    query[method] = context.mock.fn(() => query)
  }
  query.getManyAndCount = context.mock.fn(async () => [[department], 1])
  const repository = {
    createQueryBuilder: context.mock.fn(() => query),
    existsBy: context.mock.fn(async () => false),
    create: context.mock.fn(input => input),
    save: context.mock.fn(async input => ({ id: 1, ...input })),
    delete: context.mock.fn(async () => ({ affected: 1 })),
  }
  return { service: new DepartmentsService(repository), repository, query }
}

test('findAll returns pagination metadata and applies a stable order', async context => {
  const { service, query } = setup(context)
  assert.deepEqual(await service.findAll({ page: 3, pageSize: 5 }), {
    items: [department], total: 1, page: 3, pageSize: 5,
  })
  assert.deepEqual(query.skip.mock.calls[0].arguments, [10])
  assert.deepEqual(query.take.mock.calls[0].arguments, [5])
  assert.deepEqual(query.orderBy.mock.calls[0].arguments, ['department.id', 'DESC'])
  assert.equal(query.where.mock.callCount(), 0)
})

test('findAll searches code and name using a parameter with escaped LIKE wildcards', async context => {
  const { service, query } = setup(context)
  await service.findAll({ q: 'IT%_=', page: 1, pageSize: 10 })
  const [condition, parameters] = query.where.mock.calls[0].arguments
  assert.match(condition, /department.code LIKE :search/)
  assert.match(condition, /OR department.name LIKE :search/)
  assert.deepEqual(parameters, { search: '%IT=%=_==%' })
})

test('findAll returns an empty list when there are no matches', async context => {
  const { service, query } = setup(context)
  query.getManyAndCount.mock.mockImplementation(async () => [[], 0])
  assert.deepEqual(await service.findAll({ q: 'unknown', page: 1, pageSize: 10 }), {
    items: [], total: 0, page: 1, pageSize: 10,
  })
})

test('create saves a department and normalizes missing or empty descriptions to null', async context => {
  const { service, repository } = setup(context)
  for (const description of [undefined, '', null, 'Mô tả']) {
    const input = { code: 'IT', name: department.name, description }
    assert.deepEqual(await service.create(input), {
      ...department, description: description || null,
    })
  }
  assert.deepEqual(repository.existsBy.mock.calls[0].arguments, [{ code: 'IT' }])
  assert.deepEqual(repository.existsBy.mock.calls[1].arguments, [{ name: department.name }])
})

test('create rejects duplicate code or name with field errors before saving', async context => {
  for (const fields of [['code'], ['name'], ['code', 'name']]) {
    const { service, repository } = setup(context)
    repository.existsBy.mock.mockImplementation(async where => fields.includes(Object.keys(where)[0]))
    await assert.rejects(service.create({ code: 'IT', name: department.name }), error => {
      assert.equal(error.getStatus(), 409)
      assert.deepEqual(Object.keys(error.getResponse().errors), fields)
      return true
    })
    assert.equal(repository.save.mock.callCount(), 0)
  }
})

test('create translates a concurrent unique key violation into a conflict', async context => {
  const { service, repository } = setup(context)
  repository.save.mock.mockImplementation(async () => {
    throw new QueryFailedError('INSERT', [], Object.assign(new Error('duplicate'), { code: 'ER_DUP_ENTRY' }))
  })
  await assert.rejects(service.create({ code: 'IT', name: department.name }), error => {
    assert.equal(error.getStatus(), 409)
    assert.doesNotMatch(JSON.stringify(error.getResponse()), /INSERT|ER_DUP_ENTRY/)
    return true
  })
})

test('create preserves database failures unrelated to duplicate keys', async context => {
  const { service, repository } = setup(context)
  const failure = new Error('Connection lost')
  repository.save.mock.mockImplementation(async () => { throw failure })
  await assert.rejects(service.create({ code: 'IT', name: department.name }), error => error === failure)
})

const validationOptions = { whitelist: true, forbidNonWhitelisted: true }

test('remove deletes the requested department', async context => {
  const { service, repository } = setup(context)
  assert.equal(await service.remove(7), undefined)
  assert.deepEqual(repository.delete.mock.calls[0].arguments, [7])
})

test('remove returns not found when no department was deleted', async context => {
  const { service, repository } = setup(context)
  repository.delete.mock.mockImplementation(async () => ({ affected: 0 }))
  await assert.rejects(service.remove(7), error => error.getStatus() === 404)
})

test('remove returns a conflict when a mentor or program references the department', async context => {
  const { service, repository } = setup(context)
  repository.delete.mock.mockImplementation(async () => {
    throw new QueryFailedError('DELETE', [], Object.assign(new Error('foreign key'), {
      code: 'ER_ROW_IS_REFERENCED_2',
    }))
  })
  await assert.rejects(service.remove(7), error => {
    assert.equal(error.getStatus(), 409)
    assert.match(error.getResponse().message, /mentor hoặc chương trình/)
    assert.doesNotMatch(JSON.stringify(error.getResponse()), /DELETE|ER_ROW_IS_REFERENCED_2/)
    return true
  })
})

test('remove preserves unrelated database failures', async context => {
  const { service, repository } = setup(context)
  const failure = new Error('Connection lost')
  repository.delete.mock.mockImplementation(async () => { throw failure })
  await assert.rejects(service.remove(7), error => error === failure)
})

test('DepartmentIdDto accepts a positive MySQL INT and rejects invalid IDs', async () => {
  const valid = plainToInstance(DepartmentIdDto, { id: '7' })
  assert.deepEqual(await validate(valid, validationOptions), [])
  assert.equal(valid.id, 7)
  for (const id of [undefined, '', '0', '-1', '1.5', 'abc', '2147483648', ['1', '2']]) {
    const errors = await validate(plainToInstance(DepartmentIdDto, { id }), validationOptions)
    assert.ok(errors.length > 0, String(id))
  }
})

test('CreateDepartmentDto trims text and validates required fields, types and lengths', async () => {
  const valid = plainToInstance(CreateDepartmentDto, {
    code: ' IT ', name: ' Công nghệ thông tin ', description: ' Mô tả ',
  })
  assert.deepEqual(await validate(valid, validationOptions), [])
  assert.equal(valid.code, 'IT')
  assert.equal(valid.name, department.name)
  assert.equal(valid.description, 'Mô tả')
  for (const input of [
    {}, { code: ' ', name: 'IT' }, { code: 'IT', name: ' ' },
    { code: 'a'.repeat(21), name: 'IT' }, { code: 'IT', name: 'a'.repeat(151) },
    { code: 'IT', name: 'IT', description: 'a'.repeat(501) },
    { code: 1, name: 'IT' }, { code: 'IT', name: null },
    { code: 'IT', name: 'IT', description: {} }, { code: 'IT', name: 'IT', id: 1 },
  ]) {
    const errors = await validate(plainToInstance(CreateDepartmentDto, input), validationOptions)
    assert.ok(errors.length > 0, JSON.stringify(input))
  }
})

test('ListDepartmentsDto applies defaults, transforms input and rejects invalid queries', async () => {
  const defaults = plainToInstance(ListDepartmentsDto, {})
  assert.equal(defaults.page, 1)
  assert.equal(defaults.pageSize, 10)
  assert.deepEqual(await validate(defaults, validationOptions), [])
  const valid = plainToInstance(ListDepartmentsDto, { q: ' IT ', page: '2', pageSize: '5' })
  assert.deepEqual(await validate(valid, validationOptions), [])
  assert.equal(valid.q, 'IT')
  assert.equal(valid.page, 2)
  assert.equal(valid.pageSize, 5)
  for (const input of [
    { page: '0' }, { page: '-1' }, { page: '1.5' }, { page: 'abc' },
    { pageSize: '0' }, { pageSize: '101' }, { pageSize: '' }, { page: ['1', '2'] },
    { q: ['a', 'b'] }, { q: 'a'.repeat(151) }, { other: '1' },
  ]) {
    const errors = await validate(plainToInstance(ListDepartmentsDto, input), validationOptions)
    assert.ok(errors.length > 0, JSON.stringify(input))
  }
})
