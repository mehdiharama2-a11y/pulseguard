import { createParamDecorator, ExecutionContext } from '@nestjs/common';
export interface AuthUser { sub: string; organizationId: string; email: string; role: 'admin' | 'analyst' | 'viewer' }
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user);
