import Link from 'next/link';
import { Phone } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { formatPhone } from '@/shared/phone';

export function VerifyPhoneBanner({ phone }: { phone: string }) {
  return (
    <Alert variant="warning">
      <div className="flex items-start gap-3">
        <Phone className="text-primary mt-0.5 size-4 shrink-0" />
        <div>
          <AlertTitle>Nomor HP Anda belum diverifikasi</AlertTitle>
          <AlertDescription>
            Verifikasi <span className="text-foreground font-medium">{formatPhone(phone)}</span>{' '}
            agar kami bisa mengirim notifikasi dan memulihkan akun Anda kalau password hilang.{' '}
            <Link
              href={`/kirim-ulang-verifikasi?phone=${encodeURIComponent(phone)}`}
              className="text-primary font-medium underline underline-offset-2"
            >
              Kirim kode OTP
            </Link>
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}
