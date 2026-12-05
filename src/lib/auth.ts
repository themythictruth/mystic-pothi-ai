import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
const COOKIE = "mpai_session";
function sign(value: string) {
  return createHmac("sha256", process.env.SESSION_SECRET || "dev-only-change-me").update(value).digest("hex");
}
export function validPassword(input: string) {
  const expected = process.env.APP_PASSWORD || "";
  return !!expected && input.length === expected.length && timingSafeEqual(Buffer.from(input), Buffer.from(expected));
}
export async function setSession() {
  const c = await cookies();
  const value = `${Date.now()}`;
  c.set(COOKIE, `${value}.${sign(value)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function isAuthed() {
  const c = await cookies();
  const raw = c.get(COOKIE)?.value || "";
  const [value, mac] = raw.split(".");
  if (!value || !mac) return false;
  const expected = sign(value);
  return mac.length === expected.length && timingSafeEqual(Buffer.from(mac), Buffer.from(expected));
}
export async function clearSession() {
  const c = await cookies(); c.delete(COOKIE);
}