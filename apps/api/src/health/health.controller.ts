import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../prisma/database.service';
import { RedisService } from '../events/redis.service';
@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService, private readonly redis: RedisService) {}
  @Get() async check() {
    const [database, redis] = await Promise.all([this.db.ping(), this.redis.ping()]);
    return { status: database && redis ? 'ok' : 'degraded', database, redis, timestamp: new Date().toISOString() };
  }
}
