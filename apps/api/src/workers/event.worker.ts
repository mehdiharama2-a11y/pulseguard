import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DatabaseService } from '../prisma/database.service';
import { EventsGateway } from '../events/events.gateway';
import { RedisService } from '../events/redis.service';

@Injectable()
export class EventWorker implements OnModuleInit {
  private readonly logger = new Logger(EventWorker.name);
  private busy = false;
  private readonly group = 'api-workers';
  private readonly consumer = `worker-${process.pid}`;
  constructor(private readonly redis: RedisService, private readonly db: DatabaseService, private readonly gateway: EventsGateway) {}
  async onModuleInit() {
    try {
      await this.redis.ensureConnected();
      await this.redis.client.xgroup('CREATE', 'pulseguard:events', this.group, '0', 'MKSTREAM');
    } catch (error: any) { if (!String(error?.message).includes('BUSYGROUP')) this.logger.warn(`Redis unavailable: ${error?.message}`); }
  }
  @Cron(CronExpression.EVERY_SECOND)
  async poll() {
    if (this.busy || !(await this.redis.ping())) return;
    this.busy = true;
    try {
      await this.releaseDueRetries();
      const claimed = await this.redis.client.xautoclaim('pulseguard:events', this.group, this.consumer, 30_000, '0-0', 'COUNT', 10) as any;
      for (const [messageId, fields] of claimed?.[1] ?? []) await this.process(messageId, fields);
      const messages = await this.redis.client.xreadgroup('GROUP', this.group, this.consumer, 'COUNT', 10, 'STREAMS', 'pulseguard:events', '>') as any;
      for (const [, entries] of messages ?? []) for (const [messageId, fields] of entries) await this.process(messageId, fields);
    } catch (error: any) { this.logger.error(error?.message); }
    finally { this.busy = false; }
  }
  private async releaseDueRetries() {
    const entries = await this.redis.client.zrangebyscore('pulseguard:retries', 0, Date.now(), 'LIMIT', 0, 25);
    for (const serialized of entries) {
      if (!(await this.redis.client.zrem('pulseguard:retries', serialized))) continue;
      const retry = JSON.parse(serialized) as { eventId: string; organizationId: string; attempt: number };
      await this.redis.client.xadd('pulseguard:events', '*', 'eventId', retry.eventId, 'organizationId', retry.organizationId, 'attempt', String(retry.attempt));
    }
  }
  private async process(messageId: string, fields: string[]) {
    const data = Object.fromEntries(Array.from({ length: fields.length / 2 }, (_, i) => [fields[i * 2], fields[i * 2 + 1]]));
    const attempt = Number(data.attempt ?? 0);
    try {
      const event = await this.db.tenantTransaction(data.organizationId, async (client) => (await client.query('SELECT * FROM events WHERE id=$1', [data.eventId])).rows[0]);
      if (!event) throw new Error('Event not found');
      const response = await fetch(`${process.env.ANALYTICS_URL ?? 'http://localhost:8000'}/analyze`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eventId: event.id, organizationId: event.organization_id, latencyMs: Number(event.latency_ms), statusCode: event.status_code, eventType: event.type }) });
      if (!response.ok) throw new Error(`Analytics returned ${response.status}`);
      const score = await response.json() as { zScore: number; isAnomaly: boolean; riskLevel: string };
      await this.db.tenantTransaction(data.organizationId, async (client) => {
        await client.query(`INSERT INTO anomaly_scores (event_id, organization_id, z_score, is_anomaly, risk_level) VALUES ($1,$2,$3,$4,$5)
          ON CONFLICT (event_id) DO UPDATE SET z_score=EXCLUDED.z_score,is_anomaly=EXCLUDED.is_anomaly,risk_level=EXCLUDED.risk_level,scored_at=now()`, [event.id, data.organizationId, score.zScore, score.isAnomaly, score.riskLevel]);
        await client.query('UPDATE events SET processed_at=now() WHERE id=$1', [event.id]);
      });
      this.gateway.publish(data.organizationId, { id: event.id, type: event.type, source: event.source, latencyMs: Number(event.latency_ms), statusCode: event.status_code, occurredAt: event.occurred_at, ...score });
      await this.redis.client.xack('pulseguard:events', this.group, messageId);
    } catch (error: any) {
      await this.redis.client.xack('pulseguard:events', this.group, messageId);
      if (attempt < 3) {
        const retry = JSON.stringify({ eventId: data.eventId, organizationId: data.organizationId, attempt: attempt + 1 });
        await this.redis.client.zadd('pulseguard:retries', Date.now() + 1000 * 2 ** attempt, retry);
      }
      else {
        await this.redis.client.xadd('pulseguard:dead-letter', '*', 'eventId', data.eventId, 'organizationId', data.organizationId, 'error', String(error?.message));
        await this.db.tenantTransaction(data.organizationId, async (client) => client.query('INSERT INTO dead_letters (organization_id,event_id,payload,error,attempts) VALUES ($1,$2,$3,$4,$5)', [data.organizationId, data.eventId, data, String(error?.message), attempt]));
      }
    }
  }
}
