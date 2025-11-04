import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsArray,
  IsInt,
  Min,
  IsEmail,
  MinLength,
  Matches,
  ArrayMinSize,
} from 'class-validator';
import { StudioPlan } from '@prisma/client';

export class CreateStudioDto {
  // Dados do Estúdio
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{14}$/, { message: 'CNPJ deve ter 14 dígitos' })
  cnpj: string;

  @IsEnum(StudioPlan)
  plan: StudioPlan;

  @IsInt()
  @Min(1)
  equipmentCount: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Selecione pelo menos um dia de atendimento' })
  @IsString({ each: true })
  operatingDays: string[]; // ["MON", "TUE", ...]

  // Dados do Proprietário (que será o primeiro ADMIN)
  @IsString()
  @IsNotEmpty()
  ownerName: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{11}$/, { message: 'CPF deve ter 11 dígitos' })
  ownerCpf: string;

  @IsString()
  @IsNotEmpty()
  ownerBirthDate: string; // ISO date string: "1990-01-15"

  @IsEmail()
  ownerEmail: string;

  @IsString()
  @MinLength(8, { message: 'Senha deve ter no mínimo 8 caracteres' })
  ownerPassword: string;

  @IsString()
  ownerPhone?: string;
}
