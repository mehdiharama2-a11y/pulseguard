import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { jwtSecret } from '../security-config';
@Module({
  imports: [JwtModule.register({ global: true, secret: jwtSecret(), signOptions: { expiresIn: '30m', issuer: 'pulseguard', audience: 'pulseguard-api' }, verifyOptions: { issuer: 'pulseguard', audience: 'pulseguard-api' } })],
  controllers: [AuthController], providers: [AuthService, JwtAuthGuard, RolesGuard], exports: [JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
