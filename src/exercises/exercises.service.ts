import { Injectable } from '@nestjs/common';
import { InjectKysely } from 'nestjs-kysely';
import { Kysely } from 'kysely';
import { Database } from '../database/types';
import { QueryExercisesDto } from './dto/query-exercises.dto';

@Injectable()
export class ExercisesService {
  constructor(@InjectKysely() private readonly db: Kysely<Database>) {}

  async findAll(query: QueryExercisesDto) {
    let qb = this.db
      .selectFrom('exercises')
      .select([
        'id',
        'name',
        'primary_muscle_group',
        'secondary_muscle_groups',
      ])
      .orderBy('name', 'asc');

    if (query.search) {
      qb = qb.where('name', 'ilike', `%${query.search}%`);
    }

    if (query.muscleGroup) {
      qb = qb.where('primary_muscle_group', '=', query.muscleGroup);
    }

    return qb.execute();
  }

  async findByName(name: string) {
    return this.db
      .selectFrom('exercises')
      .selectAll()
      .where((eb) => eb(eb.fn('lower', ['name']), '=', name.toLowerCase()))
      .executeTakeFirst();
  }
}
