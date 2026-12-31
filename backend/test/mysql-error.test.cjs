const assert = require('node:assert/strict')
const { test } = require('node:test')
const { QueryFailedError } = require('typeorm')
const { getMySqlErrorCode } = require('../dist/database/mysql-error.js')

function queryError(driverError) {
  const error = new QueryFailedError('SQL', [], new Error('Driver failure'))
  // The TypeORM constructor requires a usable driver error. Replace it to test malformed input.
  error.driverError = driverError
  return error
}

test('reads string codes from TypeORM driver errors without changing the error', () => {
  for (const code of ['ER_DUP_ENTRY', 'ER_ROW_IS_REFERENCED_2', 'ER_NO_REFERENCED_ROW_2', 'ER_LOCK_DEADLOCK']) {
    const driverError = Object.assign(new Error('driver details'), { code })
    const error = new QueryFailedError('SQL', [1], driverError)
    assert.equal(getMySqlErrorCode(error), code)
    assert.equal(error.driverError, driverError)
    assert.equal(error.query, 'SQL')
    assert.deepEqual(error.parameters, [1])
  }
  assert.equal(getMySqlErrorCode(queryError({ code: 'ER_DUP_ENTRY' })), 'ER_DUP_ENTRY')
})

test('rejects plain objects and ordinary errors even when they contain matching codes', () => {
  for (const error of [
    undefined, null, false, 1, 'ER_DUP_ENTRY', Symbol('error'),
    {}, { code: 'ER_DUP_ENTRY' }, { driverError: { code: 'ER_DUP_ENTRY' } },
    Object.assign(new Error('failure'), { code: 'ER_DUP_ENTRY', driverError: { code: 'ER_DUP_ENTRY' } }),
  ]) assert.equal(getMySqlErrorCode(error), undefined)
})

test('handles missing and malformed driver errors without throwing', () => {
  for (const driverError of [undefined, null, false, 1, 'ER_DUP_ENTRY', Symbol('driver'), [], {}]) {
    assert.equal(getMySqlErrorCode(queryError(driverError)), undefined)
  }
})

test('requires a string driver code and does not fall back to errno or the wrapper code', () => {
  for (const driverError of [new Error('failure'), { errno: 1062 }, { code: 1062 },
    { code: null }, { code: undefined }, { code: ['ER_DUP_ENTRY'] }, { code: {} }]) {
    const error = queryError(driverError)
    error.code = 'ER_DUP_ENTRY'
    assert.equal(getMySqlErrorCode(error), undefined)
  }
})

test('uses the driver code when the wrapper contains a different code', () => {
  const error = queryError({ code: 'ER_ROW_IS_REFERENCED_2' })
  error.code = 'ER_DUP_ENTRY'
  assert.equal(getMySqlErrorCode(error), 'ER_ROW_IS_REFERENCED_2')
})
