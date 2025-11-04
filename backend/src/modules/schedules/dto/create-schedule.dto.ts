import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
  Matches,
  IsUUID,
} from 'class-validator';

export class CreateScheduleDto {
  @IsUUID()
  @IsNotEmpty()
  instructorId: string;

  @IsInt()
  @Min(0, { message: 'dayOfWeek deve ser entre 0 (domingo) e 6 (sábado)' })
  @Max(6, { message: 'dayOfWeek deve ser entre 0 (domingo) e 6 (sábado)' })
  dayOfWeek: number;

  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime deve estar no formato HH:MM (ex: 09:00)',
  })
  startTime: string;

  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime deve estar no formato HH:MM (ex: 10:00)',
  })
  endTime: string;

  @IsInt()
  @Min(1, { message: 'maxCapacity deve ser no mínimo 1' })
  @Max(20, { message: 'maxCapacity não pode exceder 20' })
  maxCapacity: number;
}
