import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import type { AuthUser } from '../auth/auth-user'
import { Account } from '../accounts/entities/account.entity'

interface AccountProfileRow {
  accountNo: number
  fullName: string
  email: string
  phoneNumber: string | null
  dateOfBirth: string | null
  gender: 'NAM' | 'NU' | 'KHAC' | null
  identityNumber: string | null
}

interface InternProfileRow {
  studentCode: string
  universityId: number
  universityCode: string
  universityName: string
  majorId: number
  majorCode: string
  majorName: string
}

interface InternshipRow {
  id: number
  status: string
  programId: number
  programCode: string
  programName: string
  programStatus: string
  startDate: string | null
  endDate: string | null
  mentorId: number | null
  mentorEmployeeCode: string | null
  mentorName: string | null
}

interface MentorProfileRow {
  employeeCode: string
  title: string | null
  specialty: string | null
  internCapacity: number
  departmentId: number
  departmentCode: string
  departmentName: string
}

function maskIdentityNumber(value: string | null) {
  if (!value) return null
  if (value.length <= 8) return '*'.repeat(value.length)
  return `${value.slice(0, 4)}${'*'.repeat(value.length - 8)}${value.slice(-4)}`
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(Account) private readonly accounts: Repository<Account>,
  ) {}

  async findMine(user: AuthUser) {
    const accountId = Number(user.accountNo)
    const [account] = await this.accounts.query<AccountProfileRow[]>(
      `
        SELECT
          tai_khoan.id AS accountNo,
          tai_khoan.ho_ten AS fullName,
          tai_khoan.email AS email,
          tai_khoan.so_dien_thoai AS phoneNumber,
          DATE_FORMAT(tai_khoan.ngay_sinh, '%Y-%m-%d') AS dateOfBirth,
          tai_khoan.gioi_tinh AS gender,
          tai_khoan.so_can_cuoc AS identityNumber
        FROM tai_khoan
        WHERE tai_khoan.id = ?
      `,
      [accountId],
    )
    if (!account) throw new NotFoundException('Tài khoản không tồn tại.')

    const profile = {
      accountNo: String(account.accountNo),
      fullName: account.fullName,
      email: account.email,
      phoneNumber: account.phoneNumber,
      dateOfBirth: account.dateOfBirth,
      gender: account.gender,
      identityNumber: maskIdentityNumber(account.identityNumber),
      role: user.role,
    }

    if (user.role.includes('THUC_TAP_SINH')) {
      const [internRows, internshipRows] = await Promise.all([
        this.accounts.query<InternProfileRow[]>(
          `
            SELECT
              intern.ma_sv AS studentCode,
              university.id AS universityId,
              university.ma_truong AS universityCode,
              university.ten_truong AS universityName,
              major.id AS majorId,
              major.ma_nganh AS majorCode,
              major.ten_nganh AS majorName
            FROM thuc_tap_sinh AS intern
            INNER JOIN truong_dai_hoc AS university
              ON university.id = intern.id_truong
            INNER JOIN nganh_hoc AS major
              ON major.id = intern.id_nganh
            WHERE intern.id_tai_khoan = ?
          `,
          [accountId],
        ),
        this.accounts.query<InternshipRow[]>(
          `
            SELECT
              application.id AS id,
              application.trang_thai AS status,
              program.id AS programId,
              program.ma_chuong_trinh AS programCode,
              program.ten_chuong_trinh AS programName,
              program.trang_thai AS programStatus,
              DATE_FORMAT(program.ngay_bat_dau, '%Y-%m-%d') AS startDate,
              DATE_FORMAT(program.ngay_ket_thuc, '%Y-%m-%d') AS endDate,
              mentor.id AS mentorId,
              mentor.ma_nhan_vien AS mentorEmployeeCode,
              mentor_account.ho_ten AS mentorName
            FROM ho_so AS application
            INNER JOIN thuc_tap_sinh AS intern
              ON intern.id = application.id_thuc_tap_sinh
            INNER JOIN chuong_trinh_thuc_tap AS program
              ON program.id = application.id_chuong_trinh
            LEFT JOIN mentor
              ON mentor.id = application.id_mentor
            LEFT JOIN tai_khoan AS mentor_account
              ON mentor_account.id = mentor.id_tai_khoan
            WHERE intern.id_tai_khoan = ?
            ORDER BY application.ngay_nop DESC, application.id DESC
          `,
          [accountId],
        ),
      ])

      const intern = internRows[0]
      return {
        ...profile,
        intern: intern
          ? {
              studentCode: intern.studentCode,
              university: {
                id: intern.universityId,
                code: intern.universityCode,
                name: intern.universityName,
              },
              major: {
                id: intern.majorId,
                code: intern.majorCode,
                name: intern.majorName,
              },
            }
          : null,
        internships: internshipRows.map(internship => ({
          id: internship.id,
          status: internship.status,
          program: {
            id: internship.programId,
            code: internship.programCode,
            name: internship.programName,
            status: internship.programStatus,
            startDate: internship.startDate,
            endDate: internship.endDate,
          },
          mentor:
            internship.mentorId === null
              ? null
              : {
                  id: internship.mentorId,
                  employeeCode: internship.mentorEmployeeCode,
                  fullName: internship.mentorName,
                },
        })),
      }
    }

    if (user.role.includes('MENTOR')) {
      const [mentor] = await this.accounts.query<MentorProfileRow[]>(
        `
          SELECT
            mentor.ma_nhan_vien AS employeeCode,
            mentor.chuc_danh AS title,
            mentor.chuyen_mon AS specialty,
            mentor.so_tts_toi_da AS internCapacity,
            department.id AS departmentId,
            department.ma_phong_ban AS departmentCode,
            department.ten_phong_ban AS departmentName
          FROM mentor
          INNER JOIN phong_ban AS department
            ON department.id = mentor.id_phong_ban
          WHERE mentor.id_tai_khoan = ?
        `,
        [accountId],
      )

      return {
        ...profile,
        mentor: mentor
          ? {
              employeeCode: mentor.employeeCode,
              title: mentor.title,
              specialty: mentor.specialty,
              internCapacity: mentor.internCapacity,
              department: {
                id: mentor.departmentId,
                code: mentor.departmentCode,
                name: mentor.departmentName,
              },
            }
          : null,
      }
    }

    return profile
  }
}
