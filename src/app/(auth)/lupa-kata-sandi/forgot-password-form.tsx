'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { FormError } from '@/components/auth/form-error';
import { FormNote } from '@/components/auth/form-note';
import { PhoneField } from '@/components/auth/phone-field';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toAuthFormError } from '@/lib/auth-form';
import { patchAuthDraft, readAuthDraft } from '@/lib/auth-flow';
import type { AuthPublicConfig } from '@/shared/auth-provider';
import { normalizePhone, toNationalPhone } from '@/shared/phone';

const linkClass = 'text-primary font-medium underline-offset-4 hover:underline';

interface ForgotPasswordFormProps {
  config: AuthPublicConfig;
}

export function ForgotPasswordForm({ config }: ForgotPasswordFormProps) {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const draft = readAuthDraft();
    if (draft?.phone) setPhone((current) => current || toNationalPhone(draft.phone!));
  }, []);

  async function submit() {
    if (pending) return;

    const normalizedPhone = normalizePhone(phone);

    if (!normalizedPhone) {
      setFieldErrors({ phone: 'Nomor HP tidak valid. Gunakan nomor Indonesia.' });
      return;
    }

    setPending(true);
    setError(null);
    setFieldErrors({});

    try {
      await api.post('/api/auth/forgot-password', { phone: normalizedPhone });
      patchAuthDraft({ phone: normalizedPhone, code: undefined });
      router.push('/lupa-kata-sandi/verifikasi');
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setFieldErrors(formError.fields);
      setError(formError.message);
    } finally {
      setPending(false);
    }
  }

  if (!config.capabilities.passwordReset) {
    return (
      <div className="space-y-6">
        <AuthHeading title="Lupa password?" />
        <FormNote title="Atur ulang password belum tersedia">
          Penyedia autentikasi ini mengelola password di luar aplikasi.
        </FormNote>
        <p className="text-center text-xs">
          <Link href="/masuk" className={linkClass}>
            ← Kembali ke halaman masuk
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeading
        title="Lupa password?"
        description="Masukkan nomor HP akun kamu. Kami akan mengirim kode OTP untuk mengatur ulang password."
      />

      {error ? <FormError>{error}</FormError> : null}

      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <PhoneField
          id="recovery-phone"
          value={phone}
          onChange={setPhone}
          error={fieldErrors.phone}
          disabled={pending}
        />
        <Button type="submit" size="pill" className="w-full" disabled={pending}>
          {pending ? 'Mengirim kode...' : 'Kirim kode OTP'}
          {pending ? null : <ArrowRight aria-hidden />}
        </Button>
      </form>

      <FormNote>
        Kode OTP hanya dikirim ke nomor HP yang sudah terdaftar di Pekeling.
      </FormNote>

      <p className="text-center text-xs">
        <Link href="/masuk" className={linkClass}>
          ← Kembali ke halaman masuk
        </Link>
      </p>
    </div>
  );
}
