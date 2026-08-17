export type EventType = 'transaction' | 'error' | 'latency' | 'system';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type UserRole = 'admin' | 'analyst' | 'viewer';

export interface PulseEvent {
  id?: string;
  idempotencyKey: string;
  type: EventType;
  source: string;
  latencyMs: number;
  statusCode?: number;
  message?: string;
  metadata?: Record<string, unknown>;
  occurredAt: string;
}

export interface LiveEvent extends PulseEvent {
  id: string;
  receivedAt: string;
  isAnomaly?: boolean;
  riskLevel?: RiskLevel;
  zScore?: number;
}

export interface DashboardMetrics {
  eventsPerSecond: number;
  latencyP99: number;
  errorRate: number;
  anomalyCount: number;
  workerStatus: 'healthy' | 'degraded' | 'offline';
}
