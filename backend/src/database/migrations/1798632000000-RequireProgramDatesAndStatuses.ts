import type { MigrationInterface, QueryRunner } from 'typeorm'

async function statusCheckName(queryRunner: QueryRunner): Promise<string> {
  // The MySQL driver does not populate Table.checks when introspecting tables.
  const constraints: { name: string; expression: string }[] = await queryRunner.query(`
    SELECT tc.CONSTRAINT_NAME AS name, cc.CHECK_CLAUSE AS expression
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
    JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
      ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA
      AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
    WHERE tc.CONSTRAINT_SCHEMA = DATABASE()
      AND tc.TABLE_NAME = 'chuong_trinh_thuc_tap' AND tc.CONSTRAINT_TYPE = 'CHECK'
  `)
  const checks = constraints.filter(check => /\btrang_thai\b/.test(check.expression))
  const name = checks[0]?.name
  if (checks.length !== 1 || !name) {
    throw new Error('Expected exactly one program status CHECK. Review the schema before migrating.')
  }
  return '`' + name.replace(/`/g, '``') + '`'
}

export class RequireProgramDatesAndStatuses1798632000000 implements MigrationInterface {
  name = 'RequireProgramDatesAndStatuses1798632000000'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    const invalid: unknown[] = await queryRunner.query(`
      SELECT id FROM chuong_trinh_thuc_tap
      WHERE ngay_bat_dau IS NULL OR ngay_ket_thuc IS NULL
        OR trang_thai NOT IN ('NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC')
      LIMIT 1
    `)
    if (invalid.length) {
      throw new Error('Programs need valid dates and explicit status mapping before this migration. No data was changed.')
    }
    const check = await statusCheckName(queryRunner)
    await queryRunner.query(`
      ALTER TABLE chuong_trinh_thuc_tap
        DROP CHECK ${check},
        ADD CONSTRAINT ck_chuong_trinh_trang_thai
          CHECK (trang_thai IN ('NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC')),
        MODIFY COLUMN ngay_bat_dau DATE NOT NULL,
        MODIFY COLUMN ngay_ket_thuc DATE NOT NULL
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const incompatible: unknown[] = await queryRunner.query(`
      SELECT id FROM chuong_trinh_thuc_tap
      WHERE trang_thai NOT IN ('NHAP', 'DANG_MO', 'DA_KET_THUC') LIMIT 1
    `)
    if (incompatible.length) {
      throw new Error('Programs use new statuses. Explicitly map them before reverting; no data was changed.')
    }
    const check = await statusCheckName(queryRunner)
    await queryRunner.query(`
      ALTER TABLE chuong_trinh_thuc_tap
        DROP CHECK ${check},
        ADD CONSTRAINT ck_chuong_trinh_trang_thai
          CHECK (trang_thai IN ('NHAP', 'DANG_MO', 'DA_KET_THUC')),
        MODIFY COLUMN ngay_bat_dau DATE NULL,
        MODIFY COLUMN ngay_ket_thuc DATE NULL
    `)
  }
}
