import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { DatabaseModule } from './database/database.module'
import { AccountsApiModule } from './features/accounts/accounts-api.module'
import { AuthModule } from './features/auth/auth.module'
import { DepartmentsModule } from './features/departments/departments.module'
import { InternshipProgramsModule } from './features/internship-programs/internship-programs.module'
import { ProfileModule } from './features/profile/profile.module'
import { HealthModule } from './health/health.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    AccountsApiModule,
    DepartmentsModule,
    InternshipProgramsModule,
    ProfileModule,
  ],
})
export class AppModule {}
