import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpException,
  HttpStatus,
  Ip,
  Post,
  Res,
} from '@nestjs/common'
import type { ServerResponse } from 'node:http'
import { AuthService } from './auth.service'
import { LoginDto } from './dto/login.dto'
import { LoginRateLimiter } from './login-rate-limiter'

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
    return result
  }
}
