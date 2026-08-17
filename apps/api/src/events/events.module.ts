import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsGateway } from './events.gateway';
import { EventsService } from './events.service';
import { RedisService } from './redis.service';
@Module({ controllers: [EventsController], providers: [EventsService, EventsGateway, RedisService], exports: [EventsService, EventsGateway, RedisService] })
export class EventsModule {}
