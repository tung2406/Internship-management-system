import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth'
import { Department } from '../departments/entities/department.entity'
import { InternshipProgram } from './entities/internship-program.entity'
import { InternshipProgramsController } from './internship-programs.controller'
import { InternshipProgramsService } from './internship-programs.service'

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([InternshipProgram, Department])],
  controllers: [InternshipProgramsController],
  providers: [InternshipProgramsService],
})
export class InternshipProgramsModule {}
