import Link from 'next/link';
import { ImageUp } from 'lucide-react';
import { AreaPicker } from '@/components/auth/area-picker';
import { AuthHeading } from '@/components/auth/auth-heading';
import { Field } from '@/components/auth/field';
import { FormNote } from '@/components/auth/form-note';
import { StepIndicator } from '@/components/auth/step-indicator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const controlClass =
  'border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-13 w-full rounded-xl border px-4 py-3 text-base shadow-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none';

const CATEGORIES = ['Makanan ringan', 'Makanan berat', 'Minuman', 'Kue & camilan', 'Lainnya'];

export function UsahaForm() {
  return (
    <div className="space-y-6">
      <StepIndicator steps={['Akun', 'Usaha', 'Tinjauan']} current={1} />
      <AuthHeading
        title="Kenalkan usahamu."
        description="Lengkapi profil agar pelanggan tahu apa yang kamu jual. Semua kolom wajib diisi."
      />

      <form className="space-y-5">
        <Field label="Nama usaha" htmlFor="nama-usaha" hint="Nama yang akan dilihat pelanggan.">
          <Input id="nama-usaha" placeholder="Siomay Pak Asep" />
        </Field>

        <Field label="Kategori utama" htmlFor="kategori-usaha">
          <select id="kategori-usaha" className={controlClass} defaultValue="">
            <option value="" disabled>
              Pilih kategori
            </option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Foto makanan atau gerobak"
          htmlFor="foto-usaha"
          hint="Gunakan foto jelas milik usahamu sendiri."
        >
          <div className="border-border bg-muted/50 flex items-center gap-4 rounded-xl border border-dashed p-4">
            <span className="bg-card text-primary flex size-11 shrink-0 items-center justify-center rounded-lg border">
              <ImageUp className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">siomay-pak-asep.jpg · Terunggah</p>
              <p className="text-muted-foreground text-xs">Pratinjau foto usaha</p>
            </div>
            <Button type="button" variant="outline" size="sm">
              Ganti foto
            </Button>
          </div>
          <input id="foto-usaha" type="file" className="sr-only" tabIndex={-1} />
        </Field>

        <Field
          label="Deskripsi singkat"
          htmlFor="deskripsi-usaha"
          hint="Ceritakan daganganmu secara singkat."
        >
          <textarea
            id="deskripsi-usaha"
            rows={3}
            className={controlClass}
            placeholder="Siomay hangat, bumbu kacang racikan sendiri."
          />
        </Field>

        <AreaPicker />

        <FormNote title="Tentang titik lokasi">
          Taruh pin di peta untuk menandai area jualanmu. Titik ini bukan lokasi saat ini; kamu akan
          mengonfirmasi posisi saat mulai jualan. Semua lokasi dapat dipilih. Jika deteksi lokasi
          tidak tepat, geser pin manual di peta.
        </FormNote>

        <Button asChild size="pill" className="w-full">
          <Link href="/daftar/pedagang/tinjauan">Lanjut tinjau pengajuan</Link>
        </Button>
      </form>
    </div>
  );
}
