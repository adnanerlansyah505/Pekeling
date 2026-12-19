import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth/session';
import { getVendorMenuContextOrNull } from '@/server/modules/menus/service';
import { getCurrentSessionSummary } from '@/server/modules/selling-sessions/service';
import { homePathForRole } from '@/shared/routes';
import { SellingModeClient } from '@/components/selling/selling-mode-client';

export const metadata: Metadata = {
  title: 'Mode jualan',
  description: 'Mulai, kelola, dan tutup sesi jualanmu.',
  robots: { index: false, follow: false },
};

export default async function JualanPage() {
  const user = await requireUser('/beranda/jualan');
  if (user.role !== 'vendor') redirect(homePathForRole(user.role));

  const [context, sessionSummary] = await Promise.all([
    getVendorMenuContextOrNull(user.id),
    getCurrentSessionSummary(user.id),
  ]);

  return (
    <SellingModeClient
      vendor={context?.vendor ?? null}
      menuItems={context?.items ?? []}
      initialSummary={
        sessionSummary ?? {
          active: null,
          todayRevenue: 0,
          todayRevenueLabel: 'Rp0',
          todayTransactionCount: 0,
          todayQuantityTotal: 0,
        }
      }
    />
  );
}
