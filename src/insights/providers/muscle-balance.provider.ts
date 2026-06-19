import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import { DB } from '../../database/types';
import { InsightProvider, InsightResult } from '../interfaces';
import { IMBALANCE_THRESHOLD } from '../../common/constants';

interface MuscleRow {
  muscle_group: string;
  total_volume: string;
}

@Injectable()
export class MuscleBalanceProvider implements InsightProvider {
  readonly type = 'muscle_group_balance';

  constructor(@InjectKysely() private readonly db: Kysely<DB>) {}

  async generate(userId: string, from: Date, to: Date): Promise<InsightResult> {
    const rows = (await this.db
      .selectFrom('workout_sets')
      .innerJoin('workouts', 'workouts.id', 'workout_sets.workout_id')
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'exercises.primary_muscle_group as muscle_group',
        sql<string>`sum(workout_sets.reps * workout_sets.weight_kg)`.as(
          'total_volume',
        ),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.performed_at', '>=', from)
      .where('workouts.performed_at', '<', to)
      .where('exercises.primary_muscle_group', 'is not', null)
      .groupBy('exercises.primary_muscle_group')
      .orderBy('total_volume', 'desc')
      .execute()) as MuscleRow[];

    const grandTotal = rows.reduce((sum, r) => sum + Number(r.total_volume), 0);

    const distribution = rows.map((r) => ({
      muscleGroup: r.muscle_group,
      totalVolume: Number(r.total_volume),
      percentage:
        grandTotal > 0
          ? +((Number(r.total_volume) / grandTotal) * 100).toFixed(1)
          : 0,
    }));

    const imbalances: Array<{
      dominant: string;
      weaker: string;
      ratio: number;
    }> = [];
    for (let i = 0; i < distribution.length; i++) {
      for (let j = i + 1; j < distribution.length; j++) {
        const a = distribution[i];
        const b = distribution[j];
        if (b.totalVolume > 0) {
          const ratio = +(a.totalVolume / b.totalVolume).toFixed(2);
          if (ratio >= IMBALANCE_THRESHOLD) {
            imbalances.push({
              dominant: a.muscleGroup,
              weaker: b.muscleGroup,
              ratio,
            });
          }
        }
      }
    }

    return {
      type: this.type,
      data: { distribution, imbalances },
    };
  }
}
