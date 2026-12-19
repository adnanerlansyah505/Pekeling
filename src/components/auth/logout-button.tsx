'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, LogOut } from 'lucide-react';
import { api } from '@/lib/api-client';
import { Button, type ButtonProps } from '@/components/ui/button';

interface LogoutButtonProps {
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  showLabel?: boolean;
  redirectTo?: string;
}

export function LogoutButton({
  variant = 'ghost',
  size = 'sm',
  className,
  showLabel = true,
  redirectTo = '/masuk',
}: LogoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const handleLogout = async () => {
    setPending(true);

    try {
      await api.post('/api/auth/logout');
    } catch {
      // Even if the request fails, drop the user on the login page: the cookies
      // are cleared by the browser when they expire, and the UI should not lie
      // about being signed in.
    } finally {
      router.replace(redirectTo);
      router.refresh();
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={handleLogout}
      disabled={pending}
      aria-label={showLabel ? undefined : 'Keluar'}
    >
      {pending ? <Loader2 className="animate-spin" /> : <LogOut />}
      {showLabel ? 'Keluar' : null}
    </Button>
  );
}
