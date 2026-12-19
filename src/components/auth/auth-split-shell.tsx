import * as React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { cn } from '@/lib/utils';

export interface AuthFeature {
  number: string;
  text: string;
}

interface AuthSplitShellProps {
  children: React.ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
  features?: AuthFeature[];
  noteTitle?: string;
  note?: string;
  footNote?: string;
  formClassName?: string;
}

const DEFAULT_FEATURES: AuthFeature[] = [
  { number: '01', text: 'Gratis untuk pedagang' },
  { number: '02', text: 'Langsung lewat browser' },
  { number: '03', text: 'Kamu yang menentukan kapan buka' },
];

export function AuthSplitShell({
  children,
  eyebrow = 'JADI BAGIAN DARI PEKELING',
  title = 'Usaha kecil, lebih mudah ditemukan.',
  description = 'Bantu pelanggan sekitar menemukan daganganmu, tanpa harus mengabari satu per satu.',
  features = DEFAULT_FEATURES,
  noteTitle = 'Satu hal penting',
  note = 'Mode Jalan perlu tetap terbuka dan layar menyala agar lokasimu terus diperbarui. Siapkan power bank untuk sesi panjang.',
  footNote = 'Mulai dari Kecamatan Cikarang Utara, Kabupaten Bekasi.',
  formClassName,
}: AuthSplitShellProps) {
  // Blok catatan panel kiri sedang dinonaktifkan; props tetap diterima agar bisa diaktifkan lagi.
  void noteTitle;
  void note;
  void footNote;

  return (
    <div className="bg-card flex min-h-svh flex-col lg:flex-row">
      <aside className="bg-auth-panel text-on-dark flex flex-col px-5 py-6 sm:px-8 lg:w-[46%] lg:shrink-0 lg:px-14 lg:py-12">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Logo className="text-on-dark" />
          <nav className="flex items-center gap-5 text-xs text-on-dark-muted" aria-label="Bantuan">
            <Link href="/" className="hover:text-on-dark transition-colors">
              ← Kembali ke beranda
            </Link>
            <Link href="/#faq" className="hover:text-on-dark transition-colors">
              Bantuan
            </Link>
          </nav>
        </header>

        <div className="mt-16 hidden max-w-[520px] lg:block">
          <p className="text-on-dark-muted text-xs font-semibold tracking-[0.16em] uppercase">
            {eyebrow}
          </p>
          <h2 className="mt-5 text-4xl leading-[1.15] font-bold tracking-tight text-balance">
            {title}
          </h2>
          <p className="text-on-dark-muted mt-5 max-w-md text-base leading-relaxed">{description}</p>

          <ul className="mt-10 space-y-4">
            {features.map((feature) => (
              <li key={feature.number} className="flex items-start gap-4">
                <span className="text-on-dark-muted text-sm font-semibold">{feature.number}</span>
                <span className="text-sm leading-relaxed">{feature.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* <div className="mt-10 hidden max-w-[520px] space-y-3 lg:block">
          {noteTitle ? <p className="text-sm font-semibold">{noteTitle}</p> : null}
          {note ? <p className="text-on-dark-muted text-sm leading-relaxed">{note}</p> : null}
          {footNote ? (
            <p className="text-on-dark-muted border-on-dark-muted/40 border-t pt-4 text-xs">
              {footNote}
            </p>
          ) : null}
        </div> */}
      </aside>

      <main className="flex flex-1 flex-col px-5 py-10 sm:px-10 lg:px-16 lg:py-14">
        <div className={cn('mx-auto w-full max-w-[460px]', formClassName)}>{children}</div>
      </main>
    </div>
  );
}
