import {
  Injectable,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStudioDto } from './dto/create-studio.dto';
import { UpdateStudioDto } from './dto/update-studio.dto';
import * as bcrypt from 'bcrypt';
import { UserRole } from '@prisma/client';

@Injectable()
export class StudiosService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateStudioDto) {
    // 1. Verificar se CNPJ já existe
    const existingCnpj = await this.prisma.studio.findUnique({
      where: { cnpj: dto.cnpj },
    });

    if (existingCnpj) {
      throw new ConflictException('CNPJ já cadastrado');
    }

    // 2. Verificar se CPF já existe
    const existingCpf = await this.prisma.user.findUnique({
      where: { cpf: dto.ownerCpf },
    });

    if (existingCpf) {
      throw new ConflictException('CPF já cadastrado');
    }

    // 3. Gerar slug único
    const slug = await this.generateUniqueSlug(dto.name);

    // 4. Hash da senha
    const passwordHash = await bcrypt.hash(dto.ownerPassword, 10);

    // 5. Definir maxStudents baseado no plano
    const maxStudents =
      dto.plan === 'FREE' ? 20 : dto.plan === 'STARTER' ? 50 : 100;

    try {
      // 6. Criar Studio + User ADMIN em uma transação
      const studio = await this.prisma.$transaction(async (prisma) => {
        // Criar Studio
        const newStudio = await prisma.studio.create({
          data: {
            name: dto.name,
            slug,
            cnpj: dto.cnpj,
            plan: dto.plan,
            maxStudents,
            ownerName: dto.ownerName,
            ownerCpf: dto.ownerCpf,
            ownerBirthDate: new Date(dto.ownerBirthDate),
            equipmentCount: dto.equipmentCount,
            operatingDays: dto.operatingDays,
            operatingHours: {
              start: '08:00',
              end: '20:00',
            },
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 dias
          },
        });

        // Criar User ADMIN (owner)
        await prisma.user.create({
          data: {
            studioId: newStudio.id,
            name: dto.ownerName,
            email: dto.ownerEmail,
            cpf: dto.ownerCpf,
            birthDate: new Date(dto.ownerBirthDate),
            phone: dto.ownerPhone,
            passwordHash,
            role: UserRole.ADMIN,
          },
        });

        // Criar Theme padrão
        await prisma.theme.create({
          data: {
            studioId: newStudio.id,
          },
        });

        return newStudio;
      });

      // Retornar studio criado (sem dados sensíveis)
      return {
        id: studio.id,
        name: studio.name,
        slug: studio.slug,
        plan: studio.plan,
        maxStudents: studio.maxStudents,
        trialEndsAt: studio.trialEndsAt,
        ownerEmail: dto.ownerEmail,
        message: 'Estúdio criado com sucesso! Faça login para continuar.',
      };
    } catch (error) {
      console.error('Erro ao criar studio:', error);
      throw new InternalServerErrorException(
        'Erro ao criar estúdio. Tente novamente.',
      );
    }
  }

  /**
   * Gera slug único baseado no nome do estúdio
   */
  private async generateUniqueSlug(name: string): Promise<string> {
    let slug = this.slugify(name);
    let counter = 1;

    // Verificar se slug já existe
    while (await this.slugExists(slug)) {
      slug = `${this.slugify(name)}-${counter}`;
      counter++;
    }

    return slug;
  }

  /**
   * Converte string para slug
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD') // Remove acentos
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '') // Remove caracteres especiais
      .replace(/\s+/g, '-') // Espaços → hífens
      .replace(/-+/g, '-') // Múltiplos hífens → um hífen
      .trim();
  }

  /**
   * Verifica se slug já existe
   */
  private async slugExists(slug: string): Promise<boolean> {
    const existing = await this.prisma.studio.findUnique({
      where: { slug },
    });
    return !!existing;
  }

  /**
   * Lista todos os studios (filtrado por studioId para multi-tenant)
   * ADMIN só vê o próprio studio
   */
  async findAll(studioId: string) {
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
      select: {
        id: true,
        name: true,
        slug: true,
        cnpj: true,
        plan: true,
        maxStudents: true,
        equipmentCount: true,
        classDuration: true,
        operatingDays: true,
        operatingHours: true,
        isActive: true,
        trialEndsAt: true,
        ownerName: true,
        ownerCpf: true,
        ownerBirthDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    return studio;
  }

  /**
   * Busca studio por ID (com validação de tenant)
   */
  async findOne(id: string, studioId: string) {
    // Validar que o ID solicitado é do mesmo studio do usuário (tenant isolation)
    if (id !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este estúdio',
      );
    }

    const studio = await this.prisma.studio.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        cnpj: true,
        plan: true,
        maxStudents: true,
        equipmentCount: true,
        classDuration: true,
        operatingDays: true,
        operatingHours: true,
        isActive: true,
        trialEndsAt: true,
        ownerName: true,
        ownerCpf: true,
        ownerBirthDate: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            users: true,
            schedules: true,
          },
        },
      },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    return studio;
  }

  /**
   * Atualiza studio (com validação de tenant)
   */
  async update(id: string, updateDto: UpdateStudioDto, studioId: string) {
    // Validar tenant isolation
    if (id !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para atualizar este estúdio',
      );
    }

    // Verificar se studio existe
    const studio = await this.prisma.studio.findUnique({
      where: { id },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    // Atualizar maxStudents se o plano mudou
    const maxStudents = updateDto.plan
      ? updateDto.plan === 'FREE'
        ? 20
        : updateDto.plan === 'STARTER'
          ? 50
          : 100
      : undefined;

    try {
      const updatedStudio = await this.prisma.studio.update({
        where: { id },
        data: {
          ...updateDto,
          ...(maxStudents && { maxStudents }),
        },
        select: {
          id: true,
          name: true,
          slug: true,
          plan: true,
          maxStudents: true,
          equipmentCount: true,
          operatingDays: true,
          isActive: true,
          updatedAt: true,
        },
      });

      return {
        ...updatedStudio,
        message: 'Estúdio atualizado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao atualizar studio:', error);
      throw new InternalServerErrorException(
        'Erro ao atualizar estúdio. Tente novamente.',
      );
    }
  }

  /**
   * Remove studio (soft delete - marca como inativo)
   */
  async remove(id: string, studioId: string) {
    // Validar tenant isolation
    if (id !== studioId) {
      throw new ForbiddenException(
        'Você não tem permissão para desativar este estúdio',
      );
    }

    // Verificar se studio existe
    const studio = await this.prisma.studio.findUnique({
      where: { id },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    try {
      await this.prisma.studio.update({
        where: { id },
        data: {
          isActive: false,
        },
      });

      return {
        message: 'Estúdio desativado com sucesso',
      };
    } catch (error) {
      console.error('Erro ao desativar studio:', error);
      throw new InternalServerErrorException(
        'Erro ao desativar estúdio. Tente novamente.',
      );
    }
  }
}
