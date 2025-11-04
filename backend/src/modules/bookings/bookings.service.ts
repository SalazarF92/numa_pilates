import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { BookingStatus, BookingType, UserRole } from '@prisma/client';
import { StudentPlansService } from '../student-plans/student-plans.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { PushNotificationsService } from '../push-notifications/push-notifications.service';
import { EmailService } from '../email/email.service';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly studentPlansService: StudentPlansService,
    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,
    @Inject(forwardRef(() => NotificationsGateway))
    private readonly notificationsGateway: NotificationsGateway,
    private readonly pushNotificationsService: PushNotificationsService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Cria uma nova reserva (booking)
   *
   * Validações:
   * 1. Schedule existe e pertence ao estúdio
   * 2. Verificar capacidade disponível
   * 3. Aluno tem plano ativo e válido
   * 4. Aluno não excedeu limite semanal de aulas
   * 5. Data corresponde ao dayOfWeek do schedule
   * 6. Data não está no passado
   * 7. Aluno não tem conflito de horário
   * 8. Se MAKEUP, verificar créditos disponíveis
   */
  async create(
    createBookingDto: CreateBookingDto,
    studioId: string,
    currentUserId: string,
  ) {
    const { scheduleId, studentId, date, bookingType } = createBookingDto;

    // Determinar o studentId (se não fornecido, usa o usuário logado)
    const finalStudentId = studentId || currentUserId;

    // 1. Verificar se o schedule existe e pertence ao estúdio
    const schedule = await this.prisma.schedule.findUnique({
      where: { id: scheduleId },
      include: {
        instructor: true,
        studio: true,
      },
    });

    if (!schedule) {
      throw new NotFoundException('Schedule não encontrado');
    }

    if (schedule.studioId !== studioId) {
      throw new ForbiddenException('Schedule não pertence a este estúdio');
    }

    if (!schedule.isActive) {
      throw new BadRequestException('Schedule está inativo');
    }

    // 2. Verificar capacidade disponível
    const bookingDate = new Date(date);
    const existingBookingsCount = await this.prisma.booking.count({
      where: {
        scheduleId,
        date: bookingDate,
        status: {
          in: [BookingStatus.CONFIRMED],
        },
      },
    });

    if (existingBookingsCount >= schedule.maxCapacity) {
      throw new ConflictException(
        'Não há vagas disponíveis para este horário',
      );
    }

    // 3. Verificar se o aluno existe e pertence ao estúdio
    const student = await this.prisma.user.findUnique({
      where: { id: finalStudentId },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    if (student.studioId !== studioId) {
      throw new ForbiddenException('Aluno não pertence a este estúdio');
    }

    if (student.role !== UserRole.CLIENT) {
      throw new BadRequestException(
        'Reservas só podem ser feitas para usuários com role CLIENT',
      );
    }

    if (!student.isActive) {
      throw new BadRequestException('Aluno está inativo');
    }

    // 4. Verificar se o aluno tem plano ativo e válido
    const hasValidPlan =
      await this.studentPlansService.hasValidPlan(finalStudentId);

    if (!hasValidPlan) {
      throw new BadRequestException(
        'Aluno não possui plano ativo ou o plano expirou',
      );
    }

    const activePlan =
      await this.studentPlansService.getActivePlan(finalStudentId);

    if (!activePlan) {
      throw new BadRequestException('Não foi possível recuperar o plano ativo');
    }

    // 5. Validar data corresponde ao dayOfWeek do schedule
    const bookingDayOfWeek = bookingDate.getDay();

    if (bookingDayOfWeek !== schedule.dayOfWeek) {
      const dayNames = [
        'Domingo',
        'Segunda-feira',
        'Terça-feira',
        'Quarta-feira',
        'Quinta-feira',
        'Sexta-feira',
        'Sábado',
      ];
      throw new BadRequestException(
        `A data ${date} é ${dayNames[bookingDayOfWeek]}, mas o schedule é para ${dayNames[schedule.dayOfWeek]}`,
      );
    }

    // 6. Verificar se a data não está no passado
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    bookingDate.setHours(0, 0, 0, 0);

    if (bookingDate < today) {
      throw new BadRequestException('Não é possível criar reserva para data passada');
    }

    // 7. Verificar limite semanal de aulas
    const weekLimitExceeded = await this.hasExceededWeeklyLimit(
      finalStudentId,
      bookingDate,
      activePlan.classesPerWeek,
    );

    if (weekLimitExceeded) {
      throw new ConflictException(
        `Aluno já atingiu o limite de ${activePlan.classesPerWeek} aulas por semana`,
      );
    }

    // 8. Verificar conflitos de horário para o aluno na mesma data
    const hasConflict = await this.hasTimeConflict(
      finalStudentId,
      scheduleId,
      bookingDate,
    );

    if (hasConflict) {
      throw new ConflictException(
        'Aluno já possui outra reserva neste horário',
      );
    }

    // 9. Se MAKEUP, verificar créditos disponíveis (placeholder - será implementado no módulo MakeupCredits)
    const finalBookingType = bookingType || BookingType.REGULAR;

    if (finalBookingType === BookingType.MAKEUP) {
      // TODO: Implementar verificação de créditos quando o módulo MakeupCredit for criado
      // Por enquanto, permitir MAKEUP livremente
    }

    // 10. Calcular canCancelUntil (2 horas antes da aula)
    const canCancelUntil = this.calculateCancellationDeadline(
      bookingDate,
      schedule.startTime,
    );

    // 11. Criar a reserva
    const booking = await this.prisma.booking.create({
      data: {
        studioId,
        scheduleId,
        studentId: finalStudentId,
        date: bookingDate,
        bookingType: finalBookingType,
        status: BookingStatus.CONFIRMED,
        canCancelUntil,
      },
      include: {
        schedule: {
          include: {
            instructor: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // 12. Se for MAKEUP, enviar notificações para admins
    if (finalBookingType === BookingType.MAKEUP) {
      try {
        const admins = await this.prisma.user.findMany({
          where: { studioId, role: UserRole.ADMIN, isActive: true },
          select: { id: true },
        });

        for (const admin of admins) {
          await this.notificationsService.notifyBookingCreated(
            studioId,
            admin.id,
            booking.student.name,
            booking.date,
            booking.schedule.startTime,
            booking.id,
          );
        }

        // Emitir evento WebSocket
        this.notificationsGateway.emitBookingCreated(studioId, {
          bookingId: booking.id,
          studentName: booking.student.name,
          date: booking.date,
          time: booking.schedule.startTime,
        });
      } catch (error) {
        console.error('Erro ao enviar notificações de novo booking:', error);
      }
    }

    return booking;
  }

  /**
   * Lista todas as reservas do estúdio com filtros opcionais
   */
  async findAll(
    studioId: string,
    filters?: {
      studentId?: string;
      scheduleId?: string;
      date?: string;
      status?: BookingStatus;
      bookingType?: BookingType;
    },
  ) {
    const where: any = {
      studioId,
    };

    if (filters?.studentId) {
      where.studentId = filters.studentId;
    }

    if (filters?.scheduleId) {
      where.scheduleId = filters.scheduleId;
    }

    if (filters?.date) {
      where.date = new Date(filters.date);
    }

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.bookingType) {
      where.bookingType = filters.bookingType;
    }

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        schedule: {
          include: {
            instructor: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'desc' }],
    });

    return bookings;
  }

  /**
   * Busca uma reserva por ID com validação de tenant
   */
  async findOne(id: string, studioId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        schedule: {
          include: {
            instructor: {
              select: {
                id: true,
                name: true,
                email: true,
                instructorLevel: true,
              },
            },
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        markedByUser: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Reserva não encontrada');
    }

    if (booking.studioId !== studioId) {
      throw new ForbiddenException('Reserva não pertence a este estúdio');
    }

    return booking;
  }

  /**
   * Atualiza uma reserva (status, presença, etc)
   */
  async update(
    id: string,
    updateBookingDto: UpdateBookingDto,
    studioId: string,
    currentUserId: string,
  ) {
    // Verificar se a reserva existe e pertence ao estúdio
    const booking = await this.findOne(id, studioId);

    const { status, attended, cancellationReason } = updateBookingDto;

    // Validações específicas por campo
    if (status === BookingStatus.CANCELLED) {
      // Verificar se ainda pode cancelar
      const now = new Date();
      if (now > booking.canCancelUntil) {
        throw new BadRequestException(
          'Prazo para cancelamento expirado. Não é mais possível cancelar esta reserva.',
        );
      }

      // Atualizar com cancelamento
      const cancelledBooking = await this.prisma.booking.update({
        where: { id },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancellationReason: cancellationReason || 'Cancelado pelo usuário',
        },
        include: {
          schedule: {
            include: {
              instructor: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          student: {
            select: {
              id: true,
              name: true,
            },
          },
          studio: {
            select: {
              id: true,
              users: {
                where: { role: UserRole.ADMIN, isActive: true },
                select: { id: true },
              },
            },
          },
        },
      });

      // Enviar notificações para todos os admins
      try {
        for (const admin of cancelledBooking.studio.users) {
          await this.notificationsService.notifyBookingCancelled(
            studioId,
            admin.id,
            cancelledBooking.student.name,
            cancelledBooking.date,
            cancelledBooking.schedule.startTime,
            cancelledBooking.id,
          );
        }

        // Emitir evento WebSocket
        this.notificationsGateway.emitBookingCancelled(studioId, {
          bookingId: cancelledBooking.id,
          studentName: cancelledBooking.student.name,
          date: cancelledBooking.date,
          time: cancelledBooking.schedule.startTime,
        });

        // Emitir evento de vaga disponível para clientes
        this.notificationsGateway.emitSlotAvailable(studioId, {
          scheduleId: cancelledBooking.schedule.id,
          date: cancelledBooking.date,
          time: cancelledBooking.schedule.startTime,
        });

        // Enviar Push Notifications
        // 1. Para admins (aula cancelada)
        await this.pushNotificationsService.sendBookingCancelledToAdmins(
          studioId,
          {
            studentName: cancelledBooking.student.name,
            date: cancelledBooking.date.toISOString().split('T')[0],
            time: cancelledBooking.schedule.startTime,
            bookingId: cancelledBooking.id,
          },
        );

        // 2. Para clientes (vaga disponível)
        await this.pushNotificationsService.sendSlotAvailableToClients(
          studioId,
          {
            date: cancelledBooking.date.toISOString().split('T')[0],
            time: cancelledBooking.schedule.startTime,
            scheduleId: cancelledBooking.schedule.id,
          },
        );

        // 3. Enviar Emails (via Queue)
        // Buscar emails dos admins
        const adminsWithEmail = await this.prisma.user.findMany({
          where: {
            studioId,
            role: UserRole.ADMIN,
            isActive: true,
          },
          select: {
            email: true,
          },
        });

        // Buscar nome do estúdio
        const studio = await this.prisma.studio.findUnique({
          where: { id: studioId },
          select: { name: true },
        });

        // Enviar email para cada admin
        for (const admin of adminsWithEmail) {
          await this.emailService.sendBookingCancelledEmail({
            to: admin.email,
            studentName: cancelledBooking.student.name,
            date: cancelledBooking.date.toISOString().split('T')[0],
            time: cancelledBooking.schedule.startTime,
            studioName: studio?.name || 'Pilates Studio',
          });
        }
      } catch (error) {
        console.error('Erro ao enviar notificações:', error);
      }

      return cancelledBooking;
    }

    // Atualizar presença
    if (attended !== undefined) {
      if (booking.status !== BookingStatus.CONFIRMED) {
        throw new BadRequestException(
          'Só é possível marcar presença em reservas com status CONFIRMED',
        );
      }

      const updateData: any = {
        attended,
        markedBy: currentUserId,
      };

      if (attended) {
        updateData.attendedAt = new Date();
        updateData.status = BookingStatus.COMPLETED;
      }

      return await this.prisma.booking.update({
        where: { id },
        data: updateData,
        include: {
          schedule: {
            include: {
              instructor: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          student: {
            select: {
              id: true,
              name: true,
            },
          },
          markedByUser: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    }

    // Atualizar status genérico (outros status além de CANCELLED)
    if (status) {
      return await this.prisma.booking.update({
        where: { id },
        data: { status },
        include: {
          schedule: {
            include: {
              instructor: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          student: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    }

    throw new BadRequestException('Nenhuma atualização válida fornecida');
  }

  /**
   * Cancela uma reserva (wrapper para update com validação)
   */
  async cancel(
    id: string,
    studioId: string,
    currentUserId: string,
    cancellationReason?: string,
  ) {
    return await this.update(
      id,
      {
        status: BookingStatus.CANCELLED,
        cancellationReason,
      },
      studioId,
      currentUserId,
    );
  }

  /**
   * Remove uma reserva (soft delete ou hard delete - por enquanto hard)
   * Apenas ADMINs podem deletar
   */
  async remove(id: string, studioId: string) {
    const booking = await this.findOne(id, studioId);

    // Não permitir deletar bookings já completadas (opcional)
    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException(
        'Não é possível deletar reservas já completadas',
      );
    }

    await this.prisma.booking.delete({
      where: { id },
    });

    return { message: 'Reserva deletada com sucesso' };
  }

  // ==================== HELPER METHODS ====================

  /**
   * Verifica se o aluno excedeu o limite semanal de aulas
   */
  private async hasExceededWeeklyLimit(
    studentId: string,
    bookingDate: Date,
    classesPerWeek: number,
  ): Promise<boolean> {
    // Calcular início e fim da semana (domingo a sábado)
    const startOfWeek = new Date(bookingDate);
    const dayOfWeek = startOfWeek.getDay();
    startOfWeek.setDate(startOfWeek.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    // Contar bookings confirmadas na semana
    const bookingsThisWeek = await this.prisma.booking.count({
      where: {
        studentId,
        date: {
          gte: startOfWeek,
          lte: endOfWeek,
        },
        status: {
          in: [BookingStatus.CONFIRMED],
        },
      },
    });

    return bookingsThisWeek >= classesPerWeek;
  }

  /**
   * Verifica se o aluno tem conflito de horário na mesma data
   */
  private async hasTimeConflict(
    studentId: string,
    scheduleId: string,
    bookingDate: Date,
  ): Promise<boolean> {
    // Buscar schedule atual para comparar horários
    const currentSchedule = await this.prisma.schedule.findUnique({
      where: { id: scheduleId },
    });

    if (!currentSchedule) {
      throw new NotFoundException('Schedule não encontrado');
    }

    // Buscar todas as reservas do aluno na mesma data
    const existingBookings = await this.prisma.booking.findMany({
      where: {
        studentId,
        date: bookingDate,
        status: {
          in: [BookingStatus.CONFIRMED],
        },
      },
      include: {
        schedule: true,
      },
    });

    // Verificar sobreposição de horários
    for (const booking of existingBookings) {
      const existingSchedule = booking.schedule;

      const overlap = this.hasTimeOverlap(
        currentSchedule.startTime,
        currentSchedule.endTime,
        existingSchedule.startTime,
        existingSchedule.endTime,
      );

      if (overlap) {
        return true;
      }
    }

    return false;
  }

  /**
   * Verifica se dois intervalos de tempo se sobrepõem
   */
  private hasTimeOverlap(
    start1: string,
    end1: string,
    start2: string,
    end2: string,
  ): boolean {
    const start1Minutes = this.timeToMinutes(start1);
    const end1Minutes = this.timeToMinutes(end1);
    const start2Minutes = this.timeToMinutes(start2);
    const end2Minutes = this.timeToMinutes(end2);

    // Overlap occurs if:
    // start1 < end2 AND end1 > start2
    return start1Minutes < end2Minutes && end1Minutes > start2Minutes;
  }

  /**
   * Converte horário "HH:MM" para minutos
   */
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Calcula o prazo limite para cancelamento (2 horas antes da aula)
   */
  private calculateCancellationDeadline(
    date: Date,
    startTime: string,
  ): Date {
    const [hours, minutes] = startTime.split(':').map(Number);

    const classDateTime = new Date(date);
    classDateTime.setHours(hours, minutes, 0, 0);

    // 2 horas antes
    const deadline = new Date(classDateTime);
    deadline.setHours(deadline.getHours() - 2);

    return deadline;
  }
}
