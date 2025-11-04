import { Injectable, Logger } from '@nestjs/common';
import Expo, { ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { PrismaService } from '../prisma/prisma.service';
import { SendPushDto } from './dto/send-push.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class PushNotificationsService {
  private readonly logger = new Logger(PushNotificationsService.name);
  private expo: Expo;

  constructor(private prisma: PrismaService) {
    this.expo = new Expo();
  }

  /**
   * Envia push notification para um usuário específico
   */
  async sendToUser(userId: string, notification: SendPushDto): Promise<ExpoPushTicket[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        expoPushToken: true,
        name: true,
        email: true
      },
    });

    if (!user?.expoPushToken) {
      this.logger.log(`Usuário ${userId} não tem token de push`);
      return [];
    }

    this.logger.log(`Enviando push para ${user.name} (${user.email})`);
    return this.send([user.expoPushToken], notification);
  }

  /**
   * Envia push notification para múltiplos usuários
   */
  async sendToMultiple(
    userIds: string[],
    notification: SendPushDto,
  ): Promise<ExpoPushTicket[]> {
    const users = await this.prisma.user.findMany({
      where: {
        id: { in: userIds },
        expoPushToken: { not: null },
        isActive: true,
      },
      select: { expoPushToken: true },
    });

    const tokens = users
      .map((u) => u.expoPushToken)
      .filter((token): token is string => Boolean(token));

    if (tokens.length === 0) {
      this.logger.log('Nenhum usuário com token válido');
      return [];
    }

    this.logger.log(`Enviando push para ${tokens.length} usuários`);
    return this.send(tokens, notification);
  }

  /**
   * Envia push notification para todos os usuários do estúdio
   * Opcionalmente filtra por roles
   */
  async sendToStudio(
    studioId: string,
    notification: SendPushDto,
    options?: {
      roles?: UserRole[];
    },
  ): Promise<ExpoPushTicket[]> {
    const whereClause: any = {
      studioId,
      expoPushToken: { not: null },
      isActive: true,
    };

    if (options?.roles) {
      whereClause.role = { in: options.roles };
    }

    const users = await this.prisma.user.findMany({
      where: whereClause,
      select: { expoPushToken: true, name: true },
    });

    const tokens = users
      .map((u) => u.expoPushToken)
      .filter((token): token is string => Boolean(token));

    if (tokens.length === 0) {
      this.logger.log(`Nenhum usuário no estúdio ${studioId} com token válido`);
      return [];
    }

    this.logger.log(
      `Enviando push para ${tokens.length} usuários do estúdio ${studioId}`,
    );
    return this.send(tokens, notification);
  }

  /**
   * Método privado que faz o envio real para o Expo Push Service
   */
  private async send(
    tokens: string[],
    notification: SendPushDto,
  ): Promise<ExpoPushTicket[]> {
    // Filtrar tokens válidos
    const validTokens = tokens.filter((token) =>
      Expo.isExpoPushToken(token),
    );

    if (validTokens.length === 0) {
      this.logger.warn('Nenhum token válido para enviar');
      return [];
    }

    // Criar mensagens
    const messages: ExpoPushMessage[] = validTokens.map((token) => ({
      to: token,
      sound: 'default',
      title: notification.title,
      body: notification.body,
      data: notification.data || {},
      priority: 'high',
      channelId: 'default',
    }));

    // Expo recomenda enviar em chunks de 100
    const chunks = this.expo.chunkPushNotifications(messages);
    const tickets: ExpoPushTicket[] = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
        this.logger.log(`Chunk de ${chunk.length} notificações enviado`);
      } catch (error) {
        this.logger.error('Erro ao enviar chunk de push:', error);
      }
    }

    // Verificar tickets com erro
    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];

      if (ticket.status === 'error') {
        this.logger.error(
          `Erro no ticket ${i}: ${ticket.message}`,
          ticket.details,
        );

        // Se token inválido, limpar do banco
        if (
          ticket.details?.error === 'DeviceNotRegistered' ||
          ticket.details?.error === 'InvalidCredentials'
        ) {
          await this.removeInvalidToken(validTokens[i]);
        }
      }
    }

    const successCount = tickets.filter((t) => t.status === 'ok').length;
    const errorCount = tickets.filter((t) => t.status === 'error').length;

    this.logger.log(
      `Push notifications enviadas: ${successCount} sucesso, ${errorCount} erro`,
    );

    return tickets;
  }

  /**
   * Remove token inválido do banco de dados
   */
  private async removeInvalidToken(token: string): Promise<void> {
    try {
      const result = await this.prisma.user.updateMany({
        where: { expoPushToken: token },
        data: { expoPushToken: null },
      });

      if (result.count > 0) {
        this.logger.log(`Token inválido removido do banco: ${token}`);
      }
    } catch (error) {
      this.logger.error('Erro ao remover token inválido:', error);
    }
  }

  /**
   * Helpers para tipos comuns de notificações
   */

  async sendBookingCancelledToAdmins(
    studioId: string,
    data: {
      studentName: string;
      date: string;
      time: string;
      bookingId: string;
    },
  ) {
    return this.sendToStudio(
      studioId,
      {
        title: 'Aula Cancelada',
        body: `${data.studentName} cancelou aula de ${data.date} às ${data.time}`,
        data: {
          type: 'BOOKING_CANCELLED',
          bookingId: data.bookingId,
          date: data.date,
        },
      },
      { roles: [UserRole.ADMIN] },
    );
  }

  async sendSlotAvailableToClients(
    studioId: string,
    data: {
      date: string;
      time: string;
      scheduleId: string;
    },
  ) {
    return this.sendToStudio(
      studioId,
      {
        title: 'Vaga Disponível',
        body: `Nova vaga liberada para ${data.date} às ${data.time}!`,
        data: {
          type: 'SLOT_AVAILABLE',
          scheduleId: data.scheduleId,
          date: data.date,
        },
      },
      { roles: [UserRole.CLIENT] },
    );
  }

  async sendReminderToStudent(
    userId: string,
    data: {
      date: string;
      time: string;
      instructorName: string;
      bookingId: string;
    },
  ) {
    return this.sendToUser(userId, {
      title: 'Lembrete de Aula',
      body: `Sua aula com ${data.instructorName} é amanhã às ${data.time}`,
      data: {
        type: 'REMINDER',
        bookingId: data.bookingId,
        date: data.date,
      },
    });
  }

  async sendCreditsExpiringToStudent(
    userId: string,
    data: {
      creditsCount: number;
      expiresAt: string;
    },
  ) {
    return this.sendToUser(userId, {
      title: 'Créditos Expirando',
      body: `Você tem ${data.creditsCount} crédito(s) que expiram em ${data.expiresAt}`,
      data: {
        type: 'CREDITS_EXPIRING',
        creditsCount: data.creditsCount,
        expiresAt: data.expiresAt,
      },
    });
  }

  async sendAnnouncementToStudio(
    studioId: string,
    data: {
      title: string;
      message: string;
    },
  ) {
    return this.sendToStudio(studioId, {
      title: data.title,
      body: data.message,
      data: {
        type: 'ANNOUNCEMENT',
      },
    });
  }
}
