import { BadRequestException, ConflictException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, Repository } from 'typeorm'
import { Department } from '../departments/entities/department.entity'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { InternshipProgram, InternshipProgramStatus } from './entities/internship-program.entity'

@Injectable()
export class InternshipProgramsService {
  constructor(
    @InjectRepository(InternshipProgram) private readonly programs: Repository<InternshipProgram>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
  ) {}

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
        status: InternshipProgramStatus.Open,
        startDate: null,
        endDate: null,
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
