import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common'
import { Roles } from '../auth/decorators/roles.decorator'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { RolesGuard } from '../auth/guards/roles.guard'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { InternshipProgramIdDto } from './dto/internship-program-id.dto'
import { ListInternshipProgramsDto } from './dto/list-internship-programs.dto'
import { UpdateInternshipProgramDto } from './dto/update-internship-program.dto'
import { InternshipProgramsService } from './internship-programs.service'

@Controller('internship-programs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('HR')
export class InternshipProgramsController {
  constructor(private readonly programs: InternshipProgramsService) {}

  @Get()
  findAll(@Query() query: ListInternshipProgramsDto) {
    return this.programs.findAll(query)
  }

  @Post()
  create(@Body() input: CreateInternshipProgramDto) {
    return this.programs.create(input)
  }

  @Patch(':id')
  update(@Param() { id }: InternshipProgramIdDto, @Body() input: UpdateInternshipProgramDto) {
    return this.programs.update(id, input)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param() { id }: InternshipProgramIdDto) {
    await this.programs.remove(id)
  }
}
