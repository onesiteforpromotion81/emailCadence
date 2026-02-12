import { Injectable } from '@nestjs/common';
import { 
  Cadence, 
  CreateCadenceDto, 
  UpdateCadenceDto,
  Enrollment,
  CreateEnrollmentDto
} from '@emailcadence/shared';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {
  private cadences: Map<string, Cadence> = new Map();
  private enrollments: Map<string, Enrollment> = new Map();

  // Cadence methods
  createCadence(dto: CreateCadenceDto): Cadence {
    const id = `cad_${uuidv4()}`;
    const now = new Date();
    const cadence: Cadence = {
      id,
      ...dto,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.cadences.set(id, cadence);
    return cadence;
  }

  getCadence(id: string): Cadence | undefined {
    return this.cadences.get(id);
  }

  updateCadence(id: string, dto: UpdateCadenceDto): Cadence | null {
    const existing = this.cadences.get(id);
    if (!existing) return null;

    const updated: Cadence = {
      ...existing,
      ...dto,
      version: existing.version + 1,
      updatedAt: new Date(),
    };
    
    this.cadences.set(id, updated);
    return updated;
  }

  getAllCadences(): Cadence[] {
    return Array.from(this.cadences.values());
  }

  deleteCadence(id: string): boolean {
    return this.cadences.delete(id);
  }

  // Enrollment methods
  createEnrollment(dto: CreateEnrollmentDto, workflowId: string): Enrollment {
    const id = `enr_${uuidv4()}`;
    const now = new Date();
    const enrollment: Enrollment = {
      id,
      ...dto,
      workflowId,
      status: 'RUNNING',
      currentStepIndex: 0,
      stepsVersion: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.enrollments.set(id, enrollment);
    return enrollment;
  }

  getEnrollment(id: string): Enrollment | undefined {
    return this.enrollments.get(id);
  }

  updateEnrollment(id: string, updates: Partial<Enrollment>): Enrollment | null {
    const existing = this.enrollments.get(id);
    if (!existing) return null;

    const updated: Enrollment = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.enrollments.set(id, updated);
    return updated;
  }

  getAllEnrollments(): Enrollment[] {
    return Array.from(this.enrollments.values());
  }

  deleteEnrollment(id: string): boolean {
    return this.enrollments.delete(id);
  }
}