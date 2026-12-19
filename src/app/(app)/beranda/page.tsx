import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getPublicSessionUser, requireUser } from '@/server/auth/session';
import { getVendorMenuContextOrNull } from '@/server/modules/menus/service';
import { getTodayVendorSalesSummary } from '@/server/modules/sales/service';
import { getCurrentSessionSummary } from '@/server/modules/selling-sessions/service';
import { CustomerDashboard } from './customer-dashboard';
import { VendorDashboard } from './vendor-dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const user = await getPublicSessionUser();

  return {
    title:
      user?.role === 'vendor'
        ? 'Beranda Pedagang'
        : user?.role === 'admin'
          ? 'Pengaturan'
          : 'Beranda Pembeli',
  };
}

export default async function BerandaPage() {
  const user = await requireUser('/beranda');

  if (user.role === 'admin') redirect('/pengaturan');
  if (user.role === 'vendor') {
    const [vendorContext, salesSummary, sellingSession] = await Promise.all([
      getVendorMenuContextOrNull(user.id),
      getTodayVendorSalesSummary(user.id),
      getCurrentSessionSummary(user.id),
    ]);
    return (
      <VendorDashboard
        user={user}
        vendor={vendorContext?.vendor ?? null}
        menuItems={vendorContext?.items ?? []}
        todaySales={salesSummary}
        sellingSession={sellingSession}
      />
    );
  }

  return <CustomerDashboard user={user} />;
}
