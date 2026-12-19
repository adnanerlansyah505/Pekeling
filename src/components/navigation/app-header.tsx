'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { LogoutButton } from '@/components/auth/logout-button';
import { Logo } from '@/components/brand/logo';
import { cn } from '@/lib/utils';
import { homePathForRole } from '@/shared/routes';
import type { PublicUser } from '@/shared/types';

interface NavItem {
  href: string;
  label: string;
}

const VENDOR_LINKS: NavItem[] = [
  { href: '/beranda', label: 'Beranda' },
  { href: '/beranda/catatan', label: 'Catatan penjualan' },
  { href: '/beranda/chat', label: 'Chat' },
  { href: '/beranda/usaha', label: 'Usaha saya' },
];

const CUSTOMER_LINKS: NavItem[] = [
  { href: '/beranda', label: 'Beranda' },
  { href: '/cari', label: 'Jelajah' },
  { href: '/favorit', label: 'Favorit' },
  { href: '/beranda/chat', label: 'Chat' },
  { href: '/pengaturan', label: 'Pengaturan' },
];

const ADMIN_LINKS: NavItem[] = [{ href: '/pengaturan', label: 'Pengaturan' }];

export function AppHeader({ user }: { user: PublicUser }) {
  const pathname = usePathname();
  const home = homePathForRole(user.role);
  const links =
    user.role === 'vendor' ? VENDOR_LINKS : user.role === 'admin' ? ADMIN_LINKS : CUSTOMER_LINKS;

  return (
    <header className="border-border/60 bg-background/90 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[81rem] items-center justify-between gap-4 px-6 sm:h-20">
        <div className="flex min-w-0 items-center gap-8">
          <Logo href={home} />
          <nav className="hidden items-center gap-2 lg:flex">
            {links.map((link) => {
              const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'rounded-full px-5 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-foreground text-background font-semibold'
                      : 'text-muted-foreground hover:text-foreground font-medium',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <Link
            href="/cari"
            className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-semibold lg:hidden"
          >
            Jelajah
            <ArrowUpRight className="size-4" />
          </Link>
          <Link
            href="/cari"
            className="border-border text-foreground hover:bg-accent hidden items-center gap-1 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors lg:inline-flex"
          >
            {user.role === 'vendor' ? 'Lihat jelajah' : 'Jelajah'}
            <ArrowUpRight className="size-4" />
          </Link>
          <LogoutButton
            variant="ghost"
            size="sm"
            showLabel={false}
            className="text-muted-foreground"
          />
        </div>
      </div>
    </header>
  );
}
