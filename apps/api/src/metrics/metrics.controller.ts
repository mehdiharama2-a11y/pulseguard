import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { MetricsService } from './metrics.service';
@ApiTags('metrics') @ApiBearerAuth() @UseGuards(JwtAuthGuard)
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}
  @Get() dashboard(@CurrentUser() user: AuthUser) { return this.metrics.dashboard(user.organizationId); }
}
