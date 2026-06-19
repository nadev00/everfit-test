import { Module } from '@nestjs/common';
import { PersonalRecordsController } from './personal-records.controller';
import { PersonalRecordsService } from './personal-records.service';
import { ExercisesModule } from '../exercises/exercises.module';

@Module({
  imports: [ExercisesModule],
  controllers: [PersonalRecordsController],
  providers: [PersonalRecordsService],
})
export class PersonalRecordsModule {}
