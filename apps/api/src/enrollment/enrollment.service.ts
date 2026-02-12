import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageService } from '../storage/storage.service.js';
import { TemporalService } from '../temporal/temporal.service.js';

@Injectable()
export class EnrollmentService {
  constructor(
    private readonly storage: StorageService,
    private readonly temporal: TemporalService,
  ) {}

  async createEnrollment(cadenceId: string, contactEmail: string) {
    const email = contactEmail.trim();
    const cadence = this.storage.getCadence(cadenceId);
    if (!cadence) {
      throw new NotFoundException('Cadence not found');
    }

    const workflowId = `email-cadence-${Date.now()}`;
    const enrollment = this.storage.createEnrollment(
      { cadenceId, contactEmail: email },
      workflowId,
    );
    const actualWorkflowId = `email-cadence-${enrollment.id}`;
    this.storage.updateEnrollment(enrollment.id, { workflowId: actualWorkflowId });

    await this.temporal.startEmailCadenceWorkflow(
      enrollment.id,
      cadence.id,
      email,
      cadence.steps,
    );

    return this.storage.getEnrollment(enrollment.id)!;
  }
}
