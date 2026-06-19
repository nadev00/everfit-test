import { IsUUID, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { ProgressPeriod } from '../../common/constants';

export class QueryInsightsDto {
  @IsUUID()
  userId: string;

  @IsOptional()
  @IsEnum(ProgressPeriod)
  period?: ProgressPeriod = ProgressPeriod.ONE_MONTH;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
