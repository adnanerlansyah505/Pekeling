import type { Metadata } from 'next';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { getPublicAuthConfig } from '@/server/modules/auth/providers';
import { RegisterForm } from './register-form';

export const metadata: Metadata = {
  title: 'Daftar',
  description: 'Daftar sebagai pelanggan atau pedagang Pekeling dengan nomor HP.',
};

export const dynamic = 'force-dynamic';

interface RegisterPageProps {
  searchParams: Promise<{ phone?: string }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;

  return (
    <AuthSplitShell
      eyebrow="JADI BAGIAN DARI PEKELING"
      title="Pelanggan dekat, rezeki mendekat."
      description="Buat akun gratis, lalu pilih apakah kamu ingin mencari jajanan atau menjual daganganmu."
    >
      <RegisterForm config={getPublicAuthConfig()} initialPhone={params.phone} />
    </AuthSplitShell>
  );
}
