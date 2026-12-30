import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, Repository } from 'typeorm'
import { CreateDepartmentDto } from './dto/create-department.dto'
import { ListDepartmentsDto } from './dto/list-departments.dto'
import { Department } from './entities/department.entity'

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department) private readonly departments: Repository<Department>,
  ) {}

  async findAll({ q, page, pageSize }: ListDepartmentsDto) {
    const query = this.departments.createQueryBuilder('department')
    if (q) {
      // Treat LIKE wildcards in user input as literal search characters.
      const search = `%${q.replace(/[=%_]/g, '=$&')}%`
      query.where(
        "(department.code LIKE :search ESCAPE '=' OR department.name LIKE :search ESCAPE '=')",
        { search },
      )
    }
    const [items, total] = await query
      .orderBy('department.id', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount()
    return { items, total, page, pageSize }
  }

  async create(input: CreateDepartmentDto) {
    const [codeExists, nameExists] = await Promise.all([
      this.departments.existsBy({ code: input.code }),
      this.departments.existsBy({ name: input.name }),
    ])
    if (codeExists || nameExists) {
      throw new ConflictException({
        message: 'Mã hoặc tên phòng ban đã tồn tại.',
        errors: {
          ...(codeExists ? { code: 'Mã phòng ban đã tồn tại.' } : {}),
          ...(nameExists ? { name: 'Tên phòng ban đã tồn tại.' } : {}),
        },
      })
    }

    try {
      return await this.departments.save(
        this.departments.create({ ...input, description: input.description || null }),
      )
    } catch (error) {
      // The unique indexes also protect concurrent create requests.
      if (error instanceof QueryFailedError && error.driverError?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Mã hoặc tên phòng ban đã tồn tại.')
      }
      throw error
    }
  }

  async remove(id: number): Promise<void> {
    try {
      // Existing foreign keys block linked mentors/programs, including concurrent inserts.
      const result = await this.departments.delete(id)
      if (result.affected === 0) {
        throw new NotFoundException('Phòng ban không tồn tại.')
      }
    } catch (error) {
      if (error instanceof QueryFailedError && error.driverError?.code === 'ER_ROW_IS_REFERENCED_2') {
        throw new ConflictException('Không thể xóa phòng ban còn mentor hoặc chương trình liên kết.')
      }
      throw error
    }
  }
}
