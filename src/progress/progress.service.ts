import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely, sql } from 'kysely';
import dayjs from '../common/lib/dayjs';
import { Database } from '../database/types';
import { ExercisesService } from '../exercises/exercises.service';
import { UnitConverter } from '../common/units/unit-converter';
import { AppErrors } from '../common/exceptions/app.exception';
import { WeightUnit } from '../common/constants';
import {
  QueryProgressDto,
  ProgressPeriod,
  ProgressAggregation,
} from './dto/query-progress.dto';
import {
  DataPoint,
  ProgressTrend,
  ProgressResult,
  RawDataPoint,
} from './interfaces';

const PERIOD_MONTHS: Record<ProgressPeriod, number> = {
  [ProgressPeriod.ONE_MONTH]: 1,
  [ProgressPeriod.THREE_MONTHS]: 3,
  [ProgressPeriod.SIX_MONTHS]: 6,
};

const INSUFFICIENT_DATA_MESSAGE = 'Insufficient data for trend analysis';

@Injectable()
export class ProgressService {
  constructor(
    @InjectKysely() private readonly db: Kysely<Database>,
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
      .selectFrom('workout_sets')
      .innerJoin('workouts', 'workouts.id', 'workout_sets.workout_id')
      .select([
        sql.raw<Date>(dateTruncExpr).as('bucket'),
        sql<string>`max(workout_sets.weight_kg)`.as('best_weight_kg'),
        sql<string>`sum(workout_sets.reps * workout_sets.weight_kg)`.as(
          'total_volume_kg',
        ),
        sql<string>`count(*)`.as('set_count'),
      ])
      .where('workouts.user_id', '=', query.userId)
      .where('workouts.exercise_id', '=', exercise.id)
      .where('workouts.performed_at', '>=', startDateObj)
      .where('workouts.performed_at', '<', exclusiveEndDate)
      .groupBy(sql.raw(dateTruncExpr))
      .orderBy('bucket', 'asc')
      .execute()) as RawDataPoint[];

    const dataPoints: DataPoint[] = rows.map((row) => ({
      date: dayjs(row.bucket).format('YYYY-MM-DD'),
      bestWeight: +UnitConverter.fromKg(
        Number(row.best_weight_kg),
        unit,
      ).toFixed(2),
      totalVolume: +UnitConverter.fromKg(
        Number(row.total_volume_kg),
        unit,
      ).toFixed(2),
      setCount: Number(row.set_count),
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
