import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Ip,
  Post,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import type { ServerResponse } from 'node:http'
import type { AuthSession, AuthUser } from './auth-user'
import { AuthService } from './auth.service'
import { CurrentUser } from './decorators/current-user.decorator'
import { ForgotPasswordDto } from './dto/forgot-password.dto'
import { LoginDto } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { ResetPasswordDto } from './dto/reset-password.dto'
import { JwtAuthGuard, readBearerToken } from './guards/jwt-auth.guard'
import { OriginGuard } from './guards/origin.guard'
import { LoginRateLimiter, PasswordRecoveryRateLimiter } from './login-rate-limiter'

function refreshCookie(token: string, maxAge?: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const lifetime = maxAge === undefined ? '' : `; Max-Age=${maxAge}`
  return `refreshToken=${token}; Path=/api/auth; HttpOnly; SameSite=Lax${secure}${lifetime}`
}

function readRefreshCookie(cookie?: string) {
  return /(?:^|;\s*)refreshToken=([^;]+)/.exec(cookie ?? '')?.[1]
}

function sendSession(response: ServerResponse, result: AuthSession) {
  const { accessToken, user, refreshToken, refreshExp, rememberMe } = result
  const remaining = refreshExp - Math.floor(Date.now() / 1000)
  const maxAge = rememberMe ? Math.min(7 * 24 * 60 * 60, remaining) : undefined
  response.setHeader('Set-Cookie', refreshCookie(refreshToken, maxAge))
  return { accessToken, user }
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limiter: LoginRateLimiter,
    private readonly recoveryLimiter: PasswordRecoveryRateLimiter,
  ) {}

  @Post('register')
  @Header('Cache-Control', 'no-store')
  register(@Body() input: RegisterDto) {
    return this.auth.register(input)
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  forgotPassword(
    @Body() input: ForgotPasswordDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    this.checkRecoveryLimit(response, ip, input.email)
    return this.auth.forgotPassword(input)
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  resetPassword(
    @Body() input: ResetPasswordDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    this.checkRecoveryLimit(response, ip)
    return this.auth.resetPassword(input)
  }

  private checkRecoveryLimit(response: ServerResponse, ip: string, email?: string) {
    const retryAfter = this.recoveryLimiter.consume(ip, email)
    if (retryAfter) {
      response.setHeader('Retry-After', retryAfter)
      throw new HttpException(
        `Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau ${retryAfter} giây.`,
        HttpStatus.TOO_MANY_REQUESTS,
      )
    }
  }

  @Post('login')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async login(
    @Body() input: LoginDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const retryAfter = this.limiter.consume(ip, input.email)
    if (retryAfter) {
      response.setHeader('Retry-After', retryAfter)
      throw new HttpException(
        `Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau ${retryAfter} giây.`,
        HttpStatus.TOO_MANY_REQUESTS,
      )
    }

    const result = await this.auth.login(input)
    this.limiter.resetEmail(input.email)
    return sendSession(response, result)
  }

  @Post('refresh-token')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async refreshToken(
    @Res({ passthrough: true }) response: ServerResponse,
    @Headers('cookie') cookie?: string,
  ) {
    const token = readRefreshCookie(cookie)
    if (!token) throw new UnauthorizedException('Thiếu Refresh Token.')
    return sendSession(response, await this.auth.refreshToken(token))
  }

  @Post('logout')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Res({ passthrough: true }) response: ServerResponse,
    @Headers('cookie') cookie?: string,
    @Headers('authorization') authorization?: string,
  ) {
    const cookieToken = readRefreshCookie(cookie)
    // A tab's Bearer token identifies its session even if another tab has signed in.
    if (authorization) {
      const clearCookie = await this.auth.logout(readBearerToken(authorization), 'access', cookieToken)
      if (clearCookie) response.setHeader('Set-Cookie', refreshCookie('', 0))
    } else {
      response.setHeader('Set-Cookie', refreshCookie('', 0))
      if (cookieToken) await this.auth.logout(cookieToken, 'refresh')
    }
    return { message: 'Đăng xuất thành công.' }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  me(@CurrentUser() user: AuthUser) {
    return user
  }
}
