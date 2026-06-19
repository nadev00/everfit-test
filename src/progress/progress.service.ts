import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import dayjs from '../common/lib/dayjs';
import { DB } from '../database/types';
import { ExercisesService } from '../exercises/exercises.service';
import { UnitConverter } from '../common/units/unit-converter';
import { AppErrors } from '../common/exceptions/app.exception';
import {
  WeightUnit,
  ProgressPeriod,
  ProgressAggregation,
  PERIOD_MONTHS,
  INSUFFICIENT_DATA_MESSAGE,
} from '../common/constants';
import { QueryProgressDto } from './dto/query-progress.dto';
import {
  DataPoint,
  ProgressTrend,
  ProgressResult,
  RawDataPoint,
} from './interfaces';

@Injectable()
export class ProgressService {
  constructor(
    @InjectKysely() private readonly db: Kysely<DB>,
    private readonly exercisesService: ExercisesService,
  ) {}

  async getProgress(query: QueryProgressDto): Promise<ProgressResult> {
    const exercise = await this.exercisesService.findByName(query.exerciseName);
    if (!exercise) {
      throw AppErrors.exerciseNotFound(query.exerciseName);
    }

    const unit = query.unit ?? WeightUnit.KG;
    const aggregation = query.aggregation ?? ProgressAggregation.DAILY;
    const period = query.period ?? ProgressPeriod.THREE_MONTHS;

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

    const exclusiveEndDate = dayjs(toDate).add(1, 'day').toDate();
    const startDateObj = dayjs(fromDate).toDate();

    const truncUnit = this.getTruncUnit(aggregation);

    const dateTruncExpr = `date_trunc('${truncUnit}', workouts.performed_at)`;

    const rows = (await this.db
      .selectFrom('workoutSets')
      .innerJoin('workouts', 'workouts.id', 'workoutSets.workoutId')
      .select([
        sql.raw<Date>(dateTruncExpr).as('bucket'),
        sql<string>`max(workout_sets.weight_kg)`.as('bestWeightKg'),
        sql<string>`sum(workout_sets.reps * workout_sets.weight_kg)`.as(
          'totalVolumeKg',
        ),
        sql<string>`count(*)`.as('setCount'),
      ])
      .where('workouts.userId', '=', query.userId)
      .where('workouts.exerciseId', '=', exercise.id)
      .where('workouts.performedAt', '>=', startDateObj)
      .where('workouts.performedAt', '<', exclusiveEndDate)
      .groupBy(sql.raw(dateTruncExpr))
      .orderBy('bucket', 'asc')
      .execute()) as RawDataPoint[];

    const dataPoints: DataPoint[] = rows.map((row) => ({
      date: dayjs(row.bucket).format('YYYY-MM-DD'),
      bestWeight: +UnitConverter.fromKg(Number(row.bestWeightKg), unit).toFixed(
        2,
      ),
      totalVolume: +UnitConverter.fromKg(
        Number(row.totalVolumeKg),
        unit,
      ).toFixed(2),
      setCount: Number(row.setCount),
    }));

    const trend = this.computeTrend(dataPoints);

    return {
      exerciseName: exercise.name,
      unit,
      aggregation,
      period: { from: fromDate, to: toDate },
      dataPoints,
      trend,
      message: trend === null ? INSUFFICIENT_DATA_MESSAGE : null,
    };
  }

  private getTruncUnit(aggregation: ProgressAggregation): string {
    switch (aggregation) {
      case ProgressAggregation.WEEKLY:
        return 'week';
      case ProgressAggregation.MONTHLY:
        return 'month';
      case ProgressAggregation.DAILY:
      default:
        return 'day';
    }
  }

  private computeTrend(dataPoints: DataPoint[]): ProgressTrend | null {
    if (dataPoints.length < 2) return null;

    const first = dataPoints[0];
    const last = dataPoints[dataPoints.length - 1];

    const weightChange = +(last.bestWeight - first.bestWeight).toFixed(2);
    const weightChangePercent =
      first.bestWeight !== 0
        ? +((weightChange / first.bestWeight) * 100).toFixed(2)
        : 0;

    const volumeChange = +(last.totalVolume - first.totalVolume).toFixed(2);
    const volumeChangePercent =
      first.totalVolume !== 0
        ? +((volumeChange / first.totalVolume) * 100).toFixed(2)
        : 0;

    return {
      weightChange,
      weightChangePercent,
      volumeChange,
      volumeChangePercent,
    };
  }
}
