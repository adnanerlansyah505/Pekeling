import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { FormNote } from '@/components/auth/form-note';
import { PhoneField } from '@/components/auth/phone-field';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Kirim ulang kode OTP',
};

export default function ResendVerificationPage() {
  return (
    <AuthSplitShell
      eyebrow="JADI BAGIAN DARI PEKELING"
      title="Pelanggan dekat, rezeki mendekat."
      description="Verifikasi nomor HP kamu untuk mengaktifkan akun Pekeling."
    >
      <div className="space-y-6">
        <AuthHeading
          title="Kirim ulang kode OTP"
          description="Masukkan nomor HP akun kamu. Kode baru akan dikirim lewat SMS."
        />

        <form className="space-y-6">
          <PhoneField id="resend-phone" />
          <Button asChild size="pill" className="w-full">
            <Link href="/verifikasi-hp">
              Kirim ulang kode OTP
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </form>

        <FormNote>
          Kode lama otomatis tidak berlaku setelah kode baru dikirim.
        </FormNote>
      </div>
    </AuthSplitShell>
  );
}
