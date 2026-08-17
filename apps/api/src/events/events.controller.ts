import { Controller, Get, Headers, ParseIntPipe, Post, Query, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateEventDto } from './event.dto';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Post()
  @ApiHeader({ name: 'x-api-key', required: true })
  async ingest(@Headers('x-api-key') apiKey: string, @Body() dto: CreateEventDto) {
    const organizationId = await this.events.organizationFromApiKey(apiKey);
    return this.events.ingest(organizationId, dto);
  }
  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'analyst', 'viewer')
  list(@CurrentUser() user: AuthUser, @Query('limit', new ParseIntPipe({ optional: true })) limit?: number) {
    return this.events.list(user.organizationId, limit);
  }
}
