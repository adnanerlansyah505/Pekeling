import type { Metadata } from 'next';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { getPublicAuthConfig } from '@/server/modules/auth/providers';
import { RoleSelectForm } from './role-select-form';

export const metadata: Metadata = {
  title: 'Buat password & pilih tipe akun',
};

export const dynamic = 'force-dynamic';

export default function ChooseAccountPage() {
  return (
    <AuthSplitShell
      eyebrow="JADI BAGIAN DARI PEKELING"
      title="Pilih peran kamu di Pekeling."
      description="Pelanggan mencari jajanan, pedagang mengajukan usahanya. Kamu bisa menentukan sekarang."
    >
      <RoleSelectForm config={getPublicAuthConfig()} />
    </AuthSplitShell>
  );
}
