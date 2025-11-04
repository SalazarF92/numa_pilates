import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  Matches,
  IsBoolean,
} from 'class-validator';

export class UpdateScheduleDto {
  @IsOptional()
  @IsInt()
  @Min(0, { message: 'dayOfWeek deve ser entre 0 (domingo) e 6 (sábado)' })
  @Max(6, { message: 'dayOfWeek deve ser entre 0 (domingo) e 6 (sábado)' })
  dayOfWeek?: number;

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime deve estar no formato HH:MM (ex: 09:00)',
  })
  startTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime deve estar no formato HH:MM (ex: 10:00)',
  })
  endTime?: string;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'maxCapacity deve ser no mínimo 1' })
  @Max(20, { message: 'maxCapacity não pode exceder 20' })
  maxCapacity?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
