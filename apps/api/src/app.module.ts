import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CadenceController } from './cadence/cadence.controller.js';
import { EnrollmentController } from './enrollment/enrollment.controller.js';
import { EnrollmentService } from './enrollment/enrollment.service.js';
import { TemporalService } from './temporal/temporal.service.js';
import { StorageService } from './storage/storage.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
  ],
  controllers: [CadenceController, EnrollmentController],
  providers: [StorageService, TemporalService, EnrollmentService],
})
export class AppModule {}