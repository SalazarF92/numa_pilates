import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  Param,
  UseGuards,
} from '@nestjs/common';
import { StudiosService } from './studios.service';
import { CreateStudioDto } from './dto/create-studio.dto';
import { UpdateStudioDto } from './dto/update-studio.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StudioId } from '../auth/decorators/studio-id.decorator';
import { UserRole } from '@prisma/client';

@Controller('studios')
export class StudiosController {
  constructor(private readonly studiosService: StudiosService) {}

  /**
   * POST /api/studios
   * Endpoint público para cadastro de novos estúdios
   * Cria Studio + User ADMIN automaticamente
   */
  @Post()
  async create(@Body() createStudioDto: CreateStudioDto) {
    return this.studiosService.create(createStudioDto);
  }

  /**
   * GET /api/studios
   * Retorna dados do estúdio do usuário logado
   * Protegido: apenas ADMIN
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAll(@StudioId() studioId: string) {
    return this.studiosService.findAll(studioId);
  }

  /**
   * GET /api/studios/:id
   * Retorna um estúdio específico (com validação de tenant)
   * Protegido: apenas ADMIN do próprio estúdio
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async findOne(@Param('id') id: string, @StudioId() studioId: string) {
    return this.studiosService.findOne(id, studioId);
  }

  /**
   * PATCH /api/studios/:id
   * Atualiza um estúdio (com validação de tenant)
   * Protegido: apenas ADMIN do próprio estúdio
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() updateStudioDto: UpdateStudioDto,
    @StudioId() studioId: string,
  ) {
    return this.studiosService.update(id, updateStudioDto, studioId);
  }

  /**
   * DELETE /api/studios/:id
   * Desativa um estúdio (soft delete)
   * Protegido: apenas ADMIN do próprio estúdio
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @StudioId() studioId: string) {
    return this.studiosService.remove(id, studioId);
  }
}
