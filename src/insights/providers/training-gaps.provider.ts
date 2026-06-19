import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely } from 'kysely';
import dayjs from '../../common/lib/dayjs';
import { DB } from '../../database/types';
import { InsightProvider, InsightResult } from '../interfaces';

@Injectable()
export class TrainingGapsProvider implements InsightProvider {
  readonly type = 'training_gaps';

  constructor(@InjectKysely() private readonly db: Kysely<DB>) {}

  async generate(
    userId: string,
    _from: Date,
    to: Date,
  ): Promise<InsightResult> {
    const periodEnd = dayjs(to);
    const recentCutoff = periodEnd.subtract(2, 'week').toDate();
    const lookbackStart = periodEnd.subtract(4, 'week').toDate();

    // Exercises trained >=2 times in 4 weeks before period end
    const frequentExercises = await this.db
      .selectFrom('workouts')
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'exercises.id as exercise_id',
        'exercises.name as exercise_name',
        this.db.fn.count('workouts.id').as('train_count'),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.performed_at', '>=', lookbackStart)
      .where('workouts.performed_at', '<', to)
      .groupBy(['exercises.id', 'exercises.name'])
      .having(this.db.fn.count('workouts.id'), '>=', 2)
      .execute();

    if (frequentExercises.length === 0) {
      return { type: this.type, data: { gaps: [] } };
    }

    const lastPerformedRows = await this.db
      .selectFrom('workouts')
      .select([
        'exercise_id',
        this.db.fn.max('performed_at').as('last_performed'),
      ])
      .where('user_id', '=', userId)
      .where(
        'exercise_id',
        'in',
        frequentExercises.map((e) => e.exercise_id),
      )
      .groupBy('exercise_id')
      .execute();

    const lastPerformedMap = new Map(
      lastPerformedRows.map((r) => [r.exercise_id, r.last_performed]),
    );

    const gaps = [];
    for (const exercise of frequentExercises) {
      const lastPerformed = lastPerformedMap.get(exercise.exercise_id);
      if (!lastPerformed) continue;

      if (dayjs(lastPerformed).isBefore(recentCutoff)) {
        const daysSince = periodEnd.diff(dayjs(lastPerformed), 'day');
        const trainCount = Number(exercise.train_count);
        const weeksInWindow = 4;
        const sessionsPerWeek = Math.round(trainCount / weeksInWindow);
        const previousFrequency = `${sessionsPerWeek}x/week`;

        gaps.push({
          exerciseName: exercise.exercise_name,
          lastPerformed: dayjs(lastPerformed).format('YYYY-MM-DD'),
          daysSince,
          previousFrequency,
        });
      }
    }

    return { type: this.type, data: { gaps } };
  }
}
