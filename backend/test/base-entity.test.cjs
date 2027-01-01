const assert = require('node:assert/strict')
const { test } = require('node:test')
const { DataSource } = require('typeorm')
const { BaseEntity } = require('../dist/database/base-entity.js')
const { Account } = require('../dist/features/accounts/entities/account.entity.js')
const { Role } = require('../dist/features/accounts/entities/role.entity.js')
const { Department } = require('../dist/features/departments/entities/department.entity.js')
const { InternshipProgram } = require('../dist/features/internship-programs/entities/internship-program.entity.js')
const { AddEntityTimestamps1798800000000: Migration } = require('../dist/database/migrations/1798800000000-AddEntityTimestamps.js')

test('each compatible entity inherits one generated key and two non-null MySQL dates', async () => {
  const entities = [Account, Role, Department, InternshipProgram]
  const source = new DataSource({ type: 'mysql', database: 'unit_test', entities })
  await source.buildMetadatas()
  assert.equal(source.hasMetadata(BaseEntity), false)
  for (const entity of entities) {
    assert.ok(entity.prototype instanceof BaseEntity)
    const metadata = source.getMetadata(entity)
    assert.deepEqual(metadata.primaryColumns.map(c => c.databaseName), ['id'])
    assert.equal(metadata.primaryColumns[0].generationStrategy, 'increment')
    const { createDateColumn, updateDateColumn } = metadata
    assert.equal(createDateColumn.databaseName, 'ngay_tao')
    assert.equal(createDateColumn.isUpdate, false)
    assert.equal(updateDateColumn.databaseName, 'ngay_cap_nhat')
    assert.equal(updateDateColumn.onUpdate, 'CURRENT_TIMESTAMP')
    for (const column of [createDateColumn, updateDateColumn]) {
      assert.equal(column.isNullable, false)
      assert.equal(column.type, 'datetime')
      assert.equal(column.precision, 0)
      assert.equal(column.default(), 'CURRENT_TIMESTAMP')
    }
  }
})

test('migration only adds and drops the seven missing timestamps', async () => {
  const migration = new Migration()
  for (const [method, action] of [['up', 'ADD'], ['down', 'DROP']]) {
    const statements = []
    await migration[method]({ query: async sql => statements.push(sql) })
    const changes = statements.filter(sql => sql.includes('ALTER TABLE'))
    assert.equal(changes.length, 4)
    for (const table of ['tai_khoan', 'vai_tro', 'phong_ban', 'chuong_trinh_thuc_tap']) {
      const sql = changes.find(statement => statement.includes('`' + table + '`'))
      assert.ok(sql.includes(action + ' COLUMN ngay_cap_nhat'))
      assert.equal(sql.includes('ngay_tao'), table !== 'tai_khoan')
      assert.doesNotMatch(sql, /avt_url/)
      if (method === 'up') assert.match(sql, /ON UPDATE CURRENT_TIMESTAMP/)
    }
  }
})

test('migration releases the session clock even if an ALTER fails', async () => {
  const statements = []
  await assert.rejects(new Migration().up({
    query: async sql => {
      statements.push(sql)
      if (sql.includes('ALTER TABLE')) throw new Error('DDL failed')
    },
  }), /DDL failed/)
  assert.equal(statements.at(-1), 'SET SESSION timestamp = DEFAULT')
})
