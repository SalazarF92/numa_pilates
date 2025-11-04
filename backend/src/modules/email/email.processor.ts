import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import * as nodemailer from 'nodemailer';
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
 * EmailProcessor
 * Responsável por PROCESSAR jobs da fila e ENVIAR emails
 * Roda em background, não bloqueia a aplicação
 */
@Processor('email')
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    // Configurar transporter do Nodemailer
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false, // true para 465, false para outros
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * Processa todos os tipos de email
   */
  @Process()
  async handleEmailJob(job: Job) {
    const { name, data } = job;

    this.logger.log(`Processando job de email: ${name}`);

    try {
      switch (name) {
        case EmailType.WELCOME:
          await this.sendWelcomeEmail(data as WelcomeEmailData);
          break;
        case EmailType.INVITE:
          await this.sendInviteEmail(data as InviteEmailData);
          break;
        case EmailType.BOOKING_CANCELLED:
          await this.sendBookingCancelledEmail(data as BookingCancelledEmailData);
          break;
        case EmailType.REMINDER_24H:
          await this.sendReminder24hEmail(data as Reminder24hEmailData);
          break;
        case EmailType.REMINDER_2H:
          await this.sendReminder2hEmail(data as Reminder2hEmailData);
          break;
        case EmailType.CREDITS_EXPIRING:
          await this.sendCreditsExpiringEmail(data as CreditsExpiringEmailData);
          break;
        case EmailType.ANNOUNCEMENT:
          await this.sendAnnouncementEmail(data as AnnouncementEmailData);
          break;
        default:
          this.logger.warn(`Tipo de email desconhecido: ${name}`);
      }

      this.logger.log(`Email ${name} enviado com sucesso para ${data.to}`);
    } catch (error) {
      this.logger.error(`Erro ao enviar email ${name}:`, error);
      throw error; // BullMQ vai retentar automaticamente
    }
  }

  /**
   * 1. Welcome Email
   */
  private async sendWelcomeEmail(data: WelcomeEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3498db; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 30px; background: #3498db; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>Bem-vindo(a), ${data.userName}! 👋</h2>
            <p>Sua conta foi criada com sucesso no ${data.studioName}.</p>
            <p>Você já pode fazer login e começar a agendar suas aulas de Pilates!</p>
            <a href="${data.loginUrl}" class="button">Fazer Login</a>
          </div>
          <div class="footer">
            <p>Este é um email automático, por favor não responda.</p>
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `Bem-vindo ao ${data.studioName}!`,
      html,
    });
  }

  /**
   * 2. Invite Email
   */
  private async sendInviteEmail(data: InviteEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3498db; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 30px; background: #3498db; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>Você foi convidado! 🎉</h2>
            <p><strong>${data.inviterName}</strong> convidou você para fazer parte do ${data.studioName} como <strong>${data.role}</strong>.</p>
            <p>Clique no botão abaixo para aceitar o convite e criar sua conta:</p>
            <a href="${data.inviteUrl}" class="button">Aceitar Convite</a>
          </div>
          <div class="footer">
            <p>Este convite expira em 7 dias.</p>
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `Convite para ${data.studioName}`,
      html,
    });
  }

  /**
   * 3. Booking Cancelled Email
   */
  private async sendBookingCancelledEmail(data: BookingCancelledEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #e74c3c; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>Aula Cancelada ❌</h2>
            <p><strong>${data.studentName}</strong> cancelou a aula de:</p>
            <p><strong>Data:</strong> ${data.date}</p>
            <p><strong>Horário:</strong> ${data.time}</p>
            <p>Uma vaga foi liberada para esta aula. Os alunos serão notificados automaticamente.</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `Aula cancelada - ${data.date} às ${data.time}`,
      html,
    });
  }

  /**
   * 4. Reminder 24h Email
   */
  private async sendReminder24hEmail(data: Reminder24hEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #f39c12; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>Lembrete: Aula Amanhã! ⏰</h2>
            <p>Olá, <strong>${data.studentName}</strong>!</p>
            <p>Lembrete de que você tem uma aula de Pilates agendada para:</p>
            <p><strong>Data:</strong> ${data.date}</p>
            <p><strong>Horário:</strong> ${data.time}</p>
            <p><strong>Instrutor(a):</strong> ${data.instructorName}</p>
            <p>Até lá! 💪</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `Lembrete: Aula amanhã às ${data.time}`,
      html,
    });
  }

  /**
   * 5. Reminder 2h Email
   */
  private async sendReminder2hEmail(data: Reminder2hEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #e67e22; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>Sua aula é daqui a 2 horas! 🏃‍♀️</h2>
            <p>Olá, <strong>${data.studentName}</strong>!</p>
            <p>Sua aula de Pilates começa em 2 horas:</p>
            <p><strong>Horário:</strong> ${data.time}</p>
            <p><strong>Instrutor(a):</strong> ${data.instructorName}</p>
            <p><strong>Local:</strong> ${data.studioAddress}</p>
            <p>Não se esqueça de trazer uma garrafa de água! 💧</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `Sua aula é daqui a 2 horas! - ${data.time}`,
      html,
    });
  }

  /**
   * 6. Credits Expiring Email
   */
  private async sendCreditsExpiringEmail(data: CreditsExpiringEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #e74c3c; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>Atenção: Créditos Expirando! ⚠️</h2>
            <p>Olá, <strong>${data.studentName}</strong>!</p>
            <p>Você tem <strong>${data.creditsCount} crédito(s)</strong> que expiram em <strong>${data.expiresAt}</strong>.</p>
            <p>Não perca! Agende suas aulas antes que expire.</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `Atenção: Seus créditos expiram em ${data.expiresAt}`,
      html,
    });
  }

  /**
   * 7. Announcement Email
   */
  private async sendAnnouncementEmail(data: AnnouncementEmailData) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #9b59b6; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; color: #888; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${data.studioName}</h1>
          </div>
          <div class="content">
            <h2>${data.title} 📢</h2>
            <p>Olá, <strong>${data.userName}</strong>!</p>
            <p>${data.message}</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 ${data.studioName}. Todos os direitos reservados.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"${data.studioName}" <${process.env.SMTP_FROM}>`,
      to: data.to,
      subject: `${data.studioName}: ${data.title}`,
      html,
    });
  }
}
