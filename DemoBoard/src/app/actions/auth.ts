"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { createUser, findUserByUsername } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";

export type AuthState =
  | { error?: string; fieldErrors?: { username?: string; password?: string; confirm?: string }; username?: string }
  | undefined;

const USERNAME_RE = /^[a-zA-Z0-9_]{4,20}$/;

function safeNext(next: FormDataEntryValue | null) {
  const v = typeof next === "string" ? next : "";
  // 외부 URL로의 오픈 리다이렉트 방지
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fieldErrors: NonNullable<AuthState>["fieldErrors"] = {};
  if (!USERNAME_RE.test(username)) {
    fieldErrors.username = "아이디는 영문, 숫자, _ 조합 4~20자여야 합니다.";
  }
  if (password.length < 6 || password.length > 64) {
    fieldErrors.password = "비밀번호는 6~64자여야 합니다.";
  }
  if (password !== confirm) {
    fieldErrors.confirm = "비밀번호가 일치하지 않습니다.";
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors, username };

  const hash = await bcrypt.hash(password, 10);
  const user = await createUser(username, hash);
  if (!user) {
    return { fieldErrors: { username: "이미 사용 중인 아이디입니다." }, username };
  }

  await createSession(user.id);
  redirect("/");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "아이디와 비밀번호를 입력하세요.", username };
  }

  const user = await findUserByUsername(username);
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) {
    return { error: "아이디 또는 비밀번호가 올바르지 않습니다.", username };
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/");
}
