import * as wf from '@temporalio/workflow';
import { 
  CadenceStep, 
  EnrollmentStatus, 
  EnrollmentState,
  MockEmailResult 
} from '@emailcadence/shared';
import type * as activities from '../activities/email.activities.js';

const { sendEmail } = wf.proxyActivities<typeof activities>({
  startToCloseTimeout: '30 seconds',
  retry: {
    maximumAttempts: 3,
  },
});

export interface WorkflowInput {
  enrollmentId: string;
  cadenceId: string;
  contactEmail: string;
  steps: CadenceStep[];  // ✅ Fixed: renamed from initialSteps
}

// ✅ Define workflow with export function, not defineWorkflow
export async function emailCadenceWorkflow(args: WorkflowInput): Promise<any> {
  const { enrollmentId, cadenceId, contactEmail, steps: initialSteps } = args;
  const stepsArray = Array.isArray(initialSteps) ? initialSteps : [];

  // ✅ Use regular variable, not workflowMutable (deprecated)
  let state: EnrollmentState = {
    enrollmentId,
    cadenceId,
    contactEmail,
    currentStepIndex: 0,
    stepsVersion: 1,
    status: 'RUNNING' as EnrollmentStatus,
    steps: stepsArray,
  };

  // ✅ Query handler - correct syntax
  wf.setHandler(
    wf.defineQuery<EnrollmentState>('getState'),
    () => ({ ...state })
  );

  // ✅ Signal handler - correct signature
  wf.setHandler(
    wf.defineSignal<[CadenceStep[]]>('updateCadence'),
    (newSteps: CadenceStep[]) => {
      console.log(`[Workflow ${enrollmentId}] Received cadence update signal`);
      const steps = Array.isArray(newSteps) ? newSteps : [];

      // Rule 1: Already completed steps remain completed
      // Rule 2: Keep currentStepIndex
      // Rule 3: If new steps length <= currentStepIndex, mark COMPLETED (currentStepIndex = step - 1)
      if (steps.length <= state.currentStepIndex) {
        state.status = 'COMPLETED';
        state.currentStepIndex = steps.length > 0 ? steps.length - 1 : 0;
      } else {
        // Rule 4: Continue from currentStepIndex using new steps
        state.steps = steps;
      }

      // Rule 5: Increment stepsVersion
      state.stepsVersion += 1;

      console.log(`[Workflow ${enrollmentId}] Cadence updated to version ${state.stepsVersion}`);
    }
  );

  // ✅ Main execution logic (no executeUpdate needed)
  while (state.currentStepIndex < state.steps.length && state.status === 'RUNNING') {
    const step = state.steps[state.currentStepIndex];
    
    console.log(`[Workflow ${enrollmentId}] Executing step ${state.currentStepIndex + 1}/${state.steps.length}: ${step.type}`);
    
    try {
      if (step.type === 'WAIT') {
        // ✅ Fix: Check if seconds exists
        const waitSeconds = step.seconds ?? 60; // Default to 60 seconds if undefined
        await wf.sleep(waitSeconds * 1000);
        console.log(`[Workflow ${enrollmentId}] Wait completed: ${waitSeconds} seconds`);
      } else if (step.type === 'SEND_EMAIL') {
        const result: MockEmailResult = await sendEmail({
          to: contactEmail,
          subject: step.subject || 'No subject',
          body: step.body || '',
        });
        
        if (!result.success) {
          throw new Error(`Email failed: ${result.messageId}`);
        }
        
        console.log(`[Workflow ${enrollmentId}] Email sent: ${step.subject}`);
      }
      
      // Advance: currentStepIndex stays 0-based (step number - 1). When completed, set to last step index.
      if (state.currentStepIndex + 1 >= state.steps.length) {
        state.status = 'COMPLETED';
        state.currentStepIndex = state.steps.length - 1; // last step index (step 3 → index 2)
        console.log(`[Workflow ${enrollmentId}] All steps completed`);
      } else {
        state.currentStepIndex++;
      }
    } catch (error) {
      console.error(`[Workflow ${enrollmentId}] Error in step ${state.currentStepIndex}:`, error);
      state.status = 'FAILED';
      throw error;
    }
  }
  
  return {
    enrollmentId,
    status: state.status,
    completedSteps: state.currentStepIndex,
    totalSteps: state.steps.length,
    stepsVersion: state.stepsVersion,
  };
}

// ✅ Export workflow name
export const workflow = {
  name: 'emailCadenceWorkflow',
  fn: emailCadenceWorkflow,
};