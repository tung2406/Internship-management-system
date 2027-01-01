import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Not, Repository } from 'typeorm'
import { getMySqlErrorCode } from '../../database/mysql-error'
import { Department } from '../departments/entities/department.entity'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { ListInternshipProgramsDto } from './dto/list-internship-programs.dto'
import { UpdateInternshipProgramDto } from './dto/update-internship-program.dto'
import { InternshipProgram, InternshipProgramStatus } from './entities/internship-program.entity'
import { InternshipProgramsRepository } from './internship-programs.repository'
import { validateProgramUpdate } from './validators/program-update'

const updateFields = [
  'code', 'name', 'description', 'departmentId', 'studentCapacity', 'startDate', 'endDate', 'status',
] as const

function programResponse(program: InternshipProgram) {
  const { id, code, name, description, departmentId, studentCapacity, startDate, endDate, status } = program
  return { id, code, name, description, departmentId, studentCapacity, startDate, endDate, status }
}

function duplicateCode() {
  const message = 'Mã chương trình đã tồn tại.'
  return new ConflictException({ message, errors: { code: message } })
}

function missingDepartment() {
  const message = 'Phòng ban không tồn tại.'
  return new BadRequestException({ message, errors: { departmentId: message } })
}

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

  async update(id: number, input: UpdateInternshipProgramDto) {
    // Class-transformer can leave omitted DTO fields present with value undefined.
    const supplied = updateFields.filter(field => input[field] !== undefined)
    if (!supplied.length) {
      throw new BadRequestException('Cần cung cấp ít nhất một trường để cập nhật.')
    }
    const changes: UpdateInternshipProgramDto = Object.fromEntries(supplied.map(field => [field, input[field]]))
    if (changes.description === '') changes.description = null

    try {
      return await this.programs.manager.transaction('READ COMMITTED', async manager => {
        const programs = manager.getRepository(InternshipProgram)
        const current = await programs.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } })
        if (!current) throw new NotFoundException('Chương trình không tồn tại.')

        const next = { ...current, ...changes }
        validateProgramUpdate(current, next)
        if (next.departmentId !== current.departmentId &&
            !(await manager.getRepository(Department).existsBy({ id: next.departmentId }))) {
          throw missingDepartment()
        }
        if (next.code !== current.code && await programs.existsBy({ code: next.code, id: Not(id) })) {
          throw duplicateCode()
        }
        if (next.studentCapacity !== current.studentCapacity) {
          const enrolled = await this.programQueries.countApprovedStudents(manager, id)
          if (next.studentCapacity < enrolled) {
            const message = `Số sinh viên tối đa không được thấp hơn số sinh viên đã duyệt (${enrolled}).`
            throw new ConflictException({ message, errors: { studentCapacity: message } })
          }
        }

        if (supplied.every(field => next[field] === current[field])) return programResponse(current)
        const result = await programs.update(id, changes)
        if (result.affected === 0) throw new NotFoundException('Chương trình không tồn tại.')
        return programResponse(next)
      })
    } catch (error) {
      const code = getMySqlErrorCode(error)
      if (code === 'ER_DUP_ENTRY') throw duplicateCode()
      if (code === 'ER_NO_REFERENCED_ROW_2') throw missingDepartment()
      throw error
    }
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
      if (getMySqlErrorCode(error) === 'ER_ROW_IS_REFERENCED_2') {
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
      throw duplicateCode()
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
      return programResponse(await this.programs.save(program))
    } catch (error) {
      // Unique and foreign key constraints cover concurrent create/delete requests.
      const code = getMySqlErrorCode(error)
      if (code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Mã chương trình đã tồn tại.')
      }
      if (code === 'ER_NO_REFERENCED_ROW_2') {
        throw new BadRequestException('Phòng ban không tồn tại.')
      }
      throw error
    }
  }
}
