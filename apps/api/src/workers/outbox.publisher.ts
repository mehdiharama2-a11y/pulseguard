import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DatabaseService } from '../prisma/database.service';
import { RedisService } from '../events/redis.service';

@Injectable()
export class OutboxPublisher {
  private readonly logger = new Logger(OutboxPublisher.name);
  private busy = false;
  constructor(private readonly db: DatabaseService, private readonly redis: RedisService) {}

  @Cron(CronExpression.EVERY_SECOND)
  async publishPending() {
    if (this.busy || !(await this.redis.ping())) return;
    this.busy = true;
    try {
      const organizations = await this.db.systemQuery<{ id: string }>('SELECT id FROM organizations');
      for (const organization of organizations) {
        const rows = await this.db.tenantTransaction(organization.id, async (client) =>
          (await client.query<{ id: string; event_id: string }>(`SELECT id, event_id FROM event_outbox
            WHERE published_at IS NULL AND available_at <= now() ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 50`)).rows,
        );
        for (const row of rows) {
          try {
            await this.redis.client.xadd('pulseguard:events', '*', 'eventId', row.event_id, 'organizationId', organization.id, 'attempt', '0');
            await this.db.tenantTransaction(organization.id, async (client) =>
              client.query('UPDATE event_outbox SET published_at=now(), last_error=NULL WHERE id=$1', [row.id]),
            );
          } catch (error: any) {
            await this.db.tenantTransaction(organization.id, async (client) =>
              client.query(`UPDATE event_outbox SET attempts=attempts+1, last_error=$2,
                available_at=now() + make_interval(secs => LEAST(60, power(2, attempts)::int)) WHERE id=$1`, [row.id, String(error?.message)]),
            );
          }
        }
      }
    } catch (error: any) { this.logger.error(`Outbox publisher failed: ${error?.message}`); }
    finally { this.busy = false; }
  }
}
