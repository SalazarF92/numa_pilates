import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

interface AuthenticatedSocket extends Socket {
  user?: {
    userId: string;
    studioId: string;
    role: 'ADMIN' | 'INSTRUCTOR' | 'CLIENT';
  };
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:19006'],
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(private notificationsService: NotificationsService) {}

  /**
   * Cliente conecta ao WebSocket
   */
  async handleConnection(client: AuthenticatedSocket) {
    this.logger.log(`Cliente conectado: ${client.id}`);
  }

  /**
   * Cliente desconecta do WebSocket
   */
  async handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Cliente desconectado: ${client.id}`);

    if (client.user) {
      // Remover de todas as rooms
      const { studioId, role } = client.user;
      client.leave(`studio:${studioId}`);
      client.leave(`studio:${studioId}:${role.toLowerCase()}`);
      client.leave(`user:${client.user.userId}`);
    }
  }

  /**
   * Cliente entra nas rooms apropriadas após autenticação
   * Formato: { userId, studioId, role }
   */
  @SubscribeMessage('join')
  async handleJoin(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    data: {
      userId: string;
      studioId: string;
      role: 'ADMIN' | 'INSTRUCTOR' | 'CLIENT';
    },
  ) {
    try {
      // Salvar dados do usuário no socket
      client.user = data;

      // Entrar nas rooms
      const { studioId, role, userId } = data;

      // Room geral do estúdio
      await client.join(`studio:${studioId}`);

      // Room específica por role
      await client.join(`studio:${studioId}:${role.toLowerCase()}`);

      // Room individual do usuário
      await client.join(`user:${userId}`);

      this.logger.log(
        `Usuário ${userId} entrou nas rooms: studio:${studioId}, studio:${studioId}:${role.toLowerCase()}, user:${userId}`,
      );

      // Enviar notificações não lidas
      const unreadCount = await this.notificationsService.countUnread(userId);
      const unreadNotifications =
        await this.notificationsService.findUnreadByUser(userId);

      client.emit('joined', {
        success: true,
        rooms: [
          `studio:${studioId}`,
          `studio:${studioId}:${role.toLowerCase()}`,
          `user:${userId}`,
        ],
        unreadCount,
        unreadNotifications,
      });
    } catch (error) {
      this.logger.error(`Erro ao fazer join: ${error.message}`, error.stack);
      client.emit('error', { message: 'Erro ao conectar' });
    }
  }

  /**
   * Marca notificação como lida
   */
  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { notificationId: string },
  ) {
    try {
      if (!client.user) {
        return { success: false, message: 'Não autenticado' };
      }

      await this.notificationsService.markAsRead(
        data.notificationId,
        client.user.userId,
      );

      const unreadCount = await this.notificationsService.countUnread(
        client.user.userId,
      );

      return { success: true, unreadCount };
    } catch (error) {
      this.logger.error(
        `Erro ao marcar como lida: ${error.message}`,
        error.stack,
      );
      return { success: false, message: error.message };
    }
  }

  /**
   * Marca todas notificações como lidas
   */
  @SubscribeMessage('mark_all_read')
  async handleMarkAllRead(@ConnectedSocket() client: AuthenticatedSocket) {
    try {
      if (!client.user) {
        return { success: false, message: 'Não autenticado' };
      }

      await this.notificationsService.markAllAsRead(client.user.userId);

      return { success: true, unreadCount: 0 };
    } catch (error) {
      this.logger.error(
        `Erro ao marcar todas como lidas: ${error.message}`,
        error.stack,
      );
      return { success: false, message: error.message };
    }
  }

  /**
   * MÉTODOS PÚBLICOS PARA EMISSÃO DE EVENTOS
   */

  /**
   * Emite notificação de booking cancelado para admins do estúdio
   */
  emitBookingCancelled(studioId: string, data: any) {
    this.server.to(`studio:${studioId}:admin`).emit('booking:cancelled', data);
    this.logger.log(
      `Emitindo booking:cancelled para studio:${studioId}:admin`,
    );
  }

  /**
   * Emite notificação de novo booking criado para admins
   */
  emitBookingCreated(studioId: string, data: any) {
    this.server.to(`studio:${studioId}:admin`).emit('booking:created', data);
    this.logger.log(`Emitindo booking:created para studio:${studioId}:admin`);
  }

  /**
   * Emite notificação de vaga disponível para todos clientes do estúdio
   */
  emitSlotAvailable(studioId: string, data: any) {
    this.server.to(`studio:${studioId}:client`).emit('slot:available', data);
    this.logger.log(`Emitindo slot:available para studio:${studioId}:client`);
  }

  /**
   * Emite comunicado para todos do estúdio
   */
  emitAnnouncement(studioId: string, data: any) {
    this.server.to(`studio:${studioId}`).emit('announcement', data);
    this.logger.log(`Emitindo announcement para studio:${studioId}`);
  }

  /**
   * Emite notificação para usuário específico
   */
  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
    this.logger.log(`Emitindo ${event} para user:${userId}`);
  }
}
