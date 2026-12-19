'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormError } from '@/components/auth/form-error';
import { FormNote } from '@/components/auth/form-note';
import { OtpBlock } from '@/components/auth/otp-block';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toAuthFormError } from '@/lib/auth-form';
import { patchAuthDraft, readAuthDraft } from '@/lib/auth-flow';
import type { AuthPublicConfig } from '@/shared/auth-provider';
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from '@/shared/constants';

const linkClass = 'text-primary font-medium underline-offset-4 hover:underline';

interface VerificationFormProps {
  config: AuthPublicConfig;
}

export function VerificationForm({ config }: VerificationFormProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const draft = readAuthDraft();

    if (!draft?.phone) {
      router.replace('/daftar');
      return;
    }

    setPhone(draft.phone);
    setReady(true);
  }, [router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function resetErrors() {
    setError(null);
    setCodeError(null);
    setErrorCode(null);
  }

  async function submit() {
    if (pending || !phone) return;

    if (code.length !== OTP_LENGTH) {
      setCodeError(`Masukkan kode ${OTP_LENGTH} digit.`);
      return;
    }

    setPending(true);
    resetErrors();

    try {
      await api.post('/api/auth/verify-otp', { phone, purpose: 'register', code });
      patchAuthDraft({ code });
      router.push('/daftar/pilih-akun');
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setErrorCode(formError.code);

      if (formError.code === 'INVALID_OTP' || formError.code === 'OTP_EXPIRED') {
        setCodeError(formError.message);
        setCode('');
      } else {
        setError(formError.message);
      }

      if (formError.retryAfter) setCooldown(formError.retryAfter);
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (pending || !phone) return;

    setPending(true);
    resetErrors();

    try {
      const result = await api.post<{ sent: boolean; devCode: string | null }>(
        '/api/auth/request-otp',
        { phone, purpose: 'register' },
      );

      setCode('');
      setDevCode(result.devCode ?? null);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setError(formError.message);
      setErrorCode(formError.code);
      if (formError.retryAfter) setCooldown(formError.retryAfter);
    } finally {
      setPending(false);
    }
  }

  if (!ready) return null;

  if (!config.capabilities.otp) {
    return (
      <FormNote title="Verifikasi belum tersedia">
        Penyedia autentikasi ini tidak memakai kode OTP di server.
      </FormNote>
    );
  }

  return (
    <div className="space-y-6">
      <OtpBlock
        value={code}
        onChange={(value) => {
          setCode(value);
          if (codeError) setCodeError(null);
        }}
        onResend={() => void resend()}
        resendDisabled={pending || cooldown > 0}
        resendLabel={cooldown > 0 ? `Kirim ulang dalam ${cooldown} dtk` : 'Kirim ulang'}
        error={codeError ?? undefined}
        disabled={pending}
      />

      {devCode ? (
        <FormNote title="Mode pengembangan">
          Kode OTP untuk pengujian: <span className="font-semibold">{devCode}</span>
        </FormNote>
      ) : null}

      {error ? <FormError>{error}</FormError> : null}

      <div className="space-y-3">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Button
            type="submit"
            size="pill"
            className="w-full"
            disabled={pending || code.length !== OTP_LENGTH}
          >
            {pending ? 'Memverifikasi...' : 'Verifikasi & lanjut'}
          </Button>
        </form>
        <Button type="button" variant="ghost" className="w-full" onClick={() => router.push('/daftar')}>
          ← Ubah data akun
        </Button>
      </div>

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
