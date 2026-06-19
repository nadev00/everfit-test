import { Controller, Get, Query } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { QueryProgressDto } from './dto/query-progress.dto';
import { ApiResponse } from '../common/dto/api-response.dto';

@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get()
  async getProgress(@Query() query: QueryProgressDto) {
    const data = await this.progressService.getProgress(query);
    return ApiResponse.ok(data);
  }
}
