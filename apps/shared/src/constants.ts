/** Basic email format: local@domain.tld */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  const trimmed = (value ?? '').trim();
  return trimmed.length > 0 && EMAIL_REGEX.test(trimmed);
}
