import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConnectedSocket, OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ namespace: '/events', cors: { origin: '*' } })
export class EventsGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(EventsGateway.name);
  constructor(private readonly jwt: JwtService) {}
  handleConnection(@ConnectedSocket() client: Socket) {
    try {
      const token = client.handshake.auth?.token as string;
      const payload = this.jwt.verify<{ organizationId: string }>(token);
      void client.join(`org:${payload.organizationId}`);
    } catch { this.logger.warn('Rejected unauthenticated socket'); client.disconnect(); }
  }
  publish(organizationId: string, event: unknown) { this.server.to(`org:${organizationId}`).emit('event', event); }
  publishMetrics(organizationId: string, metrics: unknown) { this.server.to(`org:${organizationId}`).emit('metrics', metrics); }
}
