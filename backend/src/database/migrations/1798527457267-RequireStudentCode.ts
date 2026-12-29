import type { MigrationInterface, QueryRunner } from 'typeorm'

export class RequireStudentCode1798527457267 implements MigrationInterface {
  name = 'RequireStudentCode1798527457267'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    // CK-27 in the supplied constraint checks requires a nonblank student code.
    await queryRunner.query(`
      ALTER TABLE thuc_tap_sinh
      ADD CONSTRAINT ck_tts_ma_sv CHECK (CHAR_LENGTH(TRIM(ma_sv)) > 0)
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE thuc_tap_sinh DROP CHECK ck_tts_ma_sv')
  }
}
