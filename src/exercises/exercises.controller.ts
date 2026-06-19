import { Controller, Get, Query } from '@nestjs/common';
import { ExercisesService } from './exercises.service';
import { QueryExercisesDto } from './dto/query-exercises.dto';
import { ApiResponse } from '../common/dto/api-response.dto';

@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Get()
  async findAll(@Query() query: QueryExercisesDto) {
    const exercises = await this.exercisesService.findAll(query);
    return ApiResponse.ok(
      exercises.map((e) => ({
        id: e.id,
        name: e.name,
        primaryMuscleGroup: e.primary_muscle_group,
        secondaryMuscleGroups: e.secondary_muscle_groups,
      })),
    );
  }
}
