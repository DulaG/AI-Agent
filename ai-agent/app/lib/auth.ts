/**
 * app/lib/auth.ts
 *
 * Server-side only — never import this from a client component.
 *
 * Storage: JSON files in <project-root>/data/  (zero extra dependencies)
 * OTP:     SHA-256 hashed, 5-minute expiry, printed to console in dev.
 * Cookie:  HTTP-only, SameSite=Strict, 7-day max-age.
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { cookies } from "next/headers";
import type { User, OtpRecord, AuthSession, PublicUser } from "../types/auth";

// ── File paths ────────────────────────────────────────────────────────────────
const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const OTP_FILE = path.join(DATA_DIR, "otp.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ── User persistence ──────────────────────────────────────────────────────────

function readUsers(): User[] {
  ensureDataDir();
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeUsers(users: User[]) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export function findUserById(id: string): User | undefined {
  return readUsers().find((u) => u.id === id);
}

export function findUserByPhone(phone: string): User | undefined {
  return readUsers().find((u) => u.phoneNumber === phone);
}

export function createUser(username: string, phoneNumber: string): User {
  const users = readUsers();
  const now = new Date().toISOString();
  const user: User = {
    id: "user-" + crypto.randomBytes(8).toString("hex"),
    username: username.trim(),
    phoneNumber,
    phoneVerified: false,
    createdAt: now,
    updatedAt: now,
  };
  writeUsers([...users, user]);
  return user;
}

export function markPhoneVerified(userId: string): void {
  const users = readUsers().map((u) =>
    u.id === userId
      ? { ...u, phoneVerified: true, updatedAt: new Date().toISOString() }
      : u
  );
  writeUsers(users);
}

// ── Phone normalisation ───────────────────────────────────────────────────────

/**
 * Normalise a Sri Lankan phone number to E.164 (+94XXXXXXXXX).
 * Accepts: 07XXXXXXXX, 7XXXXXXXX, +947XXXXXXXX, 0094XXXXXXXXX
 */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");

  if (digits.startsWith("0094") && digits.length === 13) {
    return "+" + digits.slice(2); // 0094 → +94
  }
  if (digits.startsWith("94") && digits.length === 11) {
    return "+" + digits;
  }
  if (digits.startsWith("0") && digits.length === 10) {
    return "+94" + digits.slice(1);
  }
  if (digits.length === 9) {
    return "+94" + digits;
  }
  return null; // unrecognised format
}

export function maskPhone(phone: string): string {
  if (phone.length < 7) return "****";
  return phone.slice(0, 3) + "*****" + phone.slice(-3);
}

// ── OTP ───────────────────────────────────────────────────────────────────────

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

function readOtps(): OtpRecord[] {
  ensureDataDir();
  if (!fs.existsSync(OTP_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(OTP_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeOtps(records: OtpRecord[]) {
  ensureDataDir();
  fs.writeFileSync(OTP_FILE, JSON.stringify(records, null, 2));
}

export function generateAndSaveOtp(userId: string): string {
  const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
  const record: OtpRecord = {
    userId,
    otpHash: hashOtp(otp),
    expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
  };
  // Replace any existing OTP for this user
  const others = readOtps().filter((r) => r.userId !== userId);
  writeOtps([...others, record]);

  // In development, print it; in production wire up an SMS provider here
  if (process.env.NODE_ENV !== "production") {
    console.log(`\n[AUTH] OTP for userId=${userId}: ${otp}  (valid 5 min)\n`);
  }

  return otp; // return so the route can also surface it in dev JSON response
}

export function verifyOtp(userId: string, rawOtp: string): boolean {
  const records = readOtps();
  const record = records.find((r) => r.userId === userId);
  if (!record) return false;
  if (new Date(record.expiresAt) < new Date()) return false;
  if (hashOtp(rawOtp) !== record.otpHash) return false;

  // Consume the OTP (one-time use)
  writeOtps(records.filter((r) => r.userId !== userId));
  return true;
}

// ── Auth session cookie ───────────────────────────────────────────────────────

const COOKIE_NAME = "slt_auth";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

/** Sign a simple payload — not JWT, just base64 + HMAC for integrity. */
function signToken(payload: AuthSession): string {
  const secret = process.env.AUTH_SECRET || "slt-mobitel-dev-secret-change-me";
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token: string): AuthSession | null {
  try {
    const secret = process.env.AUTH_SECRET || "slt-mobitel-dev-secret-change-me";
    const [data, sig] = token.split(".");
    const expected = crypto
      .createHmac("sha256", secret)
      .update(data)
      .digest("base64url");
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(data, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}

export async function setAuthCookie(user: User) {
  const session: AuthSession = {
    userId: user.id,
    username: user.username,
    issuedAt: new Date().toISOString(),
  };
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signToken(session), {
    httpOnly: true,
    sameSite: "strict",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

// ── Public user helper ────────────────────────────────────────────────────────

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    username: user.username,
    maskedPhone: maskPhone(user.phoneNumber),
    phoneVerified: user.phoneVerified,
  };
}
