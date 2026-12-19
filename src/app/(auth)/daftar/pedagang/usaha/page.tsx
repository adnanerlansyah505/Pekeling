import type { Metadata } from 'next';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { UsahaForm } from './usaha-form';

export const metadata: Metadata = {
  title: 'Kenalkan usahamu',
};

export default function UsahaPage() {
  return (
    <AuthSplitShell formClassName="max-w-[560px]">
      <UsahaForm />
    </AuthSplitShell>
  );
}
