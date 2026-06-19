import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import dayjs from '../common/lib/dayjs';
import { Database } from '../database/types';
import { ExercisesService } from '../exercises/exercises.service';
import { UnitConverter } from '../common/units/unit-converter';
import { AppErrors } from '../common/exceptions/app.exception';
import { WeightUnit } from '../common/constants';
import { QueryPrsDto } from './dto/query-prs.dto';
import { PRResult, FormattedPRs, PeriodPRs } from './interfaces';

@Injectable()
export class PersonalRecordsService {
  constructor(
    @InjectKysely() private readonly db: Kysely<Database>,
    private readonly exercisesService: ExercisesService,
  ) {}

  async getPRs(query: QueryPrsDto) {
    const exercise = await this.exercisesService.findByName(query.exerciseName);
    if (!exercise) {
      throw AppErrors.exerciseNotFound(query.exerciseName);
    }

    const unit = query.unit ?? WeightUnit.KG;
    const allTimePRs = await this.computePRs(query.userId, exercise.id);

    let comparison: {
      currentPeriod: PeriodPRs;
      previousPeriod: PeriodPRs;
    } | null = null;

    if (query.currentFrom && query.currentTo) {
      const currentPRs = await this.computePRs(
        query.userId,
        exercise.id,
        dayjs(query.currentFrom).toDate(),
        dayjs(query.currentTo).toDate(),
      );

      let previousFrom = query.previousFrom
        ? dayjs(query.previousFrom)
        : undefined;
      let previousTo = query.previousTo ? dayjs(query.previousTo) : undefined;

      if (!previousFrom || !previousTo) {
        const currentMs = dayjs(query.currentTo).diff(dayjs(query.currentFrom));
        previousTo = dayjs(query.currentFrom);
        previousFrom = previousTo.subtract(currentMs, 'millisecond');
      }

      const previousPRs = await this.computePRs(
        query.userId,
        exercise.id,
        previousFrom.toDate(),
        previousTo.toDate(),
      );

      comparison = {
        currentPeriod: {
          from: query.currentFrom,
          to: query.currentTo,
          ...this.formatPRs(currentPRs, unit),
        },
        previousPeriod: {
          from: previousFrom.format('YYYY-MM-DD'),
          to: previousTo.format('YYYY-MM-DD'),
          ...this.formatPRs(previousPRs, unit),
        },
      };
    }

    return {
      exerciseName: exercise.name,
      unit,
      ...this.formatPRs(allTimePRs, unit),
      comparison,
    };
  }

  private async computePRs(
    userId: string,
    exerciseId: string,
    from?: Date,
    to?: Date,
  ): Promise<PRResult | null> {
    let qb = this.db
      .selectFrom('workout_sets')
      .innerJoin('workouts', 'workouts.id', 'workout_sets.workout_id')
      .select([
        'workout_sets.reps',
        'workout_sets.weight_kg',
        'workouts.performed_at',
        sql<number>`workout_sets.reps * workout_sets.weight_kg`.as('volume'),
        sql<number>`workout_sets.weight_kg * (1 + workout_sets.reps / 30.0)`.as(
          'estimated_1rm',
        ),
      ])
      .where('workouts.user_id', '=', userId)
      .where('workouts.exercise_id', '=', exerciseId);

    if (from) qb = qb.where('workouts.performed_at', '>=', from);
    if (to) {
      const endDate = dayjs(to).add(1, 'day').toDate();
      qb = qb.where('workouts.performed_at', '<', endDate);
    }

    const rows = await qb.execute();

    if (rows.length === 0) return null;

    let heaviest = rows[0];
    let highestVolume = rows[0];
    let best1RM = rows[0];

    for (const row of rows) {
      if (Number(row.weight_kg) > Number(heaviest.weight_kg)) heaviest = row;
      if (Number(row.volume) > Number(highestVolume.volume))
        highestVolume = row;
      if (Number(row.estimated_1rm) > Number(best1RM.estimated_1rm))
        best1RM = row;
    }

    return { heaviest, highestVolume, best1RM };
  }

  private formatPRs(prs: PRResult | null, unit: WeightUnit): FormattedPRs {
    if (!prs) {
      return {
        heaviestSet: null,
        highestVolume: null,
        bestEstimated1RM: null,
      };
    }

    const convert = (kg: number) => UnitConverter.fromKg(kg, unit);

    return {
      heaviestSet: {
        weight: convert(Number(prs.heaviest.weight_kg)),
        reps: prs.heaviest.reps,
        achievedAt: prs.heaviest.performed_at,
      },
      highestVolume: {
        weight: convert(Number(prs.highestVolume.weight_kg)),
        reps: prs.highestVolume.reps,
        volume: +convert(Number(prs.highestVolume.volume)).toFixed(2),
        achievedAt: prs.highestVolume.performed_at,
      },
      bestEstimated1RM: {
        weight: convert(Number(prs.best1RM.weight_kg)),
        reps: prs.best1RM.reps,
        estimated1RM: +convert(Number(prs.best1RM.estimated_1rm)).toFixed(2),
        achievedAt: prs.best1RM.performed_at,
      },
    };
  }
}
