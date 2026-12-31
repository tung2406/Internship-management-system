import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, Repository } from 'typeorm'
import { Department } from '../departments/entities/department.entity'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { ListInternshipProgramsDto } from './dto/list-internship-programs.dto'
import { InternshipProgram, InternshipProgramStatus } from './entities/internship-program.entity'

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
export class InternshipProgramsService {
  constructor(
    @InjectRepository(InternshipProgram) private readonly programs: Repository<InternshipProgram>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
  ) {}

  async findAll({ q, statuses, departmentIds, page, pageSize }: ListInternshipProgramsDto) {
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

  async remove(id: number) {
    try {
      await this.programs.manager.transaction('READ COMMITTED', async manager => {
        const programs = manager.getRepository(InternshipProgram)
        // Hold the row lock until deletion so status updates cannot race this check.
        const program = await programs.findOne({
          where: { id },
          select: { id: true, status: true },
          lock: { mode: 'pessimistic_write' },
        })
        if (!program) throw new NotFoundException('Chương trình không tồn tại.')
        if (program.status !== InternshipProgramStatus.Draft &&
            program.status !== InternshipProgramStatus.Receiving) {
          throw new ConflictException('Chỉ được xóa chương trình ở trạng thái Nháp hoặc Tiếp nhận.')
        }
        const result = await programs.delete(id)
        if (result.affected === 0) throw new NotFoundException('Chương trình không tồn tại.')
      })
    } catch (error) {
      if (error instanceof QueryFailedError && error.driverError?.code === 'ER_ROW_IS_REFERENCED_2') {
        throw new ConflictException('Không thể xóa chương trình còn nhóm hoặc hồ sơ liên kết.')
      }
      throw error
    }
  }

  async create(input: CreateInternshipProgramDto) {
    if (!(await this.departments.existsBy({ id: input.departmentId }))) {
      throw new BadRequestException('Phòng ban không tồn tại.')
    }
    if (await this.programs.existsBy({ code: input.code })) {
      throw new ConflictException({
        message: 'Mã chương trình đã tồn tại.',
        errors: { code: 'Mã chương trình đã tồn tại.' },
      })
    }
    try {
      const program = this.programs.create({
        code: input.code,
        departmentId: input.departmentId,
        name: input.name,
        studentCapacity: input.studentCapacity,
        description: input.description || null,
        status: input.status,
        startDate: input.startDate,
        endDate: input.endDate,
      })
      return await this.programs.save(program)
    } catch (error) {
      // Unique and foreign key constraints cover concurrent create/delete requests.
      if (error instanceof QueryFailedError) {
        if (error.driverError?.code === 'ER_DUP_ENTRY') {
          throw new ConflictException('Mã chương trình đã tồn tại.')
        }
        if (error.driverError?.code === 'ER_NO_REFERENCED_ROW_2') {
          throw new BadRequestException('Phòng ban không tồn tại.')
        }
      }
      throw error
    }
  }
}
