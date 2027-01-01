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
import { CurrentSessionId, CurrentUser } from './decorators/current-user.decorator'
import { ChangePasswordDto } from './dto/change-password.dto'
import { ForgotPasswordDto } from './dto/forgot-password.dto'
import { LoginDto } from './dto/login.dto'
import { ResendOtpDto, VerifyOtpDto } from './dto/otp.dto'
import { RegisterDto } from './dto/register.dto'
import { ResetPasswordDto } from './dto/reset-password.dto'
import { JwtAuthGuard, readBearerToken } from './guards/jwt-auth.guard'
import { CookieOriginGuard, OriginGuard } from './guards/origin.guard'
import {
  LoginRateLimiter,
  OtpRateLimiter,
  PasswordChangeRateLimiter,
  PasswordRecoveryRateLimiter,
  RegistrationRateLimiter,
} from './login-rate-limiter'

function checkLimit(response: ServerResponse, retryAfter: number, action: string) {
  if (!retryAfter) return
  response.setHeader('Retry-After', retryAfter)
  throw new HttpException({
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    code: 'RATE_LIMITED',
    message: `Bạn đã ${action} quá nhiều lần. Vui lòng thử lại sau ${retryAfter} giây.`,
    retryAfter,
  }, HttpStatus.TOO_MANY_REQUESTS)
}

function refreshCookie(token: string, maxAge?: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const lifetime = maxAge === undefined ? '' : `; Max-Age=${maxAge}`
  return `refreshToken=${token}; Path=/api/auth; HttpOnly; SameSite=Lax${secure}${lifetime}`
}

function readRefreshCookie(cookie?: string) {
  return /(?:^|;\s*)refreshToken=([^;]+)/.exec(cookie ?? '')?.[1]
}

function setRefreshCookie(
  response: ServerResponse,
  { refreshToken, refreshExp, rememberMe }: Pick<AuthSession, 'refreshToken' | 'refreshExp' | 'rememberMe'>,
) {
  const remaining = refreshExp - Math.floor(Date.now() / 1000)
  const maxAge = rememberMe ? Math.min(7 * 24 * 60 * 60, remaining) : undefined
  response.setHeader('Set-Cookie', refreshCookie(refreshToken, maxAge))
}

function sendSession(response: ServerResponse, result: AuthSession) {
  const { accessToken, user } = result
  setRefreshCookie(response, result)
  return { accessToken, user }
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limiter: LoginRateLimiter,
    private readonly registrationLimiter: RegistrationRateLimiter,
    private readonly changeLimiter: PasswordChangeRateLimiter,
    private readonly recoveryLimiter: PasswordRecoveryRateLimiter,
    private readonly otpLimiter: OtpRateLimiter,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  register(
    @Body() input: RegisterDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    checkLimit(response, this.registrationLimiter.consume(ip, input.email), 'thử đăng ký')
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
    checkLimit(response, this.recoveryLimiter.consume(ip, input.email), 'yêu cầu')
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
    checkLimit(response, this.recoveryLimiter.consume(ip), 'yêu cầu')
    return this.auth.resetPassword(input)
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard, CookieOriginGuard)
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async changePassword(
    @CurrentUser() user: AuthUser,
    @CurrentSessionId() sessionId: string,
    @Body() input: ChangePasswordDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
    @Headers('cookie') cookie?: string,
  ) {
    checkLimit(response, this.changeLimiter.consume(ip, user.email), 'thử đổi mật khẩu')
    const { message, refresh } = await this.auth.changePassword(
      Number(user.accountNo), sessionId, input, readRefreshCookie(cookie),
    )
    if (!refresh) return { message }
    setRefreshCookie(response, refresh)
    return { message, rememberMe: refresh.rememberMe }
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
    checkLimit(response, this.limiter.consume(ip, input.email), 'thử đăng nhập')

    const result = await this.auth.login(input)
    if ('otpRequired' in result) return result
    this.limiter.resetEmail(input.email)
    return sendSession(response, result)
  }

  @Post('otp/send')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  resendOtp(
    @Body() input: ResendOtpDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    checkLimit(response, this.otpLimiter.consume(ip), 'yêu cầu OTP')
    return this.auth.resendOtp(input)
  }

  @Post('otp/verify')
  @UseGuards(OriginGuard)
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async verifyOtp(
    @Body() input: VerifyOtpDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    checkLimit(response, this.otpLimiter.consume(ip), 'xác thực OTP')
    const result = await this.auth.verifyOtp(input)
    if (!('accessToken' in result)) return result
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
