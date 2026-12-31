import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateOtp1798704000000 implements MigrationInterface {
  name = 'CreateOtp1798704000000'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE xac_thuc_otp (
          id_yeu_cau          CHAR(36)      NOT NULL PRIMARY KEY,
          email               VARCHAR(150)  NOT NULL,
          khoa_email          VARCHAR(255)  COLLATE utf8mb4_bin NOT NULL,
          muc_dich            VARCHAR(20)   NOT NULL,
          id_tai_khoan        INT           NULL,
          phien_ban_mat_khau  CHAR(64)      NULL,
          ghi_nho             TINYINT(1)    NOT NULL DEFAULT 0,
          dang_ky             JSON          NULL,
          otp_hash            CHAR(64)      NULL,
          so_lan_sai          TINYINT UNSIGNED NOT NULL DEFAULT 0,
          so_lan_gui_lai      TINYINT UNSIGNED NOT NULL DEFAULT 0,
          gui_luc             DATETIME(3)   NOT NULL,
          het_han_luc         DATETIME(3)   NOT NULL,
          UNIQUE (khoa_email, muc_dich),
          INDEX (het_han_luc),
          FOREIGN KEY (id_tai_khoan) REFERENCES tai_khoan (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE xac_thuc_otp')
  }
}
