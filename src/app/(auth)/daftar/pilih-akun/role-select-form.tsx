'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { Field } from '@/components/auth/field';
import { FormError } from '@/components/auth/form-error';
import { FormNote } from '@/components/auth/form-note';
import { RoleSelect, type AccountRole } from '@/components/auth/role-select';
import { PasswordInput } from '@/components/forms/password-input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toAuthFormError } from '@/lib/auth-form';
import { clearAuthDraft, readAuthDraft } from '@/lib/auth-flow';
import type { AuthPublicConfig } from '@/shared/auth-provider';
import { PASSWORD_MIN_LENGTH } from '@/shared/constants';
import { passwordSchema } from '@/shared/schemas/auth';

const linkClass = 'text-primary font-medium underline-offset-4 hover:underline';

const OTP_ERROR_CODES = new Set(['INVALID_OTP', 'OTP_EXPIRED', 'OTP_TOO_MANY_ATTEMPTS']);

interface RoleSelectFormProps {
  config: AuthPublicConfig;
}

export function RoleSelectForm({ config }: RoleSelectFormProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<AccountRole | undefined>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const draft = readAuthDraft();

    if (!draft?.phone) {
      router.replace('/daftar');
      return;
    }

    if (!draft.code || !draft.name) {
      router.replace('/daftar/verifikasi');
      return;
    }

    setPhone(draft.phone);
    setCode(draft.code);
    setName(draft.name);
    setReady(true);
  }, [router]);

  async function submit() {
    if (pending || !role || !phone || !code || !name) return;

    const passwordResult = passwordSchema.safeParse(password);
    const nextFields: Record<string, string> = {};

    if (!passwordResult.success) {
      nextFields.password = passwordResult.error.issues[0]?.message ?? 'Password tidak valid.';
    }

    if (password !== confirmPassword) {
      nextFields.confirmPassword = 'Konfirmasi password tidak sama.';
    }

    setFieldErrors(nextFields);
    setError(null);
    setErrorCode(null);

    if (Object.keys(nextFields).length > 0) return;

    setPending(true);

    try {
      await api.post('/api/auth/register', {
        phone,
        code,
        name,
        role: role === 'pedagang' ? 'vendor' : 'customer',
        password,
        acceptTerms: true,
      });

      clearAuthDraft();
      router.replace(role === 'pedagang' ? '/daftar/pedagang/usaha' : '/daftar/pelanggan/selesai');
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

  if (!config.capabilities.registration) {
    return (
      <div className="space-y-6">
        <AuthHeading title="Pilih tipe akun" />
        <FormNote title="Pendaftaran belum tersedia">
          Penyedia autentikasi ini belum mendukung pembuatan akun dari aplikasi.
        </FormNote>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeading
        title="Buat password & pilih tipe akun"
        description="Nomor HP kamu sudah terverifikasi. Buat password untuk masuk berikutnya, lalu pilih tipe akun."
      />

      {error ? <FormError>{error}</FormError> : null}

      <RoleSelect value={role} onChange={setRole} />

      <div className="space-y-5">
        <Field
          label="Password"
          htmlFor="register-password"
          hint={`Minimal ${PASSWORD_MIN_LENGTH} karakter, mengandung huruf dan angka.`}
          error={fieldErrors.password}
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="Buat password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((current) => ({ ...current, password: '' }));
              }
            }}
            disabled={pending}
          />
        </Field>

        <Field
          label="Ulangi password"
          htmlFor="register-password-confirm"
          error={fieldErrors.confirmPassword}
        >
          <PasswordInput
            id="register-password-confirm"
            autoComplete="new-password"
            placeholder="Ulangi password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((current) => ({ ...current, confirmPassword: '' }));
              }
            }}
            disabled={pending}
          />
        </Field>
      </div>

      <Button
        type="button"
        size="pill"
        className="w-full"
        onClick={() => void submit()}
        disabled={pending || !role || !password || !confirmPassword}
      >
        {pending ? 'Membuat akun...' : 'Lanjutkan'}
        {pending ? null : <ArrowRight aria-hidden />}
      </Button>

      {errorCode && OTP_ERROR_CODES.has(errorCode) ? (
        <FormNote title="Kode OTP perlu diperbarui" tone="warning">
          <Link href="/daftar/verifikasi" className={linkClass}>
            Kembali ke verifikasi
          </Link>{' '}
          untuk meminta kode baru, lalu pilih tipe akun lagi.
        </FormNote>
      ) : null}

      {errorCode === 'PHONE_ALREADY_REGISTERED' ? (
        <FormNote title="Nomor sudah terdaftar" tone="warning">
          <Link href="/masuk" className={linkClass}>
            Masuk ke akun
          </Link>{' '}
          dengan nomor ini.
        </FormNote>
      ) : null}
    </div>
  );
}
