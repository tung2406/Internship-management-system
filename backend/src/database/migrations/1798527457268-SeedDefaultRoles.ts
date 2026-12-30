import type { MigrationInterface, QueryRunner } from 'typeorm'

export class SeedDefaultRoles1798527457268 implements MigrationInterface {
  name = 'SeedDefaultRoles1798527457268'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO vai_tro (ten_vai_tro, mo_ta) VALUES
        ('QUAN_TRI', 'Quản trị viên'),
        ('HR', 'Nhân sự'),
        ('MENTOR', 'Người hướng dẫn'),
        ('THUC_TAP_SINH', 'Thực tập sinh')
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM vai_tro
      WHERE ten_vai_tro IN ('QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH')
    `)
  }
}
