import { NextResponse } from 'next/server';
import { withRoute } from '@/server/http/handler';
import { ApiError } from '@/server/http/errors';
import { findVendorBySlug } from '@/server/modules/vendors/repository';
import { buildWhatsAppUrl } from '@/shared/whatsapp';

export const runtime = 'nodejs';

/** Redirects to WhatsApp chat for an approved vendor when a usable number exists. */
export const GET = withRoute(
  {
    auth: 'public',
    rateLimit: { limit: 30, windowMs: 60_000, scope: 'vendors:whatsapp' },
  },
  async ({ params }) => {
    const vendor = await findVendorBySlug(params.vendorSlug);
    if (!vendor) throw new ApiError('NOT_FOUND', 'Pedagang tidak ditemukan.');

    const url = buildWhatsAppUrl(vendor.phone ?? '', vendor.name);
    if (!url) {
      throw new ApiError('NOT_FOUND', 'Nomor WhatsApp pedagang belum tersedia.');
    }

    return NextResponse.redirect(url, 302);
  },
);
