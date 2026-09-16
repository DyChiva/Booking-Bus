import { NextResponse } from "next/server";
import { ensureSeeded, findUserByEmail } from "@/lib/db";
import { startSession, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  ensureSeeded();
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = (body.email?.trim() ?? "").toLowerCase();
  const password = body.password ?? "";

  const user = findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  await startSession(user.id);

  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone } });
}