/**
 * POST /api/auth/verify
 * Body: { userId: string, otp: string }
 *
 * Verifies the OTP, marks phone as verified, sets HTTP-only auth cookie.
 */
import { NextResponse } from "next/server";
import {
  verifyOtp,
  findUserById,
  markPhoneVerified,
  setAuthCookie,
  toPublicUser,
} from "../../../lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, otp } = body;

    if (!userId || !otp) {
      return NextResponse.json(
        { error: "userId and otp are required." },
        { status: 400 }
      );
    }

    const user = findUserById(userId);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const valid = verifyOtp(userId, String(otp).trim());
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid or expired OTP. Please try again." },
        { status: 401 }
      );
    }

    // Mark phone verified on first successful OTP
    if (!user.phoneVerified) {
      markPhoneVerified(userId);
    }

    const freshUser = findUserById(userId)!;

    // Set HTTP-only auth cookie
    await setAuthCookie(freshUser);

    console.log(`[AUTH] User verified: id=${userId} username=${freshUser.username}`);

    return NextResponse.json({
      message: "Phone verified. You are now logged in.",
      user: toPublicUser(freshUser),
    });
  } catch (err) {
    console.error("[AUTH /verify]", err);
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
