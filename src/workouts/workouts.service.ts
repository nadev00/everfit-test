import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely } from 'kysely';
import { Database } from '../database/types';
import { ExercisesService } from '../exercises/exercises.service';
import { UnitConverter } from '../common/units/unit-converter';
import { AppErrors } from '../common/exceptions/app.exception';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { CursorHelper } from '../common/pagination/cursor';
import { QueryWorkoutsDto } from './dto/query-workouts.dto';
import { PAGINATION } from '../common/constants';

interface WorkoutSetRow {
  id: string;
  workout_id: string;
  set_order: number;
  reps: number;
  weight: string;
  weight_unit: string;
  weight_kg: string;
  created_at: Date;
}

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectKysely() private readonly db: Kysely<Database>,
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
            user_id: dto.userId,
            exercise_id: exercise.id,
            performed_at: new Date(entry.date),
            created_at: new Date(),
            updated_at: new Date(),
          })
          .execute();

        const setValues = entry.sets.map((s, i) => ({
          id: crypto.randomUUID(),
          workout_id: workoutId,
          set_order: i + 1,
          reps: s.reps,
          weight: String(s.weight),
          weight_unit: s.unit.toLowerCase(),
          weight_kg: String(UnitConverter.toKg(s.weight, s.unit)),
          created_at: new Date(),
        }));

        await trx.insertInto('workout_sets').values(setValues).execute();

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
      .innerJoin('exercises', 'exercises.id', 'workouts.exercise_id')
      .select([
        'workouts.id',
        'workouts.user_id',
        'workouts.performed_at',
        'exercises.name as exercise_name',
        'exercises.primary_muscle_group',
      ])
      .where('workouts.user_id', '=', query.userId)
      .orderBy('workouts.performed_at', 'desc')
      .orderBy('workouts.id', 'desc')
      .limit(limit + 1);

    if (query.exercise) {
      qb = qb.where('exercises.name', 'ilike', `%${query.exercise}%`);
    }

    if (query.startDate) {
      qb = qb.where('workouts.performed_at', '>=', new Date(query.startDate));
    }

    if (query.endDate) {
      const endDate = new Date(query.endDate);
      endDate.setDate(endDate.getDate() + 1);
      qb = qb.where('workouts.performed_at', '<', endDate);
    }

    if (query.muscleGroup) {
      qb = qb.where('exercises.primary_muscle_group', '=', query.muscleGroup);
    }

    if (query.cursor) {
      const decoded = CursorHelper.decode(query.cursor);
      qb = qb.where((eb) =>
        eb.or([
          eb('workouts.performed_at', '<', decoded.performedAt),
          eb.and([
            eb('workouts.performed_at', '=', decoded.performedAt),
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
        .selectFrom('workout_sets')
        .selectAll()
        .where('workout_id', 'in', workoutIds)
        .orderBy('set_order', 'asc')
        .execute();

      for (const s of sets) {
        const existing = setsMap.get(s.workout_id) ?? [];
        existing.push(s);
        setsMap.set(s.workout_id, existing);
      }
    }

    const data = pageRows.map((row) => {
      const rawSets = setsMap.get(row.id) ?? [];
      return {
        id: row.id,
        exerciseName: row.exercise_name,
        muscleGroup: row.primary_muscle_group,
        performedAt: row.performed_at,
        sets: rawSets.map((s) => {
          const weight = query.unit
            ? UnitConverter.fromKg(Number(s.weight_kg), query.unit)
            : Number(s.weight);
          const unit = query.unit ?? s.weight_unit;
          return {
            setOrder: s.set_order,
            reps: s.reps,
            weight,
            unit,
          };
        }),
      };
    });

    const nextCursor = hasMore
      ? CursorHelper.encode(
          new Date(pageRows[pageRows.length - 1].performed_at),
          pageRows[pageRows.length - 1].id,
        )
      : null;

    return { data, nextCursor, limit };
  }
}
