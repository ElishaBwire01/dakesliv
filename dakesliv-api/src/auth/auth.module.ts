import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Staff } from './staff.entity';
import { StaffAuthService } from './staff-auth.service';
import { StaffAuthController } from './staff-auth.controller';
import { StaffAuthGuard } from './staff-auth.guard';
import { User } from './user.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { OtpStoreService } from './otp-store.service';
import { MailService } from './mail.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Staff, User]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '30d' },
    }),
  ],
  controllers: [AuthController, StaffAuthController],
  providers: [
    AuthService,
    OtpStoreService,
    MailService,
    JwtAuthGuard,
    StaffAuthService,
    StaffAuthGuard,
  ],
  exports: [AuthService, StaffAuthService],
})
export class AuthModule {}