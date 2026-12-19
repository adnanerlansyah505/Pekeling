'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { Field } from '@/components/auth/field';
import { FormError } from '@/components/auth/form-error';
import { FormNote } from '@/components/auth/form-note';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import { toAuthFormError } from '@/lib/auth-form';
import { clearAuthDraft, readAuthDraft } from '@/lib/auth-flow';
import type { AuthPublicConfig } from '@/shared/auth-provider';
import { passwordSchema } from '@/shared/schemas/auth';

const linkClass = 'text-primary font-medium underline-offset-4 hover:underline';

const OTP_ERROR_CODES = new Set(['INVALID_OTP', 'OTP_EXPIRED', 'OTP_TOO_MANY_ATTEMPTS']);

interface ResetPasswordFormProps {
  config: AuthPublicConfig;
}

export function ResetPasswordForm({ config }: ResetPasswordFormProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const draft = readAuthDraft();

    if (!draft?.phone) {
      router.replace('/lupa-kata-sandi');
      return;
    }

    if (!draft.code) {
      router.replace('/lupa-kata-sandi/verifikasi');
      return;
    }

    setPhone(draft.phone);
    setCode(draft.code);
    setReady(true);
  }, [router]);

  async function submit() {
    if (pending || !phone || !code) return;

    const parsed = passwordSchema.safeParse(password);

    if (!parsed.success) {
      setFieldErrors({ password: parsed.error.issues[0]?.message ?? 'Password tidak valid.' });
      return;
    }

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'Konfirmasi password tidak sama.' });
      return;
    }

    setPending(true);
    setError(null);
    setErrorCode(null);
    setFieldErrors({});

    try {
      await api.post('/api/auth/reset-password', {
        phone,
        code,
        password,
        confirmPassword,
      });

      clearAuthDraft();
      router.replace('/masuk?reason=password_reset');
      router.refresh();
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setFieldErrors(formError.fields);
      setError(formError.message);
      setErrorCode(formError.code);
    } finally {
      setPending(false);
    }
  }

  if (!ready) return null;

  if (!config.capabilities.passwordReset) {
    return (
      <div className="space-y-6">
        <AuthHeading title="Buat password baru" />
        <FormNote title="Atur ulang password belum tersedia">
          Penyedia autentikasi ini mengelola password di luar aplikasi.
        </FormNote>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeading
        title="Buat password baru"
        description="Gunakan password yang belum pernah kamu pakai sebelumnya."
      />

      {error ? <FormError>{error}</FormError> : null}

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field
          label="Password baru"
          htmlFor="new-password"
          hint="Minimal 8 karakter, mengandung huruf dan angka."
          error={fieldErrors.password}
        >
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            placeholder="Password baru"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={pending}
          />
        </Field>
        <Field
          label="Konfirmasi password"
          htmlFor="confirm-password"
          error={fieldErrors.confirmPassword}
        >
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            placeholder="Ulangi password baru"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={pending}
          />
        </Field>

        <Button type="submit" size="pill" className="w-full" disabled={pending}>
          {pending ? 'Menyimpan...' : 'Simpan password baru'}
          {pending ? null : <ArrowRight aria-hidden />}
        </Button>
      </form>

      {errorCode && OTP_ERROR_CODES.has(errorCode) ? (
        <FormNote title="Kode OTP perlu diperbarui" tone="warning">
          <Link href="/lupa-kata-sandi/verifikasi" className={linkClass}>
            Kembali ke verifikasi
          </Link>{' '}
          untuk meminta kode baru.
        </FormNote>
      ) : null}

      <FormNote>
        Setelah password berhasil diubah, kamu akan diminta masuk lagi dengan password baru.
      </FormNote>
    </div>
  );
}
