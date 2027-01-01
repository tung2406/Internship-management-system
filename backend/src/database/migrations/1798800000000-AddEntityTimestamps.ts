import type { MigrationInterface, QueryRunner } from 'typeorm'

const tables = ['tai_khoan', 'vai_tro', 'phong_ban', 'chuong_trinh_thuc_tap']

export class AddEntityTimestamps1798800000000 implements MigrationInterface {
  name = 'AddEntityTimestamps1798800000000'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    // Pin CURRENT_TIMESTAMP only on this connection so existing rows share one baseline.
    await queryRunner.query('SET SESSION timestamp = UNIX_TIMESTAMP()')
    try {
      for (const table of tables) {
        const created = table === 'tai_khoan' ? '' : 'ADD COLUMN ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,'
        await queryRunner.query(`ALTER TABLE \`${table}\`
          ${created}
          ADD COLUMN ngay_cap_nhat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`)
      }
    } finally {
      await queryRunner.query('SET SESSION timestamp = DEFAULT')
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [...tables].reverse()) {
      await queryRunner.query(`ALTER TABLE \`${table}\`
        DROP COLUMN ngay_cap_nhat${table === 'tai_khoan' ? '' : ', DROP COLUMN ngay_tao'}`)
    }
  }
}
