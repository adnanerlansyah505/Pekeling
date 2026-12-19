import { ApiError } from '@/server/http/errors';
import type { ReportRow } from '@/server/db/schema';
import * as repo from './repository';
import type { ReportStatus } from './repository';

const TARGET_TYPES = new Set(['review', 'message', 'vendor', 'user']);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function reportTarget(
  reporterId: string,
  input: { targetType: string; targetId: string; reason: string; note?: string | null },
): Promise<ReportRow> {
  if (!TARGET_TYPES.has(input.targetType)) {
    throw new ApiError('VALIDATION_ERROR', 'Jenis konten yang dilaporkan tidak dikenal.');
  }
  if (!UUID_PATTERN.test(input.targetId)) {
    throw new ApiError('VALIDATION_ERROR', 'ID konten tidak valid.');
  }
  if (!input.reason.trim()) {
    throw new ApiError('VALIDATION_ERROR', 'Alasan laporan wajib diisi.');
  }

  const report = await repo.createReport({
    reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason.trim(),
    note: input.note?.trim() || null,
  });

  if (!report) throw new ApiError('BAD_REQUEST', 'Konten ini sudah Anda laporkan.');

  return report;
}

export async function listReports(status?: ReportStatus) {
  return repo.listReports(status);
}

export async function resolve(
  reportId: string,
  adminId: string,
  status: Exclude<ReportStatus, 'open'>,
  note?: string,
): Promise<ReportRow> {
  const report = await repo.resolveReport(reportId, adminId, status);
  if (!report) throw new ApiError('NOT_FOUND', 'Laporan tidak ditemukan atau sudah diproses.');

  await repo.writeAudit({
    adminId,
    action: `report.${status}`,
    targetType: 'report',
    targetId: reportId,
    metadata: note ? { note } : {},
  });

  return report;
}
