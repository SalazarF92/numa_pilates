import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import {
  EmailType,
  WelcomeEmailData,
  InviteEmailData,
  BookingCancelledEmailData,
  Reminder24hEmailData,
  Reminder2hEmailData,
  CreditsExpiringEmailData,
  AnnouncementEmailData,
} from './dto/email-jobs.dto';

/**
 * EmailService
 * Responsável por ADICIONAR jobs na fila de email
 * Não envia emails diretamente - apenas enfileira
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @InjectQueue('email') private emailQueue: Queue,
  ) {}

  /**
   * 1. Welcome Email - Quando usuário é criado
   */
  async sendWelcomeEmail(data: WelcomeEmailData) {
    try {
      await this.emailQueue.add(EmailType.WELCOME, data, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      });
      this.logger.log(`Welcome email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar welcome email:', error);
    }
  }

  /**
   * 2. Invite Email - Quando usuário é convidado
   */
  async sendInviteEmail(data: InviteEmailData) {
    try {
      await this.emailQueue.add(EmailType.INVITE, data, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      });
      this.logger.log(`Invite email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar invite email:', error);
    }
  }

  /**
   * 3. Booking Cancelled - Quando aluno cancela aula
   */
  async sendBookingCancelledEmail(data: BookingCancelledEmailData) {
    try {
      await this.emailQueue.add(EmailType.BOOKING_CANCELLED, data, {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      });
      this.logger.log(`Booking cancelled email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar booking cancelled email:', error);
    }
  }

  /**
   * 4. Reminder 24h - Lembrete 24h antes da aula
   */
  async sendReminder24hEmail(data: Reminder24hEmailData) {
    try {
      await this.emailQueue.add(EmailType.REMINDER_24H, data, {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 10000,
        },
      });
      this.logger.log(`Reminder 24h email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar reminder 24h email:', error);
    }
  }

  /**
   * 5. Reminder 2h - Lembrete 2h antes da aula
   */
  async sendReminder2hEmail(data: Reminder2hEmailData) {
    try {
      await this.emailQueue.add(EmailType.REMINDER_2H, data, {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 10000,
        },
      });
      this.logger.log(`Reminder 2h email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar reminder 2h email:', error);
    }
  }

  /**
   * 6. Credits Expiring - Créditos prestes a expirar
   */
  async sendCreditsExpiringEmail(data: CreditsExpiringEmailData) {
    try {
      await this.emailQueue.add(EmailType.CREDITS_EXPIRING, data, {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 10000,
        },
      });
      this.logger.log(`Credits expiring email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar credits expiring email:', error);
    }
  }

  /**
   * 7. Announcement - Comunicado geral
   */
  async sendAnnouncementEmail(data: AnnouncementEmailData) {
    try {
      await this.emailQueue.add(EmailType.ANNOUNCEMENT, data, {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 10000,
        },
      });
      this.logger.log(`Announcement email enfileirado para ${data.to}`);
    } catch (error) {
      this.logger.error('Erro ao enfileirar announcement email:', error);
    }
  }
}
