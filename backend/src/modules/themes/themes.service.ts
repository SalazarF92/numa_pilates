import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateThemeDto } from './dto/update-theme.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ThemesService {
  // Lista de Google Fonts aprovadas (MVP)
  private readonly APPROVED_FONTS = [
    'Inter',
    'Roboto',
    'Open Sans',
    'Lato',
    'Montserrat',
    'Poppins',
    'Raleway',
    'Nunito',
    'Ubuntu',
    'PT Sans',
  ];

  constructor(private prisma: PrismaService) {}

  /**
   * Busca o tema do estúdio
   * Se não existir, cria um tema padrão
   */
  async getTheme(studioId: string) {
    // Verificar se estúdio existe
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    // Buscar ou criar tema
    let theme = await this.prisma.theme.findUnique({
      where: { studioId },
    });

    if (!theme) {
      // Criar tema padrão
      theme = await this.prisma.theme.create({
        data: {
          studioId,
          primaryColor: '#3B82F6',
          secondaryColor: '#10B981',
          accentColor: '#F59E0B',
          headingFont: 'Inter',
          bodyFont: 'Inter',
        },
      });
    }

    return theme;
  }

  /**
   * Busca tema público por slug do estúdio (para mobile app)
   */
  async getThemeByStudioSlug(slug: string) {
    const studio = await this.prisma.studio.findUnique({
      where: { slug },
      include: { theme: true },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    // Se não tem tema, criar um padrão
    if (!studio.theme) {
      const theme = await this.prisma.theme.create({
        data: {
          studioId: studio.id,
          primaryColor: '#3B82F6',
          secondaryColor: '#10B981',
          accentColor: '#F59E0B',
          headingFont: 'Inter',
          bodyFont: 'Inter',
        },
      });

      return {
        ...theme,
        studioName: studio.name,
      };
    }

    return {
      ...studio.theme,
      studioName: studio.name,
    };
  }

  /**
   * Atualiza o tema do estúdio
   */
  async updateTheme(studioId: string, updateThemeDto: UpdateThemeDto) {
    // Validar fontes
    if (updateThemeDto.headingFont) {
      if (!this.APPROVED_FONTS.includes(updateThemeDto.headingFont)) {
        throw new BadRequestException(
          `Fonte não aprovada. Escolha uma das seguintes: ${this.APPROVED_FONTS.join(', ')}`,
        );
      }
    }

    if (updateThemeDto.bodyFont) {
      if (!this.APPROVED_FONTS.includes(updateThemeDto.bodyFont)) {
        throw new BadRequestException(
          `Fonte não aprovada. Escolha uma das seguintes: ${this.APPROVED_FONTS.join(', ')}`,
        );
      }
    }

    // Buscar ou criar tema
    const existingTheme = await this.prisma.theme.findUnique({
      where: { studioId },
    });

    if (!existingTheme) {
      // Criar tema com os dados fornecidos
      return this.prisma.theme.create({
        data: {
          studioId,
          ...updateThemeDto,
        },
      });
    }

    // Atualizar tema existente
    return this.prisma.theme.update({
      where: { studioId },
      data: updateThemeDto,
    });
  }

  /**
   * Upload de logo
   * Para MVP: salva localmente em /uploads/logos
   * Futuro: migrar para S3/Cloudflare R2
   */
  async uploadLogo(studioId: string, file: Express.Multer.File) {
    // Verificar se estúdio existe
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException('Estúdio não encontrado');
    }

    // Validar tipo de arquivo
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Tipo de arquivo não suportado. Use JPG ou PNG.',
      );
    }

    // Validar tamanho (max 2MB)
    const maxSize = 2 * 1024 * 1024; // 2MB em bytes
    if (file.size > maxSize) {
      throw new BadRequestException(
        'Arquivo muito grande. Tamanho máximo: 2MB',
      );
    }

    // Criar diretório se não existir
    const uploadsDir = path.join(process.cwd(), 'uploads', 'logos');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Gerar nome único para o arquivo
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `${studioId}-${timestamp}${ext}`;
    const filepath = path.join(uploadsDir, filename);

    // Salvar arquivo
    fs.writeFileSync(filepath, file.buffer);

    // URL do logo (relativo ao servidor)
    const logoUrl = `/uploads/logos/${filename}`;

    // Buscar ou criar tema
    const existingTheme = await this.prisma.theme.findUnique({
      where: { studioId },
    });

    if (!existingTheme) {
      // Criar tema com o logo
      return this.prisma.theme.create({
        data: {
          studioId,
          logoUrl,
        },
      });
    }

    // Atualizar tema com o novo logo
    const updatedTheme = await this.prisma.theme.update({
      where: { studioId },
      data: { logoUrl },
    });

    // Deletar logo antigo (se existir e for diferente)
    if (existingTheme.logoUrl && existingTheme.logoUrl !== logoUrl) {
      const oldFilepath = path.join(
        process.cwd(),
        existingTheme.logoUrl.replace(/^\//, ''),
      );
      if (fs.existsSync(oldFilepath)) {
        fs.unlinkSync(oldFilepath);
      }
    }

    return updatedTheme;
  }

  /**
   * Lista todas as fontes aprovadas
   */
  getApprovedFonts() {
    return {
      fonts: this.APPROVED_FONTS.map((font) => ({
        name: font,
        url: `https://fonts.googleapis.com/css2?family=${font.replace(' ', '+')}:wght@400;600;700&display=swap`,
      })),
    };
  }
}
