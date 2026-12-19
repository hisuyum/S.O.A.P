export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 8;

// Returns an error message, or undefined when the password is fine.
export function validatePassword(password: string): string | undefined {
  if (!password) return "Please enter a password.";
  const missing: string[] = [];
  if (password.length < MIN_PASSWORD_LENGTH)
    missing.push(`at least ${MIN_PASSWORD_LENGTH} characters`);
  if (!/\d/.test(password)) missing.push("a number");
  if (!/[^A-Za-z0-9\s]/.test(password)) missing.push("a special character");
  return missing.length ? `Password needs ${missing.join(", ")}.` : undefined;
}

// The emailed code is digits only (6 by default in Supabase).
export const isValidCode = (code: string) => /^\d{6,10}$/.test(code);
