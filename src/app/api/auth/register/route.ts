import { NextResponse } from "next/server";
import { createUser, ensureSeeded, findUserByEmail } from "@/lib/db";
import { hashPassword, startSession } from "@/lib/auth";

export async function POST(request: Request) {
  ensureSeeded();
  let body: { name?: string; email?: string; phone?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = body.name?.trim() ?? "";
  const email = (body.email?.trim() ?? "").toLowerCase();
  const phone = body.phone?.trim() ?? null;
  const password = body.password ?? "";

  if (!name || !email || !email.includes("@") || password.length < 6) {
    return NextResponse.json(
      { error: "Please provide your name, a valid email and a password of at least 6 characters" },
      { status: 400 }
    );
  }

  if (findUserByEmail(email)) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const user = createUser(name, email, phone, passwordHash);
  await startSession(user.id);

  return NextResponse.json({ user }, { status: 201 });
}