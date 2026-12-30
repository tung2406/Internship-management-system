import { Body, Controller, Post, UseGuards } from '@nestjs/common'
import { Roles } from '../auth/decorators/roles.decorator'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { RolesGuard } from '../auth/guards/roles.guard'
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
