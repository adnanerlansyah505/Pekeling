import Link from 'next/link';
import { AuthHeading } from '@/components/auth/auth-heading';
import { FormNote } from '@/components/auth/form-note';
import { OtpInput } from '@/components/auth/otp-input';

interface OtpBlockProps {
  title?: string;
  description?: string;
  resendHref?: string;
  value?: string;
  onChange?: (value: string) => void;
  onResend?: () => void;
  resendLabel?: string;
  resendDisabled?: boolean;
  error?: string;
  disabled?: boolean;
}

export function OtpBlock({
  title = 'Cek pesan kamu',
  description = 'Kami sudah mengirim kode 6 digit ke nomor HP kamu. Masukkan kode tersebut untuk melanjutkan.',
  resendHref,
  value,
  onChange,
  onResend,
  resendLabel,
  resendDisabled,
  error,
  disabled,
}: OtpBlockProps) {
  return (
    <div className="space-y-6">
      <AuthHeading title={title} description={description} />

      <div className="space-y-2">
        <OtpInput value={value} onChange={onChange} disabled={disabled} />
        {error ? (
          <p className="text-destructive text-xs" role="alert" aria-live="polite">
            {error}
          </p>
        ) : null}
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>Kode berlaku selama 5 menit</span>
        <span>
          Tidak dapat kode?{' '}
          {onResend ? (
            <button
              type="button"
              onClick={onResend}
              disabled={resendDisabled}
              className="text-primary font-medium underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline"
            >
              {resendLabel ?? 'Kirim ulang'}
            </button>
          ) : resendHref ? (
            <Link
              href={resendHref}
              className="text-primary font-medium underline-offset-4 hover:underline"
            >
              Kirim ulang
            </Link>
          ) : (
            <span className="text-muted-foreground">Kirim ulang tidak tersedia</span>
          )}
        </span>
      </div>

      <FormNote title="Jaga kode kamu tetap rahasia">
        Jangan bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku dari Pekeling.
      </FormNote>
    </div>
  );
}
