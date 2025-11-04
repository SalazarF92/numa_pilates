import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
  IsDateString,
  IsOptional,
  IsUUID,
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';

export class CreateStudentPlanDto {
  @IsUUID()
  @IsNotEmpty()
  studentId: string;

  @IsInt()
  @Min(1, { message: 'classesPerWeek deve ser no mínimo 1' })
  @Max(7, { message: 'classesPerWeek não pode exceder 7 (uma por dia)' })
  classesPerWeek: number;

  @IsInt()
  @Min(0, { message: 'makeupCreditsPerMonth não pode ser negativo' })
  @Max(10, { message: 'makeupCreditsPerMonth não pode exceder 10' })
  makeupCreditsPerMonth: number;

  @IsDateString()
  startDate: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Deve haver pelo menos 1 horário recorrente' })
  @ArrayMaxSize(7, { message: 'Não pode haver mais de 7 horários recorrentes' })
  @IsUUID('4', { each: true, message: 'Todos os IDs de schedule devem ser UUIDs válidos' })
  recurringScheduleIds?: string[];
}
