import { Injectable, Inject } from '@nestjs/common';
import dayjs from '../common/lib/dayjs';
import { InsightProvider, INSIGHT_PROVIDERS } from './interfaces';
import { ProgressPeriod, PERIOD_MONTHS } from '../common/constants';
import { QueryInsightsDto } from './dto/query-insights.dto';

@Injectable()
export class InsightsService {
  constructor(
    @Inject(INSIGHT_PROVIDERS)
    private readonly providers: InsightProvider[],
  ) {}

  async getInsights(query: QueryInsightsDto) {
    const period = query.period ?? ProgressPeriod.ONE_MONTH;

    let fromDate: string;
    let toDate: string;

    if (query.startDate && query.endDate) {
      fromDate = query.startDate;
      toDate = query.endDate;
    } else {
      const months = PERIOD_MONTHS[period];
      toDate = dayjs().format('YYYY-MM-DD');
      fromDate = dayjs().subtract(months, 'month').format('YYYY-MM-DD');
    }

    const from = dayjs(fromDate).toDate();
    const to = dayjs(toDate).add(1, 'day').toDate();

    const insights = await Promise.all(
      this.providers.map((provider) =>
        provider.generate(query.userId, from, to),
      ),
    );

    return {
      period: { from: fromDate, to: toDate },
      insights,
    };
  }
}
