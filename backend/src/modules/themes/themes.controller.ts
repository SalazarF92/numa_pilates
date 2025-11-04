import {
  Controller,
  Get,
  Patch,
  Body,
  UseGuards,
  Param,
  Post,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ThemesService } from './themes.service';
import { UpdateThemeDto } from './dto/update-theme.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { StudioId } from '../auth/decorators/studio-id.decorator';
import { UserRole } from '@prisma/client';

@Controller('themes')
export class ThemesController {
  constructor(private readonly themesService: ThemesService) {}

  /**
   * GET /api/themes
   * Busca o tema do estúdio autenticado
   * Apenas ADMIN pode acessar
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getTheme(@StudioId() studioId: string) {
    return this.themesService.getTheme(studioId);
  }

  /**
   * GET /api/themes/public/:studioSlug
   * Busca tema público por slug do estúdio (para mobile app)
   * Endpoint PÚBLICO - não requer autenticação
   */
  @Get('public/:studioSlug')
  async getThemeBySlug(@Param('studioSlug') slug: string) {
    return this.themesService.getThemeByStudioSlug(slug);
  }

  /**
   * GET /api/themes/fonts
   * Lista todas as fontes aprovadas
   * Endpoint PÚBLICO - não requer autenticação
   */
  @Get('fonts')
  getApprovedFonts() {
    return this.themesService.getApprovedFonts();
  }

  /**
   * PATCH /api/themes
   * Atualiza cores e fontes do tema
   * Apenas ADMIN pode atualizar
   */
  @Patch()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateTheme(
    @StudioId() studioId: string,
    @Body() updateThemeDto: UpdateThemeDto,
  ) {
    return this.themesService.updateTheme(studioId, updateThemeDto);
  }

  /**
   * POST /api/themes/logo
   * Upload de logo do estúdio
   * Apenas ADMIN pode fazer upload
   * Max 2MB, apenas JPG/PNG
   */
  @Post('logo')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('logo'))
  async uploadLogo(
    @StudioId() studioId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }), // 2MB
          new FileTypeValidator({ fileType: /(jpg|jpeg|png)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.themesService.uploadLogo(studioId, file);
  }
}
