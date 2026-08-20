import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConnectedSocket, OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { allowedOrigins } from '../security-config';

@WebSocketGateway({ namespace: '/events', cors: { origin: allowedOrigins(), credentials: false }, maxHttpBufferSize: 64 * 1024, pingInterval: 20_000, pingTimeout: 10_000 })
export class EventsGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(EventsGateway.name);
  constructor(private readonly jwt: JwtService) {}
  handleConnection(@ConnectedSocket() client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      if (typeof token !== 'string' || token.length > 4_096) throw new Error('Invalid token');
      const payload = this.jwt.verify<{ organizationId: string; sub: string }>(token, { issuer: 'pulseguard', audience: 'pulseguard-api' });
      if (!payload.organizationId || !payload.sub) throw new Error('Invalid claims');
      void client.join(`org:${payload.organizationId}`);
    } catch { this.logger.warn('Rejected unauthenticated socket'); client.disconnect(); }
  }
  publish(organizationId: string, event: unknown) { this.server.to(`org:${organizationId}`).emit('event', event); }
  publishMetrics(organizationId: string, metrics: unknown) { this.server.to(`org:${organizationId}`).emit('metrics', metrics); }
}
