import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Staff } from './staff.entity';

@Injectable()
export class StaffAuthService {
  constructor(
    @InjectRepository(Staff) private readonly staff: Repository<Staff>,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string) {
    const staff = await this.staff.findOneBy({ email: email.toLowerCase().trim() });
    if (!staff || !staff.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const ok = await bcrypt.compare(password, staff.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const token = await this.jwt.signAsync({
      sub: staff.id,
      email: staff.email,
      role: staff.role,
      type: 'staff',
    });
    return {
      token,
      staff: {
        id: staff.id,
        email: staff.email,
        name: staff.name,
        role: staff.role,
        businessUnitId: staff.businessUnitId,
      },
    };
  }

  async findById(id: string) {
    return this.staff.findOneByOrFail({ id });
  }
}