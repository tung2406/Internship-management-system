import type { MigrationInterface, QueryRunner } from 'typeorm'

export class AddAccountAvatar1798790000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE tai_khoan ADD COLUMN avt_url VARCHAR(255) NULL')
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE tai_khoan DROP COLUMN avt_url')
  }
}
