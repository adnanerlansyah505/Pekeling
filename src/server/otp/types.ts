export type OtpPurpose = 'register' | 'login' | 'reset';

export interface OtpMessage {
  /** E.164 phone number (`+628...`). */
  to: string;
  code: string;
  purpose: OtpPurpose;
  /**
   * Stable key for provider-side idempotency. The local provider passes the
   * `otp_codes` row id so retries cannot charge twice.
   */
  externalId?: string;
}

export interface OtpFailure {
  code: string;
  message: string;
}

export interface OtpSendResult {
  delivered: boolean;
  provider: string;
  /** Raw provider status, e.g. `sent`, `pending`, `failed`. */
  status?: string;
  /** Provider transaction id, when the gateway exposes one. */
  providerRef?: string | null;
  failure?: OtpFailure | null;
}

export interface OtpProvider {
  readonly name: string;
  send(message: OtpMessage): Promise<OtpSendResult>;
}
