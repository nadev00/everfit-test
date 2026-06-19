import { Controller, Get, Query } from '@nestjs/common';
import { ExercisesService } from './exercises.service';
import { QueryExercisesDto } from './dto/query-exercises.dto';

@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Get()
  async findAll(@Query() query: QueryExercisesDto) {
    const exercises = await this.exercisesService.findAll(query);
    return {
      data: exercises.map((e) => ({
        id: e.id,
        name: e.name,
        primaryMuscleGroup: e.primary_muscle_group,
        secondaryMuscleGroups: e.secondary_muscle_groups,
      })),
    };
  }
}
