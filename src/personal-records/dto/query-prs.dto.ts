import {
  IsOptional,
  IsString,
  IsUUID,
  IsDateString,
  IsEnum,
} from 'class-validator';
import { WeightUnit } from '../../common/constants';

export class QueryPrsDto {
  @IsUUID()
  userId: string;

  @IsString()
  exerciseName: string;

  @IsOptional()
  @IsEnum(WeightUnit)
  unit?: WeightUnit = WeightUnit.KG;

  @IsOptional()
  @IsDateString()
  currentFrom?: string;

  @IsOptional()
  @IsDateString()
  currentTo?: string;

  @IsOptional()
  @IsDateString()
  previousFrom?: string;

  @IsOptional()
  @IsDateString()
  previousTo?: string;
}
