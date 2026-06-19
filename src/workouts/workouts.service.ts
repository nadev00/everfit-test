import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely } from 'kysely';
import dayjs from '../common/lib/dayjs';
import { DB } from '../database/types';
import { ExercisesService } from '../exercises/exercises.service';
import { UnitConverter } from '../common/units/unit-converter';
import { AppErrors } from '../common/exceptions/app.exception';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { CursorHelper } from '../common/pagination/cursor';
import { QueryWorkoutsDto } from './dto/query-workouts.dto';
import { PAGINATION } from '../common/constants';
import { WorkoutSetRow } from './interfaces';

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectKysely() private readonly db: Kysely<DB>,
    private readonly exercisesService: ExercisesService,
  ) {}

  async create(dto: CreateWorkoutDto) {
    const exerciseMap = new Map<string, { id: string; name: string }>();
    for (const entry of dto.entries) {
      if (exerciseMap.has(entry.exerciseName.toLowerCase())) continue;
      const exercise = await this.exercisesService.findByName(
        entry.exerciseName,
      );
      if (!exercise) {
        throw AppErrors.exerciseNotFound(entry.exerciseName);
      }
      exerciseMap.set(entry.exerciseName.toLowerCase(), exercise);
    }

    return this.db.transaction().execute(async (trx) => {
      const results: Array<{
        id: string;
        exerciseName: string;
        date: string;
        setsCount: number;
      }> = [];

      for (const entry of dto.entries) {
        const exercise = exerciseMap.get(entry.exerciseName.toLowerCase())!;
        const workoutId = crypto.randomUUID();

        await trx
          .insertInto('workouts')
          .values({
            id: workoutId,
            userId: dto.userId,
            exerciseId: exercise.id,
            performedAt: dayjs(entry.date).toDate(),
            createdAt: dayjs().toDate(),
            updatedAt: dayjs().toDate(),
          })
          .execute();

        const setValues = entry.sets.map((s, i) => ({
          id: crypto.randomUUID(),
          workoutId: workoutId,
          setOrder: i + 1,
          reps: s.reps,
          weight: String(s.weight),
          weightUnit: s.unit.toLowerCase(),
          weightKg: String(UnitConverter.toKg(s.weight, s.unit)),
          createdAt: dayjs().toDate(),
        }));

        await trx.insertInto('workoutSets').values(setValues).execute();

        results.push({
          id: workoutId,
          exerciseName: exercise.name,
          date: entry.date,
          setsCount: entry.sets.length,
        });
      }

      return results;
    });
  }

  async findAll(query: QueryWorkoutsDto) {
    const limit = query.limit ?? PAGINATION.DEFAULT_LIMIT;

    let qb = this.db
      .selectFrom('workouts')
      .innerJoin('exercises', 'exercises.id', 'workouts.exerciseId')
      .select([
        'workouts.id',
        'workouts.userId',
        'workouts.performedAt',
        'exercises.name as exerciseName',
        'exercises.primaryMuscleGroup',
      ])
      .where('workouts.userId', '=', query.userId)
      .orderBy('workouts.performedAt', 'desc')
      .orderBy('workouts.id', 'desc')
      .limit(limit + 1);

    if (query.exercise) {
      qb = qb.where('exercises.name', 'ilike', `%${query.exercise}%`);
    }

    if (query.startDate) {
      qb = qb.where(
        'workouts.performedAt',
        '>=',
        dayjs(query.startDate).toDate(),
      );
    }

    if (query.endDate) {
      const endDate = dayjs(query.endDate).add(1, 'day').toDate();
      qb = qb.where('workouts.performedAt', '<', endDate);
    }

    if (query.muscleGroup) {
      qb = qb.where('exercises.primaryMuscleGroup', '=', query.muscleGroup);
    }

    if (query.cursor) {
      const decoded = CursorHelper.decode(query.cursor);
      qb = qb.where((eb) =>
        eb.or([
          eb('workouts.performedAt', '<', decoded.performedAt),
          eb.and([
            eb('workouts.performedAt', '=', decoded.performedAt),
            eb('workouts.id', '<', decoded.id),
          ]),
        ]),
      );
    }

    const rows = await qb.execute();
    const hasMore = rows.length > limit;
    const pageRows = rows.slice(0, limit);

    const workoutIds = pageRows.map((r) => r.id);
    const setsMap = new Map<string, WorkoutSetRow[]>();

    if (workoutIds.length > 0) {
      const sets = await this.db
        .selectFrom('workoutSets')
        .selectAll()
        .where('workoutId', 'in', workoutIds)
        .orderBy('setOrder', 'asc')
        .execute();

      for (const s of sets) {
        const existing = setsMap.get(s.workoutId) ?? [];
        existing.push(s);
        setsMap.set(s.workoutId, existing);
      }
    }

    const data = pageRows.map((row) => {
      const rawSets = setsMap.get(row.id) ?? [];
      return {
        id: row.id,
        exerciseName: row.exerciseName,
        muscleGroup: row.primaryMuscleGroup,
        performedAt: row.performedAt,
        sets: rawSets.map((s) => {
          const weight = query.unit
            ? UnitConverter.fromKg(Number(s.weightKg), query.unit)
            : Number(s.weight);
          const unit = query.unit ?? s.weightUnit;
          return {
            setOrder: s.setOrder,
            reps: s.reps,
            weight,
            unit,
          };
        }),
      };
    });

    const nextCursor = hasMore
      ? CursorHelper.encode(
          dayjs(pageRows[pageRows.length - 1].performedAt).toDate(),
          pageRows[pageRows.length - 1].id,
        )
      : null;

    return { data, nextCursor, limit };
  }
}
