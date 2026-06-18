export interface User {
  id: string;
  username: string;
  /** Stored in full E.164 format, e.g. +94771234567 */
  phoneNumber: string;
  phoneVerified: boolean;
  createdAt: string; // ISO string (JSON-serialisable)
  updatedAt: string;
}

/** Stored server-side only — never sent to client */
export interface OtpRecord {
  userId: string;
  /** SHA-256 hex of the raw OTP */
  otpHash: string;
  expiresAt: string; // ISO string
}

/** Minimal public profile returned to the browser */
export interface PublicUser {
  id: string;
  username: string;
  /** Masked for display, e.g. +94*****567 */
  maskedPhone: string;
  phoneVerified: boolean;
}

export interface AuthSession {
  userId: string;
  username: string;
  issuedAt: string;
}
