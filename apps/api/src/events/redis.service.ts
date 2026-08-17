import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', { maxRetriesPerRequest: null, lazyConnect: true });
  async ensureConnected() { if (this.client.status === 'wait') await this.client.connect(); }
  async ping() { try { await this.ensureConnected(); return (await this.client.ping()) === 'PONG'; } catch { return false; } }
  async onModuleDestroy() { if (this.client.status !== 'end') await this.client.quit(); }
}
