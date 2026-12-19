import type { MovementState, PositionMode, SessionState } from '@/server/modules/selling-sessions/domain';

export type SellingSessionState = SessionState;
export type SellingPositionMode = PositionMode;
export type SellingMovementState = MovementState;

export interface SellingSessionDto {
  id: string;
  state: SellingSessionState;
  ageSeconds: number;
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  areaRadiusM: number | null;
  landmark: string | null;
  startedAt: string;
  lastPingAt: string;
  expectedCloseAt: string | null;
  endedAt: string | null;
  positionMode: SellingPositionMode;
  movement: SellingMovementState;
}

export interface SellingSessionSummaryDto {
  active: SellingSessionDto | null;
  todayRevenue: number;
  todayRevenueLabel: string;
  todayTransactionCount: number;
  todayQuantityTotal: number;
}

export const SELLING_AREA_RADIUS_OPTIONS = [100, 250, 500] as const;
