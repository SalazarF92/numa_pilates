import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StudioId } from '../auth/decorators/studio-id.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { BookingStatus, BookingType, UserRole } from '@prisma/client';

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  /**
   * POST /api/bookings
   * Cria uma nova reserva
   * CLIENT pode criar para si mesmo
   * ADMIN/INSTRUCTOR podem criar para qualquer aluno
   */
  @Post()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async create(
    @Body() createBookingDto: CreateBookingDto,
    @StudioId() studioId: string,
    @CurrentUser() user: any,
  ) {
    return this.bookingsService.create(
      createBookingDto,
      studioId,
      user.userId,
    );
  }

  /**
   * GET /api/bookings
   * Lista todas as reservas do estúdio
   * Query params: ?studentId=xxx&scheduleId=xxx&date=2025-11-04&status=CONFIRMED&bookingType=REGULAR
   * ADMIN/INSTRUCTOR podem ver todas
   * CLIENT vê apenas suas próprias reservas
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async findAll(
    @StudioId() studioId: string,
    @CurrentUser() user: any,
    @Query('studentId') studentId?: string,
    @Query('scheduleId') scheduleId?: string,
    @Query('date') date?: string,
    @Query('status') status?: BookingStatus,
    @Query('bookingType') bookingType?: BookingType,
  ) {
    // Se for CLIENT, forçar filtro pelo próprio ID
    let finalStudentId = studentId;
    if (user.role === UserRole.CLIENT) {
      finalStudentId = user.userId;
    }

    return this.bookingsService.findAll(studioId, {
      studentId: finalStudentId,
      scheduleId,
      date,
      status,
      bookingType,
    });
  }

  /**
   * GET /api/bookings/:id
   * Busca uma reserva por ID
   * ADMIN/INSTRUCTOR podem ver qualquer reserva
   * CLIENT pode ver apenas suas próprias reservas
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async findOne(
    @Param('id') id: string,
    @StudioId() studioId: string,
    @CurrentUser() user: any,
  ) {
    const booking = await this.bookingsService.findOne(id, studioId);

    // Se for CLIENT, verificar se a reserva é dele
    if (user.role === UserRole.CLIENT && booking.studentId !== user.userId) {
      throw new Error('Você não tem permissão para ver esta reserva');
    }

    return booking;
  }

  /**
   * PATCH /api/bookings/:id
   * Atualiza uma reserva (status, presença, etc)
   * ADMIN/INSTRUCTOR podem atualizar qualquer reserva
   * CLIENT pode atualizar apenas suas próprias reservas (cancelamento)
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async update(
    @Param('id') id: string,
    @Body() updateBookingDto: UpdateBookingDto,
    @StudioId() studioId: string,
    @CurrentUser() user: any,
  ) {
    const booking = await this.bookingsService.findOne(id, studioId);

    // Se for CLIENT, verificar se a reserva é dele
    if (user.role === UserRole.CLIENT && booking.studentId !== user.userId) {
      throw new Error('Você não tem permissão para atualizar esta reserva');
    }

    // CLIENT só pode cancelar, não pode marcar presença ou alterar outros status
    if (user.role === UserRole.CLIENT) {
      if (
        updateBookingDto.status &&
        updateBookingDto.status !== BookingStatus.CANCELLED
      ) {
        throw new Error('Cliente só pode cancelar reservas');
      }
      if (updateBookingDto.attended !== undefined) {
        throw new Error('Cliente não pode marcar presença');
      }
    }

    return this.bookingsService.update(
      id,
      updateBookingDto,
      studioId,
      user.userId,
    );
  }

  /**
   * PATCH /api/bookings/:id/cancel
   * Atalho para cancelar uma reserva
   * Qualquer um pode cancelar sua própria reserva
   * ADMIN/INSTRUCTOR podem cancelar qualquer reserva
   */
  @Patch(':id/cancel')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async cancel(
    @Param('id') id: string,
    @Body('cancellationReason') cancellationReason: string,
    @StudioId() studioId: string,
    @CurrentUser() user: any,
  ) {
    const booking = await this.bookingsService.findOne(id, studioId);

    // Se for CLIENT, verificar se a reserva é dele
    if (user.role === UserRole.CLIENT && booking.studentId !== user.userId) {
      throw new Error('Você não tem permissão para cancelar esta reserva');
    }

    return this.bookingsService.cancel(
      id,
      studioId,
      user.userId,
      cancellationReason,
    );
  }

  /**
   * DELETE /api/bookings/:id
   * Remove uma reserva
   * Apenas ADMIN pode deletar
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @StudioId() studioId: string) {
    return this.bookingsService.remove(id, studioId);
  }
}
