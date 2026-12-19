'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { AuthHeading } from '@/components/auth/auth-heading';
import { Field } from '@/components/auth/field';
import { FormError } from '@/components/auth/form-error';
import { FormNote } from '@/components/auth/form-note';
import { OtpBlock } from '@/components/auth/otp-block';
import { PhoneField } from '@/components/auth/phone-field';
import { PasswordInput } from '@/components/forms/password-input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toAuthFormError } from '@/lib/auth-form';
import { patchAuthDraft } from '@/lib/auth-flow';
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from '@/shared/constants';
import type { AuthPublicConfig } from '@/shared/auth-provider';
import { formatPhone, normalizePhone } from '@/shared/phone';
import { resolvePostLoginPath } from '@/shared/routes';
import type { PublicUser } from '@/shared/types';

type Step = 'phone' | 'password' | 'verify';

const linkClass = 'text-primary font-medium underline-offset-4 hover:underline';

const OTP_ERROR_CODES = new Set(['INVALID_OTP', 'OTP_EXPIRED', 'OTP_TOO_MANY_ATTEMPTS']);

const PHONE_ERROR = 'Nomor HP tidak valid. Gunakan nomor Indonesia, mis. 812 3456 7890.';

interface LoginFormProps {
  config: AuthPublicConfig;
  next?: string;
  reason?: string;
}

interface DispatchResult {
  sent: boolean;
  devCode: string | null;
}

function initialNotice(reason?: string): string | null {
  if (reason === 'session_expired') return 'Sesi kamu berakhir. Silakan masuk lagi.';
  if (reason === 'password_reset') return 'Password berhasil diubah. Masuk dengan password baru.';
  return null;
}

export function LoginForm({ config, next, reason }: LoginFormProps) {
  const router = useRouter();
  const canUseOtp = config.capabilities.otp;
  const canUsePassword = config.capabilities.password;

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [notice] = useState(() => initialNotice(reason));

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function applyError(cause: unknown) {
    const formError = toAuthFormError(cause);
    setFieldErrors(formError.fields);
    setErrorCode(formError.code);

    // The phone-step note already explains an unregistered number.
    setError(formError.code === 'PHONE_NOT_REGISTERED' ? null : formError.message);
    if (formError.retryAfter) setCooldown(formError.retryAfter);
  }

  function resetErrors() {
    setError(null);
    setErrorCode(null);
    setCodeError(null);
    setFieldErrors({});
  }

  function goToApp(role: PublicUser['role']) {
    router.replace(resolvePostLoginPath(next, role));
    router.refresh();
  }

  function showPhoneError() {
    setFieldErrors({ phone: PHONE_ERROR });
    setStep('phone');
  }

  function continueToPassword() {
    if (pending) return;

    resetErrors();
    const normalized = normalizePhone(phone);

    if (!normalized) {
      showPhoneError();
      return;
    }

    setPassword('');
    setStep('password');
  }

  async function requestCode(advance: boolean) {
    if (pending) return;

    const normalized = normalizePhone(phone);

    if (!normalized) {
      showPhoneError();
      return;
    }

    setPending(true);
    resetErrors();

    try {
      const result = await api.post<DispatchResult>('/api/auth/request-otp', {
        phone: normalized,
        purpose: 'login',
      });

      setDevCode(result.devCode ?? null);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setCode('');
      if (advance) setStep('verify');
    } catch (cause) {
      applyError(cause);
    } finally {
      setPending(false);
    }
  }

  async function submitCode() {
    if (pending) return;

    if (code.length !== OTP_LENGTH) {
      setCodeError(`Masukkan kode ${OTP_LENGTH} digit.`);
      return;
    }

    const normalized = normalizePhone(phone);

    if (!normalized) {
      showPhoneError();
      return;
    }

    setPending(true);
    resetErrors();

    try {
      const result = await api.post<{ user: PublicUser }>('/api/auth/login', {
        phone: normalized,
        code,
      });
      goToApp(result.user.role);
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setFieldErrors(formError.fields);
      setErrorCode(formError.code);

      if (formError.code && OTP_ERROR_CODES.has(formError.code)) {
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

  async function submitPassword() {
    if (pending) return;

    const normalized = normalizePhone(phone);

    if (!normalized) {
      showPhoneError();
      return;
    }

    setPending(true);
    resetErrors();

    try {
      const result = await api.post<{ user: PublicUser }>('/api/auth/login', {
        phone: normalized,
        password,
      });
      goToApp(result.user.role);
    } catch (cause) {
      const formError = toAuthFormError(cause);
      setFieldErrors(formError.fields);
      setErrorCode(formError.code);

      if (formError.code === 'PHONE_NOT_REGISTERED' || formError.code === 'PASSWORD_NOT_SET') {
        setError(null);
      } else {
        setError(formError.message);
      }

      if (formError.retryAfter) setCooldown(formError.retryAfter);
    } finally {
      setPending(false);
    }
  }

  function changePhone() {
    resetErrors();
    setDevCode(null);
    setCode('');
    setPassword('');
    setStep('phone');
  }

  function goToPasswordReset() {
    const normalized = normalizePhone(phone);

    if (!normalized) {
      showPhoneError();
      return;
    }

    patchAuthDraft({ phone: normalized, code: undefined });
    router.push('/lupa-kata-sandi');
  }

  const selectedPhone = normalizePhone(phone);

  if (config.mode !== 'server') {
    return (
      <div className="space-y-6">
        <AuthHeading
          title="Masuk ke Pekeling"
          description={`Penyedia autentikasi ${config.provider} memakai alur tersendiri di browser.`}
        />
        <FormNote title="Konfigurasi belum lengkap">
          Antarmuka untuk penyedia {config.provider} belum dipasang di aplikasi ini.
        </FormNote>
      </div>
    );
  }

  if (!canUseOtp && !canUsePassword) {
    return (
      <div className="space-y-6">
        <AuthHeading title="Masuk ke Pekeling" />
        <FormNote title="Metode masuk belum tersedia">
          Penyedia autentikasi ini belum memiliki metode masuk yang didukung aplikasi.
        </FormNote>
      </div>
    );
  }

  if (step === 'phone') {
    return (
      <div className="space-y-6">
        <AuthHeading
          title="Masuk ke Pekeling"
          description={
            canUsePassword
              ? 'Masukkan nomor HP atau WhatsApp kamu. Kami akan meminta password akunmu.'
              : 'Masukkan nomor HP atau WhatsApp kamu. Kami akan mengirim kode OTP untuk memverifikasi akun.'
          }
        />

        {notice ? <FormNote>{notice}</FormNote> : null}
        {error ? <FormError>{error}</FormError> : null}

        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (canUsePassword) continueToPassword();
            else void requestCode(true);
          }}
        >
          <PhoneField
            value={phone}
            onChange={(value) => {
              setPhone(value);
              if (fieldErrors.phone) setFieldErrors((current) => ({ ...current, phone: '' }));
            }}
            error={fieldErrors.phone}
            disabled={pending}
          />
          <Button type="submit" size="pill" className="w-full" disabled={pending}>
            {canUsePassword
              ? 'Lanjut ke password'
              : pending
                ? 'Mengirim kode...'
                : 'Kirim kode OTP'}
            {pending ? null : <ArrowRight aria-hidden />}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-muted-foreground">
            {canUsePassword ? 'Masuk memakai password.' : 'Masuk dengan kode OTP.'}
          </span>
          <span className="text-muted-foreground">
            Belum punya akun?{' '}
            <Link href="/daftar" className={linkClass}>
              Daftar gratis
            </Link>
          </span>
        </div>

        {errorCode === 'PHONE_NOT_REGISTERED' ? (
          <FormNote title="Nomor ini belum terdaftar" tone="warning">
            <Link
              href={`/daftar?phone=${encodeURIComponent(selectedPhone ?? phone)}`}
              className={linkClass}
            >
              Daftar akun dengan nomor ini
            </Link>{' '}
            terlebih dahulu, lalu kembali masuk.
          </FormNote>
        ) : (
          <FormNote>
            {canUsePassword
              ? 'Kode OTP tidak dikirim otomatis. Kamu bisa memintanya di langkah password jika lupa password.'
              : 'Nomor yang belum terdaftar akan diarahkan ke halaman pendaftaran.'}
          </FormNote>
        )}
      </div>
    );
  }

  if (step === 'verify') {
    return (
      <div className="space-y-6">
        <OtpBlock
          title="Cek pesan kamu"
          description="Kami mengirim kode 6 digit karena kamu memilih masuk dengan OTP. Masukkan kode tersebut untuk melanjutkan."
          value={code}
          onChange={(value) => {
            setCode(value);
            if (codeError) setCodeError(null);
          }}
          onResend={() => void requestCode(false)}
          resendDisabled={pending || cooldown > 0}
          resendLabel={cooldown > 0 ? `Kirim ulang dalam ${cooldown} dtk` : 'Kirim ulang'}
          error={codeError ?? fieldErrors.code}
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
              void submitCode();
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
          {canUsePassword ? (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => setStep('password')}
            >
              Gunakan password
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <button type="button" onClick={changePhone} className={linkClass}>
            ← Ubah nomor HP
          </button>
          <span className="text-muted-foreground">
            Nomor baru?{' '}
            <Link href="/daftar" className={linkClass}>
              Lanjut daftar
            </Link>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AuthHeading
        title="Masuk dengan password"
        description="Masukkan password akunmu. Kode OTP hanya dikirim jika kamu memilihnya."
      />

      {notice ? <FormNote>{notice}</FormNote> : null}
      {error ? <FormError>{error}</FormError> : null}

      <div className="border-border bg-muted/50 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm">
        <span className="text-muted-foreground">Nomor HP</span>
        <span className="flex items-center gap-3">
          <span className="font-medium">{formatPhone(selectedPhone ?? phone)}</span>
          <button type="button" onClick={changePhone} className={linkClass}>
            Ubah
          </button>
        </span>
      </div>

      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          void submitPassword();
        }}
      >
        <Field
          label="Password"
          htmlFor="login-password"
          hint="Password akun Pekeling kamu."
          error={fieldErrors.password}
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Masukkan password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={pending}
          />
        </Field>
        <Button type="submit" size="pill" className="w-full" disabled={pending || !password}>
          {pending ? 'Memeriksa...' : 'Masuk'}
        </Button>
      </form>

      {errorCode === 'PHONE_NOT_REGISTERED' ? (
        <FormNote title="Nomor ini belum terdaftar" tone="warning">
          <Link
            href={`/daftar?phone=${encodeURIComponent(selectedPhone ?? phone)}`}
            className={linkClass}
          >
            Daftar akun dengan nomor ini
          </Link>{' '}
          terlebih dahulu, lalu kembali masuk.
        </FormNote>
      ) : null}

      {errorCode === 'PASSWORD_NOT_SET' ? (
        <FormNote title="Akun ini belum punya password" tone="warning">
          {canUseOtp
            ? 'Masuk dengan kode OTP untuk melanjutkan, lalu buat password di halaman Pengaturan.'
            : 'Hubungi dukungan untuk mengatur password akun ini.'}
        </FormNote>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        {canUseOtp && errorCode !== 'PHONE_NOT_REGISTERED' ? (
          <button
            type="button"
            onClick={() => void requestCode(true)}
            className={linkClass}
            disabled={pending}
          >
            Masuk dengan kode OTP
          </button>
        ) : (
          <span />
        )}
        {config.capabilities.passwordReset && errorCode !== 'PHONE_NOT_REGISTERED' ? (
          <button type="button" onClick={goToPasswordReset} className={linkClass}>
            Lupa password?
          </button>
        ) : null}
      </div>

      <p className="text-muted-foreground text-center text-xs">
        Belum punya akun?{' '}
        <Link href="/daftar" className={linkClass}>
          Daftar gratis
        </Link>
      </p>
    </div>
  );
}
