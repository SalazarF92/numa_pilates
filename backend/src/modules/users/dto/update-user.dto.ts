import {
  IsString,
  IsOptional,
  IsEmail,
  MinLength,
  Matches,
  IsEnum,
  IsBoolean,
  IsDateString,
} from 'class-validator';
import { InstructorLevel } from '@prisma/client';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^\d{10,11}$/, { message: 'Telefone deve ter 10 ou 11 dígitos' })
  phone?: string;

  @IsOptional()
  @IsDateString()
  birthDate?: string;

  @IsOptional()
  @MinLength(8, { message: 'Senha deve ter no mínimo 8 caracteres' })
  password?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // Campos opcionais para INSTRUCTOR
  @IsOptional()
  @IsEnum(InstructorLevel)
  instructorLevel?: InstructorLevel;

  @IsOptional()
  @IsString()
  expoPushToken?: string;
}
