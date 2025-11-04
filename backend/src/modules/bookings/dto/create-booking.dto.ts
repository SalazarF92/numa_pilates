import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsEnum,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { BookingType } from '@prisma/client';

export class CreateBookingDto {
  @IsUUID()
  @IsNotEmpty()
  scheduleId: string;

  @IsOptional()
  @IsUUID()
  studentId?: string; // Opcional - se não fornecido, usa o usuário logado

  @IsDateString()
  date: string; // Data específica da aula (ex: "2025-11-04")

  @IsOptional()
  @IsEnum(BookingType)
  bookingType?: BookingType; // REGULAR ou MAKEUP
}
