import type { ReactNode } from 'react';

interface FormErrorProps {
  children: ReactNode;
  className?: string;
}

export function FormError({ children, className }: FormErrorProps) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className={
        'border-destructive/30 bg-destructive/10 text-destructive rounded-xl border p-4 text-sm leading-relaxed ' +
        (className ?? '')
      }
    >
      {children}
    </div>
  );
}
