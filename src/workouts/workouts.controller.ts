import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { WorkoutsService } from './workouts.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';

@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateWorkoutDto) {
    const results = await this.workoutsService.create(dto);
    return {
      data: results,
      message: `${results.length} workout ${results.length === 1 ? 'entry' : 'entries'} logged successfully`,
    };
  }
}
