import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Not, Repository } from 'typeorm'
import { getMySqlErrorCode } from '../../database/mysql-error'
import { CreateDepartmentDto } from './dto/create-department.dto'
import { ListDepartmentsDto } from './dto/list-departments.dto'
import { UpdateDepartmentDto } from './dto/update-department.dto'
import { Department } from './entities/department.entity'

function departmentResponse({ id, code, name, description }: Department) {
  return { id, code, name, description }
}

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
    return { items: items.map(departmentResponse), total, page, pageSize }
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
      const saved = await this.departments.save(
        this.departments.create({ ...input, description: input.description || null }),
      )
      return departmentResponse(saved)
    } catch (error) {
      // The unique indexes also protect concurrent create requests.
      if (getMySqlErrorCode(error) === 'ER_DUP_ENTRY') {
        throw new ConflictException('Mã hoặc tên phòng ban đã tồn tại.')
      }
      throw error
    }
  }

  async update(id: number, input: UpdateDepartmentDto) {
    const changes: UpdateDepartmentDto = {}
    if (input.code !== undefined) changes.code = input.code
    if (input.name !== undefined) changes.name = input.name
    if (input.description !== undefined) changes.description = input.description || null
    if (Object.keys(changes).length === 0) {
      throw new BadRequestException('Cần cung cấp ít nhất một trường để cập nhật.')
    }
    if (!(await this.departments.findOneBy({ id }))) {
      throw new NotFoundException('Phòng ban không tồn tại.')
    }

    const [codeExists, nameExists] = await Promise.all([
      changes.code === undefined ? false : this.departments.existsBy({ id: Not(id), code: changes.code }),
      changes.name === undefined ? false : this.departments.existsBy({ id: Not(id), name: changes.name }),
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
      // Update only supplied columns. Do not insert if another request deleted the row.
      const result = await this.departments.update(id, changes)
      if (result.affected === 0) throw new NotFoundException('Phòng ban không tồn tại.')
    } catch (error) {
      if (getMySqlErrorCode(error) === 'ER_DUP_ENTRY') {
        throw new ConflictException('Mã hoặc tên phòng ban đã tồn tại.')
      }
      throw error
    }

    const department = await this.departments.findOneBy({ id })
    if (!department) throw new NotFoundException('Phòng ban không tồn tại.')
    return departmentResponse(department)
  }

  async remove(id: number): Promise<void> {
    try {
      // Existing foreign keys block linked mentors/programs, including concurrent inserts.
      const result = await this.departments.delete(id)
      if (result.affected === 0) {
        throw new NotFoundException('Phòng ban không tồn tại.')
      }
    } catch (error) {
      if (getMySqlErrorCode(error) === 'ER_ROW_IS_REFERENCED_2') {
        throw new ConflictException('Không thể xóa phòng ban còn mentor hoặc chương trình liên kết.')
      }
      throw error
    }
  }
}
