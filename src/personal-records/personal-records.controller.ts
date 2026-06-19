import { Controller, Get, Query } from '@nestjs/common';
import { PersonalRecordsService } from './personal-records.service';
import { QueryPrsDto } from './dto/query-prs.dto';

@Controller('personal-records')
export class PersonalRecordsController {
  constructor(private readonly prService: PersonalRecordsService) {}

  @Get()
  async getPRs(@Query() query: QueryPrsDto) {
    const data = await this.prService.getPRs(query);
    return { data };
  }
}
