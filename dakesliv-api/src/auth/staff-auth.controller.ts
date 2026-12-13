import { Body, Controller, Get, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { IsEmail, IsString } from 'class-validator';
import { StaffAuthService } from './staff-auth.service';
import { StaffAuthGuard } from './staff-auth.guard';
import { CurrentUser } from './current-user.decorator';

class StaffLoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

@Controller('staff/auth')
export class StaffAuthController {
  constructor(private readonly auth: StaffAuthService) {}

  @Post('login')
  login(@Body() dto: StaffLoginDto) {
    return this.auth.login(dto.email, dto.password);
  }

  @UseGuards(StaffAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: { id: string }) {
    const staff = await this.auth.findById(user.id);
    if (!staff) throw new UnauthorizedException();
    return {
      id: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
      businessUnitId: staff.businessUnitId,
    };
  }
}