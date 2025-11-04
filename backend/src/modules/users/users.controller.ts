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
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdatePushTokenDto } from './dto/update-push-token.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StudioId } from '../auth/decorators/studio-id.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * POST /api/users
   * Cria um novo usuário (INSTRUCTOR ou CLIENT)
   * Apenas ADMIN pode criar
   */
  @Post()
  @Roles(UserRole.ADMIN)
  async create(
    @Body() createUserDto: CreateUserDto,
    @StudioId() studioId: string,
  ) {
    return this.usersService.create(createUserDto, studioId);
  }

  /**
   * GET /api/users
   * Lista todos os usuários do estúdio
   * ADMIN pode ver todos, INSTRUCTOR pode ver (filtrado no futuro)
   * Query params: ?role=INSTRUCTOR para filtrar
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async findAll(
    @StudioId() studioId: string,
    @Query('role') role?: UserRole,
  ) {
    return this.usersService.findAll(studioId, role);
  }

  /**
   * GET /api/users/:id
   * Busca um usuário por ID
   * ADMIN e INSTRUCTOR podem visualizar
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR)
  async findOne(@Param('id') id: string, @StudioId() studioId: string) {
    return this.usersService.findOne(id, studioId);
  }

  /**
   * PATCH /api/users/:id
   * Atualiza um usuário
   * Apenas ADMIN pode atualizar
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @StudioId() studioId: string,
  ) {
    return this.usersService.update(id, updateUserDto, studioId);
  }

  /**
   * DELETE /api/users/:id
   * Desativa um usuário (soft delete)
   * Apenas ADMIN pode desativar
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string, @StudioId() studioId: string) {
    return this.usersService.remove(id, studioId);
  }

  /**
   * POST /api/users/push-token
   * Atualiza o token de push notification do usuário autenticado
   * Qualquer usuário autenticado pode atualizar seu próprio token
   */
  @Post('push-token')
  async updatePushToken(
    @Body() updatePushTokenDto: UpdatePushTokenDto,
    @CurrentUser() user: any,
  ) {
    return this.usersService.updatePushToken(
      user.sub,
      updatePushTokenDto.expoPushToken,
    );
  }
}
