import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtModule } from '@nestjs/jwt'
import { AccountsModule } from '../accounts/accounts.module'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { LoginRateLimiter } from './login-rate-limiter'

@Module({
  imports: [
    AccountsModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET')?.trim()
        const expiresIn = Number(config.get<string>('JWT_EXPIRES_IN') || '3600')

        if (!secret || secret.length < 32) {
          throw new Error('JWT_SECRET must contain at least 32 characters.')
        }
        if (!Number.isSafeInteger(expiresIn) || expiresIn <= 0) {
          throw new Error('JWT_EXPIRES_IN must be a positive number of seconds.')
        }

        return { secret, signOptions: { expiresIn } }
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, LoginRateLimiter],
})
export class AuthModule {}
