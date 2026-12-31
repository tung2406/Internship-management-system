import type { MigrationInterface, QueryRunner } from 'typeorm'

export class AddCancelledProgramStatus1798704000000 implements MigrationInterface {
  name = 'AddCancelledProgramStatus1798704000000'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE chuong_trinh_thuc_tap
        DROP CHECK ck_chuong_trinh_trang_thai,
        ADD CONSTRAINT ck_chuong_trinh_trang_thai
          CHECK (trang_thai IN ('NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC', 'HUY'))
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const cancelled: unknown[] = await queryRunner.query(`
      SELECT id FROM chuong_trinh_thuc_tap WHERE trang_thai = 'HUY' LIMIT 1
    `)
    if (cancelled.length) {
      throw new Error('Cannot revert while cancelled internship programs exist. No data was changed.')
    }
    await queryRunner.query(`
      ALTER TABLE chuong_trinh_thuc_tap
        DROP CHECK ck_chuong_trinh_trang_thai,
        ADD CONSTRAINT ck_chuong_trinh_trang_thai
          CHECK (trang_thai IN ('NHAP', 'TIEP_NHAN', 'BAT_DAU', 'DA_KET_THUC'))
    `)
  }
}
