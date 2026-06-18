/**
 * POST /api/auth/login
 * Body: { username: string, phoneNumber: string }
 *
 * Finds or creates the user, generates an OTP, returns userId.
 * In development the OTP is printed to the server console AND
 * returned in the JSON response so you can test without SMS.
 */
import { NextResponse } from "next/server";
import {
  normalizePhone,
  findUserByPhone,
  createUser,
  generateAndSaveOtp,
  toPublicUser,
} from "../../../lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, phoneNumber } = body;

    if (!username?.trim() || !phoneNumber?.trim()) {
      return NextResponse.json(
        { error: "Username and phone number are required." },
        { status: 400 }
      );
    }

    const normalised = normalizePhone(phoneNumber);
    if (!normalised) {
      return NextResponse.json(
        { error: "Invalid Sri Lankan phone number. Use format 07XXXXXXXX or +94XXXXXXXXX." },
        { status: 400 }
      );
    }

    // Find existing user or create a new one
    let user = findUserByPhone(normalised);
    if (!user) {
      user = createUser(username, normalised);
      console.log(`[AUTH] New user created: id=${user.id} username=${user.username}`);
    } else {
      console.log(`[AUTH] Existing user found: id=${user.id} username=${user.username}`);
    }

    // Generate OTP (printed to console in dev)
    const otp = generateAndSaveOtp(user.id);

    const responsePayload: Record<string, unknown> = {
      message: "OTP sent. Please verify to continue.",
      userId: user.id,
      user: toPublicUser(user),
    };

    // Expose OTP in dev mode for testing (remove when SMS is wired)
    if (process.env.NODE_ENV !== "production") {
      responsePayload.devOtp = otp;
    }

    return NextResponse.json(responsePayload);
  } catch (err) {
    console.error("[AUTH /login]", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
