'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { Field } from '@/components/auth/field';
import { FormError } from '@/components/auth/form-error';
import { FormNote } from '@/components/auth/form-note';
import { PhoneField } from '@/components/auth/phone-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import { toAuthFormError } from '@/lib/auth-form';
import { patchAuthDraft, readAuthDraft } from '@/lib/auth-flow';
import type { AuthPublicConfig } from '@/shared/auth-provider';
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from '@/shared/constants';
import { normalizePhone, toNationalPhone } from '@/shared/phone';

const linkClass = 'text-primary font-medium underline-offset-4 hover:underline';

interface RegisterFormProps {
  config: AuthPublicConfig;
  initialPhone?: string;
}

export function RegisterForm({ config, initialPhone }: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(initialPhone ? toNationalPhone(initialPhone) : '');
  const [accepted, setAccepted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const draft = readAuthDraft();
    if (!draft) return;

    if (draft.name) setName((current) => current || draft.name!);
    if (draft.phone) setPhone((current) => current || toNationalPhone(draft.phone!));
  }, []);

  async function submit() {
    if (pending) return;

    const trimmedName = name.trim();
    const normalizedPhone = normalizePhone(phone);
    const nextFields: Record<string, string> = {};

    if (trimmedName.length < NAME_MIN_LENGTH || trimmedName.length > NAME_MAX_LENGTH) {
      nextFields.name = `Nama harus ${NAME_MIN_LENGTH}–${NAME_MAX_LENGTH} karakter.`;
    }

    if (!normalizedPhone) {
      nextFields.phone = 'Nomor HP tidak valid. Gunakan nomor Indonesia, mis. 812 3456 7890.';
    }

    setFieldErrors(nextFields);
    setError(null);
    setErrorCode(null);

    if (Object.keys(nextFields).length > 0) return;

    if (!accepted) {
      setError('Anda harus menyetujui Syarat & Ketentuan dan Kebijakan Privasi.');
      return;
    }

    setPending(true);

    try {
      await api.post('/api/auth/request-otp', { phone: normalizedPhone, purpose: 'register' });
      patchAuthDraft({ phone: normalizedPhone ?? phone.trim(), name: trimmedName, code: undefined });
      router.push('/daftar/verifikasi');
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setFieldErrors(formError.fields);
      setError(formError.message);
      setErrorCode(formError.code);
    } finally {
      setPending(false);
    }
  }

  if (!config.capabilities.registration) {
    return (
      <div className="space-y-6">
        <AuthHeading title="Buat akun Pekeling" />
        <FormNote title="Pendaftaran belum tersedia">
          Penyedia autentikasi ini belum mendukung pembuatan akun dari aplikasi.
        </FormNote>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeading
        title="Buat akun Pekeling"
        description="Isi data dasar kamu untuk mulai. Semua kolom wajib diisi."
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
          label="Nama kamu"
          htmlFor="register-name"
          hint="Nama yang akan ditampilkan ke pengguna lain."
          error={fieldErrors.name}
        >
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Asep"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={pending}
          />
        </Field>

        <PhoneField
          id="register-phone"
          value={phone}
          onChange={setPhone}
          error={fieldErrors.phone}
          disabled={pending}
        />

        <label className="text-muted-foreground flex items-start gap-3 text-xs leading-relaxed">
          <input
            type="checkbox"
            className="accent-primary mt-0.5 size-4"
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            disabled={pending}
          />
          <span>
            Saya menyetujui{' '}
            <Link href="/#faq" className={linkClass}>
              Syarat & Ketentuan
            </Link>{' '}
            dan{' '}
            <Link href="/#faq" className={linkClass}>
              Kebijakan Privasi
            </Link>
            .
          </span>
        </label>

        <Button type="submit" size="pill" className="w-full" disabled={pending}>
          {pending ? 'Mengirim kode...' : 'Kirim kode OTP'}
          {pending ? null : <ArrowRight aria-hidden />}
        </Button>
      </form>

      {errorCode === 'PHONE_ALREADY_REGISTERED' ? (
        <FormNote title="Nomor sudah terdaftar" tone="warning">
          <Link href="/masuk" className={linkClass}>
            Masuk ke akun
          </Link>{' '}
          dengan nomor ini, atau gunakan nomor lain.
        </FormNote>
      ) : null}

      <p className="text-muted-foreground text-center text-xs">
        Sudah punya akun?{' '}
        <Link href="/masuk" className={linkClass}>
          Masuk
        </Link>
      </p>
    </div>
  );
}
