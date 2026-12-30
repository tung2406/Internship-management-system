import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common'
import { DepartmentsService } from './departments.service'
import { CreateDepartmentDto } from './dto/create-department.dto'
import { ListDepartmentsDto } from './dto/list-departments.dto'
import { DepartmentIdDto } from './dto/department-id.dto'

@Controller('departments')
export class DepartmentsController {
  constructor(private readonly departments: DepartmentsService) {}

  @Get()
  findAll(@Query() query: ListDepartmentsDto) {
    return this.departments.findAll(query)
  }

  @Post()
  create(@Body() input: CreateDepartmentDto) {
    return this.departments.create(input)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param() { id }: DepartmentIdDto) {
    await this.departments.remove(id)
  }
}
