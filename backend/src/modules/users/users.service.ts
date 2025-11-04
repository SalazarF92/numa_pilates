import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  /**
   * Cria um novo usuário (INSTRUCTOR ou CLIENT)
   * ADMIN não pode ser criado via este endpoint (apenas no cadastro do Studio)
   */
  async create(createUserDto: CreateUserDto, studioId: string) {
    // Validar que não está tentando criar outro ADMIN
    if (createUserDto.role === UserRole.ADMIN) {
      throw new BadRequestException(
        'Não é permitido criar usuários com role ADMIN',
      );
    }

    // Verificar se CPF já existe neste estúdio
    const existingCpf = await this.prisma.user.findUnique({
      where: { cpf: createUserDto.cpf },
    });

    if (existingCpf && existingCpf.studioId === studioId) {
      throw new ConflictException('CPF já cadastrado neste estúdio');
    }

    // Verificar se email já existe neste estúdio
    const existingEmail = await this.prisma.user.findUnique({
      where: {
        studioId_email: {
          studioId,
          email: createUserDto.email,
        },
      },
    });

    if (existingEmail) {
      throw new ConflictException('Email já cadastrado neste estúdio');
    }

    // Validar campos específicos de INSTRUCTOR
    if (createUserDto.role === UserRole.INSTRUCTOR) {
      if (!createUserDto.instructorLevel) {
        throw new BadRequestException(
          'instructorLevel é obrigatório para instrutores',
        );
      }
    }

    // Hash da senha
    const passwordHash = await bcrypt.hash(createUserDto.password, 10);

    try {
      const user = await this.prisma.user.create({
        data: {
          studioId,
          name: createUserDto.name,
          email: createUserDto.email,
          cpf: createUserDto.cpf,
          birthDate: new Date(createUserDto.birthDate),
          phone: createUserDto.phone,
          passwordHash,
          role: createUserDto.role,
          instructorLevel: createUserDto.instructorLevel,
          expoPushToken: createUserDto.expoPushToken,
        },
        select: {
          id: true,
          name: true,
          email: true,
          cpf: true,
          phone: true,
          role: true,
          instructorLevel: true,
          isActive: true,
          createdAt: true,
        },
      });

      return {
        ...user,
        message: 'Usuário criado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      throw new InternalServerErrorException(
        'Erro ao criar usuário. Tente novamente.',
      );
    }
  }

  /**
   * Lista todos os usuários do estúdio (com paginação)
   */
  async findAll(studioId: string, role?: UserRole) {
    const where: any = { studioId };

    // Filtrar por role se fornecido
    if (role) {
      where.role = role;
    }

    const users = await this.prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        cpf: true,
        phone: true,
        role: true,
        instructorLevel: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      total: users.length,
      users,
    };
  }

  /**
   * Busca um usuário por ID (com validação de tenant)
   */
  async findOne(id: string, studioId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        studioId: true,
        name: true,
        email: true,
        cpf: true,
        birthDate: true,
        phone: true,
        role: true,
        instructorLevel: true,
        instructorCapacity: true,
        expoPushToken: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            schedules: true,
            bookings: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Validar tenant isolation
    if (user.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este usuário',
      );
    }

    return user;
  }

  /**
   * Atualiza um usuário (com validação de tenant)
   */
  async update(id: string, updateUserDto: UpdateUserDto, studioId: string) {
    // Verificar se usuário existe e pertence ao estúdio
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Validar tenant isolation
    if (user.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para atualizar este usuário',
      );
    }

    // Não permitir alterar role de ADMIN
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Não é permitido alterar dados do ADMIN');
    }

    // Se está atualizando email, verificar se já existe
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: {
          studioId_email: {
            studioId,
            email: updateUserDto.email,
          },
        },
      });

      if (existingEmail) {
        throw new ConflictException('Email já cadastrado neste estúdio');
      }
    }

    // Se está atualizando senha, fazer hash
    const passwordHash = updateUserDto.password
      ? await bcrypt.hash(updateUserDto.password, 10)
      : undefined;

    try {
      const updatedUser = await this.prisma.user.update({
        where: { id },
        data: {
          name: updateUserDto.name,
          email: updateUserDto.email,
          phone: updateUserDto.phone,
          birthDate: updateUserDto.birthDate
            ? new Date(updateUserDto.birthDate)
            : undefined,
          ...(passwordHash && { passwordHash }),
          instructorLevel: updateUserDto.instructorLevel,
          expoPushToken: updateUserDto.expoPushToken,
          isActive: updateUserDto.isActive,
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          instructorLevel: true,
          isActive: true,
          updatedAt: true,
        },
      });

      return {
        ...updatedUser,
        message: 'Usuário atualizado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
      throw new InternalServerErrorException(
        'Erro ao atualizar usuário. Tente novamente.',
      );
    }
  }

  /**
   * Remove um usuário (soft delete)
   */
  async remove(id: string, studioId: string) {
    // Verificar se usuário existe e pertence ao estúdio
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // Validar tenant isolation
    if (user.studioId !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para desativar este usuário',
      );
    }

    // Não permitir desativar ADMIN
    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Não é permitido desativar o ADMIN');
    }

    try {
      await this.prisma.user.update({
        where: { id },
        data: {
          isActive: false,
        },
      });

      return {
        message: 'Usuário desativado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao desativar usuário:', error);
      throw new InternalServerErrorException(
        'Erro ao desativar usuário. Tente novamente.',
      );
    }
  }

  /**
   * Atualiza o token de push notification do usuário
   * Qualquer usuário pode atualizar seu próprio token
   */
  async updatePushToken(userId: string, expoPushToken: string) {
    try {
      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: { expoPushToken },
        select: {
          id: true,
          name: true,
          email: true,
          expoPushToken: true,
        },
      });

      return {
        ...updatedUser,
        message: 'Token de push atualizado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao atualizar push token:', error);
      throw new InternalServerErrorException(
        'Erro ao atualizar token de push. Tente novamente.',
      );
    }
  }
}
