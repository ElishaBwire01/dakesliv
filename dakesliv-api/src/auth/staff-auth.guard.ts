import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

// TEMPORARY STUB - replace with real StaffAuthGuard when delivered.
@Injectable()
export class StaffAuthGuard implements CanActivate {
  canActivate(_ctx: ExecutionContext): boolean {
    throw new UnauthorizedException('Staff auth not yet installed');
  }
}

