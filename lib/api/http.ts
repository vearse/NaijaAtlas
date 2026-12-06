import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function fromUnknownError(err: unknown) {
  if (err instanceof Response) return err;
  if (err instanceof ZodError) {
    return jsonError(err.issues[0]?.message ?? "Invalid request", 400);
  }
  if (err instanceof Error) {
    const msg = err.message;
    if (
      /unique|duplicate|preferred_name/i.test(msg) ||
      msg.includes("23505")
    ) {
      return jsonError("That preferred name or email is already taken.", 409);
    }
    if (/Unauthorized/i.test(msg)) return jsonError("Sign in required.", 401);
    return jsonError(msg, 400);
  }
  return jsonError("Something went wrong.", 500);
}
