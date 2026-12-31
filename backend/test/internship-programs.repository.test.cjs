const assert = require('node:assert/strict')
const { before, test } = require('node:test')
const { DataSource, SelectQueryBuilder } = require('typeorm')
const { Department } = require('../dist/features/departments/entities/department.entity.js')
const { InternshipProgram } = require('../dist/features/internship-programs/entities/internship-program.entity.js')
const { InternshipProgramsRepository } = require('../dist/features/internship-programs/internship-programs.repository.js')

// Build MySQL query metadata only. No connection is initialized and no SQL is executed.
const source = new DataSource({ type: 'mysql', database: 'unit_test', entities: [InternshipProgram, Department] })
before(async () => { await source.buildMetadatas() })
const row = {
  id: '12', code: 'WEB01', name: 'Web', description: null,
  departmentId: '2', departmentName: 'IT', studentCapacity: '30',
  startDate: '2027-01-01', endDate: '2027-03-01', status: 'TIEP_NHAN',
}
const defaults = () => ({ page: 1, pageSize: 10 })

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
    repository: new InternshipProgramsRepository(source.getRepository(InternshipProgram)),
  }
}

test('list maps program fields and numeric counts with fixed query count and stable pagination', async context => {
  const second = { ...row, id: 11, status: 'NHAP' }
  const { repository, calls } = setup(context, [row, second], [
    { programId: '12', enrolledCount: '2', pendingCount: '3' },
  ], 28)
  const result = await repository.findPage({ ...defaults(), page: 2 })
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
  const { repository, calls } = setup(context)
  const q = "50%_=' OR 1=1 --"
  await repository.findPage({ ...defaults(), q, statuses: ['NHAP', 'TIEP_NHAN'], departmentIds: [2, 3] })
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
  const { repository, calls } = setup(context)
  await repository.findPage(defaults())
  const aggregate = calls.find(call => call.kind === 'counts')
  assert.match(aggregate.sql, /COUNT\(DISTINCT CASE WHEN application.trang_thai = \? THEN application.id_thuc_tap_sinh END\)/)
  assert.match(aggregate.sql, /COUNT\(CASE WHEN application.trang_thai = \? THEN application.id END\)/)
  assert.match(aggregate.sql, /FROM `ho_so` `application` WHERE application.id_chuong_trinh IN \(\?\) GROUP BY application.id_chuong_trinh/)
  assert.deepEqual(aggregate.parameters, { programIds: [12], approved: 'DA_DUYET', pending: 'CHO_DUYET' })
  assert.deepEqual(aggregate.values, ['DA_DUYET', 'CHO_DUYET', 12])
  assert.doesNotMatch(aggregate.sql, /JOIN|LIMIT/)
})

test('capacity counts distinct approved students in the current transaction for one program', async context => {
  const manager = source.createEntityManager()
  const builder = context.mock.method(manager, 'createQueryBuilder')
  context.mock.method(SelectQueryBuilder.prototype, 'getRawOne', async function () {
    const [sql, values] = this.getQueryAndParameters()
    assert.match(sql, /COUNT\(DISTINCT application.id_thuc_tap_sinh\)/)
    assert.match(sql, /FROM `ho_so` `application` WHERE application.id_chuong_trinh = \? AND application.trang_thai = \?/)
    assert.deepEqual(values, [12, 'DA_DUYET'])
    return { total: '7' }
  })
  const repository = new InternshipProgramsRepository(source.getRepository(InternshipProgram))
  assert.equal(await repository.countApprovedStudents(manager, 12), 7)
  assert.equal(builder.mock.callCount(), 1)
})

test('list without filters includes all states and does not add search conditions', async context => {
  const { repository, calls } = setup(context)
  await repository.findPage({ ...defaults(), q: '' })
  for (const call of calls.filter(call => call.kind !== 'counts')) {
    assert.deepEqual(call.parameters, {})
    assert.doesNotMatch(call.sql, /WHERE/)
  }
})

test('empty and out-of-range pages preserve the total and skip application aggregation', async context => {
  for (const total of [0, 27]) {
    const { repository, calls } = setup(context, [], [], total)
    assert.deepEqual(await repository.findPage({ ...defaults(), page: 99 }), {
      items: [], total, page: 99, pageSize: 10,
    })
    assert.deepEqual(calls.map(call => call.kind), ['count', 'page'])
    context.mock.restoreAll()
  }
})

