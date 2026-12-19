import type { Metadata } from 'next';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { getPublicAuthConfig } from '@/server/modules/auth/providers';
import { VerificationForm } from './verification-form';

export const metadata: Metadata = {
  title: 'Verifikasi nomor HP',
};

export const dynamic = 'force-dynamic';

export default function RegisterVerificationPage() {
  return (
    <AuthSplitShell
      eyebrow="JADI BAGIAN DARI PEKELING"
      title="Pelanggan dekat, rezeki mendekat."
      description="Satu langkah lagi sebelum kamu memilih tipe akun."
    >
      <VerificationForm config={getPublicAuthConfig()} />
    </AuthSplitShell>
  );
}
