import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
@Module({
  imports: [JwtModule.register({ global: true, secret: process.env.JWT_SECRET ?? 'development-only-secret', signOptions: { expiresIn: '8h' } })],
  controllers: [AuthController], providers: [AuthService, JwtAuthGuard, RolesGuard], exports: [JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
