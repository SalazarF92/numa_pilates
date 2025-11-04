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
  ParseBoolPipe,
} from '@nestjs/common';
import { StudentPlansService } from './student-plans.service';
import { CreateStudentPlanDto } from './dto/create-student-plan.dto';
import { UpdateStudentPlanDto } from './dto/update-student-plan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StudioId } from '../auth/decorators/studio-id.decorator';
import { UserRole } from '@prisma/client';

@Controller('student-plans')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StudentPlansController {
  constructor(private readonly studentPlansService: StudentPlansService) {}

  /**
   * POST /api/student-plans
   * Cria um novo plano para um aluno
   * Apenas ADMIN pode criar
   */
  @Post()
  @Roles(UserRole.ADMIN)
  async create(
    @Body() createDto: CreateStudentPlanDto,
    @StudioId() studioId: string,
  ) {
    return this.studentPlansService.create(createDto, studioId);
  }

  /**
   * GET /api/student-plans
   * Lista todos os planos do estúdio
   * Query params: ?studentId=xxx&isActive=true
   * ADMIN e INSTRUCTOR podem listar
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async findAll(
    @StudioId() studioId: string,
    @Query('studentId') studentId?: string,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ) {
    return this.studentPlansService.findAll(studioId, studentId, isActive);
  }

  /**
   * GET /api/student-plans/:id
   * Busca um plano por ID
   * ADMIN e INSTRUCTOR podem visualizar
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async findOne(@Param('id') id: string, @StudioId() studioId: string) {
    return this.studentPlansService.findOne(id, studioId);
  }

  /**
   * PATCH /api/student-plans/:id
   * Atualiza um plano
   * Apenas ADMIN pode atualizar
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateStudentPlanDto,
    @StudioId() studioId: string,
  ) {
    return this.studentPlansService.update(id, updateDto, studioId);
  }

  /**
   * DELETE /api/student-plans/:id
   * Desativa um plano
   * Apenas ADMIN pode desativar
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @StudioId() studioId: string) {
    return this.studentPlansService.remove(id, studioId);
  }

  /**
   * GET /api/student-plans/:id/recurring-bookings
   * Lista todos os bookings recorrentes de um plano
   * ADMIN e INSTRUCTOR podem visualizar
   */
  @Get(':id/recurring-bookings')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async getRecurringBookings(
    @Param('id') id: string,
    @StudioId() studioId: string,
  ) {
    return this.studentPlansService.getRecurringBookings(id, studioId);
  }

  /**
   * POST /api/student-plans/:id/recurring-schedules
   * Adiciona novo horário recorrente a um plano existente
   * Apenas ADMIN pode adicionar
   */
  @Post(':id/recurring-schedules')
  @Roles(UserRole.ADMIN)
  async addRecurringSchedule(
    @Param('id') id: string,
    @Body('scheduleId') scheduleId: string,
    @StudioId() studioId: string,
  ) {
    return this.studentPlansService.addRecurringSchedule(id, scheduleId, studioId);
  }

  /**
   * DELETE /api/student-plans/:id/recurring-schedules/:scheduleId
   * Remove horário recorrente (cancela bookings futuros)
   * Apenas ADMIN pode remover
   */
  @Delete(':id/recurring-schedules/:scheduleId')
  @Roles(UserRole.ADMIN)
  async removeRecurringSchedule(
    @Param('id') id: string,
    @Param('scheduleId') scheduleId: string,
    @StudioId() studioId: string,
  ) {
    return this.studentPlansService.removeRecurringSchedule(id, scheduleId, studioId);
  }
}
