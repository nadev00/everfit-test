import {
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  IsIn,
  IsInt,
  Min,
  Max,
} from 'class-validator';

export class QueryWorkoutsDto {
  @IsUUID()
  userId: string;

  @IsOptional()
  @IsString()
  exercise?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  muscleGroup?: string;

  @IsOptional()
  @IsIn(['kg', 'lb'])
  unit?: string;

  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
