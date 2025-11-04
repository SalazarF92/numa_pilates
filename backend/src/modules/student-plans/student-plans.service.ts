import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStudentPlanDto } from './dto/create-student-plan.dto';
import { UpdateStudentPlanDto } from './dto/update-student-plan.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class StudentPlansService {
  constructor(private prisma: PrismaService) {}

  /**
   * Cria um novo plano para um aluno
   */
  async create(createDto: CreateStudentPlanDto, studioId: string) {
    // 1. Verificar se student existe e pertence ao estúdio
    const student = await this.prisma.user.findUnique({
      where: { id: createDto.studentId },
    });

    if (!student) {
      throw new NotFoundException('Aluno não encontrado');
    }

    if (student.studioId !== studioId) {
      throw new ForbiddenException(
        'Aluno não pertence a este estúdio (tenant isolation)',
      );
    }

    if (student.role !== UserRole.CLIENT) {
      throw new BadRequestException(
        'Planos só podem ser criados para usuários com role CLIENT',
      );
    }

    // 2. Verificar se já existe um plano ativo para este aluno
    const existingActivePlan = await this.prisma.studentPlan.findFirst({
      where: {
        studentId: createDto.studentId,
        isActive: true,
      },
    });

    if (existingActivePlan) {
      throw new ConflictException(
        'Aluno já possui um plano ativo. Desative o plano atual antes de criar um novo.',
      );
    }

    // 3. Validar datas
    const startDate = new Date(createDto.startDate);
    const endDate = createDto.endDate ? new Date(createDto.endDate) : null;

    if (endDate && endDate <= startDate) {
      throw new BadRequestException('endDate deve ser maior que startDate');
    }

    // 4. Se houver schedules recorrentes, validar
    let validatedSchedules: any[] | null = null;
    if (createDto.recurringScheduleIds && createDto.recurringScheduleIds.length > 0) {
      validatedSchedules = await this.validateRecurringSchedules(
        createDto.recurringScheduleIds,
        studioId,
      );
    }

    // 5. Criar plano (com ou sem recorrência)
    try {
      const result = await this.prisma.$transaction(async (prisma) => {
        // Criar StudentPlan
        const plan = await prisma.studentPlan.create({
          data: {
            studentId: createDto.studentId,
            classesPerWeek: createDto.classesPerWeek,
            makeupCreditsPerMonth: createDto.makeupCreditsPerMonth,
            startDate,
            endDate,
          },
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
                cpf: true,
              },
            },
          },
        });

        let bookingsCreated = 0;

        // Se houver schedules recorrentes, criar RecurringSchedule e Bookings
        if (validatedSchedules && validatedSchedules.length > 0) {
          const recurringSchedulesData: any[] = [];
          const allBookings: any[] = [];

          for (const schedule of validatedSchedules) {
            // Criar RecurringSchedule
            const recurringSchedule = await prisma.recurringSchedule.create({
              data: {
                studentPlanId: plan.id,
                scheduleId: schedule.id,
              },
            });

            recurringSchedulesData.push(recurringSchedule);

            // Calcular datas para este schedule
            const dates = this.calculateRecurringDates(
              startDate,
              endDate,
              schedule.dayOfWeek,
            );

            // Preparar bookings para este schedule
            for (const date of dates) {
              const canCancelUntil = new Date(date);
              const [hours, minutes] = schedule.startTime.split(':');
              canCancelUntil.setHours(
                parseInt(hours, 10),
                parseInt(minutes, 10),
                0,
                0,
              );
              canCancelUntil.setHours(canCancelUntil.getHours() - 2); // 2h antes

              allBookings.push({
                studioId,
                scheduleId: schedule.id,
                studentId: createDto.studentId,
                date,
                canCancelUntil,
                isRecurring: true,
                recurringScheduleId: recurringSchedule.id,
              });
            }
          }

          // Criar todos os bookings em massa
          if (allBookings.length > 0) {
            await prisma.booking.createMany({
              data: allBookings,
            });
            bookingsCreated = allBookings.length;
          }
        }

        return { plan, bookingsCreated };
      });

      return {
        ...result.plan,
        bookingsCreated: result.bookingsCreated,
        message:
          result.bookingsCreated > 0
            ? `Plano criado com sucesso. ${result.bookingsCreated} aulas agendadas automaticamente.`
            : 'Plano criado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao criar plano:', error);
      throw new InternalServerErrorException(
        'Erro ao criar plano. Tente novamente.',
      );
    }
  }

  /**
   * Lista todos os planos do estúdio
   * Filtros opcionais: studentId, isActive
   */
  async findAll(studioId: string, studentId?: string, isActive?: boolean) {
    const where: any = {
      student: {
        studioId,
      },
    };

    if (studentId) {
      where.studentId = studentId;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const plans = await this.prisma.studentPlan.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      total: plans.length,
      plans,
    };
  }

  /**
   * Busca um plano por ID (com validação de tenant)
   */
  async findOne(id: string, studioId: string) {
    const plan = await this.prisma.studentPlan.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            cpf: true,
            phone: true,
            studioId: true,
          },
        },
      },
    });

    if (!plan) {
      throw new NotFoundException('Plano não encontrado');
    }

    // Validar tenant isolation
    if (plan.student.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este plano',
      );
    }

    // Calcular informações adicionais
    const today = new Date();
    const isExpired = plan.endDate ? new Date(plan.endDate) < today : false;
    const isValid = plan.isActive && !isExpired;

    return {
      ...plan,
      isExpired,
      isValid,
    };
  }

  /**
   * Atualiza um plano (com validação de tenant)
   */
  async update(id: string, updateDto: UpdateStudentPlanDto, studioId: string) {
    // Verificar se plano existe e pertence ao estúdio
    const plan = await this.prisma.studentPlan.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            studioId: true,
          },
        },
      },
    });

    if (!plan) {
      throw new NotFoundException('Plano não encontrado');
    }

    if (plan.student.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para atualizar este plano',
      );
    }

    // Validar datas se estiverem sendo atualizadas
    if (updateDto.startDate || updateDto.endDate) {
      const startDate = updateDto.startDate
        ? new Date(updateDto.startDate)
        : plan.startDate;
      const endDate = updateDto.endDate ? new Date(updateDto.endDate) : plan.endDate;

      if (endDate && endDate <= startDate) {
        throw new BadRequestException('endDate deve ser maior que startDate');
      }
    }

    try {
      const updatedPlan = await this.prisma.studentPlan.update({
        where: { id },
        data: {
          classesPerWeek: updateDto.classesPerWeek,
          makeupCreditsPerMonth: updateDto.makeupCreditsPerMonth,
          startDate: updateDto.startDate ? new Date(updateDto.startDate) : undefined,
          endDate: updateDto.endDate ? new Date(updateDto.endDate) : undefined,
          isActive: updateDto.isActive,
        },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return {
        ...updatedPlan,
        message: 'Plano atualizado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao atualizar plano:', error);
      throw new InternalServerErrorException(
        'Erro ao atualizar plano. Tente novamente.',
      );
    }
  }

  /**
   * Desativa um plano
   */
  async remove(id: string, studioId: string) {
    // Verificar se plano existe e pertence ao estúdio
    const plan = await this.prisma.studentPlan.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            studioId: true,
          },
        },
      },
    });

    if (!plan) {
      throw new NotFoundException('Plano não encontrado');
    }

    if (plan.student.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para desativar este plano',
      );
    }

    try {
      await this.prisma.studentPlan.update({
        where: { id },
        data: { isActive: false },
      });

      return {
        message: 'Plano desativado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao desativar plano:', error);
      throw new InternalServerErrorException(
        'Erro ao desativar plano. Tente novamente.',
      );
    }
  }

  /**
   * Verifica se um aluno tem plano ativo e válido
   * (útil para validação no Bookings Module)
   */
  async hasValidPlan(studentId: string): Promise<boolean> {
    const plan = await this.prisma.studentPlan.findFirst({
      where: {
        studentId,
        isActive: true,
      },
    });

    if (!plan) {
      return false;
    }

    const today = new Date();
    const isExpired = plan.endDate ? new Date(plan.endDate) < today : false;

    return !isExpired;
  }

  /**
   * Obtém o plano ativo de um aluno
   * (útil para validação no Bookings Module)
   */
  async getActivePlan(studentId: string) {
    const plan = await this.prisma.studentPlan.findFirst({
      where: {
        studentId,
        isActive: true,
      },
    });

    if (!plan) {
      return null;
    }

    const today = new Date();
    const isExpired = plan.endDate ? new Date(plan.endDate) < today : false;

    if (isExpired) {
      return null;
    }

    return plan;
  }

  /**
   * Valida schedules recorrentes
   * Verifica que:
   * - Todos os schedules existem
   * - Todos pertencem ao mesmo studioId
   * - Não há conflitos de horário entre eles
   */
  private async validateRecurringSchedules(
    scheduleIds: string[],
    studioId: string,
  ) {
    // Buscar todos os schedules de uma vez
    const schedules = await this.prisma.schedule.findMany({
      where: {
        id: { in: scheduleIds },
        isActive: true,
      },
    });

    // Verificar se todos os schedules foram encontrados
    if (schedules.length !== scheduleIds.length) {
      const foundIds = schedules.map((s) => s.id);
      const notFound = scheduleIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(
        `Schedules não encontrados: ${notFound.join(', ')}`,
      );
    }

    // Verificar se todos pertencem ao mesmo estúdio
    const wrongStudio = schedules.find((s) => s.studioId !== studioId);
    if (wrongStudio) {
      throw new ForbiddenException(
        `Schedule ${wrongStudio.id} não pertence a este estúdio (tenant isolation)`,
      );
    }

    // Verificar conflitos de horário (mesmo dia, horários sobrepostos)
    for (let i = 0; i < schedules.length; i++) {
      for (let j = i + 1; j < schedules.length; j++) {
        const s1 = schedules[i];
        const s2 = schedules[j];

        // Se são no mesmo dia
        if (s1.dayOfWeek === s2.dayOfWeek) {
          // Verificar se horários se sobrepõem
          const [s1StartHour, s1StartMin] = s1.startTime.split(':').map(Number);
          const [s1EndHour, s1EndMin] = s1.endTime.split(':').map(Number);
          const [s2StartHour, s2StartMin] = s2.startTime.split(':').map(Number);
          const [s2EndHour, s2EndMin] = s2.endTime.split(':').map(Number);

          const s1Start = s1StartHour * 60 + s1StartMin;
          const s1End = s1EndHour * 60 + s1EndMin;
          const s2Start = s2StartHour * 60 + s2StartMin;
          const s2End = s2EndHour * 60 + s2EndMin;

          // Verifica sobreposição
          if (s1Start < s2End && s2Start < s1End) {
            const dayNames = [
              'Domingo',
              'Segunda',
              'Terça',
              'Quarta',
              'Quinta',
              'Sexta',
              'Sábado',
            ];
            throw new BadRequestException(
              `Conflito de horário: ambos os schedules são na ${dayNames[s1.dayOfWeek]} com horários sobrepostos (${s1.startTime}-${s1.endTime} e ${s2.startTime}-${s2.endTime})`,
            );
          }
        }
      }
    }

    return schedules;
  }

  /**
   * Calcula todas as datas de um schedule recorrente
   * baseado no startDate, endDate e dayOfWeek do schedule
   */
  private calculateRecurringDates(
    startDate: Date,
    endDate: Date | null,
    dayOfWeek: number,
  ): Date[] {
    const dates: Date[] = [];

    // Se não houver endDate, usar 1 ano a partir do startDate
    const finalDate = endDate || new Date(startDate.getTime() + 365 * 24 * 60 * 60 * 1000);

    // Começar do startDate
    let currentDate = new Date(startDate);

    // Encontrar a primeira ocorrência do dayOfWeek a partir do startDate
    while (currentDate.getDay() !== dayOfWeek) {
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Adicionar todas as ocorrências até o endDate
    while (currentDate <= finalDate) {
      // Adicionar esta data
      dates.push(new Date(currentDate));

      // Avançar 7 dias (próxima semana)
      currentDate.setDate(currentDate.getDate() + 7);
    }

    return dates;
  }

  /**
   * Lista todos os bookings recorrentes de um plano
   */
  async getRecurringBookings(planId: string, studioId: string) {
    // Verificar se plano existe e pertence ao estúdio
    const plan = await this.findOne(planId, studioId);

    const recurringBookings = await this.prisma.booking.findMany({
      where: {
        studioId,
        studentId: plan.student.id,
        isRecurring: true,
        recurringSchedule: {
          studentPlanId: planId,
        },
      },
      include: {
        schedule: {
          select: {
            id: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            instructor: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        date: 'asc',
      },
    });

    // Agrupar por schedule
    const groupedBySchedule = recurringBookings.reduce((acc, booking) => {
      const scheduleId = booking.scheduleId;
      if (!acc[scheduleId]) {
        acc[scheduleId] = {
          schedule: booking.schedule,
          bookings: [],
        };
      }
      acc[scheduleId].bookings.push(booking);
      return acc;
    }, {});

    return {
      total: recurringBookings.length,
      bySchedule: Object.values(groupedBySchedule),
      allBookings: recurringBookings,
    };
  }

  /**
   * Adiciona novo horário recorrente a um plano existente
   * Cria bookings para as datas restantes do plano
   */
  async addRecurringSchedule(
    planId: string,
    scheduleId: string,
    studioId: string,
  ) {
    // Verificar se plano existe e pertence ao estúdio
    const plan = await this.findOne(planId, studioId);

    if (!plan.isActive) {
      throw new BadRequestException('Não é possível adicionar horários a um plano inativo');
    }

    // Buscar schedules recorrentes já existentes no plano
    const existingRecurringSchedules = await this.prisma.recurringSchedule.findMany({
      where: {
        studentPlanId: planId,
        isActive: true,
      },
      include: {
        schedule: true,
      },
    });

    // Montar array com todos os scheduleIds (existentes + novo) para validar conflitos
    const existingScheduleIds = existingRecurringSchedules.map((rs) => rs.scheduleId);
    const allScheduleIds = [...existingScheduleIds, scheduleId];

    // Validar schedule (verifica existência, tenant isolation E conflitos de horário)
    const validatedSchedules = await this.validateRecurringSchedules(
      allScheduleIds,
      studioId,
    );

    // O novo schedule é sempre o último do array retornado
    const schedule = validatedSchedules.find((s) => s.id === scheduleId);

    if (!schedule) {
      throw new InternalServerErrorException(
        'Erro ao validar schedule. Schedule não encontrado após validação.',
      );
    }

    // Verificar se já existe este recurring schedule
    const existingRecurring = await this.prisma.recurringSchedule.findUnique({
      where: {
        studentPlanId_scheduleId: {
          studentPlanId: planId,
          scheduleId,
        },
      },
    });

    if (existingRecurring) {
      throw new ConflictException('Este horário já está configurado como recorrente para este plano');
    }

    // Criar RecurringSchedule e bookings
    try {
      const result = await this.prisma.$transaction(async (prisma) => {
        // Criar RecurringSchedule
        const recurringSchedule = await prisma.recurringSchedule.create({
          data: {
            studentPlanId: planId,
            scheduleId,
          },
        });

        // Calcular datas (a partir de hoje até o endDate do plano)
        const today = new Date();
        const startDate = plan.startDate > today ? plan.startDate : today;
        const dates = this.calculateRecurringDates(
          startDate,
          plan.endDate,
          schedule!.dayOfWeek,
        );

        // Preparar bookings
        const bookings = dates.map((date) => {
          const canCancelUntil = new Date(date);
          const [hours, minutes] = schedule!.startTime.split(':');
          canCancelUntil.setHours(
            parseInt(hours, 10),
            parseInt(minutes, 10),
            0,
            0,
          );
          canCancelUntil.setHours(canCancelUntil.getHours() - 2); // 2h antes

          return {
            studioId,
            scheduleId,
            studentId: plan.student.id,
            date,
            canCancelUntil,
            isRecurring: true,
            recurringScheduleId: recurringSchedule.id,
          };
        });

        // Criar bookings
        if (bookings.length > 0) {
          await prisma.booking.createMany({
            data: bookings,
          });
        }

        return { recurringSchedule, bookingsCreated: bookings.length };
      });

      return {
        message: `Horário recorrente adicionado com sucesso. ${result.bookingsCreated} aulas agendadas.`,
        recurringSchedule: result.recurringSchedule,
        bookingsCreated: result.bookingsCreated,
      };
    } catch (error) {
      console.error('Erro ao adicionar horário recorrente:', error);
      throw new InternalServerErrorException(
        'Erro ao adicionar horário recorrente. Tente novamente.',
      );
    }
  }

  /**
   * Remove horário recorrente de um plano
   * Cancela todos os bookings futuros deste horário
   */
  async removeRecurringSchedule(
    planId: string,
    scheduleId: string,
    studioId: string,
  ) {
    // Verificar se plano existe e pertence ao estúdio
    await this.findOne(planId, studioId);

    // Verificar se recurring schedule existe
    const recurringSchedule = await this.prisma.recurringSchedule.findUnique({
      where: {
        studentPlanId_scheduleId: {
          studentPlanId: planId,
          scheduleId,
        },
      },
    });

    if (!recurringSchedule) {
      throw new NotFoundException('Horário recorrente não encontrado para este plano');
    }

    try {
      const result = await this.prisma.$transaction(async (prisma) => {
        // Cancelar todos os bookings futuros deste recurring schedule
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const cancelledBookings = await prisma.booking.updateMany({
          where: {
            recurringScheduleId: recurringSchedule.id,
            date: { gte: today },
            status: 'CONFIRMED',
          },
          data: {
            status: 'CANCELLED',
            cancelledAt: new Date(),
            cancellationReason: 'Horário recorrente removido pelo administrador',
          },
        });

        // Desativar RecurringSchedule
        await prisma.recurringSchedule.update({
          where: { id: recurringSchedule.id },
          data: { isActive: false },
        });

        return { bookingsCancelled: cancelledBookings.count };
      });

      return {
        message: `Horário recorrente removido com sucesso. ${result.bookingsCancelled} aulas futuras canceladas.`,
        bookingsCancelled: result.bookingsCancelled,
      };
    } catch (error) {
      console.error('Erro ao remover horário recorrente:', error);
      throw new InternalServerErrorException(
        'Erro ao remover horário recorrente. Tente novamente.',
      );
    }
  }
}
