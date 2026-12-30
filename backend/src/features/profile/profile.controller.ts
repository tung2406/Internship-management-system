import { Controller, Get, Header, UseGuards } from '@nestjs/common'
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../auth'
import { ProfileService } from './profile.service'

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get('me')
  @Header('Cache-Control', 'no-store')
  findMine(@CurrentUser() user: AuthUser) {
    return this.profile.findMine(user)
  }
}
