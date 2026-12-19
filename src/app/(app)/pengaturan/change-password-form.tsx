'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema, type ChangePasswordInput } from '@/shared/schemas/auth';
import { ApiClientError, api } from '@/lib/api-client';
import { FieldError, FormError, FormSuccess } from '@/components/forms/messages';
import { PasswordInput } from '@/components/forms/password-input';
import { SubmitButton } from '@/components/forms/submit-button';
import { Label } from '@/components/ui/label';

export function ChangePasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSuccess(null);

    try {
      await api.post('/api/auth/change-password', values);
      reset();
      setSuccess('Password berhasil diperbarui. Sesi di perangkat lain sudah dikeluarkan.');
    } catch (error) {
      if (!(error instanceof ApiClientError)) {
        setFormError('Tidak bisa menghubungi server. Periksa koneksi Anda.');
        return;
      }

      const fields = error.fieldErrors;
      if (fields) {
        for (const [field, message] of Object.entries(fields)) {
          if (field === 'currentPassword' || field === 'password' || field === 'confirmPassword') {
            setError(field, { message });
          }
        }
      }

      if (error.code === 'INVALID_CREDENTIALS') {
        setError('currentPassword', { message: error.message });
      }

      if (error.code === 'RATE_LIMITED') {
        const seconds = error.retryAfter;
        setFormError(
          seconds
            ? `Terlalu banyak percobaan. Coba lagi dalam ${seconds} detik.`
            : 'Terlalu banyak percobaan. Coba lagi nanti.',
        );
        return;
      }

      setFormError(error.message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {formError ? <FormError message={formError} /> : null}
      {success ? <FormSuccess message={success} /> : null}

      <div className="space-y-2">
        <Label htmlFor="currentPassword">Password saat ini</Label>
        <PasswordInput
          id="currentPassword"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.currentPassword)}
          {...register('currentPassword')}
        />
        <FieldError message={errors.currentPassword?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="newPassword">Password baru</Label>
        <PasswordInput
          id="newPassword"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          aria-invalid={Boolean(errors.password)}
          {...register('password')}
        />
        <FieldError message={errors.password?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Ulangi password baru</Label>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmPassword)}
          {...register('confirmPassword')}
        />
        <FieldError message={errors.confirmPassword?.message} />
      </div>

      <SubmitButton loading={isSubmitting}>Simpan password</SubmitButton>
    </form>
  );
}
