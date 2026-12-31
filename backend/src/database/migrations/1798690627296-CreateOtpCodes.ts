import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateOtpCodes1798690627296 implements MigrationInterface {
  name = 'CreateOtpCodes1798690627296'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE ma_xac_thuc (
          id             BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
          email          VARCHAR(150)  NOT NULL,
          muc_dich       VARCHAR(20)   NOT NULL,
          ma_hash        VARCHAR(255)  CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
          so_lan_sai     INT           NOT NULL DEFAULT 0,
          ngay_tao       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_het_han   DATETIME      NOT NULL,
          ngay_su_dung   DATETIME      NULL,
          INDEX idx_ma_xac_thuc_email_muc_dich (email, muc_dich),
          CHECK (muc_dich IN ('register', 'forgot-password')),
          CHECK (ngay_het_han > ngay_tao),
          CHECK (so_lan_sai >= 0),
          CHECK (ngay_su_dung IS NULL OR (ngay_su_dung >= ngay_tao AND ngay_su_dung < ngay_het_han))
      ) ENGINE=InnoDB
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE ma_xac_thuc')
  }
}
