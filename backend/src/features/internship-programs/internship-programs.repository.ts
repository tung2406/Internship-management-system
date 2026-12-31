import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { type EntityManager, Repository } from 'typeorm'
import { Department } from '../departments/entities/department.entity'
import { InternshipProgram, InternshipProgramStatus } from './entities/internship-program.entity'

export interface InternshipProgramListCriteria {
  q?: string
  statuses?: InternshipProgramStatus[]
  departmentIds?: number[]
  page: number
  pageSize: number
}

interface ProgramListRow extends Pick<InternshipProgram,
  'code' | 'name' | 'description' | 'status' | 'startDate' | 'endDate'> {
  id: number | string
  departmentId: number | string
  departmentName: string
  studentCapacity: number | string
}

interface ProgramCountsRow {
  programId: number | string
  enrolledCount: number | string
  pendingCount: number | string
}

@Injectable()
export class InternshipProgramsRepository {
  constructor(
    @InjectRepository(InternshipProgram) private readonly programs: Repository<InternshipProgram>,
  ) {}

  async countApprovedStudents(manager: EntityManager, programId: number): Promise<number> {
    const row = await manager.createQueryBuilder()
      .select('COUNT(DISTINCT application.id_thuc_tap_sinh)', 'total')
      .from('ho_so', 'application')
      .where('application.id_chuong_trinh = :programId', { programId })
      .andWhere('application.trang_thai = :approved', { approved: 'DA_DUYET' })
      .getRawOne<{ total: number | string }>()
    return Number(row?.total ?? 0)
  }

  async findPage({ q, statuses, departmentIds, page, pageSize }: InternshipProgramListCriteria) {
    const query = this.programs.createQueryBuilder('program')
      .innerJoin(Department, 'department', 'department.id = program.departmentId')
    if (q) {
      const search = `%${q.replace(/[=%_]/g, '=$&')}%`
      query.andWhere(
        "(program.code LIKE :search ESCAPE '=' OR program.name LIKE :search ESCAPE '=' OR department.name LIKE :search ESCAPE '=')",
        { search },
      )
    }
    if (statuses?.length) query.andWhere('program.status IN (:...statuses)', { statuses })
    if (departmentIds?.length) query.andWhere('program.departmentId IN (:...departmentIds)', { departmentIds })

    const [total, rows] = await Promise.all([
      query.clone().getCount(),
      query.clone().select('program.id', 'id')
        .addSelect('program.code', 'code')
        .addSelect('program.name', 'name')
        .addSelect('program.description', 'description')
        .addSelect('program.departmentId', 'departmentId')
        .addSelect('department.name', 'departmentName')
        .addSelect('program.studentCapacity', 'studentCapacity')
        .addSelect('program.status', 'status')
        .addSelect("DATE_FORMAT(program.startDate, '%Y-%m-%d')", 'startDate')
        .addSelect("DATE_FORMAT(program.endDate, '%Y-%m-%d')", 'endDate')
        .orderBy('program.id', 'DESC')
        // Raw projections with joins need LIMIT/OFFSET rather than entity pagination.
        .offset((page - 1) * pageSize).limit(pageSize)
        .getRawMany<ProgramListRow>(),
    ])
    if (!rows.length) return { items: [], total, page, pageSize }

    // Aggregate only this page, without multiplying program rows or querying per item.
    const counts = await this.programs.manager.createQueryBuilder()
      .select('application.id_chuong_trinh', 'programId')
      .addSelect('COUNT(DISTINCT CASE WHEN application.trang_thai = :approved THEN application.id_thuc_tap_sinh END)', 'enrolledCount')
      .addSelect('COUNT(CASE WHEN application.trang_thai = :pending THEN application.id END)', 'pendingCount')
      .from('ho_so', 'application')
      .where('application.id_chuong_trinh IN (:...programIds)', { programIds: rows.map(row => Number(row.id)) })
      .setParameters({ approved: 'DA_DUYET', pending: 'CHO_DUYET' })
      .groupBy('application.id_chuong_trinh')
      .getRawMany<ProgramCountsRow>()
    const countsById = new Map(counts.map(row => [Number(row.programId), row]))
    const items = rows.map(row => {
      const count = countsById.get(Number(row.id))
      return {
        ...row,
        id: Number(row.id),
        departmentId: Number(row.departmentId),
        studentCapacity: Number(row.studentCapacity),
        enrolledCount: Number(count?.enrolledCount ?? 0),
        pendingCount: Number(count?.pendingCount ?? 0),
      }
    })
    return { items, total, page, pageSize }
  }

}
