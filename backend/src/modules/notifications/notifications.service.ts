import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Cria uma notificação no banco de dados
   */
  async create(studioId: string, dto: CreateNotificationDto) {
    return this.prisma.notification.create({
      data: {
        studioId,
        userId: dto.userId,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        metadata: dto.metadata || {},
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });
  }

  /**
   * Busca notificações do usuário (com paginação)
   */
  async findByUser(userId: string, limit = 50) {
    try {
      const notifications = await this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });

      return notifications;
    } catch (error) {
      this.logger.error(`Erro ao buscar notificações do usuário ${userId}:`, error);
      return []; // Retorna array vazio em caso de erro
    }
  }

  /**
   * Busca notificações não lidas do usuário
   */
  async findUnreadByUser(userId: string) {
    return this.prisma.notification.findMany({
      where: {
        userId,
        read: false,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Marca notificação como lida
   */
  async markAsRead(notificationId: string, userId: string) {
    // Validar que a notificação pertence ao usuário
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notificação não encontrada');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        read: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Marca todas notificações do usuário como lidas
   */
  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        read: false,
      },
      data: {
        read: true,
        readAt: new Date(),
      },
    });
  }

  /**
   * Conta notificações não lidas
   */
  async countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: {
        userId,
        read: false,
      },
    });
  }

  /**
   * Helper: Cria notificação de cancelamento de booking
   */
  async notifyBookingCancelled(
    studioId: string,
    adminId: string,
    studentName: string,
    date: Date,
    time: string,
    bookingId: string,
  ) {
    return this.create(studioId, {
      userId: adminId,
      type: NotificationType.BOOKING_CANCELLED,
      title: 'Aula Cancelada',
      message: `${studentName} cancelou a aula de ${date.toLocaleDateString('pt-BR')} às ${time}`,
      metadata: {
        bookingId,
        date: date.toISOString(),
        time,
      },
    });
  }

  /**
   * Helper: Cria notificação de novo booking de reposição
   */
  async notifyBookingCreated(
    studioId: string,
    adminId: string,
    studentName: string,
    date: Date,
    time: string,
    bookingId: string,
  ) {
    return this.create(studioId, {
      userId: adminId,
      type: NotificationType.BOOKING_CREATED,
      title: 'Nova Reposição Agendada',
      message: `${studentName} agendou reposição para ${date.toLocaleDateString('pt-BR')} às ${time}`,
      metadata: {
        bookingId,
        date: date.toISOString(),
        time,
      },
    });
  }
}
