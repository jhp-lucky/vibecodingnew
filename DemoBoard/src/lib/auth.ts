import "server-only";
import { redirect } from "next/navigation";
import { findUserById } from "./db";
import { getSessionUserId } from "./session";

export type CurrentUser = { id: string; username: string };

/** 로그인한 사용자 (없으면 null) */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const uid = await getSessionUserId();
  if (!uid) return null;
  const user = await findUserById(uid);
  if (!user) return null;
  return { id: user.id, username: user.username };
}

/** 로그인 필수. 미로그인 시 로그인 페이지로 이동 */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  return user;
}
