import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { WorkoutsService } from './workouts.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { QueryWorkoutsDto } from './dto/query-workouts.dto';
import { ApiResponse } from '../common/dto/api-response.dto';
import { PaginatedResponse } from '../common/dto/paginated-response.dto';

@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateWorkoutDto) {
    const results = await this.workoutsService.create(dto);
    return ApiResponse.ok(
      results,
      `${results.length} workout ${results.length === 1 ? 'entry' : 'entries'} logged successfully`,
    );
  }

  @Get()
  async findAll(@Query() query: QueryWorkoutsDto) {
    const result = await this.workoutsService.findAll(query);
    return new PaginatedResponse(result.data, result.nextCursor, result.limit);
  }
}
