import type { MigrationInterface, QueryRunner } from 'typeorm'

export class AddRefreshTokenId1798527457270 implements MigrationInterface {
  name = 'AddRefreshTokenId1798527457270'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE phien_dang_nhap ADD ma_refresh_token CHAR(36) NULL')
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE phien_dang_nhap DROP COLUMN ma_refresh_token')
  }
}
