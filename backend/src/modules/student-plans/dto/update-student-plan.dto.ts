import {
  IsInt,
  Min,
  Max,
  IsDateString,
  IsOptional,
  IsBoolean,
} from 'class-validator';

export class UpdateStudentPlanDto {
  @IsOptional()
  @IsInt()
  @Min(1, { message: 'classesPerWeek deve ser no mínimo 1' })
  @Max(7, { message: 'classesPerWeek não pode exceder 7 (uma por dia)' })
  classesPerWeek?: number;

  @IsOptional()
  @IsInt()
  @Min(0, { message: 'makeupCreditsPerMonth não pode ser negativo' })
  @Max(10, { message: 'makeupCreditsPerMonth não pode exceder 10' })
  makeupCreditsPerMonth?: number;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
