import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import { DepartmentsService } from './departments.service'
import { CreateDepartmentDto } from './dto/create-department.dto'
import { ListDepartmentsDto } from './dto/list-departments.dto'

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
}
