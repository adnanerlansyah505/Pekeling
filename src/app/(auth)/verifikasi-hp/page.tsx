import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { OtpBlock } from '@/components/auth/otp-block';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Verifikasi akun',
};

export default function VerifyAccountPage() {
  return (
    <AuthSplitShell
      eyebrow="JADI BAGIAN DARI PEKELING"
      title="Pelanggan dekat, rezeki mendekat."
      description="Verifikasi nomor HP kamu untuk mengaktifkan akun Pekeling."
    >
      <div className="space-y-6">
        <OtpBlock
          title="Verifikasi akun kamu"
          description="Kami sudah mengirim kode 6 digit lewat SMS ke nomor HP kamu. Masukkan kode tersebut untuk mengaktifkan akun."
          resendHref="/kirim-ulang-verifikasi"
        />
        <div className="space-y-3">
          <Button asChild size="pill" className="w-full">
            <Link href="/masuk">Verifikasi & masuk</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/kirim-ulang-verifikasi">Kirim ulang kode OTP</Link>
          </Button>
        </div>
      </div>
    </AuthSplitShell>
  );
}
