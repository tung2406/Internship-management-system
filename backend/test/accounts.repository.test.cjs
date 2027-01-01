const assert = require('node:assert/strict')
const { before, test } = require('node:test')
const { DataSource, SelectQueryBuilder } = require('typeorm')
const { Account } = require('../dist/features/accounts/entities/account.entity.js')
const { Role } = require('../dist/features/accounts/entities/role.entity.js')
const { AccountsRepository } = require('../dist/features/accounts/accounts.repository.js')
const { ListAccountsDto } = require('../dist/features/accounts/dto/list-accounts.dto.js')

// Only generate MySQL queries. No database connection is opened.
const source = new DataSource({ type: 'mysql', database: 'unit_test', entities: [Account, Role] })
before(async () => { await source.buildMetadatas() })

function setup(context) {
  const calls = []
  context.mock.method(SelectQueryBuilder.prototype, 'getRawMany', async function () {
    const [sql, values] = this.getQueryAndParameters()
    calls.push({ sql: sql.replaceAll('`', ''), values })
    return []
  })
  return { calls, repository: new AccountsRepository(source.getRepository(Account)) }
}

test('account page and counts always restrict roles and only select necessary fields', async context => {
  const { calls, repository } = setup(context)
  await repository.findPage(new ListAccountsDto())
  assert.equal(calls.length, 2)
  for (const { sql, values } of calls) {
    assert.match(sql, /INNER JOIN vai_tro role ON role.id=account.id_vai_tro/)
    assert.match(sql, /WHERE role.ten_vai_tro IN \(\?, \?, \?\)/)
    assert.deepEqual(values, ['HR', 'MENTOR', 'THUC_TAP_SINH'])
    assert.doesNotMatch(sql, /LIKE|mat_khau|so_dien_thoai|ngay_sinh|gioi_tinh|avt_url/)
  }
  const [rows, groups] = calls
  assert.match(rows.sql, /ORDER BY account.ngay_tao DESC, account.id DESC LIMIT 10( OFFSET 0)?$/)
  assert.match(groups.sql, /COUNT\(\*\).*GROUP BY role.ten_vai_tro, account.trang_thai/)
  assert.doesNotMatch(groups.sql, /LIMIT|OFFSET|ORDER BY|so_can_cuoc/)
})

test('search on name or email stays inside the non-admin scope and filters apply only to paged rows', async context => {
  const { calls, repository } = setup(context)
  await repository.findPage({
    ...new ListAccountsDto(), q: 'a%_=x@example.test', roles: ['HR', 'MENTOR'],
    statuses: ['HOAT_DONG', 'KHOA'], page: 2, pageSize: 20,
  })
  const [rows, groups] = calls
  const search = '%a=%=_==x@example.test%'
  for (const { sql } of calls) {
    assert.match(sql, /WHERE role.ten_vai_tro IN .* AND \(account.ho_ten LIKE \? ESCAPE '=' OR account.email LIKE \? ESCAPE '='\)/)
    assert.doesNotMatch(sql, /so_can_cuoc LIKE|@example.test/)
  }
  assert.deepEqual(groups.values, ['HR', 'MENTOR', 'THUC_TAP_SINH', search, search])
  assert.deepEqual(rows.values, [...groups.values, 'HR', 'MENTOR', 'HOAT_DONG', 'KHOA'])
  assert.match(rows.sql, /AND role.ten_vai_tro IN \(\?, \?\) AND account.trang_thai IN \(\?, \?\) ORDER BY .* LIMIT 20 OFFSET 20/)
})

test('account sorting maps all allowed columns and uses descending id for ties', async context => {
  const { calls, repository } = setup(context)
  const columns = {
    fullName: 'account.ho_ten', email: 'account.email', role: 'role.ten_vai_tro',
    status: 'account.trang_thai', createdAt: 'account.ngay_tao',
  }
  for (const [sortBy, column] of Object.entries(columns)) {
    calls.length = 0
    await repository.findPage({ ...new ListAccountsDto(), sortBy, sortOrder: 'asc' })
    assert.ok(calls[0].sql.includes(`ORDER BY ${column} ASC, account.id DESC LIMIT 10`))
  }
})
