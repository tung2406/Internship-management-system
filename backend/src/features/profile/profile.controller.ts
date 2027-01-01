import { BadRequestException, Body, Controller, Get, Header, HttpCode, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { memoryStorage } from 'multer'
import { AvatarService } from '../accounts/avatar/avatar.service'
import { MAX_AVATAR_BYTES } from '../accounts/avatar/avatar-image'
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../auth'
import { ProfileService } from './profile.service'

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService, private readonly avatars: AvatarService) {}

  @Post('me/avatar')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseInterceptors(FileInterceptor('avatar', {
    storage: memoryStorage(),
    limits: { fileSize: MAX_AVATAR_BYTES, files: 1, fields: 0, parts: 2 },
  }))
  replaceAvatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    if (body && Object.keys(body).length) throw new BadRequestException('Chỉ nhận trường tệp avatar.')
    return this.avatars.replaceMine(Number(user.accountNo), file)
  }

  @Get('me/avatar')
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  readAvatar(@CurrentUser() user: AuthUser) {
    return this.avatars.readForAccount(Number(user.accountNo))
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  findMine(@CurrentUser() user: AuthUser) {
    return this.profile.findMine(user)
  }
}
