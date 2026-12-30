import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth'
import { DepartmentsController } from './departments.controller'
import { DepartmentsService } from './departments.service'
import { Department } from './entities/department.entity'

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Department])],
  controllers: [DepartmentsController],
  providers: [DepartmentsService],
})
export class DepartmentsModule {}
