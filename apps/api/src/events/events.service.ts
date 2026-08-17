import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { DatabaseService } from '../prisma/database.service';
import { CreateEventDto } from './event.dto';

interface EventRow { id: string; organization_id: string; idempotency_key: string; type: string; source: string; latency_ms: number; status_code?: number; message?: string; metadata: object; occurred_at: Date; received_at: Date }
@Injectable()
export class EventsService {
  constructor(private readonly db: DatabaseService) {}

  async organizationFromApiKey(apiKey: string): Promise<string> {
    const rows = await this.db.systemQuery<{ id: string }>('SELECT id FROM organizations WHERE api_key_hash = crypt($1, api_key_hash)', [apiKey]);
    if (!rows[0]) throw new UnauthorizedException('Invalid API key');
    return rows[0].id;
  }

  async ingest(organizationId: string, dto: CreateEventDto) {
    try {
      const event = await this.db.tenantTransaction(organizationId, async (client) => {
        const result = await client.query<EventRow>(`INSERT INTO events
          (organization_id, idempotency_key, type, source, latency_ms, status_code, message, metadata, occurred_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
          [organizationId, dto.idempotencyKey, dto.type, dto.source, dto.latencyMs, dto.statusCode ?? null, dto.message ?? null, dto.metadata ?? {}, dto.occurredAt]);
        await client.query(`INSERT INTO audit_logs (organization_id, action, resource_type, resource_id, details)
          VALUES ($1, 'event.ingested', 'event', $2, $3)`, [organizationId, result.rows[0].id, { source: dto.source }]);
        await client.query(`INSERT INTO event_outbox (organization_id, event_id, payload)
          VALUES ($1, $2, $3)`, [organizationId, result.rows[0].id, { eventId: result.rows[0].id, organizationId }]);
        return result.rows[0];
      });
      return this.mapEvent(event);
    } catch (error: any) {
      if (error?.code === '23505') throw new ConflictException('Duplicate idempotency key');
      throw error;
    }
  }

  async list(organizationId: string, limit = 50) {
    return this.db.tenantTransaction(organizationId, async (client) => {
      const rows = (await client.query<EventRow & { is_anomaly?: boolean; risk_level?: string; z_score?: number }>(`
        SELECT e.*, a.is_anomaly, a.risk_level, a.z_score FROM events e
        LEFT JOIN anomaly_scores a ON a.event_id=e.id ORDER BY e.occurred_at DESC LIMIT $1`, [Math.min(limit, 200)])).rows;
      return rows.map((row) => ({ ...this.mapEvent(row), isAnomaly: row.is_anomaly, riskLevel: row.risk_level, zScore: row.z_score }));
    });
  }

  private mapEvent(row: EventRow) { return { id: row.id, idempotencyKey: row.idempotency_key, type: row.type, source: row.source, latencyMs: Number(row.latency_ms), statusCode: row.status_code, message: row.message, metadata: row.metadata, occurredAt: row.occurred_at, receivedAt: row.received_at }; }
}
