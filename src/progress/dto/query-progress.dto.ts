import {
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  IsEnum,
} from 'class-validator';
import {
  WeightUnit,
  ProgressPeriod,
  ProgressAggregation,
} from '../../common/constants';

export class QueryProgressDto {
  @IsUUID()
  userId: string;

  @IsString()
  exerciseName: string;

  @IsOptional()
  @IsEnum(ProgressPeriod)
  period?: ProgressPeriod = ProgressPeriod.THREE_MONTHS;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsEnum(ProgressAggregation)
  aggregation?: ProgressAggregation = ProgressAggregation.DAILY;

  @IsOptional()
  @IsEnum(WeightUnit)
  unit?: WeightUnit = WeightUnit.KG;
}
