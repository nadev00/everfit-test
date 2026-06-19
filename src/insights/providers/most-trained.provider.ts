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
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'exercises.name as exercise_name',
        sql<string>`count(workouts.id)`.as('session_count'),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.performed_at', '>=', from)
      .where('workouts.performed_at', '<', to)
      .groupBy('exercises.name')
      .orderBy('session_count', 'desc')
      .limit(INSIGHTS_TOP_LIMIT)
      .execute();

    const byVolume = await this.db
      .selectFrom('workout_sets')
      .innerJoin('workouts', 'workouts.id', 'workout_sets.workout_id')
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'exercises.name as exercise_name',
        sql<string>`sum(workout_sets.reps * workout_sets.weight_kg)`.as(
          'total_volume',
        ),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.performed_at', '>=', from)
      .where('workouts.performed_at', '<', to)
      .groupBy('exercises.name')
      .orderBy('total_volume', 'desc')
      .limit(INSIGHTS_TOP_LIMIT)
      .execute();

    return {
      type: this.type,
      data: {
        byFrequency: byFrequency.map((r) => ({
          exerciseName: r.exercise_name,
          sessionCount: Number(r.session_count),
        })),
        byVolume: byVolume.map((r) => ({
          exerciseName: r.exercise_name,
          totalVolume: Number(r.total_volume),
        })),
      },
    };
  }
}
