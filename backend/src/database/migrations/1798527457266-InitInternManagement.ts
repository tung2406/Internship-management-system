import type { MigrationInterface, QueryRunner } from 'typeorm'

export class InitInternManagement1798527457266 implements MigrationInterface {
  name = 'InitInternManagement1798527457266'
  transaction = false

  async up(queryRunner: QueryRunner): Promise<void> {
    // MySQL DDL commits immediately. Refuse existing tables before making changes.
    const tables = [
      "quyen_han",
      "vai_tro",
      "phong_ban",
      "truong_dai_hoc",
      "nganh_hoc",
      "lich_lam_viec",
      "vai_tro_quyen_han",
      "tai_khoan",
      "truong_nganh",
      "chuong_trinh_thuc_tap",
      "cac_ngay_lam_viec",
      "thong_bao",
      "nhat_ky_hoat_dong",
      "thuc_tap_sinh",
      "mentor",
      "nhom",
      "nhom_lich_lam_viec",
      "ho_so",
      "tai_lieu",
      "hop_dong",
      "nhiem_vu",
      "bao_cao_tuan",
      "danh_gia",
      "cham_cong",
      "don_nghi_phep",
      "yeu_cau_ho_tro",
      "phu_cap"
    ]
    for (const table of tables) {
      if (await queryRunner.hasTable(table)) {
        throw new Error(`Table ${table} already exists. Review the schema before running this migration.`)
      }
    }

    await queryRunner.query(`
      CREATE TABLE quyen_han (
          id         INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ten_quyen  VARCHAR(150)  NOT NULL UNIQUE,
          mo_ta      VARCHAR(500)  NULL
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE vai_tro (
          id           INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ten_vai_tro  VARCHAR(150)  NOT NULL UNIQUE,
          mo_ta        VARCHAR(500)  NULL
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE phong_ban (
          id             INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ma_phong_ban   VARCHAR(20)   NOT NULL UNIQUE,
          ten_phong_ban  VARCHAR(150)  NOT NULL UNIQUE,
          mo_ta          VARCHAR(500)  NULL
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE truong_dai_hoc (
          id          INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ma_truong   VARCHAR(20)   NOT NULL UNIQUE,
          ten_truong  VARCHAR(200)  NOT NULL UNIQUE,
          dia_chi     VARCHAR(255)  NULL
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE nganh_hoc (
          id         INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ma_nganh   VARCHAR(20)   NOT NULL UNIQUE,
          ten_nganh  VARCHAR(150)  NOT NULL UNIQUE
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE lich_lam_viec (
          id            INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ten_lich      VARCHAR(150)  NOT NULL,
          gio_bat_dau   TIME          NOT NULL,
          hinh_thuc     VARCHAR(30)   NULL,
          gio_ket_thuc  TIME          NOT NULL,
      
          CHECK (gio_ket_thuc > gio_bat_dau)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE vai_tro_quyen_han (
          id_vai_tro    INT  NOT NULL,
          id_quyen_han  INT  NOT NULL,
      
          PRIMARY KEY (id_vai_tro, id_quyen_han),
          FOREIGN KEY (id_vai_tro) REFERENCES vai_tro (id),
          FOREIGN KEY (id_quyen_han) REFERENCES quyen_han (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE tai_khoan (
          id             INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          email          VARCHAR(150)  NOT NULL UNIQUE,
          mat_khau       VARCHAR(255)  NOT NULL,
          ho_ten         VARCHAR(150)  NOT NULL,
          so_dien_thoai  VARCHAR(15)   NULL,
          ngay_sinh      DATE          NULL,
          gioi_tinh      VARCHAR(10)   NULL,
          so_can_cuoc    VARCHAR(20)   NULL UNIQUE,
          trang_thai     VARCHAR(20)   NOT NULL DEFAULT 'HOAT_DONG',
          ngay_tao       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          id_vai_tro     INT           NOT NULL,
      
          CHECK (gioi_tinh IN ('NAM', 'NU', 'KHAC')),
          CHECK (trang_thai IN ('HOAT_DONG', 'KHOA')),
          FOREIGN KEY (id_vai_tro) REFERENCES vai_tro (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE truong_nganh (
          id_truong INT NOT NULL,
          id_nganh  INT NOT NULL,
      
          PRIMARY KEY (id_truong, id_nganh),
      
          FOREIGN KEY (id_truong)
              REFERENCES truong_dai_hoc (id),
      
          FOREIGN KEY (id_nganh)
              REFERENCES nganh_hoc (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE chuong_trinh_thuc_tap (
          id                INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ma_chuong_trinh   VARCHAR(20)   NOT NULL UNIQUE,
          ten_chuong_trinh  VARCHAR(200)  NOT NULL,
          ngay_bat_dau      DATE          NOT NULL,
          ngay_ket_thuc     DATE          NOT NULL,
          mo_ta             VARCHAR(500)  NULL,
          trang_thai        VARCHAR(20)   NOT NULL DEFAULT 'NHAP',
          id_phong_ban      INT           NOT NULL,
      
          CHECK (ngay_ket_thuc > ngay_bat_dau),
          CHECK (trang_thai IN ('NHAP', 'DANG_MO', 'DA_KET_THUC')),
          FOREIGN KEY (id_phong_ban) REFERENCES phong_ban (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE cac_ngay_lam_viec (
          id_lich_lam_viec  INT      NOT NULL,
          thu_trong_tuan    TINYINT  NOT NULL,
      
          PRIMARY KEY (id_lich_lam_viec, thu_trong_tuan),
          CHECK (thu_trong_tuan BETWEEN 2 AND 8),
          FOREIGN KEY (id_lich_lam_viec) REFERENCES lich_lam_viec (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE thong_bao (
          id             INT            NOT NULL AUTO_INCREMENT PRIMARY KEY,
          id_nguoi_nhan  INT            NOT NULL,
          tieu_de        VARCHAR(200)   NOT NULL,
          noi_dung       VARCHAR(2000)  NOT NULL,
          kenh_gui       VARCHAR(20)    NOT NULL,
          da_doc         BIT            NOT NULL DEFAULT 0,
          ngay_gui       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
      
          CHECK (kenh_gui IN ('EMAIL', 'UNG_DUNG')),
          FOREIGN KEY (id_nguoi_nhan) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE nhat_ky_hoat_dong (
          id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
          id_tai_khoan  INT          NOT NULL,
          hanh_dong     VARCHAR(50)  NOT NULL,
          chi_tiet      LONGTEXT     NULL,
          thoi_gian     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      
          FOREIGN KEY (id_tai_khoan) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE thuc_tap_sinh (
          id           INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ma_sv        VARCHAR(20) NOT NULL,
          id_tai_khoan INT NOT NULL UNIQUE,
          id_truong    INT NOT NULL,
          id_nganh     INT NOT NULL,
      
          CONSTRAINT uq_tts_truong_masv
              UNIQUE (id_truong, ma_sv),
      
          FOREIGN KEY (id_tai_khoan)
              REFERENCES tai_khoan (id),
      
          CONSTRAINT fk_tts_truong_nganh
              FOREIGN KEY (id_truong, id_nganh)
              REFERENCES truong_nganh (id_truong, id_nganh)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE mentor (
          id             INT               NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ma_nhan_vien   VARCHAR(20)       NOT NULL UNIQUE,
          chuc_danh      VARCHAR(100)      NULL,
          chuyen_mon     VARCHAR(150)      NULL,
          so_tts_toi_da  TINYINT UNSIGNED  NOT NULL DEFAULT 0,
          id_tai_khoan   INT               NOT NULL UNIQUE,
          id_phong_ban   INT               NOT NULL,
      
          CHECK (so_tts_toi_da >= 0),
          FOREIGN KEY (id_tai_khoan) REFERENCES tai_khoan (id),
          FOREIGN KEY (id_phong_ban) REFERENCES phong_ban (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE nhom (
          id               INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ten_nhom         VARCHAR(150)  NOT NULL,
          mo_ta            VARCHAR(500)  NULL,
          id_chuong_trinh  INT           NOT NULL,
      
          CONSTRAINT uq_nhom_chuong_trinh UNIQUE (id, id_chuong_trinh),
          FOREIGN KEY (id_chuong_trinh) REFERENCES chuong_trinh_thuc_tap (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE nhom_lich_lam_viec (
          id                INT   NOT NULL AUTO_INCREMENT PRIMARY KEY,
          id_nhom           INT   NOT NULL,
          id_lich_lam_viec  INT   NOT NULL,
          ngay_bat_dau      DATE  NOT NULL,
          ngay_ket_thuc     DATE  NOT NULL,
      
          CHECK (ngay_ket_thuc >= ngay_bat_dau),
          FOREIGN KEY (id_nhom) REFERENCES nhom (id),
          FOREIGN KEY (id_lich_lam_viec) REFERENCES lich_lam_viec (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE ho_so (
          id                INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ngay_nop          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_duyet        DATETIME      NULL,
          trang_thai        VARCHAR(20)   NOT NULL DEFAULT 'CHO_DUYET',
          ghi_chu           VARCHAR(500)  NULL,
          id_thuc_tap_sinh  INT           NOT NULL,
          id_nhom           INT           NULL,
          id_chuong_trinh   INT           NOT NULL,
          id_nguoi_duyet    INT           NULL,
          id_mentor         INT           NULL,
      
          UNIQUE (id_thuc_tap_sinh, id_nhom, id_chuong_trinh),
          CONSTRAINT ck_ho_so_duyet_co_nhom
              CHECK (trang_thai <> 'DA_DUYET' OR id_nhom IS NOT NULL),
          CHECK (ngay_duyet IS NULL OR ngay_duyet >= ngay_nop),
          CHECK (trang_thai IN ('CHO_DUYET', 'DA_DUYET', 'TU_CHOI')),
          FOREIGN KEY (id_thuc_tap_sinh) REFERENCES thuc_tap_sinh (id),
          CONSTRAINT fk_ho_so_nhom_chuong_trinh
              FOREIGN KEY (id_nhom, id_chuong_trinh)
              REFERENCES nhom (id, id_chuong_trinh),
          FOREIGN KEY (id_chuong_trinh) REFERENCES chuong_trinh_thuc_tap (id),
          FOREIGN KEY (id_nguoi_duyet) REFERENCES tai_khoan (id),
          FOREIGN KEY (id_mentor) REFERENCES mentor (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE UNIQUE INDEX uq_ho_so_cho_chua_nhom
      ON ho_so (
          id_thuc_tap_sinh,
          id_chuong_trinh,
          (CASE WHEN trang_thai = 'CHO_DUYET' AND id_nhom IS NULL THEN 1 ELSE NULL END)
      )
    `)

    await queryRunner.query(`
      CREATE TABLE tai_lieu (
          id                INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          loai_tai_lieu     VARCHAR(30)   NOT NULL,
          ten_tep           VARCHAR(255)  NOT NULL,
          duong_dan_tep     VARCHAR(500)  NOT NULL,
          trang_thai_duyet  VARCHAR(20)   NOT NULL DEFAULT 'CHO_DUYET',
          ngay_tai_len      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          id_ho_so          INT           NOT NULL,
          id_nguoi_duyet    INT           NULL,
      
          CHECK (loai_tai_lieu IN ('CV', 'DON_XIN_THUC_TAP', 'KHAC')),
          CHECK (trang_thai_duyet IN ('CHO_DUYET', 'DA_DUYET', 'TU_CHOI')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_duyet) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE hop_dong (
          id                INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ngay_tao          DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_bat_dau      DATE          NOT NULL,
          ngay_ket_thuc     DATE          NOT NULL,
          file_hop_dong     VARCHAR(500)  NOT NULL,
          trang_thai        VARCHAR(20)   NOT NULL DEFAULT 'CHO_XAC_NHAN',
          ngay_xac_nhan     DATETIME      NULL,
          id_ho_so          INT           NOT NULL UNIQUE,
          id_nguoi_tai_len  INT           NOT NULL,
      
      
          CONSTRAINT ck_hd_xac_nhan_sau_tao
              CHECK (ngay_xac_nhan IS NULL OR ngay_xac_nhan >= ngay_tao),
          CHECK (ngay_ket_thuc > ngay_bat_dau),
          CHECK (trang_thai IN ('CHO_XAC_NHAN', 'HIEU_LUC', 'HUY')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_tai_len) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE nhiem_vu (
          id              INT            NOT NULL AUTO_INCREMENT PRIMARY KEY,
          tieu_de         VARCHAR(200)   NOT NULL,
          mo_ta           VARCHAR(1000)  NULL,
          tien_do         TINYINT        NOT NULL DEFAULT 0,
          ngay_giao       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
          han_hoan_thanh  DATETIME       NULL,
          trang_thai      VARCHAR(20)    NOT NULL DEFAULT 'CHUA_LAM',
          id_ho_so        INT            NOT NULL,
          id_nguoi_giao   INT            NOT NULL,
      
      
          CONSTRAINT ck_nv_trang_thai_tien_do
              CHECK (
                  (trang_thai <> 'CHUA_LAM' OR tien_do = 0)
                  AND (trang_thai <> 'HOAN_THANH' OR tien_do = 100)
              ),
          CHECK (tien_do BETWEEN 0 AND 100),
          CHECK (han_hoan_thanh IS NULL OR han_hoan_thanh >= ngay_giao),
          CHECK (trang_thai IN ('CHUA_LAM', 'DANG_LAM', 'HOAN_THANH')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_giao) REFERENCES mentor (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE bao_cao_tuan (
          id                   INT            NOT NULL AUTO_INCREMENT PRIMARY KEY,
          tuan_thu             INT            NOT NULL,
          noi_dung             LONGTEXT       NOT NULL,
          nhan_xet_cua_mentor  VARCHAR(2000)  NULL,
          ngay_nop             DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_phan_hoi        DATETIME       NULL,
          id_ho_so             INT            NOT NULL,
          id_nguoi_phan_hoi    INT            NULL,
      
          CHECK (tuan_thu > 0),
          CHECK (ngay_phan_hoi IS NULL OR ngay_phan_hoi >= ngay_nop),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_phan_hoi) REFERENCES mentor (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE danh_gia (
          id             INT            NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ky_danh_gia    VARCHAR(30)    NOT NULL,
          diem_ky_nang   DECIMAL(4,2)   NULL,
          diem_thai_do   DECIMAL(4,2)   NULL,
          ket_qua        VARCHAR(20)    NULL,
          nhan_xet       VARCHAR(2000)  NULL,
          ngay_danh_gia  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
          id_ho_so       INT            NOT NULL,
          id_mentor      INT            NOT NULL,
      
          CHECK (ky_danh_gia IN ('GIUA_KY', 'CUOI_KY')),
          CHECK (diem_ky_nang BETWEEN 0 AND 10),
          CHECK (diem_thai_do BETWEEN 0 AND 10),
          CHECK (ket_qua IN ('DAT', 'KHONG_DAT')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_mentor) REFERENCES mentor (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE cham_cong (
          id             BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ngay           DATE          NOT NULL,
          gio_check_in   DATETIME      NULL,
          gio_check_out  DATETIME      NULL,
          tong_gio_lam   DECIMAL(4,2)  NULL,
          trang_thai     VARCHAR(20)   NOT NULL,
          id_ho_so       INT           NOT NULL,
      
      
          CONSTRAINT ck_cc_ngay_vao
              CHECK (gio_check_in IS NULL OR DATE(gio_check_in) = ngay),
      
          CONSTRAINT ck_cc_vang_khong_ghi_gio
              CHECK (trang_thai <> 'VANG' OR (gio_check_in IS NULL AND gio_check_out IS NULL)),
          UNIQUE (id_ho_so, ngay),
          CONSTRAINT ck_cham_cong_gio_ra CHECK (
              gio_check_out IS NULL
              OR (gio_check_in IS NOT NULL AND gio_check_out > gio_check_in)
          ),
          CHECK (tong_gio_lam IS NULL OR tong_gio_lam >= 0),
          CHECK (trang_thai IN ('DUNG_GIO', 'DI_MUON', 'VE_SOM', 'VANG')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TRIGGER tinh_gio_khi_them
      BEFORE INSERT ON cham_cong
      FOR EACH ROW
      SET NEW.tong_gio_lam = ROUND(
          TIMESTAMPDIFF(SECOND, NEW.gio_check_in, NEW.gio_check_out) / 3600, 2
      )
    `)

    await queryRunner.query(`
      CREATE TRIGGER tinh_gio_khi_sua
      BEFORE UPDATE ON cham_cong
      FOR EACH ROW
      SET NEW.tong_gio_lam = ROUND(
          TIMESTAMPDIFF(SECOND, NEW.gio_check_in, NEW.gio_check_out) / 3600, 2
      )
    `)

    await queryRunner.query(`
      CREATE TABLE don_nghi_phep (
          id              INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
          ngay_bat_dau    DATE          NOT NULL,
          ngay_ket_thuc   DATE          NOT NULL,
          ly_do           VARCHAR(500)  NOT NULL,
          trang_thai      VARCHAR(20)   NOT NULL DEFAULT 'CHO_DUYET',
          ngay_gui        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_duyet      DATETIME      NULL,
          id_ho_so        INT           NOT NULL,
          id_nguoi_duyet  INT           NULL,
      
          CHECK (ngay_ket_thuc >= ngay_bat_dau),
          CONSTRAINT ck_don_nghi_phep_ngay_duyet
              CHECK (ngay_duyet IS NULL OR ngay_duyet >= ngay_gui),
          CHECK (trang_thai IN ('CHO_DUYET', 'DA_DUYET', 'TU_CHOI')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_duyet) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE yeu_cau_ho_tro (
          id              INT            NOT NULL AUTO_INCREMENT PRIMARY KEY,
          loai_yeu_cau    VARCHAR(50)    NOT NULL,
          tieu_de         VARCHAR(200)   NOT NULL,
          noi_dung        VARCHAR(2000)  NOT NULL,
          trang_thai      VARCHAR(20)    NOT NULL DEFAULT 'MOI',
          ngay_tao        DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
          ngay_phan_hoi   DATETIME       NULL,
          id_ho_so        INT            NOT NULL,
          id_nguoi_xu_ly  INT            NULL,
      
          CHECK (trang_thai IN ('MOI', 'DANG_XU_LY', 'DA_XU_LY')),
          CHECK (ngay_phan_hoi IS NULL OR ngay_phan_hoi >= ngay_tao),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_xu_ly) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TABLE phu_cap (
          id                 INT            NOT NULL AUTO_INCREMENT PRIMARY KEY,
          thang_nam          CHAR(7)        NOT NULL,
          so_tien            DECIMAL(15,0)  NOT NULL,
          ngay_chi           DATE           NULL,
          trang_thai         VARCHAR(20)    NOT NULL DEFAULT 'CHO_CHI',
          id_ho_so           INT            NOT NULL,
          id_nguoi_ghi_nhan  INT            NOT NULL,
      
      
          CONSTRAINT ck_pc_thang_nam
              CHECK (
                  thang_nam REGEXP '^(0[1-9]|1[0-2])/[0-9]{4}$'
                  AND RIGHT(thang_nam, 4) <> '0000'
              ),
      
          CONSTRAINT ck_pc_da_chi_co_ngay
              CHECK (trang_thai <> 'DA_CHI' OR ngay_chi IS NOT NULL),
          CHECK (so_tien >= 0),
          CHECK (trang_thai IN ('CHO_CHI', 'DA_CHI')),
          FOREIGN KEY (id_ho_so) REFERENCES ho_so (id),
          FOREIGN KEY (id_nguoi_ghi_nhan) REFERENCES tai_khoan (id)
      ) ENGINE=InnoDB
    `)

    await queryRunner.query(`
      CREATE TRIGGER kiem_tra_ngay_sinh_khi_them
      BEFORE INSERT ON tai_khoan
      FOR EACH ROW
      BEGIN
          IF NEW.ngay_sinh > CURDATE() THEN
              SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày sinh không được sau hôm nay.';
          END IF;
      END
    `)

    await queryRunner.query(`
      CREATE TRIGGER kiem_tra_ngay_sinh_khi_sua
      BEFORE UPDATE ON tai_khoan
      FOR EACH ROW
      BEGIN
          IF NEW.ngay_sinh > CURDATE() THEN
              SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ngày sinh không được sau hôm nay.';
          END IF;
      END
    `)
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `phu_cap`')
    await queryRunner.query('DROP TABLE `yeu_cau_ho_tro`')
    await queryRunner.query('DROP TABLE `don_nghi_phep`')
    await queryRunner.query('DROP TABLE `cham_cong`')
    await queryRunner.query('DROP TABLE `danh_gia`')
    await queryRunner.query('DROP TABLE `bao_cao_tuan`')
    await queryRunner.query('DROP TABLE `nhiem_vu`')
    await queryRunner.query('DROP TABLE `hop_dong`')
    await queryRunner.query('DROP TABLE `tai_lieu`')
    await queryRunner.query('DROP TABLE `ho_so`')
    await queryRunner.query('DROP TABLE `nhom_lich_lam_viec`')
    await queryRunner.query('DROP TABLE `nhom`')
    await queryRunner.query('DROP TABLE `mentor`')
    await queryRunner.query('DROP TABLE `thuc_tap_sinh`')
    await queryRunner.query('DROP TABLE `nhat_ky_hoat_dong`')
    await queryRunner.query('DROP TABLE `thong_bao`')
    await queryRunner.query('DROP TABLE `cac_ngay_lam_viec`')
    await queryRunner.query('DROP TABLE `chuong_trinh_thuc_tap`')
    await queryRunner.query('DROP TABLE `truong_nganh`')
    await queryRunner.query('DROP TABLE `tai_khoan`')
    await queryRunner.query('DROP TABLE `vai_tro_quyen_han`')
    await queryRunner.query('DROP TABLE `lich_lam_viec`')
    await queryRunner.query('DROP TABLE `nganh_hoc`')
    await queryRunner.query('DROP TABLE `truong_dai_hoc`')
    await queryRunner.query('DROP TABLE `phong_ban`')
    await queryRunner.query('DROP TABLE `vai_tro`')
    await queryRunner.query('DROP TABLE `quyen_han`')
  }
}
