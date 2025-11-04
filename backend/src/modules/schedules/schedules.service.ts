import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class SchedulesService {
  constructor(private prisma: PrismaService) {}

  /**
   * Cria um novo schedule (horário recorrente)
   * Valida todas as regras de negócio
   */
  async create(createScheduleDto: CreateScheduleDto, studioId: string) {
    // 1. Buscar dados do estúdio
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    // 2. Verificar se instrutor existe e pertence ao estúdio
    const instructor = await this.prisma.user.findUnique({
      where: { id: createScheduleDto.instructorId },
    });

    if (!instructor) {
      throw new NotFoundException('Instrutor não encontrado');
    }

    if (instructor.studioId !== studioId) {
      throw new ForbiddenException(
        'Instrutor não pertence a este estúdio (tenant isolation)',
      );
    }

    if (instructor.role !== UserRole.INSTRUCTOR) {
      throw new BadRequestException('Usuário selecionado não é um instrutor');
    }

    // 3. Validar dayOfWeek está nos operatingDays do estúdio
    const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const dayName = dayNames[createScheduleDto.dayOfWeek];

    if (!studio.operatingDays.includes(dayName)) {
      throw new BadRequestException(
        `Estúdio não opera às ${this.getDayNamePt(createScheduleDto.dayOfWeek)}`,
      );
    }

    // 4. Validar horário está dentro do operatingHours do estúdio
    const operatingHours = studio.operatingHours as {
      start: string;
      end: string;
    };
    const studioStart = this.timeToMinutes(operatingHours.start);
    const studioEnd = this.timeToMinutes(operatingHours.end);
    const scheduleStart = this.timeToMinutes(createScheduleDto.startTime);
    const scheduleEnd = this.timeToMinutes(createScheduleDto.endTime);

    if (scheduleStart < studioStart || scheduleEnd > studioEnd) {
      throw new BadRequestException(
        `Horário deve estar entre ${operatingHours.start} e ${operatingHours.end}`,
      );
    }

    // 5. Validar endTime > startTime
    if (scheduleEnd <= scheduleStart) {
      throw new BadRequestException('endTime deve ser maior que startTime');
    }

    // 6. Validar maxCapacity não excede equipmentCount
    if (createScheduleDto.maxCapacity > studio.equipmentCount) {
      throw new BadRequestException(
        `maxCapacity (${createScheduleDto.maxCapacity}) excede equipmentCount do estúdio (${studio.equipmentCount})`,
      );
    }

    // 7. Verificar conflito de horário do instrutor
    const conflictingSchedule = await this.findConflictingSchedule(
      studioId,
      createScheduleDto.instructorId,
      createScheduleDto.dayOfWeek,
      createScheduleDto.startTime,
      createScheduleDto.endTime,
    );

    if (conflictingSchedule) {
      throw new ConflictException(
        `Instrutor já tem uma aula agendada neste horário (${conflictingSchedule.startTime} - ${conflictingSchedule.endTime})`,
      );
    }

    // 8. Criar schedule
    try {
      const schedule = await this.prisma.schedule.create({
        data: {
          studioId,
          instructorId: createScheduleDto.instructorId,
          dayOfWeek: createScheduleDto.dayOfWeek,
          startTime: createScheduleDto.startTime,
          endTime: createScheduleDto.endTime,
          maxCapacity: createScheduleDto.maxCapacity,
        },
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
      });

      return {
        ...schedule,
        dayOfWeekName: this.getDayNamePt(schedule.dayOfWeek),
        message: 'Horário criado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao criar schedule:', error);
      throw new InternalServerErrorException(
        'Erro ao criar horário. Tente novamente.',
      );
    }
  }

  /**
   * Lista todos os schedules do estúdio
   * Filtros opcionais: instructorId, dayOfWeek
   */
  async findAll(
    studioId: string,
    instructorId?: string,
    dayOfWeek?: number,
    isActive?: boolean,
  ) {
    const where: any = { studioId };

    if (instructorId) {
      where.instructorId = instructorId;
    }

    if (dayOfWeek !== undefined) {
      where.dayOfWeek = dayOfWeek;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const schedules = await this.prisma.schedule.findMany({
      where,
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            instructorLevel: true,
          },
        },
        _count: {
          select: {
            bookings: true,
          },
        },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });

    return {
      total: schedules.length,
      schedules: schedules.map((s) => ({
        ...s,
        dayOfWeekName: this.getDayNamePt(s.dayOfWeek),
      })),
    };
  }

  /**
   * Busca um schedule por ID
   */
  async findOne(id: string, studioId: string) {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            email: true,
            instructorLevel: true,
          },
        },
        bookings: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id: true,
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            status: true,
            createdAt: true,
          },
        },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Horário não encontrado');
    }

    // Validar tenant isolation
    if (schedule.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este horário',
      );
    }

    return {
      ...schedule,
      dayOfWeekName: this.getDayNamePt(schedule.dayOfWeek),
      availableSpots: schedule.maxCapacity - schedule.bookings.length,
    };
  }

  /**
   * Atualiza um schedule
   */
  async update(
    id: string,
    updateScheduleDto: UpdateScheduleDto,
    studioId: string,
  ) {
    // Verificar se schedule existe e pertence ao estúdio
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
    });

    if (!schedule) {
      throw new NotFoundException('Horário não encontrado');
    }

    if (schedule.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para atualizar este horário',
      );
    }

    // Se está atualizando horário, validar conflitos
    if (
      updateScheduleDto.dayOfWeek !== undefined ||
      updateScheduleDto.startTime ||
      updateScheduleDto.endTime
    ) {
      const newDayOfWeek =
        updateScheduleDto.dayOfWeek ?? schedule.dayOfWeek;
      const newStartTime =
        updateScheduleDto.startTime ?? schedule.startTime;
      const newEndTime = updateScheduleDto.endTime ?? schedule.endTime;

      // Validar endTime > startTime
      const start = this.timeToMinutes(newStartTime);
      const end = this.timeToMinutes(newEndTime);

      if (end <= start) {
        throw new BadRequestException('endTime deve ser maior que startTime');
      }

      // Verificar conflito (exceto com o próprio schedule)
      const conflictingSchedule = await this.findConflictingSchedule(
        studioId,
        schedule.instructorId,
        newDayOfWeek,
        newStartTime,
        newEndTime,
        id, // Excluir o próprio schedule
      );

      if (conflictingSchedule) {
        throw new ConflictException(
          `Instrutor já tem uma aula agendada neste horário (${conflictingSchedule.startTime} - ${conflictingSchedule.endTime})`,
        );
      }
    }

    // Se está atualizando maxCapacity, validar com estúdio
    if (updateScheduleDto.maxCapacity !== undefined) {
      const studio = await this.prisma.studio.findUnique({
        where: { id: studioId },
      });

      if (!studio) {
        throw new NotFoundException('Estúdio não encontrado');
      }

      if (updateScheduleDto.maxCapacity > studio.equipmentCount) {
        throw new BadRequestException(
          `maxCapacity (${updateScheduleDto.maxCapacity}) excede equipmentCount do estúdio (${studio.equipmentCount})`,
        );
      }

      // Verificar se tem bookings que excedem a nova capacidade
      const bookingsCount = await this.prisma.booking.count({
        where: {
          scheduleId: id,
          status: { not: 'CANCELLED' },
        },
      });

      if (bookingsCount > updateScheduleDto.maxCapacity) {
        throw new BadRequestException(
          `Não é possível reduzir capacidade para ${updateScheduleDto.maxCapacity} pois já existem ${bookingsCount} agendamentos confirmados`,
        );
      }
    }

    try {
      const updatedSchedule = await this.prisma.schedule.update({
        where: { id },
        data: updateScheduleDto,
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
      });

      return {
        ...updatedSchedule,
        dayOfWeekName: this.getDayNamePt(updatedSchedule.dayOfWeek),
        message: 'Horário atualizado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao atualizar schedule:', error);
      throw new InternalServerErrorException(
        'Erro ao atualizar horário. Tente novamente.',
      );
    }
  }

  /**
   * Desativa um schedule (soft delete)
   */
  async remove(id: string, studioId: string) {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
    });

    if (!schedule) {
      throw new NotFoundException('Horário não encontrado');
    }

    if (schedule.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para desativar este horário',
      );
    }

    try {
      await this.prisma.schedule.update({
        where: { id },
        data: { isActive: false },
      });

      return {
        message: 'Horário desativado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao desativar schedule:', error);
      throw new InternalServerErrorException(
        'Erro ao desativar horário. Tente novamente.',
      );
    }
  }

  /**
   * Helpers
   */

  private async findConflictingSchedule(
    studioId: string,
    instructorId: string,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
    excludeId?: string,
  ) {
    const schedules = await this.prisma.schedule.findMany({
      where: {
        studioId,
        instructorId,
        dayOfWeek,
        isActive: true,
        ...(excludeId && { id: { not: excludeId } }),
      },
    });

    const newStart = this.timeToMinutes(startTime);
    const newEnd = this.timeToMinutes(endTime);

    return schedules.find((s) => {
      const existingStart = this.timeToMinutes(s.startTime);
      const existingEnd = this.timeToMinutes(s.endTime);

      // Verifica sobreposição de horários
      return (
        (newStart >= existingStart && newStart < existingEnd) ||
        (newEnd > existingStart && newEnd <= existingEnd) ||
        (newStart <= existingStart && newEnd >= existingEnd)
      );
    });
  }

  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private getDayNamePt(dayOfWeek: number): string {
    const days = [
      'Domingo',
      'Segunda-feira',
      'Terça-feira',
      'Quarta-feira',
      'Quinta-feira',
      'Sexta-feira',
      'Sábado',
    ];
    return days[dayOfWeek];
  }
}
