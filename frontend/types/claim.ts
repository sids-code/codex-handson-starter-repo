export type ApiClaimState =
  | "signed_out"
  | "eligible"
  | "already_claimed"
  | "assigned"
  | "no_codes_left"
  | "unauthorized"
  | "system_error";

export type ClaimStatusPayload = {
  state: ApiClaimState;
  message?: string;
  email?: string;
  slackUsername?: string | null;
  code?: string;
  claimedAt?: string;
  remainingCodes?: number;
};
