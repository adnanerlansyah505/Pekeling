import bcrypt from 'bcryptjs';

const BCRYPT_COST = 12;

/**
 * A hash used to keep login timing roughly constant when the email does not
 * exist. Without it, "user not found" returns noticeably faster than
 * "wrong password", which leaks account existence.
 */
let dummyHash: string | null = null;

async function getDummyHash(): Promise<string> {
  if (!dummyHash) {
    dummyHash = await bcrypt.hash('pekeling-timing-equalizer', BCRYPT_COST);
  }
  return dummyHash;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Runs a comparison against a throwaway hash to equalise response timing. */
export async function burnPasswordComparison(plain: string): Promise<void> {
  await bcrypt.compare(plain, await getDummyHash());
}
