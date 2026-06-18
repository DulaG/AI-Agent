/**
 * GET /api/auth/me
 *
 * Reads the HTTP-only cookie, validates it, and returns the current user.
 * Returns 401 if not authenticated.
 */
import { NextResponse } from "next/server";
import { getAuthSession, findUserById, toPublicUser } from "../../../lib/auth";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const user = findUserById(session.userId);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 401 });
    }

    return NextResponse.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error("[AUTH /me]", err);
    return NextResponse.json({ error: "Failed to get session." }, { status: 500 });
  }
}
