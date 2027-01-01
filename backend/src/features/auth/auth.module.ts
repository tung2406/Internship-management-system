import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AccountsModule } from '../accounts/accounts.module'
import { MailModule } from '../mail/mail.module'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { LoginSession } from './entities/login-session.entity'
import { Otp } from './entities/otp.entity'
import { PasswordReset } from './entities/password-reset.entity'
import { JwtAuthGuard } from './guards/jwt-auth.guard'
import { RolesGuard } from './guards/roles.guard'
import { JwtConfig } from './jwt.config'
import { JwtStrategy } from './jwt.strategy'
import {
  LoginRateLimiter,
  OtpRateLimiter,
  PasswordChangeRateLimiter,
  PasswordRecoveryRateLimiter,
  RegistrationRateLimiter,
} from './login-rate-limiter'
import { OtpService } from './otp.service'

@Module({
  imports: [
    AccountsModule,
    MailModule,
    TypeOrmModule.forFeature([LoginSession, PasswordReset, Otp]),
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    LoginRateLimiter,
    RegistrationRateLimiter,
    PasswordChangeRateLimiter,
    PasswordRecoveryRateLimiter,
    OtpRateLimiter,
    OtpService,
    JwtConfig,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [JwtStrategy, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
