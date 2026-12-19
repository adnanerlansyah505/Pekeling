import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { adminAuditLog, reports, type ReportRow } from '@/server/db/schema';

export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

/** Returns null when this reporter already reported the same target. */
export async function createReport(input: {
  reporterId: string;
  targetType: string;
  targetId: string;
  reason: string;
  note?: string | null;
}): Promise<ReportRow | null> {
  const [row] = await getDb()
    .insert(reports)
    .values(input)
    .onConflictDoNothing({
      target: [reports.reporterId, reports.targetType, reports.targetId],
    })
    .returning();
  return row ?? null;
}

export async function listReports(status?: ReportStatus): Promise<ReportRow[]> {
  const query = getDb().select().from(reports);
  const filtered = status ? query.where(eq(reports.status, status)) : query;
  return filtered.orderBy(desc(reports.createdAt)).limit(100);
}

export async function resolveReport(
  id: string,
  adminId: string,
  status: Exclude<ReportStatus, 'open'>,
): Promise<ReportRow | null> {
  const [row] = await getDb()
    .update(reports)
    .set({ status, resolvedBy: adminId, resolvedAt: new Date() })
    .where(and(eq(reports.id, id), eq(reports.status, 'open')))
    .returning();
  return row ?? null;
}

export async function writeAudit(input: {
  adminId: string;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await getDb()
    .insert(adminAuditLog)
    .values({
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      metadata: input.metadata ?? {},
    });
}
