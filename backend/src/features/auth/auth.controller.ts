import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Ip,
  Post,
  Put,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import type { ServerResponse } from 'node:http'
import type { AuthUser } from './auth-user'
import { AuthService } from './auth.service'
import { CurrentUser } from './decorators/current-user.decorator'
import { LoginDto } from './dto/login.dto'
import { RefreshTokenDto } from './dto/refresh-token.dto'
import { JwtAuthGuard, readBearerToken } from './guards/jwt-auth.guard'
import { LoginRateLimiter } from './login-rate-limiter'

function refreshCookie(token: string, maxAge?: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  const lifetime = maxAge === undefined ? '' : `; Max-Age=${maxAge}`
  return `refreshToken=${token}; Path=/api/auth; HttpOnly; SameSite=Lax${secure}${lifetime}`
}

function readRefreshCookie(cookie?: string) {
  return /(?:^|;\s*)refreshToken=([^;]+)/.exec(cookie ?? '')?.[1]
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limiter: LoginRateLimiter,
  ) {}

  @Post('login')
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
    // Web clients choose a session cookie or seven days with the existing remember-me option.
    if (input.rememberMe === undefined) return result
    const { refreshToken, ...session } = result
    const maxAge = input.rememberMe ? 7 * 24 * 60 * 60 : undefined
    response.setHeader('Set-Cookie', refreshCookie(refreshToken, maxAge))
    return session
  }

  @Put('refresh_token')
  @Header('Cache-Control', 'no-store')
  refreshToken(@Body() input: RefreshTokenDto, @Headers('cookie') cookie?: string) {
    const token = input.refreshToken ?? readRefreshCookie(cookie)
    if (!token) throw new UnauthorizedException('Thiếu Refresh Token.')
    return this.auth.refreshToken(token)
  }

  @Delete('logout')
  @Header('Cache-Control', 'no-store')
  async logout(
    @Body() input: RefreshTokenDto,
    @Res({ passthrough: true }) response: ServerResponse,
    @Headers('cookie') cookie?: string,
    @Headers('authorization') authorization?: string,
  ) {
    const cookieToken = readRefreshCookie(cookie)
    // A tab's Bearer token identifies its session even if another tab has signed in.
    const refreshToken = input.refreshToken ?? (authorization ? undefined : cookieToken)
    const clearCookie = refreshToken !== undefined
      ? await this.auth.logout(refreshToken, 'refresh', cookieToken)
      : await this.auth.logout(readBearerToken(authorization), 'access', cookieToken)
    if (clearCookie) response.setHeader('Set-Cookie', refreshCookie('', 0))
    return { message: 'Đăng xuất thành công.' }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  me(@CurrentUser() user: AuthUser) {
    return user
  }
}
