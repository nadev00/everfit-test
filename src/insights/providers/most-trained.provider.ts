import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import { DB } from '../../database/types';
import { InsightProvider, InsightResult } from '../interfaces';
import { INSIGHTS_TOP_LIMIT } from '../../common/constants';

@Injectable()
export class MostTrainedProvider implements InsightProvider {
  readonly type = 'most_trained_exercises';

  constructor(@InjectKysely() private readonly db: Kysely<DB>) {}

  async generate(userId: string, from: Date, to: Date): Promise<InsightResult> {
    const byFrequency = await this.db
      .selectFrom('workouts')
      .innerJoin('exercises', 'exercises.id', 'workouts.exerciseId')
      .select([
        'exercises.name',
        sql<string>`count(workouts.id)`.as('sessionCount'),
      ])
      .where('workouts.userId', '=', userId)
      .where('workouts.performedAt', '>=', from)
      .where('workouts.performedAt', '<', to)
      .groupBy('exercises.name')
      .orderBy('sessionCount', 'desc')
      .limit(INSIGHTS_TOP_LIMIT)
      .execute();

    const byVolume = await this.db
      .selectFrom('workoutSets')
      .innerJoin('workouts', 'workouts.id', 'workoutSets.workoutId')
      .innerJoin('exercises', 'exercises.id', 'workouts.exerciseId')
      .select([
        'exercises.name',
        sql<string>`sum(workout_sets.reps * workout_sets.weight_kg)`.as(
          'totalVolume',
        ),
      ])
      .where('workouts.userId', '=', userId)
      .where('workouts.performedAt', '>=', from)
      .where('workouts.performedAt', '<', to)
      .groupBy('exercises.name')
      .orderBy('totalVolume', 'desc')
      .limit(INSIGHTS_TOP_LIMIT)
      .execute();

    return {
      type: this.type,
      data: {
        byFrequency: byFrequency.map((r) => ({
          exerciseName: r.name,
          sessionCount: Number(r.sessionCount),
        })),
        byVolume: byVolume.map((r) => ({
          exerciseName: r.name,
          totalVolume: Number(r.totalVolume),
        })),
      },
    };
  }
}
