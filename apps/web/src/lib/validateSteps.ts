import type { CadenceStep } from '@emailcadence/shared';

export class StepValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StepValidationError';
  }
}

/**
 * Parses and validates a JSON string into an array of CadenceStep.
 * @throws {StepValidationError} when JSON is invalid or steps don't match the schema
 */
export function validateStepsJson(json: string): CadenceStep[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (err) {
    const msg = err instanceof SyntaxError ? err.message : String(err);
    throw new StepValidationError(`Invalid JSON: ${msg}. Check commas and quotes.`);
  }

  if (!Array.isArray(parsed)) {
    throw new StepValidationError(
      'Steps must be a JSON array, e.g. [ { "id": "1", "type": "SEND_EMAIL", ... } ]'
    );
  }

  const steps: CadenceStep[] = parsed.map((item, index) => {
    if (item === null || typeof item !== 'object') {
      throw new StepValidationError(
        `Step ${index} must be an object with "id" and "type". Example: { "id": "1", "type": "SEND_EMAIL", "subject": "...", "body": "..." }`
      );
    }
    const obj = item as Record<string, unknown>;
    const id = obj.id != null ? String(obj.id) : undefined;
    const type = obj.type;
    if (!id || !type) {
      throw new StepValidationError(
        `Step ${index} must have "id" (string or number) and "type" ("SEND_EMAIL" or "WAIT"). Got: ${JSON.stringify({ id: obj.id, type: obj.type })}`
      );
    }
    if (type !== 'SEND_EMAIL' && type !== 'WAIT') {
      throw new StepValidationError(`Step ${index}: "type" must be "SEND_EMAIL" or "WAIT", got "${type}"`);
    }
    if (type === 'WAIT' && typeof obj.seconds !== 'number') {
      throw new StepValidationError(`Step ${index}: WAIT requires "seconds" as a number (e.g. 10)`);
    }
    if (type === 'SEND_EMAIL') {
      if (!obj.subject || !obj.body) {
        throw new StepValidationError(`Step ${index}: SEND_EMAIL requires "subject" and "body" strings`);
      }
    }
    return {
      id,
      type: type as 'SEND_EMAIL' | 'WAIT',
      subject: type === 'SEND_EMAIL' ? String(obj.subject) : undefined,
      body: type === 'SEND_EMAIL' ? String(obj.body) : undefined,
      seconds: type === 'WAIT' ? Number(obj.seconds) : undefined,
    };
  });

  return steps;
}
