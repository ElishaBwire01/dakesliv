import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class StaffAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const auth: string | undefined = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Staff session required.');
    }
    try {
      const payload = await this.jwt.verifyAsync(auth.slice(7));
      if (payload.type !== 'staff') {
        throw new UnauthorizedException('Not a staff token.');
      }
      req.user = { id: payload.sub, email: payload.email, role: payload.role, type: 'staff' };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired staff session.');
    }
  }
}