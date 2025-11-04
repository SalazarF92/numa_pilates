import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  Min,
  IsArray,
  ArrayMinSize,
  IsBoolean,
} from 'class-validator';
import { StudioPlan } from '@prisma/client';

export class UpdateStudioDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(StudioPlan)
  plan?: StudioPlan;

  @IsOptional()
  @IsInt()
  @Min(1)
  equipmentCount?: number;

  @IsOptional()
  @IsInt()
  @Min(15)
  classDuration?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  operatingDays?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
