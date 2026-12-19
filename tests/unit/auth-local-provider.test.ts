import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createLocalProvider } from '@/server/modules/auth/providers/local';

const mocks = vi.hoisted(() => ({
  findUserByPhone: vi.fn(),
  burnPasswordComparison: vi.fn(),
  verifyPassword: vi.fn(),
}));

vi.mock('@/server/modules/auth/repository', () => ({
  findUserByPhone: mocks.findUserByPhone,
}));

vi.mock('@/server/modules/auth/password', () => ({
  burnPasswordComparison: mocks.burnPasswordComparison,
  verifyPassword: mocks.verifyPassword,
}));

const PHONE = '+6281234567890';
const PASSWORD = 'Password123';
const provider = createLocalProvider();

describe('local provider password login', () => {
  beforeEach(() => {
    mocks.findUserByPhone.mockReset();
    mocks.burnPasswordComparison.mockReset();
    mocks.verifyPassword.mockReset();
    mocks.verifyPassword.mockResolvedValue(true);
  });

  it('returns PHONE_NOT_REGISTERED after a dummy comparison', async () => {
    mocks.findUserByPhone.mockResolvedValue(null);

    await expect(
      provider.verifyPassword!({ phone: PHONE, password: PASSWORD }),
    ).rejects.toMatchObject({ code: 'PHONE_NOT_REGISTERED' });

    expect(mocks.burnPasswordComparison).toHaveBeenCalledWith(PASSWORD);
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
  });

  it('returns PASSWORD_NOT_SET for an OTP-only account', async () => {
    mocks.findUserByPhone.mockResolvedValue({
      passwordHash: null,
      phoneVerifiedAt: null,
    });

    await expect(
      provider.verifyPassword!({ phone: PHONE, password: PASSWORD }),
    ).rejects.toMatchObject({ code: 'PASSWORD_NOT_SET' });

    expect(mocks.burnPasswordComparison).toHaveBeenCalledWith(PASSWORD);
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
  });

  it('returns an identity when the password matches', async () => {
    mocks.findUserByPhone.mockResolvedValue({
      passwordHash: 'hashed-password',
      phoneVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    await expect(provider.verifyPassword!({ phone: PHONE, password: PASSWORD })).resolves.toEqual({
      provider: 'local',
      phone: PHONE,
      phoneVerified: true,
    });

    expect(mocks.verifyPassword).toHaveBeenCalledWith(PASSWORD, 'hashed-password');
  });

  it('rejects a wrong password with INVALID_CREDENTIALS', async () => {
    mocks.findUserByPhone.mockResolvedValue({
      passwordHash: 'hashed-password',
      phoneVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    mocks.verifyPassword.mockResolvedValue(false);

    await expect(
      provider.verifyPassword!({ phone: PHONE, password: PASSWORD }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });
});
