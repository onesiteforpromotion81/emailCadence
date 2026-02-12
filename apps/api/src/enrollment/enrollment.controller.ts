import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  NotFoundException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Enrollment, EnrollmentState } from '@emailcadence/shared';
import { CreateEnrollmentDto } from '../dto/create-enrollment.dto.js';
import { UpdateCadenceStepsDto } from '../dto/update-cadence-steps.dto.js';
import { StorageService } from '../storage/storage.service.js';
import { TemporalService } from '../temporal/temporal.service.js';
import { EnrollmentService } from './enrollment.service.js';

@Controller('enrollments')
export class EnrollmentController {
  constructor(
    private readonly storageService: StorageService,
    private readonly temporalService: TemporalService,
    private readonly enrollmentService: EnrollmentService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateEnrollmentDto): Promise<Enrollment> {
    const email = dto.contactEmail.trim();
    return this.enrollmentService.createEnrollment(dto.cadenceId, email);
  }

  @Get()
  findAll(): Enrollment[] {
    return this.storageService.getAllEnrollments();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<EnrollmentState> {
    const enrollment = this.storageService.getEnrollment(id);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    let state = await this.temporalService.getWorkflowState(enrollment.workflowId);
    if (state) {
      const total = state.steps?.length ?? 0;
      if (state.status === 'COMPLETED' && total > 0 && state.currentStepIndex >= total) {
        state = { ...state, currentStepIndex: total - 1 };
      }
      this.storageService.updateEnrollment(id, {
        status: state.status,
        currentStepIndex: state.currentStepIndex,
        stepsVersion: state.stepsVersion,
      });
    }

    if (!state) {
      throw new ServiceUnavailableException('Workflow state not available');
    }
    return state;
  }

  @Post(':id/update-cadence')
  @HttpCode(HttpStatus.OK)
  async updateCadence(
    @Param('id') id: string,
    @Body() dto: UpdateCadenceStepsDto,
  ): Promise<{ success: boolean; message: string }> {
    const enrollment = this.storageService.getEnrollment(id);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }
    if (enrollment.status !== 'RUNNING') {
      throw new BadRequestException('Workflow is not running');
    }

    const result = await this.temporalService.updateWorkflowCadence(
      enrollment.workflowId,
      dto.steps,
    );

    if (result.ok) {
      this.storageService.updateEnrollment(id, {
        stepsVersion: enrollment.stepsVersion + 1,
      });
      return { success: true, message: 'Cadence updated successfully' };
    }

    const message = result.ok === false ? result.message : 'Failed to update cadence';
    throw new BadRequestException(message);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    const enrollment = this.storageService.getEnrollment(id);
    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }
    // Cancel the Temporal workflow if it's still running
    if (enrollment.status === 'RUNNING') {
      await this.temporalService.cancelWorkflow(enrollment.workflowId);
    }
    const deleted = this.storageService.deleteEnrollment(id);
    if (!deleted) {
      throw new NotFoundException('Enrollment not found');
    }
  }
}