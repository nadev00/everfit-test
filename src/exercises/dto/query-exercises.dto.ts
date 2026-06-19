import { IsOptional, IsString } from 'class-validator';

export class QueryExercisesDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  muscleGroup?: string;
}
