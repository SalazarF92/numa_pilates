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
  ParseIntPipe,
  ParseBoolPipe,
} from '@nestjs/common';
import { SchedulesService } from './schedules.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StudioId } from '../auth/decorators/studio-id.decorator';
import { UserRole } from '@prisma/client';

@Controller('schedules')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  /**
   * POST /api/schedules
   * Cria um novo horário recorrente
   * Apenas ADMIN e INSTRUCTOR podem criar
   */
  @Post()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async create(
    @Body() createScheduleDto: CreateScheduleDto,
    @StudioId() studioId: string,
  ) {
    return this.schedulesService.create(createScheduleDto, studioId);
  }

  /**
   * GET /api/schedules
   * Lista todos os horários do estúdio
   * Query params: ?instructorId=xxx&dayOfWeek=1&isActive=true
   * ADMIN e INSTRUCTOR podem listar (para gestão)
   * CLIENT pode listar (para ver horários disponíveis)
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async findAll(
    @StudioId() studioId: string,
    @Query('instructorId') instructorId?: string,
    @Query('dayOfWeek', new ParseIntPipe({ optional: true }))
    dayOfWeek?: number,
    @Query('isActive', new ParseBoolPipe({ optional: true }))
    isActive?: boolean,
  ) {
    return this.schedulesService.findAll(
      studioId,
      instructorId,
      dayOfWeek,
      isActive,
    );
  }

  /**
   * GET /api/schedules/:id
   * Busca um horário por ID
   * Todos os roles podem visualizar (CLIENT vê para agendar)
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.CLIENT)
  async findOne(@Param('id') id: string, @StudioId() studioId: string) {
    return this.schedulesService.findOne(id, studioId);
  }

  /**
   * PATCH /api/schedules/:id
   * Atualiza um horário
   * Apenas ADMIN e INSTRUCTOR podem atualizar
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async update(
    @Param('id') id: string,
    @Body() updateScheduleDto: UpdateScheduleDto,
    @StudioId() studioId: string,
  ) {
    return this.schedulesService.update(id, updateScheduleDto, studioId);
  }

  /**
   * DELETE /api/schedules/:id
   * Desativa um horário (soft delete)
   * Apenas ADMIN pode desativar
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @StudioId() studioId: string) {
    return this.schedulesService.remove(id, studioId);
  }
}
