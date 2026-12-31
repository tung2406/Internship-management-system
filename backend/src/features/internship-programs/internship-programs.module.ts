import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth/auth.module'
import { Department } from '../departments/entities/department.entity'
import { InternshipProgram } from './entities/internship-program.entity'
import { InternshipProgramsController } from './internship-programs.controller'
import { InternshipProgramsRepository } from './internship-programs.repository'
import { InternshipProgramsService } from './internship-programs.service'

@Module({
  imports: [TypeOrmModule.forFeature([InternshipProgram, Department]), AuthModule],
  controllers: [InternshipProgramsController],
  providers: [InternshipProgramsService, InternshipProgramsRepository],
})
export class InternshipProgramsModule {}
