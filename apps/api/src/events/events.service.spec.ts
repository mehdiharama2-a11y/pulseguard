import { ConflictException } from '@nestjs/common';
import { EventsService } from './events.service';
describe('EventsService', () => {
  it('maps database uniqueness violations to idempotency conflicts', async () => {
    const db = { tenantTransaction: jest.fn().mockRejectedValue({ code: '23505' }) } as any;
    const service = new EventsService(db);
    await expect(service.ingest('tenant', { idempotencyKey: 'same', type: 'system', source: 'test', latencyMs: 1, occurredAt: new Date().toISOString() })).rejects.toBeInstanceOf(ConflictException);
  });
});
