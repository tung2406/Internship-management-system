import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AccountsModule } from '../accounts/accounts.module'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { LoginSession } from './entities/login-session.entity'
import { OtpCode } from './entities/otp-code.entity'
import { PasswordReset } from './entities/password-reset.entity'
import { JwtAuthGuard } from './guards/jwt-auth.guard'
import { RolesGuard } from './guards/roles.guard'
import { JwtConfig } from './jwt.config'
import { JwtStrategy } from './jwt.strategy'
import {
  LoginRateLimiter,
  PasswordRecoveryRateLimiter,
  RegistrationRateLimiter,
} from './login-rate-limiter'
import { PasswordResetMailer } from './password-reset-mailer'

@Module({
  imports: [
    AccountsModule,
    TypeOrmModule.forFeature([LoginSession, PasswordReset, OtpCode]),
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    LoginRateLimiter,
    RegistrationRateLimiter,
    PasswordRecoveryRateLimiter,
    PasswordResetMailer,
    JwtConfig,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [JwtStrategy, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
