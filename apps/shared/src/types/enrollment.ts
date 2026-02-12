import { CadenceStep } from "./cadence.js";

export type EnrollmentStatus = 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface Enrollment {
  id: string;
  cadenceId: string;
  contactEmail: string;
  workflowId: string;
  status: EnrollmentStatus;
  currentStepIndex: number;
  stepsVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEnrollmentDto {
  cadenceId: string;
  contactEmail: string;
}

export interface UpdateEnrollmentDto {
  steps?: CadenceStep[];
}

export interface EnrollmentState {
  enrollmentId: string;
  cadenceId: string;
  contactEmail: string;
  /** 0-based index of current/last step. Step number (1-based) = currentStepIndex + 1 */
  currentStepIndex: number;
  stepsVersion: number;
  status: EnrollmentStatus;
  steps: CadenceStep[];
}