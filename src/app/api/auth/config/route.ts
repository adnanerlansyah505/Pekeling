import { withRoute } from '@/server/http/handler';
import { getPublicAuthConfig } from '@/server/modules/auth/providers';

export const runtime = 'nodejs';

/**
 * Public description of the configured identity provider.
 *
 * The browser uses this to decide which sign-in strategies to render, so the
 * UI never hardcodes `local` or a specific vendor.
 */
export const GET = withRoute({}, async () => getPublicAuthConfig());
