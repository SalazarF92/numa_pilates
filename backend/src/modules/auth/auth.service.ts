import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { AuthResponse } from './interfaces/auth-response.interface';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const { email, password, studioSlug } = loginDto;

    // 1. Buscar estúdio pelo slug
    const studio = await this.prisma.studio.findUnique({
      where: { slug: studioSlug },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    if (!studio.isActive) {
      throw new UnauthorizedException('Estúdio inativo');
    }

    // 2. Buscar usuário por email E studioId
    const user = await this.prisma.user.findUnique({
      where: {
        studioId_email: {
          studioId: studio.id,
          email,
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Usuário inativo');
    }

    // 3. Validar senha
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // 4. Gerar JWT
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      studioId: user.studioId,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    // 5. Retornar resposta
    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        studioId: user.studioId,
        studioName: studio.name,
        studioSlug: studio.slug,
      },
    };
  }

  /**
   * Valida se o JWT payload é válido e retorna o user
   */
  async validateUser(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        studio: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
      },
    });

    if (!user || !user.isActive || !user.studio.isActive) {
      throw new UnauthorizedException('Acesso negado');
    }

    return user;
  }
}
