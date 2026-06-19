import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsNumber,
  IsString,
  IsUUID,
  Min,
  ArrayMinSize,
  ValidateNested,
} from 'class-validator';
import { WeightUnit } from '../../common/constants';

export class SetDto {
  @IsNumber()
  @Min(1)
  reps: number;

  @IsNumber()
  @Min(0)
  weight: number;

  @IsEnum(WeightUnit)
  unit: WeightUnit;
}

export class WorkoutEntryDto {
  @IsString()
  exerciseName: string;

  @IsDateString()
  date: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'sets must contain at least one set' })
  @ValidateNested({ each: true })
  @Type(() => SetDto)
  sets: SetDto[];
}

export class CreateWorkoutDto {
  @IsUUID()
  userId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => WorkoutEntryDto)
  entries: WorkoutEntryDto[];
}
