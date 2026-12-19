import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthHeading } from '@/components/auth/auth-heading';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { FormNote } from '@/components/auth/form-note';
import { StepIndicator } from '@/components/auth/step-indicator';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Tinjau pengajuan',
};

const rows = [
  { label: 'Nama kamu', value: 'Asep' },
  { label: 'Nomor HP', value: '+62 812 3456 7890' },
  { label: 'Nama usaha', value: 'Siomay Pak Asep' },
  { label: 'Kategori utama', value: 'Makanan ringan' },
  { label: 'Area berjualan', value: 'Sekitar perumahan di Cikarang Utara' },
];

export default function TinjauanPage() {
  return (
    <AuthSplitShell formClassName="max-w-[560px]">
      <div className="space-y-6">
        <StepIndicator steps={['Akun', 'Usaha', 'Tinjauan']} current={2} />
        <AuthHeading
          title="Kenalkan usahamu."
          description="Periksa kembali pengajuanmu sebelum dikirim. Pengajuan akan ditinjau oleh admin."
        />

        <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border">
          {rows.map((row) => (
            <div key={row.label} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center">
              <span className="text-muted-foreground w-40 shrink-0 text-xs">{row.label}</span>
              <span className="text-sm font-medium">{row.value}</span>
            </div>
          ))}
          <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center">
            <span className="text-muted-foreground w-40 shrink-0 text-xs">Foto usaha</span>
            <span className="text-sm font-medium">siomay-pak-asep.jpg · Terunggah</span>
          </div>
          <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center">
            <span className="text-muted-foreground w-40 shrink-0 text-xs">Deskripsi</span>
            <span className="text-sm font-medium">Siomay hangat, bumbu kacang racikan sendiri.</span>
          </div>
        </div>

        <FormNote title="Menunggu persetujuan">
          Setelah dikirim, pengajuanmu masuk antrean peninjauan. Kamu bisa melihat statusnya kapan
          saja.
        </FormNote>

        <div className="space-y-3">
          <Button asChild size="pill" className="w-full">
            <Link href="/daftar/pedagang/selesai">Kirim pengajuan usaha</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/daftar/pedagang/usaha">← Ubah data usaha</Link>
          </Button>
        </div>
      </div>
    </AuthSplitShell>
  );
}
