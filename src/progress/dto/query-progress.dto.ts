import {
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  IsEnum,
  IsIn,
} from 'class-validator';
import { WeightUnit } from '../../common/constants';

export enum ProgressPeriod {
  ONE_MONTH = '1M',
  THREE_MONTHS = '3M',
  SIX_MONTHS = '6M',
}

export enum ProgressAggregation {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export class QueryProgressDto {
  @IsUUID()
  userId: string;

  @IsString()
  exerciseName: string;

  @IsOptional()
  @IsIn([
    ProgressPeriod.ONE_MONTH,
    ProgressPeriod.THREE_MONTHS,
    ProgressPeriod.SIX_MONTHS,
  ])
  period?: ProgressPeriod = ProgressPeriod.THREE_MONTHS;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsIn([
    ProgressAggregation.DAILY,
    ProgressAggregation.WEEKLY,
    ProgressAggregation.MONTHLY,
  ])
  aggregation?: ProgressAggregation = ProgressAggregation.DAILY;

  @IsOptional()
  @IsEnum(WeightUnit)
  unit?: WeightUnit = WeightUnit.KG;
}
