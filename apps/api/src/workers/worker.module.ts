import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { EventWorker } from './event.worker';
import { OutboxPublisher } from './outbox.publisher';
@Module({ imports: [EventsModule], providers: [EventWorker, OutboxPublisher] })
export class WorkerModule {}
