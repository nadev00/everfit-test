import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import { Database } from '../../database/types';
import { InsightProvider, InsightResult } from '../interfaces';
import { INSIGHTS_TOP_LIMIT } from '../../common/constants';

@Injectable()
export class MostTrainedProvider implements InsightProvider {
  readonly type = 'most_trained_exercises';

  constructor(@InjectKysely() private readonly db: Kysely<Database>) {}

  async generate(userId: string, from: Date, to: Date): Promise<InsightResult> {
    const byFrequency = await this.db
      .selectFrom('workouts')
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'exercises.name as exerciseName',
        sql<string>`count(workouts.id)`.as('sessionCount'),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.performed_at', '>=', from)
      .where('workouts.performed_at', '<', to)
      .groupBy('exercises.name')
      .orderBy('sessionCount', 'desc')
      .limit(INSIGHTS_TOP_LIMIT)
      .execute();

    const byVolume = await this.db
      .selectFrom('workout_sets')
      .innerJoin('workouts', 'workouts.id', 'workout_sets.workout_id')
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'exercises.name as exerciseName',
        sql<string>`sum(workout_sets.reps * workout_sets.weight_kg)`.as(
          'totalVolume',
        ),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.performed_at', '>=', from)
      .where('workouts.performed_at', '<', to)
      .groupBy('exercises.name')
      .orderBy('totalVolume', 'desc')
      .limit(INSIGHTS_TOP_LIMIT)
      .execute();

    return {
      type: this.type,
      data: {
        byFrequency: byFrequency.map((r) => ({
          exerciseName: r.exerciseName,
          sessionCount: Number(r.sessionCount),
        })),
        byVolume: byVolume.map((r) => ({
          exerciseName: r.exerciseName,
          totalVolume: Number(r.totalVolume),
        })),
      },
    };
  }
}
