import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreatePasswordResets1798618000000 implements MigrationInterface {
  name = 'CreatePasswordResets1798618000000'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE dat_lai_mat_khau (
          id             BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
          id_tai_khoan   INT           NOT NULL,
          token_hash     VARCHAR(255)  CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
          ngay_tao       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_het_han   DATETIME      NOT NULL,
          ngay_su_dung   DATETIME      NULL,
          FOREIGN KEY (id_tai_khoan) REFERENCES tai_khoan (id),
          CHECK (ngay_het_han > ngay_tao),
          CHECK (ngay_su_dung IS NULL OR (ngay_su_dung >= ngay_tao AND ngay_su_dung < ngay_het_han))
      ) ENGINE=InnoDB
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE dat_lai_mat_khau')
  }
}
