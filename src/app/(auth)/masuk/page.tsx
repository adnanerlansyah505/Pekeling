import type { Metadata } from 'next';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { getPublicAuthConfig } from '@/server/modules/auth/providers';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: 'Masuk',
  description:
    'Masuk ke Pekeling dengan nomor HP dan password; kode OTP tersedia sebagai cadangan.',
};

export const dynamic = 'force-dynamic';

interface LoginPageProps {
  searchParams: Promise<{ next?: string; reason?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <AuthSplitShell
      eyebrow="MASUK KE PEKELING"
      title="Jajanan dekat, gampang ditemukan."
      description="Cari pedagang jajanan di sekitarmu dan pantau lokasi terakhir mereka langsung dari browser."
      features={[
        { number: '01', text: 'Gratis untuk pelanggan' },
        { number: '02', text: 'Langsung lewat browser' },
        { number: '03', text: 'Lihat usia lokasi pedagang' },
      ]}
      noteTitle="Satu hal penting"
      note="Lokasi pedagang diperbarui saat mode jualan terbuka. Kami menampilkan usia lokasi, bukan janji pelacakan tanpa henti."
    >
      <LoginForm config={getPublicAuthConfig()} next={params.next} reason={params.reason} />
    </AuthSplitShell>
  );
}
