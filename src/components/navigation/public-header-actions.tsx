'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { LogoutButton } from '@/components/auth/logout-button';
import { Button } from '@/components/ui/button';
import { homePathForRole } from '@/shared/routes';
import type { PublicUser } from '@/shared/types';

interface PublicHeaderActionsProps {
  user: PublicUser | null;
  /** Where to send the user after logging out from this public page. */
  logoutRedirect: string;
  /** Vendor registration CTA is hidden on the landing header. */
  showVendorCta?: boolean;
  /** Landing keeps a primary “Cari Pedagang” action next to “Masuk”. */
  showSearchCta?: boolean;
}

export function PublicHeaderActions({
  user,
  logoutRedirect,
  showVendorCta = true,
  showSearchCta = false,
}: PublicHeaderActionsProps) {
  if (!user) {
    return (
      <>
        {showVendorCta ? (
          <Button
            asChild
            variant="link"
            size="sm"
            className="text-muted-foreground hidden sm:inline-flex"
          >
            <Link href="/daftar">Saya pedagang</Link>
          </Button>
        ) : null}
        <Button
          asChild
          variant={showSearchCta ? 'ghost' : 'default'}
          size={showSearchCta ? 'sm' : 'pill'}
        >
          <Link href="/masuk">Masuk</Link>
        </Button>
        {showSearchCta ? (
          <Button asChild className="bg-foreground text-on-dark hover:bg-primary" size="pill">
            <Link href="/cari">
              Cari Pedagang
              <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        ) : null}
      </>
    );
  }

  const home = homePathForRole(user.role);
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const homeLabel = user.role === 'admin' ? 'Pengaturan' : 'Beranda';

  return (
    <>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="text-muted-foreground hidden sm:inline-flex"
      >
        <Link href="/pengaturan">Hai, {firstName}</Link>
      </Button>
      <Button asChild variant="default" size="pill">
        <Link href={home}>{homeLabel}</Link>
      </Button>
      <LogoutButton
        variant="ghost"
        size="sm"
        showLabel={false}
        redirectTo={logoutRedirect}
        className="text-muted-foreground"
      />
    </>
  );
}
