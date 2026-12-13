import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { CostEntry } from './cost-entry.entity';
import { CostsService } from './costs.service';
import { CostsController } from './costs.controller';
import { StaffAuthGuard } from '../auth/staff-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([CostEntry]),
    JwtModule.register({ secret: process.env.JWT_SECRET }),
  ],
  controllers: [CostsController],
  providers: [CostsService, StaffAuthGuard],
  exports: [CostsService],
})
export class CostsModule {}