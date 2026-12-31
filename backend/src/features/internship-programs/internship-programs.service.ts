import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, Repository } from 'typeorm'
import { Department } from '../departments/entities/department.entity'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { ListInternshipProgramsDto } from './dto/list-internship-programs.dto'
import { InternshipProgram, InternshipProgramStatus } from './entities/internship-program.entity'
import { InternshipProgramsRepository } from './internship-programs.repository'

@Injectable()
export class InternshipProgramsService {
  constructor(
    @InjectRepository(InternshipProgram) private readonly programs: Repository<InternshipProgram>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
    private readonly programQueries: InternshipProgramsRepository,
  ) {}

  findAll(query: ListInternshipProgramsDto) {
    return this.programQueries.findPage(query)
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
