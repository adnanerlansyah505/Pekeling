'use client';

import { useEffect, useState } from 'react';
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

interface ResetVerificationFormProps {
  config: AuthPublicConfig;
}

export function ResetVerificationForm({ config }: ResetVerificationFormProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const draft = readAuthDraft();

    if (!draft?.phone) {
      router.replace('/lupa-kata-sandi');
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
      await api.post('/api/auth/verify-otp', { phone, purpose: 'reset', code });
      patchAuthDraft({ code });
      router.push('/atur-ulang-kata-sandi');
    } catch (cause) {
      const formError = toAuthFormError(cause);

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
        '/api/auth/forgot-password',
        { phone },
      );

      setCode('');
      setDevCode(result.devCode ?? null);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setError(formError.message);
      if (formError.retryAfter) setCooldown(formError.retryAfter);
    } finally {
      setPending(false);
    }
  }

  if (!ready) return null;

  if (!config.capabilities.passwordReset) {
    return (
      <FormNote title="Atur ulang password belum tersedia">
        Penyedia autentikasi ini mengelola password di luar aplikasi.
      </FormNote>
    );
  }

  return (
    <div className="space-y-6">
      <OtpBlock
        description="Kami sudah mengirim kode 6 digit ke nomor HP kamu. Masukkan kode tersebut untuk membuat password baru."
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
            {pending ? 'Memverifikasi...' : 'Lanjut buat password baru'}
          </Button>
        </form>
        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => router.push('/lupa-kata-sandi')}
        >
          ← Ubah nomor HP
        </Button>
      </div>
    </div>
  );
}
