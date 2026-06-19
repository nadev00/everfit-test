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

    const frequentExercises = await this.db
      .selectFrom('workouts')
      .innerJoin('exercises', 'exercises.id', 'workouts.exerciseId')
      .select([
        'exercises.id as exerciseId',
        'exercises.name as exerciseName',
        this.db.fn.count('workouts.id').as('trainCount'),
      ])
      .where('workouts.userId', '=', userId)
      .where('workouts.performedAt', '>=', lookbackStart)
      .where('workouts.performedAt', '<', to)
      .groupBy(['exercises.id', 'exercises.name'])
      .having(this.db.fn.count('workouts.id'), '>=', 2)
      .execute();

    if (frequentExercises.length === 0) {
      return { type: this.type, data: { gaps: [] } };
    }

    const lastPerformedRows = await this.db
      .selectFrom('workouts')
      .select(['exerciseId', this.db.fn.max('performedAt').as('lastPerformed')])
      .where('userId', '=', userId)
      .where(
        'exerciseId',
        'in',
        frequentExercises.map((e) => e.exerciseId),
      )
      .groupBy('exerciseId')
      .execute();

    const lastPerformedMap = new Map(
      lastPerformedRows.map((r) => [r.exerciseId, r.lastPerformed]),
    );

    const gaps = [];
    for (const exercise of frequentExercises) {
      const lastPerformed = lastPerformedMap.get(exercise.exerciseId);
      if (!lastPerformed) continue;

      if (dayjs(lastPerformed).isBefore(recentCutoff)) {
        const daysSince = periodEnd.diff(dayjs(lastPerformed), 'day');
        const trainCount = Number(exercise.trainCount);
        const weeksInWindow = 4;
        const sessionsPerWeek = Math.round(trainCount / weeksInWindow);
        const previousFrequency = `${sessionsPerWeek}x/week`;

        gaps.push({
          exerciseName: exercise.exerciseName,
          lastPerformed: dayjs(lastPerformed).format('YYYY-MM-DD'),
          daysSince,
          previousFrequency,
        });
      }
    }

    return { type: this.type, data: { gaps } };
  }
}
