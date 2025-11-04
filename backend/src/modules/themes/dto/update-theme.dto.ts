import { IsString, IsOptional, Matches } from 'class-validator';

export class UpdateThemeDto {
  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: 'primaryColor deve ser uma cor hexadecimal válida (ex: #3B82F6)',
  })
  primaryColor?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: 'secondaryColor deve ser uma cor hexadecimal válida (ex: #10B981)',
  })
  secondaryColor?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, {
    message: 'accentColor deve ser uma cor hexadecimal válida (ex: #F59E0B)',
  })
  accentColor?: string;

  @IsOptional()
  @IsString()
  headingFont?: string;

  @IsOptional()
  @IsString()
  bodyFont?: string;
}
