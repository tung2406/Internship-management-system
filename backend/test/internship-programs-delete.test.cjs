const assert = require('node:assert/strict')
const { test } = require('node:test')
const { plainToInstance } = require('class-transformer')
const { validate } = require('class-validator')
const { Reflector } = require('@nestjs/core')
const { GUARDS_METADATA, HTTP_CODE_METADATA, METHOD_METADATA, PATH_METADATA } = require('@nestjs/common/constants')
const { RequestMethod } = require('@nestjs/common')
const { QueryFailedError } = require('typeorm')
const { InternshipProgramsService } = require('../dist/features/internship-programs/internship-programs.service.js')
const { InternshipProgramsController } = require('../dist/features/internship-programs/internship-programs.controller.js')
const { InternshipProgram } = require('../dist/features/internship-programs/entities/internship-program.entity.js')
const { InternshipProgramIdDto } = require('../dist/features/internship-programs/dto/internship-program-id.dto.js')
const { RolesGuard } = require('../dist/features/auth/guards/roles.guard.js')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')

function setup(context, status = 'NHAP') {
  const repository = {
    findOne: context.mock.fn(async () => ({ id: 12, status })),
    delete: context.mock.fn(async () => ({ affected: 1 })),
  }
  const manager = { getRepository: context.mock.fn(() => repository) }
  const programs = {
    // Fail if the service accidentally uses a repository outside the transaction.
    delete: context.mock.fn(async () => { throw new Error('Outside transaction') }),
    manager: {
      transaction: context.mock.fn(async (_isolation, callback) => callback(manager)),
    },
  }
  return { service: new InternshipProgramsService(programs, {}), programs, manager, repository }
}

test('remove deletes drafts and receiving programs using a locked transaction repository', async context => {
  for (const status of ['NHAP', 'TIEP_NHAN']) {
    const { service, programs, manager, repository } = setup(context, status)
    assert.equal(await service.remove(12), undefined)
    assert.equal(programs.manager.transaction.mock.calls[0].arguments[0], 'READ COMMITTED')
    assert.deepEqual(manager.getRepository.mock.calls[0].arguments, [InternshipProgram])
    assert.deepEqual(repository.findOne.mock.calls[0].arguments, [{
      where: { id: 12 }, select: { id: true, status: true }, lock: { mode: 'pessimistic_write' },
    }])
    assert.deepEqual(repository.delete.mock.calls[0].arguments, [12])
    assert.equal(programs.delete.mock.callCount(), 0)
  }
})

test('remove returns 404 without deleting when the program does not exist', async context => {
  const { service, repository } = setup(context)
  repository.findOne.mock.mockImplementation(async () => null)
  await assert.rejects(service.remove(12), error => error.getStatus() === 404)
  assert.equal(repository.delete.mock.callCount(), 0)
})

test('remove blocks started, ended and cancelled programs before attempting deletion', async context => {
  for (const status of ['BAT_DAU', 'DA_KET_THUC', 'HUY']) {
    const { service, repository } = setup(context, status)
    await assert.rejects(service.remove(12), error => error.getStatus() === 409)
    assert.equal(repository.delete.mock.callCount(), 0)
  }
})

test('remove reports linked groups or applications as 409 without SQL details', async context => {
  for (const constraint of ['fk_nhom_chuong_trinh', 'fk_ho_so_chuong_trinh']) {
    const { service, repository } = setup(context)
    repository.delete.mock.mockImplementation(async () => {
      throw new QueryFailedError('DELETE FROM chuong_trinh_thuc_tap', [],
        Object.assign(new Error(constraint), { code: 'ER_ROW_IS_REFERENCED_2' }))
    })
    await assert.rejects(service.remove(12), error => {
      assert.equal(error.getStatus(), 409)
      assert.match(error.message, /nhóm hoặc hồ sơ/)
      assert.doesNotMatch(JSON.stringify(error.getResponse()), /DELETE|ER_ROW|fk_/)
      return true
    })
  }
})

test('remove preserves unrelated errors during lookup and deletion', async context => {
  for (const method of ['findOne', 'delete']) {
    for (const failure of [new Error('Connection lost'),
      new QueryFailedError('SQL', [], Object.assign(new Error('Deadlock'), { code: 'ER_LOCK_DEADLOCK' }))]) {
      const { service, repository } = setup(context)
      repository[method].mock.mockImplementation(async () => { throw failure })
      await assert.rejects(service.remove(12), error => error === failure)
    }
  }
})

test('remove preserves malformed driver errors and plain objects with a foreign key code', async context => {
  const malformed = new QueryFailedError('SQL', [], new Error('failure'))
  malformed.driverError = null
  for (const failure of [{ driverError: { code: 'ER_ROW_IS_REFERENCED_2' } }, malformed]) {
    const { service, repository } = setup(context)
    repository.delete.mock.mockImplementation(async () => { throw failure })
    await assert.rejects(service.remove(12), error => error === failure)
  }
})

test('remove reports 404 if delete unexpectedly affects no rows', async context => {
  const { service, repository } = setup(context)
  repository.delete.mock.mockImplementation(async () => ({ affected: 0 }))
  await assert.rejects(service.remove(12), error => error.getStatus() === 404)
})

test('program ID DTO transforms route IDs and rejects invalid MySQL INT values', async () => {
  const options = { whitelist: true, forbidNonWhitelisted: true }
  for (const id of ['1', '2147483647']) {
    const dto = plainToInstance(InternshipProgramIdDto, { id })
    assert.deepEqual(await validate(dto, options), [])
    assert.equal(dto.id, Number(id))
  }
  for (const id of [undefined, null, '', 'abc', '0', '-1', '1.5', '2147483648', 'Infinity']) {
    assert.ok((await validate(plainToInstance(InternshipProgramIdDto, { id }), options)).length > 0)
  }
})

test('delete endpoint returns 204 and only permits HR through existing guards', async context => {
  const remove = context.mock.fn(async () => undefined)
  const controller = new InternshipProgramsController({ remove })
  assert.equal(await controller.remove({ id: 12 }), undefined)
  assert.deepEqual(remove.mock.calls[0].arguments, [12])
  const handler = InternshipProgramsController.prototype.remove
  assert.equal(Reflect.getMetadata(HTTP_CODE_METADATA, handler), 204)
  assert.equal(Reflect.getMetadata(METHOD_METADATA, handler), RequestMethod.DELETE)
  assert.equal(Reflect.getMetadata(PATH_METADATA, handler), ':id')
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, InternshipProgramsController), [JwtAuthGuard, RolesGuard])
  const request = { headers: {} }
  const execution = {
    getHandler: () => handler,
    getClass: () => InternshipProgramsController,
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
