import { Controller, Get, Query } from '@nestjs/common';
import { InsightsService } from './insights.service';
import { QueryInsightsDto } from './dto/query-insights.dto';
import { ApiResponse } from '../common/dto/api-response.dto';

@Controller('insights')
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get()
  async getInsights(@Query() query: QueryInsightsDto) {
    const data = await this.insightsService.getInsights(query);
    return ApiResponse.ok(data);
  }
}
