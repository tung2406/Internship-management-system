import { Body, Controller, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard, Roles, RolesGuard } from '../auth'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { InternshipProgramsService } from './internship-programs.service'

@Controller('internship-programs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('HR')
export class InternshipProgramsController {
  constructor(private readonly programs: InternshipProgramsService) {}

  @Post()
  create(@Body() input: CreateInternshipProgramDto) {
    return this.programs.create(input)
  }
}
