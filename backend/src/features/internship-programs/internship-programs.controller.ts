import { Body, Controller, Post } from '@nestjs/common'
import { CreateInternshipProgramDto } from './dto/create-internship-program.dto'
import { InternshipProgramsService } from './internship-programs.service'

@Controller('internship-programs')
export class InternshipProgramsController {
  constructor(private readonly programs: InternshipProgramsService) {}

  @Post()
  create(@Body() input: CreateInternshipProgramDto) {
    return this.programs.create(input)
  }
}
