import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MinLength,
  Matches,
  IsEnum,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { UserRole, InstructorLevel } from '@prisma/client';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @Matches(/^\d{11}$/, { message: 'CPF deve ter 11 dígitos' })
  cpf: string;

  @IsDateString()
  birthDate: string;

  @Matches(/^\d{10,11}$/, { message: 'Telefone deve ter 10 ou 11 dígitos' })
  phone: string;

  @MinLength(8, { message: 'Senha deve ter no mínimo 8 caracteres' })
  password: string;

  @IsEnum(UserRole)
  role: UserRole;

  // Campos opcionais para INSTRUCTOR
  @IsOptional()
  @IsEnum(InstructorLevel)
  instructorLevel?: InstructorLevel;

  @IsOptional()
  @IsString()
  expoPushToken?: string;
}
