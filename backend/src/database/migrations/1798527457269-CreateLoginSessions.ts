import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateLoginSessions1798527457269 implements MigrationInterface {
  name = 'CreateLoginSessions1798527457269'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE phien_dang_nhap (
          id             CHAR(36)  NOT NULL PRIMARY KEY,
          id_tai_khoan   INT       NOT NULL,
          het_han_luc    DATETIME  NOT NULL,
          thu_hoi_luc    DATETIME  NULL,
          FOREIGN KEY (id_tai_khoan) REFERENCES tai_khoan (id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE phien_dang_nhap')
  }
}
