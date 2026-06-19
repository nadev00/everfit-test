import { Module } from '@nestjs/common';
import { InsightsController } from './insights.controller';
import { InsightsService } from './insights.service';
import { MostTrainedProvider } from './providers/most-trained.provider';
import { TrainingFrequencyProvider } from './providers/training-frequency.provider';
import { MuscleBalanceProvider } from './providers/muscle-balance.provider';
import { TrainingGapsProvider } from './providers/training-gaps.provider';
import { INSIGHT_PROVIDERS } from './interfaces';

@Module({
  controllers: [InsightsController],
  providers: [
    InsightsService,
    MostTrainedProvider,
    TrainingFrequencyProvider,
    MuscleBalanceProvider,
    TrainingGapsProvider,
    {
      provide: INSIGHT_PROVIDERS,
      useFactory: (
        mostTrained: MostTrainedProvider,
        trainingFrequency: TrainingFrequencyProvider,
        muscleBalance: MuscleBalanceProvider,
        trainingGaps: TrainingGapsProvider,
      ) => [mostTrained, trainingFrequency, muscleBalance, trainingGaps],
      inject: [
        MostTrainedProvider,
        TrainingFrequencyProvider,
        MuscleBalanceProvider,
        TrainingGapsProvider,
      ],
    },
  ],
})
export class InsightsModule {}
