/**
 * POST /api/auth/logout
 *
 * Clears the HTTP-only auth cookie.
 */
import { NextResponse } from "next/server";
import { clearAuthCookie, getAuthSession } from "../../../lib/auth";

export async function POST() {
  try {
    const session = await getAuthSession();
    if (session) {
      console.log(`[AUTH] User logged out: id=${session.userId}`);
    }
    await clearAuthCookie();
    return NextResponse.json({ message: "Logged out." });
  } catch (err) {
    console.error("[AUTH /logout]", err);
    return NextResponse.json({ error: "Logout failed." }, { status: 500 });
  }
}
