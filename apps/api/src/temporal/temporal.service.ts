import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Connection, WorkflowClient } from '@temporalio/client';
import { EnrollmentState } from '@emailcadence/shared';

@Injectable()
export class TemporalService implements OnModuleInit {
  private connection: Connection;
  private client: WorkflowClient;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    await this.connect();
  }

  private async connect() {
    const address = this.configService.get<string>('TEMPORAL_ADDRESS', 'localhost:7233');
    const namespace = this.configService.get<string>('TEMPORAL_NAMESPACE', 'default');
    
    this.connection = await Connection.connect({ address });
    this.client = new WorkflowClient({
      connection: this.connection,
      namespace,
    });
    
    console.log('Connected to Temporal server at', address);
  }

  getClient(): WorkflowClient {
    return this.client;
  }

  getTaskQueue(): string {
    return this.configService.get<string>('TEMPORAL_TASK_QUEUE', 'email-cadence');
  }

  async startEmailCadenceWorkflow(
    enrollmentId: string,
    cadenceId: string,
    contactEmail: string,
    steps: any[]
  ) {
    const workflowId = `email-cadence-${enrollmentId}`;
    const taskQueue = this.getTaskQueue();

    const handle = await this.client.start('emailCadenceWorkflow', {
      args: [{ enrollmentId, cadenceId, contactEmail, steps }],
      taskQueue,
      workflowId,
    });

    return { workflowId: handle.workflowId };
  }

  async getWorkflowState(workflowId: string): Promise<EnrollmentState | null> {
    try {
      const handle = this.client.getHandle(workflowId);
      const state = await handle.query<EnrollmentState>('getState');
      return state;
    } catch (error) {
      console.error('Error getting workflow state:', error);
      return null;
    }
  }

  async updateWorkflowCadence(workflowId: string, steps: any[]): Promise<{ ok: true } | { ok: false; message: string }> {
    try {
      const handle = this.client.getHandle(workflowId);
      await handle.signal('updateCadence', steps);
      return { ok: true };
    } catch (error: any) {
      const message = error?.message ?? String(error);
      console.error('Error updating workflow cadence:', message);
      return { ok: false, message };
    }
  }

  async cancelWorkflow(workflowId: string): Promise<{ ok: true } | { ok: false; message: string }> {
    try {
      const handle = this.client.getHandle(workflowId);
      await handle.cancel();
      return { ok: true };
    } catch (error: any) {
      const message = error?.message ?? String(error);
      console.error('Error cancelling workflow:', message);
      return { ok: false, message };
    }
  }
}