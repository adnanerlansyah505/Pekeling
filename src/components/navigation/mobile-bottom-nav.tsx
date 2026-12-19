'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardList, Heart, Home, MessageCircle, Search, Settings, Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/shared/types';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const VENDOR_NAV_ITEMS: NavItem[] = [
  { href: '/beranda', label: 'Beranda', icon: Home },
  { href: '/beranda/catatan', label: 'Catatan', icon: ClipboardList },
  { href: '/beranda/chat', label: 'Chat', icon: MessageCircle },
  { href: '/beranda/usaha', label: 'Usaha', icon: Store },
];

const CUSTOMER_NAV_ITEMS: NavItem[] = [
  { href: '/beranda', label: 'Beranda', icon: Home },
  { href: '/cari', label: 'Jelajah', icon: Search },
  { href: '/favorit', label: 'Favorit', icon: Heart },
  { href: '/beranda/chat', label: 'Chat', icon: MessageCircle },
  { href: '/pengaturan', label: 'Akun', icon: Settings },
];

const ADMIN_NAV_ITEMS: NavItem[] = [{ href: '/pengaturan', label: 'Akun', icon: Settings }];

interface MobileBottomNavProps {
  role: UserRole;
  /** Additional class names for the nav container */
  className?: string;
}

export function MobileBottomNav({ role, className }: MobileBottomNavProps) {
  const pathname = usePathname();
  const items =
    role === 'vendor' ? VENDOR_NAV_ITEMS : role === 'admin' ? ADMIN_NAV_ITEMS : CUSTOMER_NAV_ITEMS;

  return (
    <nav
      className={cn(
        'border-border bg-background fixed inset-x-0 bottom-0 z-40 border-t lg:hidden',
        className,
      )}
    >
      <div className="mx-auto flex items-center justify-around px-2 py-2 sm:px-4">
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex min-w-0 flex-col items-center gap-1 px-2 py-1.5 transition-colors sm:px-4',
                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                className={cn(
                  'flex size-10 items-center justify-center rounded-xl transition-colors',
                  isActive && 'bg-lime',
                )}
              >
                <item.icon className="size-5" />
              </span>
              <span className={cn('text-[11px]', isActive ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
