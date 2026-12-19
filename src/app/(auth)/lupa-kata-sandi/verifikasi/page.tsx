import type { Metadata } from 'next';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { getPublicAuthConfig } from '@/server/modules/auth/providers';
import { ResetVerificationForm } from './verification-form';

export const metadata: Metadata = {
  title: 'Verifikasi kode OTP',
};

export const dynamic = 'force-dynamic';

export default function ForgotPasswordVerificationPage() {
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
      <ResetVerificationForm config={getPublicAuthConfig()} />
    </AuthSplitShell>
  );
}
