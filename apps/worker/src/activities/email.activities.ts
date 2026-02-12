import { MockEmailResult } from '@emailcadence/shared';

export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
}

export async function sendEmail(input: SendEmailInput): Promise<MockEmailResult> {
  console.log(`[Activity] Mock sending email to: ${input.to}`);
  console.log(`[Activity] Subject: ${input.subject}`);
  console.log(`[Activity] Body: ${input.body}`);
  
  // Simulate some processing time
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Always return success
  return {
    success: true,
    messageId: `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
  };
}