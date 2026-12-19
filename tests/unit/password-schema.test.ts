import { describe, expect, it } from 'vitest';
import { passwordSchema, registerSchema } from '@/shared/schemas/auth';

const validRegistration = {
  name: 'Rina',
  phone: '812 3456 7890',
  code: '123456',
  role: 'customer' as const,
  acceptTerms: true,
};

describe('passwordSchema', () => {
  it('accepts a password with a letter and a digit of sufficient length', () => {
    expect(passwordSchema.safeParse('Password123').success).toBe(true);
  });

  it('rejects short passwords', () => {
    expect(passwordSchema.safeParse('Pw123').success).toBe(false);
  });

  it('rejects passwords without a digit', () => {
    expect(passwordSchema.safeParse('onlyletters').success).toBe(false);
  });

  it('rejects passwords without a letter', () => {
    expect(passwordSchema.safeParse('12345678').success).toBe(false);
  });

  it('rejects passwords longer than the bcrypt limit', () => {
    expect(passwordSchema.safeParse(`${'a'.repeat(72)}1`).success).toBe(false);
  });
});

describe('registerSchema', () => {
  it('normalizes the phone to E.164', () => {
    const result = registerSchema.safeParse({ ...validRegistration, phone: ' 812 3456 7890 ' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.phone).toBe('+6281234567890');
  });

  it('accepts the 08 and 62 prefixes', () => {
    const withZero = registerSchema.safeParse({ ...validRegistration, phone: '081234567890' });
    const withCountry = registerSchema.safeParse({ ...validRegistration, phone: '+6281234567890' });

    expect(withZero.success && withZero.data.phone).toBe('+6281234567890');
    expect(withCountry.success && withCountry.data.phone).toBe('+6281234567890');
  });

  it('rejects an invalid phone number', () => {
    expect(registerSchema.safeParse({ ...validRegistration, phone: '12345' }).success).toBe(false);
  });

  it('rejects a code that is not six digits', () => {
    expect(registerSchema.safeParse({ ...validRegistration, code: '1234' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...validRegistration, code: 'abcdef' }).success).toBe(false);
  });

  it('allows OTP-only accounts without a password for API compatibility', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });

  it('accepts a password supplied by the registration UI', () => {
    expect(
      registerSchema.safeParse({ ...validRegistration, password: 'Password123' }).success,
    ).toBe(true);
  });

  it('requires accepting the terms', () => {
    const result = registerSchema.safeParse({ ...validRegistration, acceptTerms: false });
    expect(result.success).toBe(false);
  });

  it('rejects the admin role at registration', () => {
    expect(registerSchema.safeParse({ ...validRegistration, role: 'admin' }).success).toBe(false);
  });
});
