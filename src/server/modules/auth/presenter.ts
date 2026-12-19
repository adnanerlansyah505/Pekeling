import type { UserRow } from '@/server/db/schema';
import type { PublicUser } from '@/shared/types';

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role,
    phoneVerified: user.phoneVerifiedAt !== null,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
  };
}
