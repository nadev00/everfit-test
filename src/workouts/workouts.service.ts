import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely } from 'kysely';
import { Database } from '../database/types';
import { ExercisesService } from '../exercises/exercises.service';
import { UnitConverter } from '../common/units/unit-converter';
import { AppErrors } from '../common/exceptions/app.exception';
import { CreateWorkoutDto } from './dto/create-workout.dto';

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectKysely() private readonly db: Kysely<Database>,
    private readonly exercisesService: ExercisesService,
  ) {}

  async create(dto: CreateWorkoutDto) {
    const results: Array<{
      id: string;
      exerciseName: string;
      date: string;
      setsCount: number;
    }> = [];

    await this.db.transaction().execute(async (trx) => {
      for (const entry of dto.entries) {
        const exercise = await this.exercisesService.findByName(
          entry.exerciseName,
        );
        if (!exercise) {
          throw AppErrors.exerciseNotFound(entry.exerciseName);
        }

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

        for (let i = 0; i < entry.sets.length; i++) {
          const s = entry.sets[i];
          const weightKg = UnitConverter.toKg(s.weight, s.unit);

          await trx
            .insertInto('workout_sets')
            .values({
              id: crypto.randomUUID(),
              workout_id: workoutId,
              set_order: i + 1,
              reps: s.reps,
              weight: String(s.weight),
              weight_unit: s.unit.toLowerCase(),
              weight_kg: String(weightKg),
              created_at: new Date(),
            })
            .execute();
        }

        results.push({
          id: workoutId,
          exerciseName: exercise.name,
          date: entry.date,
          setsCount: entry.sets.length,
        });
      }
    });

    return results;
  }
}
