import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import dayjs from '../../common/lib/dayjs';
import { Database } from '../../database/types';
import { InsightProvider, InsightResult } from '../interfaces';

@Injectable()
export class TrainingFrequencyProvider implements InsightProvider {
  readonly type = 'training_frequency';

  constructor(@InjectKysely() private readonly db: Kysely<Database>) {}

  async generate(userId: string, from: Date, to: Date): Promise<InsightResult> {
    const row = await this.db
      .selectFrom('workouts')
      .select(
        sql<string>`count(distinct date_trunc('day', performed_at))`.as(
          'totalSessions',
        ),
      )
      .where('user_id', '=', userId)
      .where('performed_at', '>=', from)
      .where('performed_at', '<', to)
      .executeTakeFirstOrThrow();

    const totalSessions = Number(row.totalSessions);
    const weeksInPeriod = +(dayjs(to).diff(dayjs(from), 'day') / 7).toFixed(2);
    const sessionsPerWeek =
      weeksInPeriod > 0 ? +(totalSessions / weeksInPeriod).toFixed(2) : 0;

    return {
      type: this.type,
      data: {
        totalSessions,
        weeksInPeriod,
        sessionsPerWeek,
      },
    };
  }
}
