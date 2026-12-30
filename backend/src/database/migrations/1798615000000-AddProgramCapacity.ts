import type { MigrationInterface, QueryRunner } from 'typeorm'

export class AddProgramCapacity1798615000000 implements MigrationInterface {
  name = 'AddProgramCapacity1798615000000'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    const existing: unknown[] = await queryRunner.query('SELECT id FROM chuong_trinh_thuc_tap LIMIT 1')
    if (existing.length) {
      throw new Error('Existing programs need an explicit capacity backfill before this migration can run.')
    }
    await queryRunner.query(`
      ALTER TABLE chuong_trinh_thuc_tap
        ADD COLUMN so_sv_toi_da INT UNSIGNED NOT NULL,
        ADD CONSTRAINT ck_chuong_trinh_so_sv_toi_da CHECK (so_sv_toi_da > 0),
        MODIFY COLUMN ngay_bat_dau DATE NULL,
        MODIFY COLUMN ngay_ket_thuc DATE NULL
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const incomplete: unknown[] = await queryRunner.query(`
      SELECT id FROM chuong_trinh_thuc_tap
      WHERE ngay_bat_dau IS NULL OR ngay_ket_thuc IS NULL LIMIT 1
    `)
    if (incomplete.length) {
      throw new Error('Set both dates on all programs before reverting this migration.')
    }
    await queryRunner.query(`
      ALTER TABLE chuong_trinh_thuc_tap
        DROP CHECK ck_chuong_trinh_so_sv_toi_da,
        DROP COLUMN so_sv_toi_da,
        MODIFY COLUMN ngay_bat_dau DATE NOT NULL,
        MODIFY COLUMN ngay_ket_thuc DATE NOT NULL
    `)
  }
}
