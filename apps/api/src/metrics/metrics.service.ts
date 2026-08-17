import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../prisma/database.service';
import { RedisService } from '../events/redis.service';
@Injectable()
export class MetricsService {
  constructor(private readonly db: DatabaseService, private readonly redis: RedisService) {}
  async dashboard(organizationId: string) {
    return this.db.tenantTransaction(organizationId, async (client) => {
      const { rows } = await client.query(`SELECT
        COUNT(*) FILTER (WHERE received_at > now() - interval '60 seconds') / 60.0 AS events_per_second,
        COALESCE(percentile_cont(0.99) WITHIN GROUP (ORDER BY latency_ms) FILTER (WHERE received_at > now() - interval '15 minutes'), 0) AS latency_p99,
        COALESCE(100.0 * COUNT(*) FILTER (WHERE (status_code >= 500 OR type='error') AND received_at > now() - interval '15 minutes') / NULLIF(COUNT(*) FILTER (WHERE received_at > now() - interval '15 minutes'), 0), 0) AS error_rate,
        (SELECT COUNT(*) FROM anomaly_scores WHERE is_anomaly AND scored_at > now() - interval '15 minutes') AS anomaly_count
        FROM events`);
      const redisHealthy = await this.redis.ping();
      return { eventsPerSecond: Number(rows[0].events_per_second), latencyP99: Number(rows[0].latency_p99), errorRate: Number(rows[0].error_rate), anomalyCount: Number(rows[0].anomaly_count), workerStatus: redisHealthy ? 'healthy' : 'offline' };
    });
  }
}
