import { Input } from '@/components/ui/input';
import { Field } from '@/components/auth/field';

interface PhoneFieldProps {
  id?: string;
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

export function PhoneField({
  id = 'phone',
  label = 'Nomor HP',
  value,
  onChange,
  placeholder = '812 3456 7890',
  hint = 'Nomor HP atau WhatsApp yang aktif.',
  error,
  disabled,
}: PhoneFieldProps) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <div className="flex items-stretch">
        <span className="border-input bg-muted text-foreground flex h-13 shrink-0 items-center rounded-l-xl border border-r-0 px-4 text-base">
          +62
        </span>
        <Input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          className="rounded-l-none"
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
      </div>
    </Field>
  );
}
